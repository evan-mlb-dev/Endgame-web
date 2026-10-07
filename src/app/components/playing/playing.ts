import {
  CdkDrag,
  CdkDragDrop,
  CdkDragPlaceholder,
  CdkDropList,
  moveItemInArray,
} from '@angular/cdk/drag-drop';
import { Component, signal } from '@angular/core';
import { Game } from '@app/models/game';
import { BaseBacklogList } from '../backlog-list/base-backlog-list';
import { PlayingCard } from '../playing-card/playing-card';

@Component({
  selector: 'app-playing',
  imports: [PlayingCard, CdkDropList, CdkDrag, CdkDragPlaceholder],
  templateUrl: './playing.html',
  styleUrl: './playing.scss',
})
export class Playing extends BaseBacklogList {
  private progressOverrides = signal<ReadonlyMap<number, number>>(new Map());
  private orderOverride = signal<number[] | null>(null);

  orderedGames(): Game[] {
    const games = this.games ?? [];
    const order = this.orderOverride();
    if (!order) {
      return games;
    }
    const indexById = new Map(order.map((gameId, index) => [gameId, index]));
    const rank = (game: Game) => indexById.get(game.id) ?? order.length;
    return [...games].sort((a, b) => rank(a) - rank(b));
  }

  onDrop(event: CdkDragDrop<Game[]>): void {
    if (event.previousIndex === event.currentIndex) {
      return;
    }

    const gameIds = this.orderedGames().map((game) => game.id);
    moveItemInArray(gameIds, event.previousIndex, event.currentIndex);

    const previousOrder = this.orderOverride();
    this.orderOverride.set(gameIds);

    this.userGameService.reorderUserGames(gameIds).subscribe({
      error: (err) => {
        console.error('Error, cant save order', err);
        this.orderOverride.set(previousOrder);
      },
    });
  }

  progressOf(gameId: number): number {
    return (
      this.progressOverrides().get(gameId) ??
      this.uGames?.PLAYING?.find((userGame) => userGame.gameId === gameId)
        ?.progress ??
      0
    );
  }

  onProgressChange(gameId: number, progress: number): void {
    const previous = this.progressOf(gameId);
    this.setProgressOverride(gameId, progress);

    this.userGameService.updateProgress(gameId, progress).subscribe({
      error: (err) => {
        console.error('Error, cant update progress', err);
        this.setProgressOverride(gameId, previous);
      },
    });
  }

  private setProgressOverride(gameId: number, progress: number): void {
    this.progressOverrides.update((overrides) =>
      new Map(overrides).set(gameId, progress),
    );
  }
}
