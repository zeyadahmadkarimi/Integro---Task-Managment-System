import { ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ApiTaskItem, TaskService } from '../../services/task.service';

type TaskStatus = 'Pending' | 'Working' | 'Completed';

interface TaskItem {
  id: number;
  title: string;
  description: string;
  status: TaskStatus;
  dueDate: string;
  createdAt: number;
}

interface TaskPopupInfo {
  heading: string;
  title: string;
  status: string;
  dueDate: string;
  description: string;
}

@Component({
  selector: 'app-tasks',
  standalone: false,
  templateUrl: './tasks.component.html',
  styleUrls: ['./tasks.component.css']
})
export class TasksComponent implements OnInit, OnDestroy {
  private readonly sessionStorageKey = 'integro_active_user';

  taskTitle = '';
  taskDescription = '';
  taskStatus: TaskStatus = 'Pending';
  taskDueDate = '';
  taskDueDateDisplay = '';
  editingTaskId: number | null = null;

  sortBy: 'newest' | 'dueDate' | 'title' = 'newest';
  searchText = '';
  isSaving = false;
  popupData: TaskPopupInfo | null = null;
  private popupTimerId: ReturnType<typeof setTimeout> | null = null;

  tasks: TaskItem[] = [];

  constructor(
    private route: ActivatedRoute,
    private taskService: TaskService,
    private cdr: ChangeDetectorRef
  ) {}

