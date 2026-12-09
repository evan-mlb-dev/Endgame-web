import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { UserGameResponseDto } from '@app/models/dto/userGameResponseDto';
import { Game } from '@app/models/game';
import { GameGoal } from '@app/models/game-goal';
import { GameStatus, GameStatusCounts } from '@app/models/game-status.enum';
import { UserGame, UserGamesMap } from '@app/models/userGame';
import {
  BehaviorSubject,
  distinctUntilChanged,
  map,
  Observable,
  of,
  skip,
  Subject,
  switchMap,
  tap,
} from 'rxjs';
import { GameService } from './gameService';
import { TimeToBeatStore } from './timeToBeatStore';
import { UniverseService } from './universeService';
import { ViewTransitionService } from './viewTransitionService';

@Injectable({
  providedIn: 'root',
})
export class UserGameService {
  private http = inject(HttpClient);
  private viewTransition = inject(ViewTransitionService);
  private gameService = inject(GameService);
  private timeToBeat = inject(TimeToBeatStore);
  private gamesCache = new Map<number, Game>();
  private universe = inject(UniverseService);

  private get BASE_URL(): string {
    return this.universe.current().userListUrl;
  }
  public lastUpdatedGame = signal<UserGameResponseDto | null>(null);

  private static readonly EMPTY_COUNTS: GameStatusCounts = {
    TO_PLAY: 0,
    PLAYING: 0,
    COMPLETED: 0,
    DROPPED: 0,
    ON_HOLD: 0,
  };

  // Behaviors
  private gameCountsSubject = new BehaviorSubject<GameStatusCounts>({
    ...UserGameService.EMPTY_COUNTS,
  });
  private animatedStatusSubject = new Subject<keyof GameStatusCounts>();
  private userGamesSubject = new BehaviorSubject<
    Partial<Record<GameStatus, UserGame[]>>
  >({});
  private backlogGamesSubject = new BehaviorSubject<Game[]>([]);
  // Observable
  public gameCounts$: Observable<GameStatusCounts> =
    this.gameCountsSubject.asObservable();
  public animatedStatus$: Observable<keyof GameStatusCounts | null> =
    this.animatedStatusSubject.asObservable();
  public userGames$: Observable<Partial<Record<GameStatus, UserGame[]>>> =
    this.userGamesSubject.asObservable();
  public backlogGames$: Observable<Game[]> =
    this.backlogGamesSubject.asObservable();

  constructor() {
    toObservable(this.universe.universe)
      .pipe(skip(1), distinctUntilChanged())
      .subscribe(() => {
        this.resetUserGames();
        this.resetGameCounts();
        if (localStorage.getItem('userSession')) {
          this.refreshGameCounts();
          this.refreshUserGames();
        }
      });
  }

  public updateGameCount(
    status: keyof GameStatusCounts,
    amount: number = 1,
  ): void {
    const currentCounts = this.gameCountsSubject.getValue();

    this.gameCountsSubject.next({
      ...currentCounts,
      [status]: (currentCounts[status] || 0) + amount,
    });
    this.animatedStatusSubject.next(status);
  }

  refreshGameCounts(): void {
    const key = this.universe.current().key;
    this.getGameCounts().subscribe({
      next: (counts) => {
        if (key !== this.universe.current().key) return;
        this.gameCountsSubject.next({
          ...UserGameService.EMPTY_COUNTS,
          ...counts,
        });
      },
      error: (err) => {
        console.error('Error, cant get game counts', err);
      },
    });
  }

  resetGameCounts(): void {
    this.gameCountsSubject.next({ ...UserGameService.EMPTY_COUNTS });
  }

  resetUserGames(): void {
    this.gamesCache.clear();
    this.timeToBeat.reset();
    this.userGamesSubject.next({});
    this.backlogGamesSubject.next([]);
  }

  refreshUserGames(): void {
    const key = this.universe.current().key;
    this.getUserGames()
      .pipe(
        switchMap((uGames) => {
          const ids = this.getUserGamesIds(uGames).map(Number);
          const missing = ids.filter((id) => !this.gamesCache.has(id));
          const fetch$ =
            missing.length > 0
              ? this.gameService.getGamesByIds(missing.map(String))
              : of([]);
          return fetch$.pipe(
            map((rawGames) => {
              for (const gameData of rawGames) {
                const game = Object.assign(new Game(), gameData);
                this.gamesCache.set(game.id, game);
              }
              const games = ids
                .map((id) => this.gamesCache.get(id))
                .filter((game): game is Game => game !== undefined);
              return { uGames, games };
            }),
          );
        }),
      )
      .subscribe({
        next: ({ uGames, games }) => {
          if (key !== this.universe.current().key) return;
          this.timeToBeat.load(games);
          this.viewTransition.run(() => {
            this.backlogGamesSubject.next(games);
            this.userGamesSubject.next(uGames);
          });
        },
        error: (err) => {
          console.error('Error, cant get game counts', err);
        },
      });
  }

  // Dans UserGameService
  getUserGamesIds(
    userGames: Partial<Record<GameStatus, UserGame[]>> | null,
  ): string[] {
    if (!userGames) {
      return [];
    }
    return Object.values(userGames)
      .flat()
      .filter((game): game is UserGame => game?.gameId != null)
      .map((game) => String(game.gameId));
  }

  getUserGames(status?: GameStatus | null): Observable<UserGamesMap> {
    let params = new HttpParams();
    if (status) {
      params = params.set('status', status);
    }
    return this.http.get<UserGamesMap>(`${this.BASE_URL}`, {
      params,
    });
  }

  getGameCounts(): Observable<GameStatusCounts> {
    return this.http.get<GameStatusCounts>(`${this.BASE_URL}/counts`);
  }

  addUserGame(
    gameId: number,
    newStatus: GameStatus,
  ): Observable<UserGameResponseDto> {
    const params = new HttpParams()
      .set('gameId', gameId)
      .set('newStatus', newStatus);

    return this.http
      .post<UserGameResponseDto>(this.BASE_URL, null, { params })
      .pipe(
        tap((response) => {
          this.lastUpdatedGame.set(response);
        }),
      );
  }

  removeUserGame(gameId: number): Observable<void> {
    return this.http.delete<void>(`${this.BASE_URL}/${gameId}`);
  }

  updateProgress(gameId: number, progress: number): Observable<void> {
    return this.http.patch<void>(`${this.BASE_URL}/${gameId}/progress`, {
      progress,
    });
  }

  updateGoal(gameId: number, goal: GameGoal): Observable<void> {
    return this.http.patch<void>(`${this.BASE_URL}/${gameId}/goal`, { goal });
  }

  updateCompletedAt(gameId: number, completedAt: string): Observable<void> {
    return this.http.patch<void>(`${this.BASE_URL}/${gameId}/completed-at`, {
      completedAt,
    });
  }

  reorderUserGames(gameIds: number[]): Observable<void> {
    this.applyLocalOrder(gameIds);
    return this.http.put<void>(`${this.BASE_URL}/order`, { gameIds });
  }

  private applyLocalOrder(gameIds: number[]): void {
    const positions = new Map(gameIds.map((gameId, index) => [gameId, index]));
    const current = this.userGamesSubject.value;
    const next: Partial<Record<GameStatus, UserGame[]>> = {};
    for (const [status, userGames] of Object.entries(current)) {
      next[status as GameStatus] = (userGames ?? []).map((userGame) =>
        positions.has(userGame.gameId)
          ? { ...userGame, position: positions.get(userGame.gameId) }
          : userGame,
      );
    }
    this.userGamesSubject.next(next);
  }
}
