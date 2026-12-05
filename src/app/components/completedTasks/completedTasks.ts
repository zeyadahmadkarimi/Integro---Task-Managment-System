import { Component, OnDestroy, OnInit } from '@angular/core';

/* ==========================================================================
   1. Types & Interfaces
   ========================================================================== */
type SortOption = 'recent' | 'oldest' | 'title';

export interface DbCompletedTask {
  taskId: number;
  taskTitle: string;
  taskDescription?: string;
  completedDate?: string;
  completedAt?: number;
}

interface CompletedTaskItem {
  taskId: number;
  taskTitle: string;
  taskDescription: string;
  completedDate: string;
  completedAt: number;
}

interface CompletedPopupInfo {
  heading: string;
  taskTitle: string;
  completedDate: string;
  taskDescription: string;
}

/* ==========================================================================
   2. Component Definition
   ========================================================================== */
@Component({
  selector: 'app-completed-tasks',
  standalone: false,
  templateUrl: './completedTasks.html',
  styleUrls: ['./completedTasks.css']
})
export class CompletedTasksComponent implements OnInit, OnDestroy {
  /* ------------------------------------------------------------------------
     2.1 Filter, Sort, Selection, DB & Popup State
     ------------------------------------------------------------------------ */
  readonly maxTitleChars = 55;
  readonly maxDescriptionChars = 90;

  sortBy: SortOption = 'recent';
  searchText = '';
  selectedTaskIds: number[] = [];
  isLoading = false;
  errorMessage = '';
  completedTasks: CompletedTaskItem[] = [];

  popupData: CompletedPopupInfo | null = null;
  private popupTimerId: ReturnType<typeof setTimeout> | null = null;

  todayDdMmYyyy = this.toDdMmYyyy(new Date());

  ngOnInit(): void {
    this.fetchCompletedTasks();
  }

  ngOnDestroy(): void {
    this.clearPopupTimer();
  }

  /* ------------------------------------------------------------------------
     2.2 DB Fetch & Feed Methods (Connect your HTTP / DB service here later)
     ------------------------------------------------------------------------ */
  fetchCompletedTasks(): void {
    this.isLoading = true;
    this.errorMessage = '';

    // TODO: Replace with actual backend/DB service call, e.g.:
    // this.taskService.getCompletedTasks().subscribe({
    //   next: (tasks) => this.loadCompletedTasksFromDb(tasks),
    //   error: () => {
    //     this.errorMessage = 'Failed to load completed tasks from database.';
    //     this.isLoading = false;
    //   }
    // });

    this.loadCompletedTasksFromDb([]);
  }

  loadCompletedTasksFromDb(dbTasks: DbCompletedTask[]): void {
    this.completedTasks = (dbTasks || []).map((task, index) => ({
      taskId: task.taskId,
      taskTitle: task.taskTitle,
      taskDescription: task.taskDescription ?? '',
      completedDate: task.completedDate ?? '',
      completedAt: task.completedAt ?? index + 1
    }));
    this.selectedTaskIds = [];
    this.isLoading = false;
  }

  /* ------------------------------------------------------------------------
     2.3 Computed Getters (Filtered List & Selection State)
     ------------------------------------------------------------------------ */
  get filteredCompletedTasks(): CompletedTaskItem[] {
    const query = this.searchText.trim().toLowerCase();

    const list = this.completedTasks
      .map((task) => ({
        ...task,
        taskTitle: this.limitCharsWithSpace(task.taskTitle, this.maxTitleChars),
        taskDescription: this.limitCharsWithSpace(task.taskDescription, this.maxDescriptionChars)
      }))
      .filter((task) => {
        return (
          !query ||
          task.taskTitle.toLowerCase().includes(query) ||
          task.taskDescription.toLowerCase().includes(query)
        );
      });

    return [...list].sort((firstTask, secondTask) => {
      if (this.sortBy === 'title') {
        return firstTask.taskTitle.localeCompare(secondTask.taskTitle);
      }
      if (this.sortBy === 'oldest') {
        return firstTask.completedAt - secondTask.completedAt;
      }
      return secondTask.completedAt - firstTask.completedAt;
    });
  }

  get allVisibleSelected(): boolean {
    const visible = this.filteredCompletedTasks;
    return (
      visible.length > 0 &&
      visible.every((task) => this.selectedTaskIds.includes(task.taskId))
    );
  }

  /* ------------------------------------------------------------------------
     2.4 Toolbar & Selection Handlers
     ------------------------------------------------------------------------ */
  onSortChange(event: Event): void {
    (event.target as HTMLSelectElement).blur();
  }

  onInputBlur(event: Event): void {
    (event.target as HTMLElement).blur();
  }

  isSelected(taskId: number): boolean {
    return this.selectedTaskIds.includes(taskId);
  }

  toggleRowSelection(taskId: number): void {
    if (this.selectedTaskIds.includes(taskId)) {
      this.selectedTaskIds = this.selectedTaskIds.filter((id) => id !== taskId);
    } else {
      this.selectedTaskIds = [...this.selectedTaskIds, taskId];
    }
  }

  toggleSelectAll(event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    const visibleIds = this.filteredCompletedTasks.map((task) => task.taskId);
    if (checked) {
      const merged = new Set([...this.selectedTaskIds, ...visibleIds]);
      this.selectedTaskIds = Array.from(merged);
    } else {
      this.selectedTaskIds = this.selectedTaskIds.filter((id) => !visibleIds.includes(id));
    }
  }

  /* ------------------------------------------------------------------------
     2.5 Delete Actions, Popup & Formatting Helpers
     ------------------------------------------------------------------------ */
  deleteSelected(): void {
    const count = this.selectedTaskIds.length;
    if (count === 0) {
      return;
    }

    // TODO: Sync deleted completed task IDs with DB/API before updating local list
    this.completedTasks = this.completedTasks.filter(
      (task) => !this.selectedTaskIds.includes(task.taskId)
    );
    this.selectedTaskIds = [];
    this.showPopup(
      'Selected Tasks Deleted',
      `${count} task(s)`,
      this.todayDdMmYyyy,
      'Selected items removed from completed list.'
    );
  }

  formatDdMmYyyy(value: string): string {
    const trimmed = (value || '').trim();
    const ddmmyyyy = /^(\d{2})-(\d{2})-(\d{4})$/;
    if (ddmmyyyy.test(trimmed)) {
      return trimmed;
    }

    const yyyymmdd = /^(\d{4})-(\d{2})-(\d{2})$/;
    const match = trimmed.match(yyyymmdd);
    if (match) {
      return `${match[3]}-${match[2]}-${match[1]}`;
    }

    return trimmed || '-';
  }

  closePopup(): void {
    this.clearPopupTimer();
    this.popupData = null;
  }

  private toDdMmYyyy(date: Date): string {
    const dd = String(date.getDate()).padStart(2, '0');
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const yyyy = String(date.getFullYear());
    return `${dd}-${mm}-${yyyy}`;
  }

  private limitCharsWithSpace(text: string, maxChars: number): string {
    return text.slice(0, maxChars).trimEnd();
  }

  private showPopup(
    heading: string,
    taskTitle: string,
    completedDate: string,
    taskDescription: string
  ): void {
    this.clearPopupTimer();
    this.popupData = { heading, taskTitle, completedDate, taskDescription };
    this.popupTimerId = setTimeout(() => {
      this.popupData = null;
      this.popupTimerId = null;
    }, 5000);
  }

  private clearPopupTimer(): void {
    if (this.popupTimerId !== null) {
      clearTimeout(this.popupTimerId);
      this.popupTimerId = null;
    }
  }
}