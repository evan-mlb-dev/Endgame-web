import { CdkDragHandle } from '@angular/cdk/drag-drop';
import { Component, computed, input, output, signal } from '@angular/core';
import { Game } from '@app/models/game';
import { GameStatus } from '@app/models/game-status.enum';

@Component({
  selector: 'app-playing-card',
  standalone: true,
  imports: [CdkDragHandle],
  templateUrl: './playing-card.html',
  styleUrl: './playing-card.scss',
})
export class PlayingCard {
  game = input.required<Game>();
  progress = input<number>(0);
  busy = input<boolean>(false);

  progressChange = output<number>();
  moveTo = output<GameStatus>();
  remove = output<void>();

  public GameStatus = GameStatus;
  public imageLoaded = signal(false);
  private draftProgress = signal<number | null>(null);

  public displayedProgress = computed(
    () => this.draftProgress() ?? this.progress(),
  );

  onProgressInput(event: Event): void {
    this.draftProgress.set(this.readValue(event));
  }

  onProgressCommit(event: Event): void {
    const value = this.readValue(event);
    this.draftProgress.set(null);
    if (value !== this.progress()) {
      this.progressChange.emit(value);
    }
  }

  private readValue(event: Event): number {
    return Number((event.target as HTMLInputElement).value);
  }
}
