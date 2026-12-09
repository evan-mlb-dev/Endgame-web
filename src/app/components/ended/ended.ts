import { EmptyState } from '../empty-state/empty-state';
import { Component, inject, Input, OnChanges, signal } from '@angular/core';
import { Game } from '@app/models/game';
import { GameStatus } from '@app/models/game-status.enum';
import { TimeToBeatStore } from '@app/services/timeToBeatStore';
import { formatHours } from '@app/utils/format-hours';
import { BaseBacklogList } from '../backlog-list/base-backlog-list';
import { EndedCard } from '../ended-card/ended-card';

@Component({
  selector: 'app-ended',
  imports: [EmptyState, EndedCard],
  templateUrl: './ended.html',
  styleUrl: './ended.scss',
})
export class Ended extends BaseBacklogList implements OnChanges {
  private timeToBeat = inject(TimeToBeatStore);

  @Input() droppedGames: Game[] = [];

  public droppedOpen = signal(false);
  private dateOverrides = signal<ReadonlyMap<number, string | null>>(new Map());

  public formatHours = formatHours;

  ngOnChanges(): void {
    this.timeToBeat.load(this.games);
  }

  completedAtOf(gameId: number): string | null {
    const overrides = this.dateOverrides();
    if (overrides.has(gameId)) return overrides.get(gameId) ?? null;
    return (
      this.uGames?.COMPLETED?.find((userGame) => userGame.gameId === gameId)
        ?.completedAt ?? null
    );
  }

  droppedAtOf(gameId: number): string | null {
    return (
      this.uGames?.DROPPED?.find((userGame) => userGame.gameId === gameId)
        ?.statusChangedAt ?? null
    );
  }

  sortedDropped(): Game[] {
    return [...this.droppedGames].sort((a, b) =>
      (this.droppedAtOf(b.id) ?? '').localeCompare(
        this.droppedAtOf(a.id) ?? '',
      ),
    );
  }

  sortedGames(): Game[] {
    return [...(this.games ?? [])].sort((a, b) => {
      const dateA = this.completedAtOf(a.id) ?? '';
      const dateB = this.completedAtOf(b.id) ?? '';
      return dateB.localeCompare(dateA);
    });
  }

  monthGroups(): { key: string; label: string; games: Game[] }[] {
    const groups: { key: string; label: string; games: Game[] }[] = [];
    for (const game of this.sortedGames()) {
      const date = this.completedAtOf(game.id);
      const key = date ? date.slice(0, 7) : 'none';
      let group = groups.find((g) => g.key === key);
      if (!group) {
        group = { key, label: this.monthLabel(date), games: [] };
        groups.push(group);
      }
      group.games.push(game);
    }
    return groups;
  }

  totalSeconds(): number {
    return (this.games ?? []).reduce((sum, game) => {
      const goal =
        this.uGames?.COMPLETED?.find((userGame) => userGame.gameId === game.id)
          ?.goal ?? 'STORY';
      return sum + (this.timeToBeat.secondsFor(game, goal) ?? 0);
    }, 0);
  }

  onCompletedAtChange(gameId: number, completedAt: string): void {
    const previous = this.completedAtOf(gameId);
    this.setDateOverride(gameId, completedAt);

    this.userGameService.updateCompletedAt(gameId, completedAt).subscribe({
      error: (err) => {
        console.error('Error, cant update completion date', err);
        this.setDateOverride(gameId, previous);
      },
    });
  }

  onReplay(gameId: number): void {
    this.onMoveGame(gameId, GameStatus.PLAYING);
  }

  private monthLabel(date: string | null): string {
    if (!date) return 'No date';
    return new Date(`${date.slice(0, 7)}-01T00:00:00`).toLocaleDateString(
      'en-GB',
      { month: 'long', year: 'numeric' },
    );
  }

  private setDateOverride(gameId: number, completedAt: string | null): void {
    this.dateOverrides.update((overrides) =>
      new Map(overrides).set(gameId, completedAt),
    );
  }
}
