import { UniverseService } from '@app/services/universeService';
import { DecimalPipe } from '@angular/common';
import {
  Component,
  computed,
  ElementRef,
  HostListener,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { ExploreSort, GameFilters } from '@app/models/game-filters';

type FilterPanel = 'genres' | 'tags';

@Component({
  selector: 'app-explore-filters',
  standalone: true,
  imports: [DecimalPipe],
  templateUrl: './explore-filters.html',
  styleUrl: './explore-filters.scss',
})
export class ExploreFilters {
  public universe = inject(UniverseService);
  private host = inject(ElementRef<HTMLElement>);

  filters = input<GameFilters | null>(null);
  genres = input<string[]>([]);
  tags = input<string[]>([]);
  sort = input<ExploreSort>('random');
  total = input<number | null>(null);

  genresChange = output<string[]>();
  tagsChange = output<string[]>();
  sortChange = output<ExploreSort>();
  clear = output<void>();

  openPanel = signal<FilterPanel | null>(null);

  readonly sorts: { value: ExploreSort; label: string }[] = [
    { value: 'random', label: 'Random' },
    { value: 'popular', label: 'Popular' },
    { value: 'newest', label: 'Newest' },
  ];

  panelOptions = computed(() => {
    const panel = this.openPanel();
    const filters = this.filters();
    if (!panel || !filters) return [];
    return panel === 'genres' ? filters.genres : filters.tags;
  });

  hasActiveFilters = computed(
    () =>
      this.genres().length > 0 ||
      this.tags().length > 0 ||
      this.sort() !== 'random',
  );

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent) {
    if (!this.host.nativeElement.contains(event.target as Node)) {
      this.openPanel.set(null);
    }
  }

  @HostListener('document:keydown.escape')
  onEscape() {
    this.openPanel.set(null);
  }

  togglePanel(panel: FilterPanel) {
    this.openPanel.set(this.openPanel() === panel ? null : panel);
  }

  isSelected(name: string): boolean {
    return this.openPanel() === 'genres'
      ? this.genres().includes(name)
      : this.tags().includes(name);
  }

  toggleOption(name: string) {
    if (this.openPanel() === 'genres') {
      this.toggleGenre(name);
    } else {
      this.toggleTag(name);
    }
  }

  toggleGenre(name: string) {
    this.genresChange.emit(this.toggle(this.genres(), name));
  }

  toggleTag(name: string) {
    this.tagsChange.emit(this.toggle(this.tags(), name));
  }

  onClear() {
    this.openPanel.set(null);
    this.clear.emit();
  }

  private toggle(values: string[], name: string): string[] {
    return values.includes(name)
      ? values.filter((value) => value !== name)
      : [...values, name];
  }
}
