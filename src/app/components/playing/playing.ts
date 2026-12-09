import { EmptyState } from '../empty-state/empty-state';
import {
  CdkDrag,
  CdkDragDrop,
  CdkDragPlaceholder,
  CdkDropList,
} from '@angular/cdk/drag-drop';
import { Component, Input, signal } from '@angular/core';
import { Game } from '@app/models/game';
import { BaseBacklogList } from '../backlog-list/base-backlog-list';
import { PlayingCard } from '../playing-card/playing-card';

@Component({
  selector: 'app-playing',
  imports: [EmptyState, PlayingCard, CdkDropList, CdkDrag, CdkDragPlaceholder],
  templateUrl: './playing.html',
  styleUrl: './playing.scss',
})
export class Playing extends BaseBacklogList {
  @Input() pausedGames: Game[] = [];

  public pausedOpen = signal(true);
  private pausedOrder = signal<number[] | null>(null);
  private progressOverrides = signal<ReadonlyMap<number, number>>(new Map());

  orderedPaused(): Game[] {
    return this.applyOrder(this.pausedGames, this.pausedOrder());
  }

  onPausedDrop(event: CdkDragDrop<Game[]>): void {
    this.reorder(this.orderedPaused(), event, this.pausedOrder);
  }

  progressOf(gameId: number): number {
    return (
      this.progressOverrides().get(gameId) ??
      [...(this.uGames?.PLAYING ?? []), ...(this.uGames?.ON_HOLD ?? [])].find(
        (userGame) => userGame.gameId === gameId,
      )?.progress ??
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
