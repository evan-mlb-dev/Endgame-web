import { computed, inject, Injectable } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter, map } from 'rxjs';
import { environment } from '../../environments/environment';

export type Universe = 'games' | 'anime' | 'series';

export interface UniverseConfig {
  key: Universe;
  label: string;
  brand: string;
  brandSuffix: string;
  brandSuffixJp?: boolean;
  brandSuffixCondensed?: boolean;
  icon: string;
  explorePath: string;
  backlogPath: string;
  catalogUrl: string;
  userListUrl: string;
  itemSingular: string;
  itemPlural: string;
  toPlay: string;
  playing: string;
  ended: string;
  playingIcon: string;
  startAction: string;
  searchPlaceholder: string;
  finishedLabel: string;
  playedLabel: string;
  episodic: boolean;
}

const UNIVERSES: Record<Universe, UniverseConfig> = {
  games: {
    key: 'games',
    label: 'Games',
    brand: 'End',
    brandSuffix: 'game',
    icon: 'sports_esports',
    explorePath: '/',
    backlogPath: '/backlog',
    catalogUrl: `${environment.apiUrl}/games`,
    userListUrl: `${environment.apiUrl}/usergame`,
    itemSingular: 'game',
    itemPlural: 'games',
    toPlay: 'To play',
    playing: 'Playing',
    ended: 'Ended',
    playingIcon: 'gamepad',
    startAction: 'Start playing',
    searchPlaceholder: 'Search games...',
    finishedLabel: 'Games finished',
    playedLabel: 'Played',
    episodic: false,
  },
  anime: {
    key: 'anime',
    label: 'Anime',
    brand: 'End',
    brandSuffix: '最終回',
    brandSuffixJp: true,
    icon: 'movie_filter',
    explorePath: '/anime',
    backlogPath: '/anime/backlog',
    catalogUrl: `${environment.apiUrl}/shows/anime`,
    userListUrl: `${environment.apiUrl}/usershow/anime`,
    itemSingular: 'anime',
    itemPlural: 'anime',
    toPlay: 'To watch',
    playing: 'Watching',
    ended: 'Ended',
    playingIcon: 'play_circle',
    startAction: 'Start watching',
    searchPlaceholder: 'Search anime...',
    finishedLabel: 'Anime finished',
    playedLabel: 'Watched',
    episodic: true,
  },
  series: {
    key: 'series',
    label: 'Series',
    brand: 'End',
    brandSuffix: 'scene',
    brandSuffixCondensed: true,
    icon: 'live_tv',
    explorePath: '/series',
    backlogPath: '/series/backlog',
    catalogUrl: `${environment.apiUrl}/shows/series`,
    userListUrl: `${environment.apiUrl}/usershow/series`,
    itemSingular: 'series',
    itemPlural: 'series',
    toPlay: 'To watch',
    playing: 'Watching',
    ended: 'Ended',
    playingIcon: 'play_circle',
    startAction: 'Start watching',
    searchPlaceholder: 'Search series...',
    finishedLabel: 'Series finished',
    playedLabel: 'Watched',
    episodic: true,
  },
};

export const AVAILABLE_UNIVERSES: {
  config: UniverseConfig;
  enabled: boolean;
}[] = [
  { config: UNIVERSES.games, enabled: true },
  { config: UNIVERSES.anime, enabled: true },
  { config: UNIVERSES.series, enabled: true },
];

export function universeFromUrl(url: string): Universe {
  const path = url.split(/[?#]/)[0];
  if (path === '/anime' || path.startsWith('/anime/')) return 'anime';
  if (path === '/series' || path.startsWith('/series/')) return 'series';
  return 'games';
}

@Injectable({ providedIn: 'root' })
export class UniverseService {
  private router = inject(Router);

  readonly universe = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map((event) => universeFromUrl(event.urlAfterRedirects)),
    ),
    { initialValue: universeFromUrl(this.currentUrl()) },
  );

  readonly config = computed(() => UNIVERSES[this.universe()]);

  current(): UniverseConfig {
    return UNIVERSES[universeFromUrl(this.currentUrl())];
  }

  private currentUrl(): string {
    return typeof window === 'undefined'
      ? '/'
      : window.location.pathname + window.location.search;
  }
}
