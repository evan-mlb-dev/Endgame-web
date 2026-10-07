import { Directive, inject, Input, signal } from '@angular/core';
import { Game } from '@app/models/game';
import { GameStatus } from '@app/models/game-status.enum';
import { UserGamesMap } from '@app/models/userGame';
import { UserGameService } from '@app/services/userGameService';
import { Observable } from 'rxjs';
import { CardSize } from '../game-card/cardsize';

@Directive()
export abstract class BaseBacklogList {
  protected userGameService = inject(UserGameService);

  @Input() uGames: UserGamesMap | null = null;
  @Input() games: Game[] | undefined;
  @Input() cardSizeBacklog: CardSize = 'small';

  public busyIds = signal<ReadonlySet<number>>(new Set());

  onRemoveGame(gameId: number): void {
    const status = this.findStatus(gameId);
    this.runListAction(gameId, this.userGameService.removeUserGame(gameId), () => {
      if (status) {
        this.userGameService.updateGameCount(status, -1);
      }
    });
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
