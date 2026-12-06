import { ChangeDetectorRef, Component, ElementRef, HostListener, OnInit } from '@angular/core';
import { ApiTaskItem, TaskService } from '../../services/task.service';
import { ThemeService } from '../../services/theme.service';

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
  private readonly sessionStorageKey = 'integro_active_user';

  sortBy: SortOption = 'taskTitle';
  searchQuery = '';
  showSortMenu = false;
  isLoading = false;
  errorMessage = '';
  pendingTasks: PendingTaskItem[] = [];

  constructor(
    private taskService: TaskService,
    private cdr: ChangeDetectorRef,
    private elementRef: ElementRef<HTMLElement>,
    private themeService: ThemeService
  ) {}

  ngOnInit(): void {
    if (!this.themeService.isDarkMode()) {
      this.themeService.setLightMode();
    }
    this.fetchPendingTasks();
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

  private normalizeStatus(status: unknown): 'Pending' | 'Working' | 'Completed' {
    if (status === 0 || status === '0' || String(status).toLowerCase() === 'pending') {
      return 'Pending';
    }
    if (status === 1 || status === '1' || String(status).toLowerCase() === 'working') {
      return 'Working';
    }
    if (status === 2 || status === '2' || String(status).toLowerCase() === 'completed') {
      return 'Completed';
    }
    return 'Pending';
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.showSortMenu) {
      return;
    }
    const target = event.target as HTMLElement | null;
    if (target && !this.elementRef.nativeElement.contains(target)) {
      this.showSortMenu = false;
    }
  }

  /* ------------------------------------------------------------------------
     2.2 API Fetch & Feed Methods
     ------------------------------------------------------------------------ */
  fetchPendingTasks(): void {
    const userId = this.currentUserId;
    if (!userId) {
      this.loadPendingTasksFromDb([]);
      this.cdr.detectChanges();
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';

    this.taskService.getTasks({ userId }).subscribe({
      next: (items: ApiTaskItem[]) => {
        const mapped: DbPendingTask[] = (items || [])
          .filter((item) => this.normalizeStatus(item.status) === 'Pending')
          .map((item) => ({
            taskId: item.id,
            taskTitle: item.title,
            taskDescription: item.description || '',
            dueDate: item.dueDate || ''
          }));
        this.loadPendingTasksFromDb(mapped);
        this.cdr.detectChanges();
      },
      error: () => {
        this.errorMessage = 'Failed to load pending tasks from API.';
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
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
    if (selectElement && typeof selectElement.blur === 'function') {
      selectElement.blur();
    }
  }

  toggleSortMenu(event?: MouseEvent): void {
    if (event) {
      event.stopPropagation();
    }
    this.showSortMenu = !this.showSortMenu;
  }

  selectSortOption(option: SortOption, triggerElement?: HTMLElement): void {
    this.sortBy = option;
    this.showSortMenu = false;
    if (triggerElement && typeof triggerElement.blur === 'function') {
      triggerElement.blur();
    }
  }

  toggleDueDateSort(triggerElement?: HTMLElement): void {
    this.sortBy = this.sortBy === 'dueDate' ? 'taskTitle' : 'dueDate';
    this.showSortMenu = false;
    if (triggerElement && typeof triggerElement.blur === 'function') {
      triggerElement.blur();
    }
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
    const userId = this.currentUserId;
    if (!userId) {
      return;
    }

    const visibleTaskIds = new Set(
      this.visiblePendingTasks.map((pendingTask) => pendingTask.taskId)
    );
    const idsToComplete = this.pendingTasks
      .filter((pendingTask) => visibleTaskIds.has(pendingTask.taskId) && pendingTask.isSelected)
      .map((pendingTask) => pendingTask.taskId);

    if (idsToComplete.length === 0) {
      return;
    }

    this.taskService.bulkUpdateStatus(idsToComplete, 'Completed', userId).subscribe({
      next: () => {
        const completedSet = new Set(idsToComplete);
        this.pendingTasks = this.pendingTasks.filter(
          (pendingTask) => !completedSet.has(pendingTask.taskId)
        );
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Complete selected tasks error:', err);
        this.errorMessage = 'Failed to mark selected tasks as completed.';
        this.cdr.detectChanges();
      }
    });
  }

  deleteSelectedTasks(): void {
    const userId = this.currentUserId;
    if (!userId) {
      return;
    }

    const visibleTaskIds = new Set(
      this.visiblePendingTasks.map((pendingTask) => pendingTask.taskId)
    );
    const idsToDelete = this.pendingTasks
      .filter((pendingTask) => visibleTaskIds.has(pendingTask.taskId) && pendingTask.isSelected)
      .map((pendingTask) => pendingTask.taskId);

    if (idsToDelete.length === 0) {
      return;
    }

    this.taskService.bulkDeleteTasks(idsToDelete, userId).subscribe({
      next: () => {
        const deletedSet = new Set(idsToDelete);
        this.pendingTasks = this.pendingTasks.filter(
          (pendingTask) => !deletedSet.has(pendingTask.taskId)
        );
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Delete selected tasks error:', err);
        this.errorMessage = 'Failed to delete selected tasks.';
        this.cdr.detectChanges();
      }
    });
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