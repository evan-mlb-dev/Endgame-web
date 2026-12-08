import { CdkDragHandle } from '@angular/cdk/drag-drop';
import {
  Component,
  computed,
  inject,
  input,
  OnInit,
  output,
  signal,
} from '@angular/core';
import { Game } from '@app/models/game';
import { GameStatus } from '@app/models/game-status.enum';
import { TimeToBeatStore } from '@app/services/timeToBeatStore';
import { UniverseService } from '@app/services/universeService';
import { formatHours } from '@app/utils/format-hours';

@Component({
  selector: 'app-playing-card',
  standalone: true,
  imports: [CdkDragHandle],
  templateUrl: './playing-card.html',
  styleUrl: './playing-card.scss',
})
export class PlayingCard implements OnInit {
  private timeToBeatStore = inject(TimeToBeatStore);
  public universe = inject(UniverseService);

  game = input.required<Game>();
  progress = input<number>(0);
  busy = input<boolean>(false);
  paused = input<boolean>(false);
  episodic = input<boolean>(false);

  progressChange = output<number>();
  moveTo = output<GameStatus>();
  remove = output<void>();

  public GameStatus = GameStatus;
  public imageLoaded = signal(false);
  private draftProgress = signal<number | null>(null);

  public timeToBeat = computed(() => this.timeToBeatStore.get(this.game().id));
  public hasTimeToBeat = computed(() => {
    const ttb = this.timeToBeat();
    return !!ttb && (ttb.main !== null || ttb.completionist !== null);
  });

  public displayedProgress = computed(
    () => this.draftProgress() ?? this.progress(),
  );

  public maxProgress = computed(() => {
    if (!this.episodic()) return 100;
    const episodes = this.game().episodes;
    return episodes && episodes > 0
      ? episodes
      : Math.max(this.progress() + 12, 12);
  });

  public progressPercent = computed(() =>
    Math.min(100, (this.displayedProgress() / this.maxProgress()) * 100),
  );

  ngOnInit(): void {
    this.timeToBeatStore.load([this.game()]);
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
