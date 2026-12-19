
import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

export type ApiTaskStatus = 'Pending' | 'Working' | 'Completed';

export interface ApiTaskItem {
  id: number;
  userId?: number;
  title: string;
  description: string;
  assignedDate: string;
  dueDate: string;
  status: ApiTaskStatus;
  createdAt: number;
  completedDate: string;
  isDeleted?: boolean;
  deletedAt?: number | null;
}

export interface CreateApiTaskPayload {
  userId?: number;
  title: string;
  description?: string;
  assignedDate?: string;
  dueDate?: string;
  status?: ApiTaskStatus;
}

export interface UpdateApiTaskPayload {
  userId?: number;
  title: string;
  description?: string;
  assignedDate?: string;
  dueDate?: string;
  status: ApiTaskStatus;
}

export interface TaskQueryFilter {
  userId?: number;
  fromDate?: string;
  toDate?: string;
  status?: string;
  search?: string;
  sortBy?: string;
}

export interface ApiUserProfile {
  id?: number;
  email?: string;
  mobile?: string;
  country?: string;
  dob?: string;
  dobDay?: string;
  dobMonth?: string;
  dobYear?: string;
  firstName?: string;
  middleName?: string;
  lastName?: string;
  bio?: string;
  receiveOffers?: boolean;
  memberSince?: string;
  createdAt?: number;
  notifyTaskReminders?: boolean;
  notifySecurityAlerts?: boolean;
  notifyProductUpdates?: boolean;
  lastLoginIp?: string;
  lastLoginLocation?: string;
  lastLoginTime?: string;
}

export interface UpdateUserProfilePayload {
  id?: number | null;
  email: string;
  firstName: string;
  middleName: string;
  lastName: string;
  country: string;
  dob: string;
  dobDay: string;
  dobMonth: string;
  dobYear: string;
  bio: string;
  receiveOffers: boolean;
}

export interface ChangeUserPasswordPayload {
  id?: number | null;
  email: string;
  currentPassword: string;
  newPassword: string;
}

@Injectable({
  providedIn: 'root'
})
export class TaskService {
  private readonly apiBaseUrl = 'https://integrotaskapi.onrender.com/api/tasks';
  private readonly authApiUrl = 'https://integrotaskapi.onrender.com/api/auth';
  private readonly sessionStorageKey = 'integro_active_user';

  constructor(private http: HttpClient) {}

  // Resolve logged-in user ID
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

  // GET: All active tasks
  getTasks(filter?: TaskQueryFilter | number): Observable<ApiTaskItem[]> {
    const resolvedFilter: TaskQueryFilter =
      typeof filter === 'number' ? { userId: filter } : { ...(filter || {}) };

    const userId = this.resolveUserId(resolvedFilter.userId);

    let params = new HttpParams();

    if (userId > 0) params = params.set('userId', String(userId));
    if (resolvedFilter.fromDate) params = params.set('fromDate', resolvedFilter.fromDate);
    if (resolvedFilter.toDate) params = params.set('toDate', resolvedFilter.toDate);

    if (resolvedFilter.status && resolvedFilter.status !== 'all') {
      params = params.set('status', resolvedFilter.status);
    }

    if (resolvedFilter.search?.trim()) {
      params = params.set('search', resolvedFilter.search.trim());
    }

    if (resolvedFilter.sortBy) {
      params = params.set('sortBy', resolvedFilter.sortBy);
    }

    return this.http.get<ApiTaskItem[]>(this.apiBaseUrl, { params });
  }

  // GET: Completed tasks
  getCompletedTasks(
    search?: string,
    sortBy = 'recent',
    userId?: number | null
  ): Observable<ApiTaskItem[]> {
    const resolvedUserId = this.resolveUserId(userId);

    let params = new HttpParams().set('sortBy', sortBy);

    if (resolvedUserId > 0) {
      params = params.set('userId', String(resolvedUserId));
    }

    if (search?.trim()) {
      params = params.set('search', search.trim());
    }

    return this.http.get<ApiTaskItem[]>(`${this.apiBaseUrl}/completed`, { params });
  }

