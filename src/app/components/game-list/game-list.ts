import { CommonModule } from '@angular/common';
import {
  AfterViewInit,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  HostListener,
  inject,
  OnInit,
  signal,
  ViewChild,
} from '@angular/core';
import { ExploreSort, GameFilters } from '@app/models/game-filters';
import { toSignal } from '@angular/core/rxjs-interop';
import { map, Observable, shareReplay } from 'rxjs';
import { Game } from '../../models/game';
import { GameService } from '../../services/gameService';
import { UniverseService } from '../../services/universeService';
import { UserGameService } from '../../services/userGameService';
import { ViewTransitionService } from '../../services/viewTransitionService';
import { ExploreFilters } from '../explore-filters/explore-filters';
import { CardSize } from '../game-card/cardsize';
import { GameCard } from '../game-card/game-card';
import { Searchbar } from '../searchbar/searchbar';

const PAGE_SIZE = 25;

interface PageResult {
  games: Game[];
  page: number;
  hasNext: boolean;
  total: number | null;
}

@Component({
  selector: 'app-game-list',
  standalone: true,
  imports: [CommonModule, GameCard, Searchbar, ExploreFilters],
  templateUrl: './game-list.html',
  styleUrl: './game-list.scss',
})
export class GameList implements OnInit, AfterViewInit {
  private gameService = inject(GameService);
  private viewTransition = inject(ViewTransitionService);
  private destroyRef = inject(DestroyRef);
  private userGameService = inject(UserGameService);
  public universe = inject(UniverseService);

  @ViewChild('sentinel') sentinel?: ElementRef<HTMLElement>;

  games = signal<Game[]>([]);
  search = signal<string>('');
  genres = signal<string[]>([]);
  tags = signal<string[]>([]);
  sort = signal<ExploreSort>('random');
  private seed = 0;
  filters = signal<GameFilters | null>(null);
  page = signal(0);
  hasNext = signal(false);
  total = signal<number | null>(null);
  loading = signal(false);
  refreshing = signal(false);
  idBeingDeleted = signal<number | null>(null);
  cardSize = signal<CardSize>('large');
  isScrolled = signal<boolean>(false);

  private userLists = toSignal(this.userGameService.userGames$, {
    initialValue: {},
  });

  private listedIds = computed(
    () =>
      new Set(
        Object.values(this.userLists())
          .flat()
          .map((userGame) => userGame?.gameId)
          .filter((id): id is number => id != null),
      ),
  );

  visibleGames = computed(() => {
    if (this.search().length > 0) return this.games();
    const listed = this.listedIds();
    return this.games().filter((game) => !listed.has(game.id));
  });

  exploreMode = computed(
    () =>
      this.genres().length > 0 ||
      this.tags().length > 0 ||
      this.sort() !== 'random',
  );

  private requestId = 0;
  private emptyPages = 0;
  private prefetch: {
    id: number;
    page: number;
    result$: Observable<PageResult>;
  } | null = null;

  @HostListener('window:scroll', [])
  onWindowScroll(): void {
    this.isScrolled.set(window.scrollY > 10);
  }

  ngOnInit(): void {
    this.gameService.getFilters().subscribe({
      next: (filters) => this.filters.set(filters),
      error: (err) => console.error("Error can't load filters", err),
    });
    this.loadGames();
  }

