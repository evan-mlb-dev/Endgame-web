import { inject, Injectable, signal } from '@angular/core';
import { Game } from '@app/models/game';
import { GameGoal } from '@app/models/game-goal';
import { TimeToBeat } from '@app/models/time-to-beat';
import { GameService } from './gameService';

@Injectable({ providedIn: 'root' })
export class TimeToBeatStore {
  private gameService = inject(GameService);
  private requested = new Set<number>();
  private times = signal<ReadonlyMap<number, TimeToBeat | null>>(new Map());

  load(games: Game[] | undefined): void {
    for (const game of games ?? []) {
      if (this.requested.has(game.id)) continue;
      this.requested.add(game.id);
      this.gameService.getTimeToBeat(game.id).subscribe({
        next: (ttb) => this.set(game.id, ttb),
        error: () => this.set(game.id, null),
      });
    }
  }

  get(gameId: number): TimeToBeat | null | undefined {
    const times = this.times();
    return times.has(gameId) ? times.get(gameId) : undefined;
  }

  reset(): void {
    this.requested.clear();
    this.times.set(new Map());
  }

  secondsFor(game: Game, goal: GameGoal): number | null | undefined {
    const times = this.times();
    if (!times.has(game.id)) return undefined;
    const ttb = times.get(game.id);
    const value = goal === 'COMPLETIONIST' ? ttb?.completionist : ttb?.main;
    return value ?? (game.playtime ? game.playtime * 3600 : null);
  }

  private set(gameId: number, ttb: TimeToBeat | null): void {
    this.times.update((times) => new Map(times).set(gameId, ttb));
  }
}
