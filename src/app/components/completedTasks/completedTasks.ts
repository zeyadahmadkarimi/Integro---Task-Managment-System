import { ChangeDetectorRef, Component, ElementRef, HostListener, OnDestroy, OnInit } from '@angular/core';
import { ApiTaskItem, TaskService } from '../../services/task.service';
import { ThemeService } from '../../services/theme.service';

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
  private readonly sessionStorageKey = 'integro_active_user';

  sortBy: SortOption = 'recent';
  searchText = '';
  showSortMenu = false;
  selectedTaskIds: number[] = [];
  isLoading = false;
  errorMessage = '';
  completedTasks: CompletedTaskItem[] = [];

  popupData: CompletedPopupInfo | null = null;
  private popupTimerId: ReturnType<typeof setTimeout> | null = null;

  todayDdMmYyyy = this.toDdMmYyyy(new Date());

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
    this.fetchCompletedTasks();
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
  fetchCompletedTasks(): void {
    const userId = this.currentUserId;
    if (!userId) {
      this.loadCompletedTasksFromDb([]);
      this.cdr.detectChanges();
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';

    this.taskService.getCompletedTasks(this.searchText, this.sortBy, userId).subscribe({
      next: (items: ApiTaskItem[]) => {
        const mapped: DbCompletedTask[] = (items || []).map((item) => ({
          taskId: item.id,
          taskTitle: item.title,
          taskDescription: item.description || '',
          completedDate: item.completedDate || item.dueDate || '',
          completedAt: item.createdAt
        }));
        this.loadCompletedTasksFromDb(mapped);
        this.cdr.detectChanges();
      },
      error: () => {
        this.errorMessage = 'Failed to load completed tasks from API.';
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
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

  toggleSortMenu(event?: MouseEvent): void {
    if (event) {
      event.stopPropagation();
    }
    this.showSortMenu = !this.showSortMenu;
  }

  selectSortOption(option: SortOption): void {
    this.sortBy = option;
    this.showSortMenu = false;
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
    const userId = this.currentUserId;
    if (!userId) {
      return;
    }

    const ids = [...this.selectedTaskIds];
    const count = ids.length;
    if (count === 0) {
      return;
    }

    this.taskService.bulkDeleteTasks(ids, userId).subscribe({
      next: () => {
        this.completedTasks = this.completedTasks.filter(
          (task) => !ids.includes(task.taskId)
        );
        this.selectedTaskIds = [];
        this.showPopup(
          'Selected Tasks Deleted',
          `${count} task(s)`,
          this.todayDdMmYyyy,
          'Selected items removed from completed list.'
        );
        this.cdr.detectChanges();
      },
      error: () => {
        this.showPopup(
          'Delete Failed',
          `${count} task(s)`,
          this.todayDdMmYyyy,
          'Could not delete tasks from server.'
        );
        this.cdr.detectChanges();
      }
    });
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
      this.cdr.detectChanges();
    }, 5000);
  }

  private clearPopupTimer(): void {
    if (this.popupTimerId !== null) {
      clearTimeout(this.popupTimerId);
      this.popupTimerId = null;
    }
  }
}