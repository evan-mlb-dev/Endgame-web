import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Game } from '@app/models/game';
import { ExploreQuery, GameFilters, GamePage } from '@app/models/game-filters';
import { TimeToBeat } from '@app/models/time-to-beat';
import { Observable, of } from 'rxjs';
import { UniverseService } from './universeService';

@Injectable({ providedIn: 'root' })
export class GameService {
  private http = inject(HttpClient);

  private universe = inject(UniverseService);

  private get BASE_URL(): string {
    return this.universe.current().catalogUrl;
  }
  private get API_50_GAMES(): string {
    return `${this.BASE_URL}/50R`;
  }
  private get API_SEARCH_GAME(): string {
    return `${this.BASE_URL}/search`;
  }
  private get API_BY_IDS(): string {
    return `${this.BASE_URL}/by-ids`;
  }

  getAllGames(): Observable<any[]> {
    return this.http.get<any[]>(this.BASE_URL);
  }

  get50Games(): Observable<any[]> {
    return this.http.get<any[]>(this.API_50_GAMES);
  }

  searchGames(name: string): Observable<any[]> {
    const params = new HttpParams().set('name', name);
    return this.http.get<any[]>(this.API_SEARCH_GAME, { params });
  }

  getFilters(): Observable<GameFilters> {
    return this.http.get<GameFilters>(`${this.BASE_URL}/filters`);
  }

  searchFilters(query: string): Observable<GameFilters> {
    const params = new HttpParams().set('q', query);
    return this.http.get<GameFilters>(`${this.BASE_URL}/filters/search`, {
      params,
    });
  }

  explore(query: ExploreQuery): Observable<GamePage> {
    let params = new HttpParams()
      .set('sort', query.sort)
      .set('seed', query.seed)
      .set('page', query.page)
      .set('size', query.size);
    if (query.name) {
      params = params.set('name', query.name);
    }
    query.genres.forEach((genre) => (params = params.append('genres', genre)));
    query.tags.forEach((tag) => (params = params.append('tags', tag)));
    return this.http.get<GamePage>(`${this.BASE_URL}/explore`, { params });
  }

  getTimeToBeat(gameId: number): Observable<TimeToBeat> {
    return this.http.get<TimeToBeat>(`${this.BASE_URL}/${gameId}/time-to-beat`);
  }

  getGamesByIds(gameIds: string[]): Observable<Game[]> {
    if (!gameIds || gameIds.length === 0) {
      return of([]);
    }

    const params = new HttpParams().set('ids', gameIds.join(','));

    return this.http.get<Game[]>(`${this.API_BY_IDS}`, { params });
  }
}
