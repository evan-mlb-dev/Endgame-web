import { CdkDragHandle } from '@angular/cdk/drag-drop';
import { Component, input, output, signal } from '@angular/core';
import { Game } from '@app/models/game';
import { GameGoal } from '@app/models/game-goal';
import { formatHours } from '@app/utils/format-hours';

@Component({
  selector: 'app-to-play-item',
  standalone: true,
  imports: [CdkDragHandle],
  templateUrl: './to-play-item.html',
  styleUrl: './to-play-item.scss',
  host: {
    '[class.is-featured]': 'featured()',
  },
})
export class ToPlayItem {
  game = input.required<Game>();
  rank = input.required<number>();
  featured = input<boolean>(false);
  goal = input<GameGoal>('STORY');
  seconds = input<number | null | undefined>(undefined);
  episodic = input<boolean>(false);
  startLabel = input<string>('Start playing');
  busy = input<boolean>(false);

  goalChange = output<GameGoal>();
  start = output<void>();
  remove = output<void>();

  public imageLoaded = signal(false);
  public formatHours = formatHours;

  selectGoal(goal: GameGoal): void {
    if (goal !== this.goal()) {
      this.goalChange.emit(goal);
    }
  }
}
