import { EmptyState } from '../empty-state/empty-state';
import {
  CdkDrag,
  CdkDragPlaceholder,
  CdkDropList,
} from '@angular/cdk/drag-drop';
import { Component, inject, OnChanges, signal } from '@angular/core';
import { Game } from '@app/models/game';
import { GameGoal } from '@app/models/game-goal';
import { GameStatus } from '@app/models/game-status.enum';
import { TimeToBeatStore } from '@app/services/timeToBeatStore';
import { formatHours } from '@app/utils/format-hours';
import { BaseBacklogList } from '../backlog-list/base-backlog-list';
import { ToPlayItem } from '../to-play-item/to-play-item';

@Component({
  selector: 'app-to-play',
  imports: [EmptyState, ToPlayItem, CdkDropList, CdkDrag, CdkDragPlaceholder],
  templateUrl: './to-play.html',
  styleUrl: './to-play.scss',
})
export class ToPlay extends BaseBacklogList implements OnChanges {
  private timeToBeat = inject(TimeToBeatStore);
  private goalOverrides = signal<ReadonlyMap<number, GameGoal>>(new Map());

  public formatHours = formatHours;

  ngOnChanges(): void {
    this.timeToBeat.load(this.games);
  }

  goalOf(gameId: number): GameGoal {
    return (
      this.goalOverrides().get(gameId) ??
      this.uGames?.TO_PLAY?.find((userGame) => userGame.gameId === gameId)
        ?.goal ??
      'STORY'
    );
  }

  secondsFor(game: Game): number | null | undefined {
    return this.timeToBeat.secondsFor(game, this.goalOf(game.id));
  }

  totalSeconds(): number {
    return (this.games ?? []).reduce(
      (sum, game) => sum + (this.secondsFor(game) ?? 0),
      0,
    );
  }

  unknownCount(): number {
    return (this.games ?? []).filter((game) => this.secondsFor(game) === null)
      .length;
  }

  onGoalChange(gameId: number, goal: GameGoal): void {
    const previous = this.goalOf(gameId);
    this.setGoalOverride(gameId, goal);

    this.userGameService.updateGoal(gameId, goal).subscribe({
      error: (err) => {
        console.error('Error, cant update goal', err);
        this.setGoalOverride(gameId, previous);
      },
    });
  }

  onStart(gameId: number): void {
    this.onMoveGame(gameId, GameStatus.PLAYING);
  }

  private setGoalOverride(gameId: number, goal: GameGoal): void {
    this.goalOverrides.update((overrides) =>
      new Map(overrides).set(gameId, goal),
    );
  }
}