  get minDueDate(): string {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  openDueDatePicker(picker: HTMLInputElement): void {
    const el = picker as HTMLInputElement & { showPicker?: () => void };
    if (typeof el.showPicker === 'function') {
      el.showPicker();
    } else {
      el.focus();
      el.click();
    }
  }

  onCalendarDatePicked(isoDate: string): void {
    if (!isoDate) {
      this.taskDueDate = '';
      this.taskDueDateDisplay = '';
      return;
    }

    const clampedIso = isoDate < this.minDueDate ? this.minDueDate : isoDate;
    this.taskDueDate = clampedIso;
    this.taskDueDateDisplay = this.formatIsoToDdMmYyyy(clampedIso);
  }

  onDueDateInputChange(rawValue: string): void {
    const digits = (rawValue || '').replace(/\D/g, '').slice(0, 8);
    let formatted = digits;

    if (digits.length > 4) {
      formatted = `${digits.slice(0, 2)}-${digits.slice(2, 4)}-${digits.slice(4)}`;
    } else if (digits.length > 2) {
      formatted = `${digits.slice(0, 2)}-${digits.slice(2)}`;
    }

    this.taskDueDateDisplay = formatted;

    if (digits.length === 8) {
      const dd = Number(digits.slice(0, 2));
      const mm = Number(digits.slice(2, 4));
      const yyyy = Number(digits.slice(4, 8));
      const candidateIso = `${digits.slice(4, 8)}-${digits.slice(2, 4)}-${digits.slice(0, 2)}`;

      if (this.isValidCalendarDate(dd, mm, yyyy) && candidateIso >= this.minDueDate) {
        this.taskDueDate = candidateIso;
      } else {
        this.taskDueDate = '';
      }
    } else {
      this.taskDueDate = '';
    }
  }

  private formatIsoToDdMmYyyy(isoDate: string): string {
    const match = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return '';
    return `${match[3]}-${match[2]}-${match[1]}`;
  }

  private isValidCalendarDate(day: number, month: number, year: number): boolean {
    if (year < 1900 || month < 1 || month > 12 || day < 1 || day > 31) {
      return false;
    }
    const dateObj = new Date(year, month - 1, day);
    return (
      dateObj.getFullYear() === year &&
      dateObj.getMonth() === month - 1 &&
      dateObj.getDate() === day
    );
  }

  ngOnInit(): void {
    this.route.queryParams.subscribe((params) => {
      if (typeof params['q'] === 'string') {
        this.searchText = params['q'];
        this.cdr.detectChanges();
      }
    });
    this.loadTasksFromApi();
  }

  ngOnDestroy(): void {
    this.clearPopupTimer();
  }

  private get currentUserId(): number {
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

  loadTasksFromApi(): void {
    const userId = this.currentUserId;
    if (!userId) {
      this.tasks = [];
      this.cdr.detectChanges();
      return;
    }

    this.taskService.getTasks({ userId }).subscribe({
      next: (items: ApiTaskItem[]) => {
        this.tasks = (items || []).map((item) => ({
          id: item.id,
          title: item.title,
          description: item.description || '',
          status: item.status,
          dueDate: item.dueDate || '',
          createdAt: item.createdAt || 0
        }));
        this.cdr.detectChanges();
      },
      error: () => {
        this.tasks = [];
        this.cdr.detectChanges();
      }
    });
  }

  get workingTasks(): TaskItem[] {
    const query = this.searchText.trim().toLowerCase();

    const list = this.tasks.filter((task) => {
      const matchesSearch =
        !query ||
        task.title.toLowerCase().includes(query) ||
        task.description.toLowerCase().includes(query);
      return task.status === 'Working' && matchesSearch;
    });

    return [...list].sort((a, b) => {
      if (this.sortBy === 'title') {
        return a.title.localeCompare(b.title);
      }
      if (this.sortBy === 'dueDate') {
        return (a.dueDate || '9999-12-31').localeCompare(b.dueDate || '9999-12-31');
      }
      return b.createdAt - a.createdAt;
    });
  }

  saveTask(): void {
    const userId = this.currentUserId;
    if (!userId) {
      this.showPopup(
        'Session Missing',
        'Not signed in',
        this.taskStatus,
        this.taskDueDate,
        'Please sign in again to save tasks.'
      );
      return;
    }

    const title = this.taskTitle.trim();
    if (!title) {
      this.showPopup(
        'Missing Title',
        'Not provided',
        this.taskStatus,
        this.taskDueDate,
        'Enter a task title.'
      );
      return;
    }

    const description = this.taskDescription.trim();
    this.isSaving = true;

    if (this.editingTaskId !== null) {
      const editId = this.editingTaskId;
      this.taskService
        .updateTask(editId, {
          userId,
          title,
          description,
          status: this.taskStatus,
          dueDate: this.taskDueDate
        })
        .subscribe({
          next: (updatedApi: ApiTaskItem) => {
            const updated: TaskItem = {
              id: updatedApi.id,
              title: updatedApi.title,
              description: updatedApi.description || '',
              status: updatedApi.status,
              dueDate: updatedApi.dueDate || '',
              createdAt: updatedApi.createdAt || 0
            };
            this.tasks = this.tasks.map((t) => (t.id === editId ? updated : t));
            this.showPopup(
              'Task Updated',
              updated.title,
              updated.status,
              updated.dueDate,
              updated.description
            );
            this.resetForm();
            this.isSaving = false;
            this.cdr.detectChanges();
          },
          error: () => {
            this.isSaving = false;
            this.showPopup(
              'Update Failed',
              title,
              this.taskStatus,
              this.taskDueDate,
              'Could not update task on server.'
            );
            this.cdr.detectChanges();
          }
        });
      return;
    }

    this.taskService
      .createTask({
        userId,
        title,
        description,
        status: this.taskStatus,
        dueDate: this.taskDueDate
      })
      .subscribe({
        next: (createdApi: ApiTaskItem) => {
          const created: TaskItem = {
            id: createdApi.id,
            title: createdApi.title,
            description: createdApi.description || '',
            status: createdApi.status,
            dueDate: createdApi.dueDate || '',
            createdAt: createdApi.createdAt || 0
          };
          this.tasks = [created, ...this.tasks];
          this.showPopup(
            'Task Added',
            created.title,
            created.status,
            created.dueDate,
            created.description
          );
          this.resetForm();
          this.isSaving = false;
          this.cdr.detectChanges();
        },
        error: () => {
          this.isSaving = false;
          this.showPopup(
            'Save Failed',
            title,
            this.taskStatus,
            this.taskDueDate,
            'Could not save task on server.'
          );
          this.cdr.detectChanges();
        }
      });
  }

  startEdit(task: TaskItem): void {
    this.editingTaskId = task.id;
    this.taskTitle = task.title;
    this.taskDescription = task.description;
    this.taskStatus = task.status;
    this.taskDueDate = task.dueDate;
    this.taskDueDateDisplay = this.formatIsoToDdMmYyyy(task.dueDate);
    this.closePopup();
  }

  cancelEdit(): void {
    this.resetForm();
    this.closePopup();
  }

  quickStatusChange(taskId: number, event: Event): void {
    const userId = this.currentUserId;
    if (!userId) {
      return;
    }

    const nextStatus = (event.target as HTMLSelectElement).value as TaskStatus;

    this.taskService.updateSingleStatus(taskId, nextStatus, userId).subscribe({
      next: (updatedApi: ApiTaskItem) => {
        this.tasks = this.tasks.map((t) =>
          t.id === taskId ? { ...t, status: updatedApi.status } : t
        );
        this.showPopup(
          'Task Updated',
          updatedApi.title,
          updatedApi.status,
          updatedApi.dueDate || '',
          updatedApi.description || ''
        );
        this.cdr.detectChanges();
      }
    });
  }

  deleteTask(taskId: number): void {
    const userId = this.currentUserId;
    if (!userId) {
      return;
    }

    const target = this.tasks.find((t) => t.id === taskId);

    this.taskService.deleteTask(taskId, userId).subscribe({
      next: () => {
        this.tasks = this.tasks.filter((t) => t.id !== taskId);
        if (this.editingTaskId === taskId) {
          this.resetForm();
        }
        if (target) {
          this.showPopup(
            'Task Deleted',
            target.title,
            target.status,
            target.dueDate,
            target.description
          );
        }
        this.cdr.detectChanges();
      }
    });
  }

  closePopup(): void {
    this.clearPopupTimer();
    this.popupData = null;
    this.cdr.detectChanges();
  }

  private showPopup(
    heading: string,
    title: string,
    status: string,
    dueDate: string,
    description: string
  ): void {
    this.clearPopupTimer();
    this.popupData = { heading, title, status, dueDate, description };
    this.popupTimerId = setTimeout(() => {
      this.popupData = null;
      this.popupTimerId = null;
      this.cdr.detectChanges();
    }, 5000);
  }

  private clearPopupTimer(): void {
    if (this.popupTimerId !== null) {
      clearTimeout(this.popupTimerId);
      this.popupTimerId = null;
    }
  }

  private resetForm(): void {
    this.editingTaskId = null;
    this.taskTitle = '';
    this.taskDescription = '';
    this.taskStatus = 'Pending';
    this.taskDueDate = '';
    this.taskDueDateDisplay = '';
  }
}