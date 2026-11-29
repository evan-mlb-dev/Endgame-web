import {
  CdkDrag,
  CdkDragPlaceholder,
  CdkDropList,
} from '@angular/cdk/drag-drop';
import { Component, Input, signal } from '@angular/core';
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
  @Input() pausedGames: Game[] = [];

  public pausedOpen = signal(true);
  private progressOverrides = signal<ReadonlyMap<number, number>>(new Map());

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
