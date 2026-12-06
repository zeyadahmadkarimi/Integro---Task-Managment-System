import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface QuickNoteItem {
  id: number;
  userId?: number;
  content: string;
  createdAt: number;
}

@Injectable({
  providedIn: 'root'
})
export class NoteService {
  private readonly apiBaseUrl = 'https://integrotaskapi.onrender.com/api/notes';
  private readonly sessionStorageKey = 'integro_active_user';

  constructor(private http: HttpClient) {}

  private resolveUserId(explicitUserId?: number | null): number {
    if (explicitUserId && explicitUserId > 0) {
      return explicitUserId;
    }

    try {
      const raw =
        sessionStorage.getItem(this.sessionStorageKey) ||
        localStorage.getItem(this.sessionStorageKey);
      if (!raw) return 0;
      const parsed = JSON.parse(raw);
      return Number(parsed?.id) || 0;
    } catch {
      return 0;
    }
  }

  getNotes(userId?: number | null): Observable<QuickNoteItem[]> {
    const resolvedUserId = this.resolveUserId(userId);
    const params =
      resolvedUserId > 0
        ? new HttpParams().set('userId', String(resolvedUserId))
        : undefined;

    return this.http.get<QuickNoteItem[]>(this.apiBaseUrl, { params });
  }

  createNote(content: string, userId?: number | null): Observable<QuickNoteItem> {
    const resolvedUserId = this.resolveUserId(userId);
    return this.http.post<QuickNoteItem>(this.apiBaseUrl, {
      userId: resolvedUserId,
      content
    });
  }

  deleteNote(id: number, userId?: number | null): Observable<void> {
    const resolvedUserId = this.resolveUserId(userId);
    const params =
      resolvedUserId > 0
        ? new HttpParams().set('userId', String(resolvedUserId))
        : undefined;

    return this.http.delete<void>(`${this.apiBaseUrl}/${id}`, { params });
  }
}