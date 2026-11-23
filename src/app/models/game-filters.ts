export interface Facet {
  name: string;
  count: number;
}

export interface GameFilters {
  genres: Facet[];
  tags: Facet[];
}

export type ExploreSort = 'rating' | 'newest' | 'oldest' | 'name';

export interface ExploreQuery {
  name: string;
  genres: string[];
  tags: string[];
  sort: ExploreSort;
  page: number;
  size: number;
}

export interface GamePage {
  content: unknown[];
  page: number;
  hasNext: boolean;
  total: number;
}
