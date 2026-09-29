import { Directive, inject, Input, signal } from '@angular/core';
import { Game } from '@app/models/game';
import { GameStatus } from '@app/models/game-status.enum';
import { UserGamesMap } from '@app/models/userGame';
import { UserGameService } from '@app/services/userGameService';
import { CardSize } from '../game-card/cardsize';

@Directive()
export abstract class BaseBacklogList {
  protected userGameService = inject(UserGameService);

  @Input() uGames: UserGamesMap | null = null;
  @Input() games: Game[] | undefined;
  @Input() cardSizeBacklog: CardSize = 'small';

  public removingIds = signal<ReadonlySet<number>>(new Set());

  onRemoveGame(gameId: number): void {
    if (this.removingIds().has(gameId)) {
      return;
    }

    const status = this.findStatus(gameId);
    this.setRemoving(gameId, true);

    this.userGameService.removeUserGame(gameId).subscribe({
      next: () => {
        if (status) {
          this.userGameService.updateGameCount(status, -1);
        }
        this.userGameService.refreshGameCounts();
        this.userGameService.refreshUserGames();
        this.setRemoving(gameId, false);
      },
      error: (err) => {
        console.error('Error, cant remove game from list', err);
        this.setRemoving(gameId, false);
      },
    });
  }

  private findStatus(gameId: number): GameStatus | null {
    for (const [status, userGames] of Object.entries(this.uGames ?? {})) {
      if (userGames?.some((userGame) => userGame.gameId === gameId)) {
        return status as GameStatus;
      }
    }
    return null;
  }

  private setRemoving(gameId: number, removing: boolean): void {
    this.removingIds.update((ids) => {
      const next = new Set(ids);
      if (removing) {
        next.add(gameId);
      } else {
        next.delete(gameId);
      }
      return next;
    });
  }
}
