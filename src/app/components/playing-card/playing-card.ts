import { CdkDragHandle } from '@angular/cdk/drag-drop';
import {
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  OnInit,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Game } from '@app/models/game';
import { GameStatus } from '@app/models/game-status.enum';
import { TimeToBeat } from '@app/models/time-to-beat';
import { GameService } from '@app/services/gameService';
import { formatHours } from '@app/utils/format-hours';

@Component({
  selector: 'app-playing-card',
  standalone: true,
  imports: [CdkDragHandle],
  templateUrl: './playing-card.html',
  styleUrl: './playing-card.scss',
})
export class PlayingCard implements OnInit {
  private gameService = inject(GameService);
  private destroyRef = inject(DestroyRef);

  game = input.required<Game>();
  progress = input<number>(0);
  busy = input<boolean>(false);
  paused = input<boolean>(false);

  progressChange = output<number>();
  moveTo = output<GameStatus>();
  remove = output<void>();

  public GameStatus = GameStatus;
  public imageLoaded = signal(false);
  private draftProgress = signal<number | null>(null);

  public timeToBeat = signal<TimeToBeat | null | undefined>(undefined);
  public hasTimeToBeat = computed(() => {
    const ttb = this.timeToBeat();
    return !!ttb && (ttb.main !== null || ttb.completionist !== null);
  });

  public displayedProgress = computed(
    () => this.draftProgress() ?? this.progress(),
  );

  ngOnInit(): void {
    this.gameService
      .getTimeToBeat(this.game().id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (ttb) => this.timeToBeat.set(ttb),
        error: () => this.timeToBeat.set(null),
      });
  }

  formatHours = formatHours;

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
