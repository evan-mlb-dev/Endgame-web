import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import {
  Directive,
  inject,
  Input,
  signal,
  WritableSignal,
} from '@angular/core';
import { Game } from '@app/models/game';
import { GameStatus } from '@app/models/game-status.enum';
import { UserGamesMap } from '@app/models/userGame';
import { UniverseService } from '@app/services/universeService';
import { UserGameService } from '@app/services/userGameService';
import { Observable } from 'rxjs';
import { CardSize } from '../game-card/cardsize';

@Directive()
export abstract class BaseBacklogList {
  protected userGameService = inject(UserGameService);
  public universe = inject(UniverseService);

  @Input() uGames: UserGamesMap | null = null;
  @Input() games: Game[] | undefined;
  @Input() cardSizeBacklog: CardSize = 'small';

  public busyIds = signal<ReadonlySet<number>>(new Set());
  private orderOverride = signal<number[] | null>(null);

  orderedGames(): Game[] {
    return this.applyOrder(this.games ?? [], this.orderOverride());
  }

  onDrop(event: CdkDragDrop<Game[]>): void {
    this.reorder(this.orderedGames(), event, this.orderOverride);
  }

  protected applyOrder(games: Game[], order: number[] | null): Game[] {
    if (!order) {
      return games;
    }
    const indexById = new Map(order.map((gameId, index) => [gameId, index]));
    const rank = (game: Game) => indexById.get(game.id) ?? order.length;
    return [...games].sort((a, b) => rank(a) - rank(b));
  }

  protected reorder(
    games: Game[],
    event: CdkDragDrop<Game[]>,
    override: WritableSignal<number[] | null>,
  ): void {
    if (event.previousIndex === event.currentIndex) {
      return;
    }

    const gameIds = games.map((game) => game.id);
    moveItemInArray(gameIds, event.previousIndex, event.currentIndex);

    const previousOrder = override();
    override.set(gameIds);

    this.userGameService.reorderUserGames(gameIds).subscribe({
      error: (err) => {
        console.error('Error, cant save order', err);
        override.set(previousOrder);
        this.userGameService.refreshUserGames();
      },
    });
  }

  onRemoveGame(gameId: number): void {
    const status = this.findStatus(gameId);
    this.runListAction(
      gameId,
      this.userGameService.removeUserGame(gameId),
      () => {
        if (status) {
          this.userGameService.updateGameCount(status, -1);
        }
      },
    );
  }

  onMoveGame(gameId: number, newStatus: GameStatus): void {
    const status = this.findStatus(gameId);
    if (status === newStatus) {
      return;
    }
    this.runListAction(
      gameId,
      this.userGameService.addUserGame(gameId, newStatus),
      () => {
        this.userGameService.updateGameCount(newStatus, 1);
        if (status) {
          this.userGameService.updateGameCount(status, -1);
        }
      },
    );
  }

  protected findStatus(gameId: number): GameStatus | null {
    for (const [status, userGames] of Object.entries(this.uGames ?? {})) {
      if (userGames?.some((userGame) => userGame.gameId === gameId)) {
        return status as GameStatus;
      }
    }
    return null;
  }

  private runListAction(
    gameId: number,
    request$: Observable<unknown>,
    onSuccess: () => void,
  ): void {
    if (this.busyIds().has(gameId)) {
      return;
    }

    this.setBusy(gameId, true);
    request$.subscribe({
      next: () => {
        onSuccess();
        this.userGameService.refreshGameCounts();
        this.userGameService.refreshUserGames();
        this.setBusy(gameId, false);
      },
      error: (err) => {
        console.error('Error, cant update user list', err);
        this.setBusy(gameId, false);
      },
    });
  }

  private setBusy(gameId: number, busy: boolean): void {
    this.busyIds.update((ids) => {
      const next = new Set(ids);
      if (busy) {
        next.add(gameId);
      } else {
        next.delete(gameId);
      }
      return next;
    });
  }
}
