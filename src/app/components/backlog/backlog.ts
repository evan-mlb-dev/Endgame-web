import {
  Component,
  computed,
  inject,
  input,
  OnDestroy,
  OnInit,
  signal,
} from '@angular/core';
import { Game } from '@app/models/game';
import { GameStatus } from '@app/models/game-status.enum';
import { Session } from '@app/models/session';
import { UserGame } from '@app/models/userGame';
import { AuthService } from '@app/services/authService';
import { GameService } from '@app/services/gameService';
import { ModalService } from '@app/services/modalService';
import { UserGameService } from '@app/services/userGameService';
import { map, Subscription } from 'rxjs';
import { Ended } from '../ended/ended';
import { CardSize } from '../game-card/cardsize';
import { Playing } from '../playing/playing';
import { ToPlay } from '../to-play/to-play';

@Component({
  selector: 'app-backlog',
  standalone: true,
  imports: [Playing, ToPlay, Ended],
  templateUrl: './backlog.html',
  styleUrl: './backlog.scss',
})
export class Backlog implements OnInit, OnDestroy {
  // Services
  private userGameService = inject(UserGameService);
  private gameService = inject(GameService);
  private authService = inject(AuthService);
  private modalService = inject(ModalService);
  // Session
  public currentSession: Session | null = null;

  // Subscriptions
  private subUserGames?: Subscription;
  private sessionSubscription!: Subscription;

  // Signal
  status = input<string>();
  cardSizeBacklog = signal<CardSize>('small');
  games = signal<Game[]>([]);
  userGames = signal<Partial<Record<GameStatus, UserGame[]>> | null>(null);
  // Signal computing
  gamesToPlay = computed(() =>
    this.orderGames(this.userGames()?.TO_PLAY ?? []),
  );

  gamesPlaying = computed(() =>
    this.orderGames(this.userGames()?.PLAYING ?? []),
  );

  gamesOnHold = computed(() =>
    this.orderGames(this.userGames()?.ON_HOLD ?? []),
  );

  gamesEnded = computed(() =>
    this.orderGames(this.userGames()?.COMPLETED ?? []),
  );

  gamesDropped = computed(() =>
    this.orderGames(this.userGames()?.DROPPED ?? []),
  );

  private orderGames(userGames: UserGame[]): Game[] {
    const gamesById = new Map(this.games().map((game) => [game.id, game]));
    return [...userGames]
      .sort((a, b) => (a.position ?? 0) - (b.position ?? 0) || a.id - b.id)
      .map((userGame) => gamesById.get(userGame.gameId))
      .filter((game): game is Game => game !== undefined);
  }

  ngOnInit(): void {
    this.sessionSubscription = this.authService.userSession$.subscribe({
      next: (session: Session | null) => {
        if (session) {
          this.currentSession = session;
        }
      },
      error: (err) => console.error('Error :', err),
    });

    if (this.authService.isSessionValid()) {
      this.userGameService.refreshUserGames();

      this.subUserGames = this.userGameService.userGames$.subscribe(
        (userGames) => {
          this.userGames.set(userGames);

          if (userGames) {
            const gameIds = this.userGameService.getUserGamesIds(userGames);

            if (gameIds.length > 0) {
              this.gameService
                .getGamesByIds(gameIds)
                .pipe(
                  map((rawGames) =>
                    rawGames.map((gameData) =>
                      Object.assign(new Game(), gameData),
                    ),
                  ),
                )
                .subscribe((gamesData) => {
                  this.games.set(gamesData);
                });
            } else {
              this.games.set([]);
            }
          }
        },
      );
    } else {
      this.modalService.openSignInModal();
    }
  }

  ngOnDestroy(): void {
    this.subUserGames?.unsubscribe();
    this.sessionSubscription?.unsubscribe();
  }
}
