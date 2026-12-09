export interface Facet {
  name: string;
  count: number;
}

export interface GameFilters {
  genres: Facet[];
  tags: Facet[];
}

export type ExploreSort = 'random' | 'popular' | 'newest';

export interface ExploreQuery {
  name: string;
  genres: string[];
  tags: string[];
  sort: ExploreSort;
  page: number;
  size: number;
  seed: number;
}

export interface GamePage {
  content: unknown[];
  page: number;
  hasNext: boolean;
  total: number;
}
