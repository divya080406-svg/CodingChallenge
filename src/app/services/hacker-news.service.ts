import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, forkJoin, of, BehaviorSubject } from 'rxjs';
import { map, catchError, tap, switchMap } from 'rxjs/operators';
import { Story } from '../models/story.model';

@Injectable({
  providedIn: 'root'
})
export class HackerNewsService {
  private readonly API_BASE_URL = 'https://hacker-news.firebaseio.com/v0';
  private cachedStories = new BehaviorSubject<Story[]>([]);
  private cacheTimestamp = 0;
  private readonly CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

  constructor(private http: HttpClient) {}

  public getNewestStories(): Observable<Story[]> {

    if (this.isCacheValid()) {
      return this.cachedStories.asObservable();
    }

    return this.http.get<number[]>(`${this.API_BASE_URL}/newstories.json`).pipe(
      map(ids => ids.slice(0, 500)),
      switchMap(storyIds => {
        const requests = storyIds.map(id =>
          this.http.get<Story>(`${this.API_BASE_URL}/item/${id}.json`).pipe(
            catchError(() => of(null))
          )
        );
        return forkJoin(requests);
      }),
      //map(stories => stories.filter(story => story !== null && story.type === 'story')),
      map(stories =>
        stories.filter((story): story is Story => story !== null && story.type === 'story')
      ),
      tap(stories => {
        this.cachedStories.next(stories);
        this.cacheTimestamp = Date.now();
      })
    );
  }

  getStoriesBatch(storyIds: number[]): Observable<Story[]> {
    const requests = storyIds.map(id => 
      this.http.get<Story>(`${this.API_BASE_URL}/item/${id}.json`).pipe(
        catchError(() => of(null))
      )
    );

    // return forkJoin(requests).pipe(
    //   map(stories => stories.filter(story => story !== null && story.type === 'story'))
    // );
    return forkJoin(requests).pipe(
      map(stories =>
        stories.filter((story): story is Story => story !== null && story.type === 'story')
      )
    );
  }

  private isCacheValid(): boolean {
    return this.cachedStories.value.length > 0 && 
           (Date.now() - this.cacheTimestamp) < this.CACHE_DURATION;
  }

  clearCache(): void {
    this.cachedStories.next([]);
    this.cacheTimestamp = 0;
  }
}