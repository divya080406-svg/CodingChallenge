import { Injectable } from '@angular/core';
import { Story } from '../models/story.model';

@Injectable({
  providedIn: 'root'
})
export class SearchService {
  
  searchStories(stories: Story[], searchTerm: string): Story[] {
    if (!searchTerm || searchTerm.trim() === '') {
      return stories;
    }

    const term = searchTerm.toLowerCase().trim();
    return stories.filter(story => 
      story.title.toLowerCase().includes(term) ||
      story.by.toLowerCase().includes(term)
    );
  }

  paginateStories(stories: Story[], page: number, pageSize: number): Story[] {
    const startIndex = (page - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    return stories.slice(startIndex, endIndex);
  }

  getTotalPages(totalItems: number, pageSize: number): number {
    return Math.ceil(totalItems / pageSize);
  }
}