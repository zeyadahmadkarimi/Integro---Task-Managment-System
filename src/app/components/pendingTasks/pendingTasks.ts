import { Component, OnInit } from '@angular/core';

/* ==========================================================================
   1. Types & Interfaces
   ========================================================================== */
type SortOption = 'taskTitle' | 'dueDate';

export interface DbPendingTask {
  taskId: number;
  taskTitle: string;
  taskDescription?: string;
  dueDate?: string;
}

interface PendingTaskItem {
  taskId: number;
  taskTitle: string;
  taskDescription: string;
  dueDate: string;
  isSelected: boolean;
}

/* ==========================================================================
   2. Component Definition
   ========================================================================== */
@Component({
  selector: 'app-pending-tasks',
  standalone: false,
  templateUrl: './pendingTasks.html',
  styleUrls: ['./pendingTasks.css']
})
export class PendingTasksComponent implements OnInit {
  /* ------------------------------------------------------------------------
     2.1 Filter, Sort, DB Loading & Task List State
     ------------------------------------------------------------------------ */
  sortBy: SortOption = 'taskTitle';
  searchQuery = '';
  isLoading = false;
  errorMessage = '';
  pendingTasks: PendingTaskItem[] = [];

  ngOnInit(): void {
    this.fetchPendingTasks();
  }

  /* ------------------------------------------------------------------------
     2.2 DB Fetch & Feed Methods (Connect your HTTP / DB service here later)
     ------------------------------------------------------------------------ */
  fetchPendingTasks(): void {
    this.isLoading = true;
    this.errorMessage = '';

    // TODO: Replace with actual backend/DB service call, e.g.:
    // this.taskService.getPendingTasks().subscribe({
    //   next: (tasks) => this.loadPendingTasksFromDb(tasks),
    //   error: () => {
    //     this.errorMessage = 'Failed to load pending tasks from database.';
    //     this.isLoading = false;
    //   }
    // });

    this.loadPendingTasksFromDb([]);
  }

  loadPendingTasksFromDb(dbTasks: DbPendingTask[]): void {
    this.pendingTasks = (dbTasks || []).map((task) => ({
      taskId: task.taskId,
      taskTitle: task.taskTitle,
      taskDescription: task.taskDescription ?? '',
      dueDate: task.dueDate ?? '',
      isSelected: false
    }));
    this.isLoading = false;
  }

  /* ------------------------------------------------------------------------
     2.3 Computed Getters (Filtered List & Selection State)
     ------------------------------------------------------------------------ */
  get visiblePendingTasks(): PendingTaskItem[] {
    const normalizedQuery = this.searchQuery.trim().toLowerCase();

    const filteredTasks = this.pendingTasks.filter((pendingTask) => {
      if (!normalizedQuery) {
        return true;
      }
      return (
        pendingTask.taskTitle.toLowerCase().includes(normalizedQuery) ||
        pendingTask.taskDescription.toLowerCase().includes(normalizedQuery)
      );
    });

    return [...filteredTasks].sort((firstTask, secondTask) => {
      if (this.sortBy === 'dueDate') {
        return (firstTask.dueDate || '9999-12-31').localeCompare(
          secondTask.dueDate || '9999-12-31'
        );
      }
      return firstTask.taskTitle.localeCompare(secondTask.taskTitle);
    });
  }

  get selectedCount(): number {
    return this.visiblePendingTasks.filter((pendingTask) => pendingTask.isSelected).length;
  }

  get allVisibleSelected(): boolean {
    return (
      this.visiblePendingTasks.length > 0 &&
      this.visiblePendingTasks.every((pendingTask) => pendingTask.isSelected)
    );
  }

  /* ------------------------------------------------------------------------
     2.4 Toolbar & Selection Handlers
     ------------------------------------------------------------------------ */
  onSortChange(selectElement: HTMLSelectElement): void {
    selectElement.blur();
  }

  onSearchEnter(inputElement: HTMLInputElement): void {
    inputElement.blur();
  }

  toggleSelectAll(isChecked: boolean): void {
    const visibleTaskIds = new Set(
      this.visiblePendingTasks.map((pendingTask) => pendingTask.taskId)
    );

    this.pendingTasks = this.pendingTasks.map((pendingTask) =>
      visibleTaskIds.has(pendingTask.taskId)
        ? { ...pendingTask, isSelected: isChecked }
        : pendingTask
    );
  }

  toggleRowSelection(taskId: number, isChecked: boolean): void {
    this.pendingTasks = this.pendingTasks.map((pendingTask) =>
      pendingTask.taskId === taskId
        ? { ...pendingTask, isSelected: isChecked }
        : pendingTask
    );
  }

  /* ------------------------------------------------------------------------
     2.5 Task Actions & Formatting Helpers
     ------------------------------------------------------------------------ */
  completeSelectedTasks(): void {
    const visibleTaskIds = new Set(
      this.visiblePendingTasks.map((pendingTask) => pendingTask.taskId)
    );

    // TODO: Sync completed task IDs with DB/API before updating local list
    this.pendingTasks = this.pendingTasks.filter(
      (pendingTask) => !(visibleTaskIds.has(pendingTask.taskId) && pendingTask.isSelected)
    );
  }

  deleteSelectedTasks(): void {
    const visibleTaskIds = new Set(
      this.visiblePendingTasks.map((pendingTask) => pendingTask.taskId)
    );

    // TODO: Sync deleted task IDs with DB/API before updating local list
    this.pendingTasks = this.pendingTasks.filter(
      (pendingTask) => !(visibleTaskIds.has(pendingTask.taskId) && pendingTask.isSelected)
    );
  }

  formatDueDate(dateValue: string): string {
    if (!dateValue) {
      return '-';
    }
    const dateParts = dateValue.split('-');
    if (dateParts.length !== 3) {
      return dateValue;
    }
    const [yearPart, monthPart, dayPart] = dateParts;
    return `${dayPart}-${monthPart}-${yearPart}`;
  }
}