  ngAfterViewInit(): void {
    if (!this.sentinel) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          this.loadMore();
        }
      },
      { rootMargin: '600px' },
    );
    observer.observe(this.sentinel.nativeElement);
    this.destroyRef.onDestroy(() => observer.disconnect());
  }

  loadGames() {
    const id = ++this.requestId;
    this.seed = Math.floor(Math.random() * 1_000_000_000);
    const searchTerm = this.search();
    this.prefetch = null;
    this.emptyPages = 0;
    this.page.set(0);
    this.hasNext.set(false);
    this.loading.set(true);
    this.refreshing.set(true);

    const request: Observable<PageResult> =
      this.exploreMode() || searchTerm.length === 0
        ? this.requestPage(0)
        : this.gameService.searchGames(searchTerm).pipe(
            map((data) => ({
              games: data.map((gameData) => new Game(gameData)),
              page: 0,
              hasNext: false,
              total: null,
            })),
          );

    this.applyPage(request, id, false);
  }

  loadMore() {
    if (!this.hasNext() || this.loading()) return;
    this.loading.set(true);
    const nextPage = this.page() + 1;
    const prefetched =
      this.prefetch?.id === this.requestId && this.prefetch.page === nextPage
        ? this.prefetch.result$
        : null;
    this.prefetch = null;
    this.applyPage(
      prefetched ?? this.requestPage(nextPage),
      this.requestId,
      true,
    );
  }

  private requestPage(page: number): Observable<PageResult> {
    if (!this.exploreMode()) {
      return this.gameService.get50Games().pipe(
        map((data) => ({
          games: data
            .map((gameData) => new Game(gameData))
            .sort((a, b) => b.rating - a.rating),
          page,
          hasNext: data.length > 0,
          total: null,
        })),
      );
    }
    return this.gameService
      .explore({
        name: this.search(),
        genres: this.genres(),
        tags: this.tags(),
        sort: this.sort(),
        seed: this.seed,
        page,
        size: PAGE_SIZE,
      })
      .pipe(
        map((result) => ({
          games: result.content.map(
            (gameData) => new Game(gameData as Partial<Game>),
          ),
          page: result.page,
          hasNext: result.hasNext,
          total: result.total,
        })),
      );
  }

  private applyPage(
    request: Observable<PageResult>,
    id: number,
    append: boolean,
  ) {
    request.subscribe({
      next: (result) => {
        if (id !== this.requestId) return;
        this.refreshing.set(false);
        const known = new Set(
          append ? this.games().map((game) => game.id) : [],
        );
        const fresh = result.games.filter((game) => !known.has(game.id));
        this.games.set(append ? [...this.games(), ...fresh] : fresh);
        this.page.set(result.page);
        this.emptyPages = fresh.length > 0 ? 0 : this.emptyPages + 1;
        this.hasNext.set(
          result.hasNext &&
            (fresh.length > 0 || (!this.exploreMode() && this.emptyPages < 3)),
        );
        this.total.set(result.total);
        this.loading.set(false);
        if (this.hasNext()) {
          this.startPrefetch(id, result.page + 1);
          requestAnimationFrame(() => this.loadMoreIfSentinelVisible());
        }
      },
      error: (err) => {
        if (id !== this.requestId) return;
        this.loading.set(false);
        this.refreshing.set(false);
        console.error("Error can't load game list", err);
      },
    });
  }

  private loadMoreIfSentinelVisible() {
    const sentinel = this.sentinel?.nativeElement;
    if (!sentinel) return;
    if (sentinel.getBoundingClientRect().top < window.innerHeight + 600) {
      this.loadMore();
    }
  }

  private startPrefetch(id: number, page: number) {
    const result$ = this.requestPage(page).pipe(shareReplay(1));
    result$.subscribe({ error: () => (this.prefetch = null) });
    this.prefetch = { id, page, result$ };
    result$.subscribe((result) => {
      for (const game of result.games.slice(0, 10)) {
        if (game.backgroundImage) {
          new Image().src = game.backgroundImage;
        }
      }
    });
  }

  onSearch(term: string) {
    this.search.set(term.trim());
    this.loadGames();
  }

  onGenresChange(genres: string[]) {
    this.defaultToPopular(genres.length > 0);
    this.genres.set(genres);
    this.loadGames();
  }

  onTagsChange(tags: string[]) {
    this.defaultToPopular(tags.length > 0);
    this.tags.set(tags);
    this.loadGames();
  }

  private defaultToPopular(filtering: boolean) {
    const hadFilters = this.genres().length > 0 || this.tags().length > 0;
    if (filtering && !hadFilters && this.sort() === 'random') {
      this.sort.set('popular');
    }
  }

  addGenre(genre: string) {
    if (!this.genres().includes(genre)) {
      this.onGenresChange([...this.genres(), genre]);
    }
  }

  addTag(tag: string) {
    if (!this.tags().includes(tag)) {
      this.onTagsChange([...this.tags(), tag]);
    }
  }

  onSortChange(sort: ExploreSort) {
    this.sort.set(sort);
    this.loadGames();
  }

  clearFilters() {
    this.genres.set([]);
    this.tags.set([]);
    this.sort.set('random');
    this.loadGames();
  }

  deleteGame(gameId: number) {
    this.idBeingDeleted.set(gameId);

    const performDelete = () => {
      this.games.update((currentGames) =>
        currentGames.filter((game) => game.id !== gameId),
      );
      this.idBeingDeleted.set(null);
    };

    this.viewTransition.run(performDelete);
  }
}