  // GET: Trash tasks
  getTrashTasks(
    search?: string,
    sortBy = 'recent',
    userId?: number | null
  ): Observable<ApiTaskItem[]> {
    const resolvedUserId = this.resolveUserId(userId);

    let params = new HttpParams().set('sortBy', sortBy);

    if (resolvedUserId > 0) {
      params = params.set('userId', String(resolvedUserId));
    }

    if (search?.trim()) {
      params = params.set('search', search.trim());
    }

    return this.http.get<ApiTaskItem[]>(`${this.apiBaseUrl}/trash`, { params });
  }

  // POST: Create task
  createTask(payload: CreateApiTaskPayload): Observable<ApiTaskItem> {
    const userId = this.resolveUserId(payload.userId);

    return this.http.post<ApiTaskItem>(this.apiBaseUrl, {
      ...payload,
      userId
    });
  }

  // PUT: Update task
  updateTask(id: number, payload: UpdateApiTaskPayload): Observable<ApiTaskItem> {
    const userId = this.resolveUserId(payload.userId);

    return this.http.put<ApiTaskItem>(`${this.apiBaseUrl}/${id}`, {
      ...payload,
      userId
    });
  }

  // PATCH: Update single task status
  updateSingleStatus(
    id: number,
    status: ApiTaskStatus,
    userId?: number | null
  ): Observable<ApiTaskItem> {
    const resolvedUserId = this.resolveUserId(userId);

    return this.http.patch<ApiTaskItem>(`${this.apiBaseUrl}/${id}/status`, {
      userId: resolvedUserId,
      status
    });
  }

  // PATCH: Bulk update task status
  bulkUpdateStatus(
    taskIds: number[],
    status: ApiTaskStatus,
    userId?: number | null
  ): Observable<void> {
    const resolvedUserId = this.resolveUserId(userId);

    return this.http.patch<void>(`${this.apiBaseUrl}/bulk-status`, {
      userId: resolvedUserId,
      taskIds,
      status
    });
  }

  // POST: Bulk move tasks to Trash
  bulkDeleteTasks(taskIds: number[], userId?: number | null): Observable<void> {
    const resolvedUserId = this.resolveUserId(userId);

    return this.http.post<void>(`${this.apiBaseUrl}/bulk-delete`, {
      userId: resolvedUserId,
      taskIds
    });
  }

  // DELETE: Move single task to Trash
  deleteTask(id: number, userId?: number | null): Observable<void> {
    const resolvedUserId = this.resolveUserId(userId);

    const params =
      resolvedUserId > 0
        ? new HttpParams().set('userId', String(resolvedUserId))
        : undefined;

    return this.http.delete<void>(`${this.apiBaseUrl}/${id}`, { params });
  }

  // PATCH: Restore task from Trash
  restoreTask(id: number, userId?: number | null): Observable<void> {
    const resolvedUserId = this.resolveUserId(userId);

    const params = new HttpParams().set('userId', String(resolvedUserId));

    return this.http.patch<void>(
      `${this.apiBaseUrl}/${id}/restore`,
      {},
      { params }
    );
  }

  // DELETE: Permanently delete one trashed task
  permanentlyDeleteTask(id: number, userId?: number | null): Observable<void> {
    const resolvedUserId = this.resolveUserId(userId);

    const params = new HttpParams().set('userId', String(resolvedUserId));

    return this.http.delete<void>(
      `${this.apiBaseUrl}/${id}/permanent`,
      { params }
    );
  }

  // DELETE: Empty entire Trash
  emptyTrash(userId?: number | null): Observable<void> {
    const resolvedUserId = this.resolveUserId(userId);

    const params = new HttpParams().set('userId', String(resolvedUserId));

    return this.http.delete<void>(
      `${this.apiBaseUrl}/trash/empty`,
      { params }
    );
  }

  // GET: User profile
  getUserProfile(userId?: number | null, email?: string): Observable<ApiUserProfile> {
    let params = new HttpParams();

    if (userId) params = params.set('id', String(userId));
    if (email?.trim()) params = params.set('email', email.trim());

    return this.http.get<ApiUserProfile>(`${this.authApiUrl}/profile`, { params });
  }

  // PUT: Update user profile
  updateUserProfile(payload: UpdateUserProfilePayload): Observable<ApiUserProfile> {
    return this.http.put<ApiUserProfile>(`${this.authApiUrl}/profile`, payload);
  }

  // PUT: Change password
  changePassword(payload: ChangeUserPasswordPayload): Observable<{ message: string }> {
    return this.http.put<{ message: string }>(
      `${this.authApiUrl}/change-password`,
      payload
    );
  }
}
