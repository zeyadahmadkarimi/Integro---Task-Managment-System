import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

export type ApiTaskStatus = 'Pending' | 'Working' | 'Completed';

export interface ApiTaskItem {
  id: number;
  title: string;
  description: string;
  assignedDate: string;
  dueDate: string;
  status: ApiTaskStatus;
  createdAt: number;
  completedDate: string;
}

export interface CreateApiTaskPayload {
  title: string;
  description?: string;
  assignedDate?: string;
  dueDate?: string;
  status?: ApiTaskStatus;
}

export interface UpdateApiTaskPayload {
  title: string;
  description?: string;
  assignedDate?: string;
  dueDate?: string;
  status: ApiTaskStatus;
}

export interface TaskQueryFilter {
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

  constructor(private http: HttpClient) {}

  getTasks(filter?: TaskQueryFilter): Observable<ApiTaskItem[]> {
    let params = new HttpParams();
    if (filter?.fromDate) params = params.set('fromDate', filter.fromDate);
    if (filter?.toDate) params = params.set('toDate', filter.toDate);
    if (filter?.status && filter.status !== 'all') params = params.set('status', filter.status);
    if (filter?.search?.trim()) params = params.set('search', filter.search.trim());
    if (filter?.sortBy) params = params.set('sortBy', filter.sortBy);

    return this.http.get<ApiTaskItem[]>(this.apiBaseUrl, { params });
  }

  getCompletedTasks(search?: string, sortBy = 'recent'): Observable<ApiTaskItem[]> {
    let params = new HttpParams().set('sortBy', sortBy);
    if (search?.trim()) {
      params = params.set('search', search.trim());
    }
    return this.http.get<ApiTaskItem[]>(`${this.apiBaseUrl}/completed`, { params });
  }

  createTask(payload: CreateApiTaskPayload): Observable<ApiTaskItem> {
    return this.http.post<ApiTaskItem>(this.apiBaseUrl, payload);
  }

  updateTask(id: number, payload: UpdateApiTaskPayload): Observable<ApiTaskItem> {
    return this.http.put<ApiTaskItem>(`${this.apiBaseUrl}/${id}`, payload);
  }

  updateSingleStatus(id: number, status: ApiTaskStatus): Observable<ApiTaskItem> {
    return this.http.patch<ApiTaskItem>(`${this.apiBaseUrl}/${id}/status`, { status });
  }

  bulkUpdateStatus(taskIds: number[], status: ApiTaskStatus): Observable<void> {
    return this.http.patch<void>(`${this.apiBaseUrl}/bulk-status`, { taskIds, status });
  }

  bulkDeleteTasks(taskIds: number[]): Observable<void> {
    return this.http.post<void>(`${this.apiBaseUrl}/bulk-delete`, { taskIds });
  }

  deleteTask(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiBaseUrl}/${id}`);
  }

  getUserProfile(userId?: number | null, email?: string): Observable<ApiUserProfile> {
    let params = new HttpParams();
    if (userId) params = params.set('id', String(userId));
    if (email?.trim()) params = params.set('email', email.trim());
    return this.http.get<ApiUserProfile>(`${this.authApiUrl}/profile`, { params });
  }

  updateUserProfile(payload: UpdateUserProfilePayload): Observable<ApiUserProfile> {
    return this.http.put<ApiUserProfile>(`${this.authApiUrl}/profile`, payload);
  }

  changePassword(payload: ChangeUserPasswordPayload): Observable<{ message: string }> {
    return this.http.put<{ message: string }>(`${this.authApiUrl}/change-password`, payload);
  }
}