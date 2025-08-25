import { Component, OnInit, OnDestroy } from '@angular/core';
import { Subject, combineLatest } from 'rxjs';
import { takeUntil, debounceTime, distinctUntilChanged, startWith } from 'rxjs/operators';
import { FormControl } from '@angular/forms';
import { HackerNewsService } from '../services/hacker-news.service';
import { SearchService } from '../services/search.service';
import { Story } from '../models/story.model';

@Component({
  selector: 'app-story-list',
  templateUrl: './story-list.component.html',
  styleUrls: ['./story-list.component.css']
})
export class StoryListComponent implements OnInit, OnDestroy {
  stories: Story[] = [];
  filteredStories: Story[] = [];
  paginatedStories: Story[] = [];
  loading = false;
  error = '';
  
  searchControl = new FormControl('');
  currentPage = 1;
  pageSize = 20;
  totalPages = 0;
  totalStories = 0;

  private destroy$ = new Subject<void>();

  constructor(
    private hackerNewsService: HackerNewsService,
    private searchService: SearchService
  ) {}

  ngOnInit(): void {
    this.loadStories();
    this.setupSearch();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

private loadStories(): void {
  this.loading = true;
  this.error = '';

  this.hackerNewsService.getNewestStories()
    .pipe(takeUntil(this.destroy$))
    .subscribe({
      next: (stories: Story[]) => {
        this.stories = stories;
        this.applyFiltersAndPagination();
        this.loading = false;
      },
      error: (err: unknown) => {
        this.error = 'Failed to load stories. Please try again.';
        this.loading = false;
        console.error('Error loading stories:', err);
      }
    });
}


  private setupSearch(): void {
    const searchTerm$ = this.searchControl.valueChanges.pipe(
      startWith(''),
      debounceTime(300),
      distinctUntilChanged()
    );

    combineLatest([searchTerm$])
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        this.currentPage = 1; // Reset to first page on search
        this.applyFiltersAndPagination();
      });
  }

  private applyFiltersAndPagination(): void {
    const searchTerm = this.searchControl.value || '';
    this.filteredStories = this.searchService.searchStories(this.stories, searchTerm);
    this.totalStories = this.filteredStories.length;
    this.totalPages = this.searchService.getTotalPages(this.totalStories, this.pageSize);
    this.paginatedStories = this.searchService.paginateStories(
      this.filteredStories, 
      this.currentPage, 
      this.pageSize
    );
  }

  onPageChange(page: number): void {
    if (page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
      this.applyFiltersAndPagination();
    }
  }

  onPageSizeChange(pageSize: number): void {
    this.pageSize = pageSize;
    this.currentPage = 1;
    this.applyFiltersAndPagination();
  }

  refreshStories(): void {
    this.hackerNewsService.clearCache();
    this.loadStories();
  }

  getStoryLink(story: Story): string {
    return story.url || `https://news.ycombinator.com/item?id=${story.id}`;
  }

  hasExternalLink(story: Story): boolean {
    return !!story.url;
  }

  formatDate(timestamp: number): string {
    return new Date(timestamp * 1000).toLocaleDateString();
  }

  getPageNumbers(): number[] {
    const pages: number[] = [];
    const maxPagesToShow = 5;
    let startPage = Math.max(1, this.currentPage - Math.floor(maxPagesToShow / 2));
    let endPage = Math.min(this.totalPages, startPage + maxPagesToShow - 1);
    
    if (endPage - startPage + 1 < maxPagesToShow) {
      startPage = Math.max(1, endPage - maxPagesToShow + 1);
    }
    
    for (let i = startPage; i <= endPage; i++) {
      pages.push(i);
    }
    
    return pages;
  }

  trackByStoryId(index: number, story: Story): number {
  return story.id;
}



}