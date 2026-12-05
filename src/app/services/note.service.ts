import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface QuickNoteItem {
  id: number;
  content: string;
  createdAt: number;
}

@Injectable({
  providedIn: 'root'
})
export class NoteService {
  private readonly apiBaseUrl = 'https://integrotaskapi.onrender.com/api/notes';

  constructor(private http: HttpClient) {}

  getNotes(): Observable<QuickNoteItem[]> {
    return this.http.get<QuickNoteItem[]>(this.apiBaseUrl);
  }

  createNote(content: string): Observable<QuickNoteItem> {
    return this.http.post<QuickNoteItem>(this.apiBaseUrl, { content });
  }

  deleteNote(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiBaseUrl}/${id}`);
  }
}