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
import { Game } from '../../models/game';
import { GameService } from '../../services/gameService';
import { ViewTransitionService } from '../../services/viewTransitionService';
import { ExploreFilters } from '../explore-filters/explore-filters';
import { CardSize } from '../game-card/cardsize';
import { GameCard } from '../game-card/game-card';
import { Searchbar } from '../searchbar/searchbar';

const PAGE_SIZE = 25;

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

  @ViewChild('sentinel') sentinel?: ElementRef<HTMLElement>;

  games = signal<Game[]>([]);
  search = signal<string>('');
  genres = signal<string[]>([]);
  tags = signal<string[]>([]);
  sort = signal<ExploreSort>('rating');
  filters = signal<GameFilters | null>(null);
  page = signal(0);
  hasNext = signal(false);
  total = signal<number | null>(null);
  loading = signal(false);
  idBeingDeleted = signal<number | null>(null);
  cardSize = signal<CardSize>('large');
  isScrolled = signal<boolean>(false);

  exploreMode = computed(
    () =>
      this.genres().length > 0 ||
      this.tags().length > 0 ||
      this.sort() !== 'rating',
  );

  private requestId = 0;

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
    const searchTerm = this.search();
    this.page.set(0);
    this.hasNext.set(false);
    this.loading.set(true);

    if (this.exploreMode()) {
      this.fetchPage(0, id, false);
      return;
    }

    this.total.set(null);
    const request =
      searchTerm.length === 0
        ? this.gameService.get50Games()
        : this.gameService.searchGames(searchTerm);

    request.subscribe({
      next: (data) => {
        if (id !== this.requestId) return;
        const mapped = data.map((gameData) => new Game(gameData));
        if (searchTerm.length === 0) {
          mapped.sort((a, b) => b.rating - a.rating);
        }
        this.games.set(mapped);
        this.hasNext.set(searchTerm.length === 0 && mapped.length > 0);
        this.loading.set(false);
      },
      error: (err) => {
        if (id !== this.requestId) return;
        this.loading.set(false);
        console.error("Error can't load game list", err);
      },
    });
  }

  loadMore() {
    if (!this.hasNext() || this.loading()) return;
    this.loading.set(true);
    if (this.exploreMode()) {
      this.fetchPage(this.page() + 1, this.requestId, true);
    } else {
      this.fetchRandom(this.requestId);
    }
  }

  private fetchRandom(id: number) {
    this.gameService.get50Games().subscribe({
      next: (data) => {
        if (id !== this.requestId) return;
        const known = new Set(this.games().map((game) => game.id));
        const fresh = data
          .map((gameData) => new Game(gameData))
          .filter((game) => !known.has(game.id))
          .sort((a, b) => b.rating - a.rating);
        this.games.set([...this.games(), ...fresh]);
        this.hasNext.set(fresh.length > 0);
        this.loading.set(false);
      },
      error: (err) => {
        if (id !== this.requestId) return;
        this.loading.set(false);
        console.error("Error can't load game list", err);
      },
    });
  }

  private fetchPage(page: number, id: number, append: boolean) {
    this.gameService
      .explore({
        name: this.search(),
        genres: this.genres(),
        tags: this.tags(),
        sort: this.sort(),
        page,
        size: PAGE_SIZE,
      })
      .subscribe({
        next: (result) => {
          if (id !== this.requestId) return;
          const mapped = result.content.map(
            (gameData) => new Game(gameData as Partial<Game>),
          );
          this.games.set(append ? [...this.games(), ...mapped] : mapped);
          this.page.set(result.page);
          this.hasNext.set(result.hasNext);
          this.total.set(result.total);
          this.loading.set(false);
        },
        error: (err) => {
          if (id !== this.requestId) return;
          this.loading.set(false);
          console.error("Error can't load game list", err);
        },
      });
  }

  onSearch(term: string) {
    this.search.set(term.trim());
    this.loadGames();
  }

  onGenresChange(genres: string[]) {
    this.genres.set(genres);
    this.loadGames();
  }

  onTagsChange(tags: string[]) {
    this.tags.set(tags);
    this.loadGames();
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
    this.sort.set('rating');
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
