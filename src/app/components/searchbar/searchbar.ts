import { DecimalPipe } from '@angular/common';
import {
  Component,
  computed,
  ElementRef,
  HostListener,
  inject,
  input,
  OnDestroy,
  output,
  signal,
} from '@angular/core';
import { Facet } from '@app/models/game-filters';
import { GameService } from '@app/services/gameService';
import { UniverseService } from '@app/services/universeService';
import { Subscription } from 'rxjs';

export interface FilterSuggestion {
  kind: 'genre' | 'tag';
  name: string;
  count: number;
}

@Component({
  selector: 'app-searchbar',
  imports: [DecimalPipe],
  templateUrl: './searchbar.html',
  styleUrl: './searchbar.scss',
  standalone: true,
})
export class Searchbar implements OnDestroy {
  private gameService = inject(GameService);
  private host = inject(ElementRef<HTMLElement>);
  public universe = inject(UniverseService);

  genres = input<string[]>([]);
  tags = input<string[]>([]);
  loading = input<boolean>(false);

  searchChange = output<string>();
  genreAdd = output<string>();
  tagAdd = output<string>();

  filterQuery = signal('');
  results = signal<FilterSuggestion[]>([]);
  open = signal(false);
  highlighted = signal(0);
  pending = signal(false);
  busy = computed(() => this.pending() || this.loading());

  suggestions = computed(() =>
    this.results().filter((suggestion) =>
      suggestion.kind === 'genre'
        ? !this.genres().includes(suggestion.name)
        : !this.tags().includes(suggestion.name),
    ),
  );

  private searchTimeout?: ReturnType<typeof setTimeout>;
  private filterTimeout?: ReturnType<typeof setTimeout>;
  private filterRequest?: Subscription;

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent) {
    if (!this.host.nativeElement.contains(event.target as Node)) {
      this.open.set(false);
    }
  }

  onInputChange(event: Event) {
    const value = (event.target as HTMLInputElement).value;
    clearTimeout(this.searchTimeout);
    this.pending.set(true);
    this.searchTimeout = setTimeout(() => this.emitSearch(value), 400);
  }

  onSearchEnter(event: Event) {
    event.preventDefault();
    clearTimeout(this.searchTimeout);
    this.emitSearch((event.target as HTMLInputElement).value);
  }

  private emitSearch(value: string) {
    this.pending.set(false);
    this.searchChange.emit(value);
  }

  onFilterInput(event: Event) {
    const value = (event.target as HTMLInputElement).value;
    this.filterQuery.set(value);
    clearTimeout(this.filterTimeout);
    if (value.trim().length === 0) {
      this.filterRequest?.unsubscribe();
      this.results.set([]);
      this.open.set(false);
      return;
    }
    this.filterTimeout = setTimeout(() => this.fetchSuggestions(value), 200);
  }

  onFilterKeydown(event: KeyboardEvent) {
    const count = this.suggestions().length;
    if (event.key === 'ArrowDown' && count > 0) {
      event.preventDefault();
      this.open.set(true);
      this.highlighted.set((this.highlighted() + 1) % count);
    } else if (event.key === 'ArrowUp' && count > 0) {
      event.preventDefault();
      this.highlighted.set((this.highlighted() - 1 + count) % count);
    } else if (event.key === 'Enter' && this.open() && count > 0) {
      event.preventDefault();
      this.select(this.suggestions()[Math.min(this.highlighted(), count - 1)]);
    } else if (event.key === 'Escape') {
      this.open.set(false);
    }
  }

  onFilterFocus() {
    if (this.suggestions().length > 0) {
      this.open.set(true);
    }
  }

  select(suggestion: FilterSuggestion, input?: HTMLInputElement) {
    if (suggestion.kind === 'genre') {
      this.genreAdd.emit(suggestion.name);
    } else {
      this.tagAdd.emit(suggestion.name);
    }
    this.filterQuery.set('');
    this.results.set([]);
    this.open.set(false);
    input?.focus();
  }

  ngOnDestroy(): void {
    clearTimeout(this.searchTimeout);
    clearTimeout(this.filterTimeout);
    this.filterRequest?.unsubscribe();
  }

  private fetchSuggestions(query: string) {
    this.filterRequest?.unsubscribe();
    this.filterRequest = this.gameService.searchFilters(query).subscribe({
      next: (result) => {
        const toSuggestion =
          (kind: FilterSuggestion['kind']) =>
          (facet: Facet): FilterSuggestion => ({ kind, ...facet });
        this.results.set([
          ...result.genres.map(toSuggestion('genre')),
          ...result.tags.map(toSuggestion('tag')),
        ]);
        this.highlighted.set(0);
        this.open.set(true);
      },
      error: (err) => console.error("Error can't load filter suggestions", err),
    });
  }
}
