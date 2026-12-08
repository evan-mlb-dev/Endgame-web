import { UniverseService } from '@app/services/universeService';
import {
  AfterViewInit,
  Component,
  ElementRef,
  EventEmitter,
  inject,
  Input,
  OnDestroy,
  Output,
  signal,
  ViewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { GameStatus } from '@app/models/game-status.enum';
import { AuthService } from '@app/services/authService';
import { ModalService } from '@app/services/modalService';
import { UserGameService } from '@app/services/userGameService';
import { map } from 'rxjs';
import VanillaTilt from 'vanilla-tilt';
import { Game } from '../../models/game';

@Component({
  selector: 'app-game-card',
  standalone: true,
  imports: [],
  templateUrl: './game-card.html',
  styleUrl: './game-card.scss',
  host: { '[class.is-loaded]': 'imageLoaded()' },
})
export class GameCard implements AfterViewInit, OnDestroy {
  @Input({ required: true }) game!: Game;
  @Input({ required: true }) size!: string;

  @Input() removable = false;
  @Input() isRemoving = false;

  @Output() remove = new EventEmitter<number>();
  @Output() removeFromList = new EventEmitter<number>();

  @ViewChild('tiltCard') tiltCard?: ElementRef;

  // Services
  public userGameService = inject(UserGameService);
  public universe = inject(UniverseService);
  public modalService = inject(ModalService);
  private authService = inject(AuthService);

  // Route
  private route = inject(ActivatedRoute);

  // Signal
  public status = toSignal(
    this.route.queryParamMap.pipe(map((params) => params.get('status'))),
    { initialValue: null },
  );

  // Vars
  public isDeleted = false;
  public isLoading = false;
  public GameStatus = GameStatus;
  public imageLoaded = signal(false);
  public imageFailed = signal(false);

  constructor(private hostElement: ElementRef) {}

  ngAfterViewInit() {
    this.initTilt();
  }

  private getCardElement(): HTMLElement | null {
    return (
      this.tiltCard?.nativeElement || this.hostElement?.nativeElement || null
    );
  }

  initTilt() {
    const cardEl = this.getCardElement();
    if (cardEl) {
      VanillaTilt.init(cardEl, {
        max: 15,
        speed: 2000,
        glare: true,
        'max-glare': 0.5,
        gyroscope: false,
        perspective: 1000,
        scale: 1.05,
      });
    }
  }

  addGameTo(gameStatus: GameStatus) {
    if (this.isLoading) return;

    if (!this.authService.isSessionValid()) {
      this.modalService.openSignInModal();
      return;
    }

    if (this.game.id) {
      this.isLoading = true;
      this.userGameService.addUserGame(this.game.id, gameStatus).subscribe({
        next: () => {
          this.userGameService.updateGameCount(gameStatus, 1);
          const currentUrlStatus = this.status();
          if (currentUrlStatus) {
            this.userGameService.updateGameCount(
              currentUrlStatus as GameStatus,
              -1,
            );
          }

          this.userGameService.refreshGameCounts();
          this.userGameService.refreshUserGames();

          this.onDelete();
        },
        error: (err) => {
          console.error('Error :', err);
          this.isLoading = false;
        },
      });
    }
  }

  onRemoveFromList(event: MouseEvent): void {
    event.stopPropagation();
    this.removeFromList.emit(this.game.id);
  }

  onImageLoad(): void {
    this.imageLoaded.set(true);
  }

  onImageError(): void {
    this.imageFailed.set(true);
  }

  onDelete() {
    this.isDeleted = true;
    setTimeout(() => {
      this.remove.emit(this.game.id);
    }, 300);
  }

  ngOnDestroy() {
    const cardEl = this.getCardElement();
    if (cardEl && (cardEl as any).vanillaTilt) {
      const tiltInstance = (cardEl as any).vanillaTilt;

      if (tiltInstance.removeEventListener) {
        tiltInstance.removeEventListener();
      }

      delete (cardEl as any).vanillaTilt;
    }
  }
}
