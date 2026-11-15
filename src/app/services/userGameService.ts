import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { UserGameResponseDto } from '@app/models/dto/userGameResponseDto';
import { GameGoal } from '@app/models/game-goal';
import { GameStatus, GameStatusCounts } from '@app/models/game-status.enum';
import { UserGame, UserGamesMap } from '@app/models/userGame';
import { BehaviorSubject, Observable, Subject, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { ViewTransitionService } from './viewTransitionService';

@Injectable({
  providedIn: 'root',
})
export class UserGameService {
  private http = inject(HttpClient);
  private viewTransition = inject(ViewTransitionService);
  private BASE_URL = `${environment.apiUrl}/usergame`;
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
  // Observable
  public gameCounts$: Observable<GameStatusCounts> =
    this.gameCountsSubject.asObservable();
  public animatedStatus$: Observable<keyof GameStatusCounts | null> =
    this.animatedStatusSubject.asObservable();
  public userGames$: Observable<Partial<Record<GameStatus, UserGame[]>>> =
    this.userGamesSubject.asObservable();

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
    this.getGameCounts().subscribe({
      next: (counts) => {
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

  refreshUserGames(): void {
    this.getUserGames().subscribe({
      next: (uGames) => {
        this.viewTransition.run(() => this.userGamesSubject.next(uGames));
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
    return this.http.put<void>(`${this.BASE_URL}/order`, { gameIds });
  }
}
