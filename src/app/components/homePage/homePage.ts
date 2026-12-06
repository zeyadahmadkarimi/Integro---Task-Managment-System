import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  ViewChild
} from '@angular/core';
import { Router } from '@angular/router';
import { ApiTaskItem, TaskService } from '../../services/task.service';
import { NoteService, QuickNoteItem } from '../../services/note.service';
import { ThemeService } from '../../services/theme.service';

/* ==========================================================================
1. Types & Interfaces
   ========================================================================== */
export type HomeTaskStatus = 'Pending' | 'Working' | 'Completed';

export interface HomeTaskItem {
  id: number;
  title: string;
  description?: string;
  desc?: string;
  assignedDate: string;
  dueDate: string;
  status: HomeTaskStatus;
}

/* ==========================================================================
2. Component Definition
   ========================================================================== */
@Component({
  selector: 'app-home',
  standalone: false,
  templateUrl: './homePage.html',
  styleUrls: ['./homePage.css']
})
export class HomeComponent implements OnInit, OnDestroy {
  /* ------------------------------------------------------------------------
     2.1 Constants, State & View References
     ------------------------------------------------------------------------ */
  private readonly maxTodayTitleLength = 55;
  private readonly maxTodayTitleChars = 43;
  private readonly maxDescriptionChars = 120;
  private readonly maxPendingRows = 5;
  private readonly maxNoteLength = 499;
  private readonly sessionStorageKey = 'integro_active_user';

  todayIso = this.getTodayIso();

  tasks: HomeTaskItem[] = [];
  selectedTodayIds = new Set<number>();
  isLoadingTasks = false;
  isUpdatingBulk = false;

  quickNotes: QuickNoteItem[] = [];
  newQuickNoteText = '';
  isListeningNote = false;
  isSavingNote = false;

  private voiceRecognition: any = null;
  private textBeforeVoice = '';
  private committedVoiceText = '';

  @ViewChild('todaysTbody') todayTableBodyRef?: ElementRef<HTMLElement>;
  @ViewChild('quickNoteInput') noteInputRef?: ElementRef<HTMLInputElement>;

  constructor(
    private router: Router,
    private taskService: TaskService,
    private noteService: NoteService,
    private cdr: ChangeDetectorRef,
    private themeService: ThemeService
  ) {}

  /* ------------------------------------------------------------------------
     2.2 Lifecycle Hooks
     ------------------------------------------------------------------------ */
  ngOnInit(): void {
    if (!this.themeService.isDarkMode()) {
      this.themeService.setLightMode();
    }
    this.todayIso = this.getTodayIso();
    this.fetchTasks();
    this.loadNotes();
    this.setupVoiceTyping();
  }

  ngOnDestroy(): void {
    if (this.voiceRecognition && this.isListeningNote) {
      this.voiceRecognition.stop();
    }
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

  private normalizeStatus(status: unknown): HomeTaskStatus {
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

  private normalizeIsoDate(dateStr: string): string {
    if (!dateStr) return '';
    return String(dateStr).trim().slice(0, 10);
  }

  /* ------------------------------------------------------------------------
     2.3 API Data Loading & Summary Metrics
     ------------------------------------------------------------------------ */
  fetchTasks(silent = false): void {
    const userId = this.currentUserId;
    if (!userId) {
      this.loadTasks([]);
      this.isLoadingTasks = false;
      this.cdr.detectChanges();
      return;
    }

    if (!silent) {
      this.isLoadingTasks = true;
    }

    this.taskService.getTasks(userId).subscribe({
      next: (items: ApiTaskItem[]) => {
        const mapped: HomeTaskItem[] = (items || []).map((item: any) => ({
          id: item.id,
          title: item.title,
          description: item.description ?? item.desc ?? '',
          assignedDate: item.assignedDate || '',
          dueDate: this.normalizeIsoDate(item.dueDate || ''),
          status: this.normalizeStatus(item.status)
        }));
        this.loadTasks(mapped);
        this.isLoadingTasks = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Home tasks API error:', err);
        if (!silent) {
          this.loadTasks([]);
        }
        this.isLoadingTasks = false;
        this.cdr.detectChanges();
      }
    });
  }

  loadTasks(rawTasks: HomeTaskItem[]): void {
    this.tasks = (rawTasks || []).map((taskItem, itemIndex) => {
      const normalizedDue = this.normalizeIsoDate(taskItem.dueDate);
      return {
        ...taskItem,
        id: taskItem.id || itemIndex + 1,
        dueDate: normalizedDue,
        status: this.normalizeStatus(taskItem.status),
        title: normalizedDue === this.todayIso ? this.cleanTitle(taskItem.title) : taskItem.title
      };
    });
    this.selectedTodayIds.clear();
  }

  get totalTasksCount(): number {
    return this.tasks.length;
  }

  get pendingTasksCount(): number {
    return this.tasks.filter((taskItem) => taskItem.status === 'Pending').length;
  }

  get workingTasksCount(): number {
    return this.tasks.filter((taskItem) => taskItem.status === 'Working').length;
  }

  get completedTasksCount(): number {
    return this.tasks.filter((taskItem) => taskItem.status === 'Completed').length;
  }

  /* ------------------------------------------------------------------------
     2.4 Today's Tasks & Bulk Status Actions
     ------------------------------------------------------------------------ */
  get todaysActiveTasks(): HomeTaskItem[] {
    return this.tasks.filter(
      (taskItem) => taskItem.dueDate === this.todayIso && taskItem.status !== 'Completed'
    );
  }

  get areAllTodaySelected(): boolean {
    const activeList = this.todaysActiveTasks;
    return activeList.length > 0 && activeList.every((taskItem) => this.selectedTodayIds.has(taskItem.id));
  }

  toggleTaskSelection(taskId: number): void {
    this.keepTodayScroll(() => {
      if (this.selectedTodayIds.has(taskId)) {
        this.selectedTodayIds.delete(taskId);
      } else {
        this.selectedTodayIds.add(taskId);
      }
    });
  }

  toggleSelectAllToday(isChecked: boolean): void {
    this.keepTodayScroll(() => {
      if (isChecked) {
        this.todaysActiveTasks.forEach((taskItem) => this.selectedTodayIds.add(taskItem.id));
      } else {
        this.todaysActiveTasks.forEach((taskItem) => this.selectedTodayIds.delete(taskItem.id));
      }
    });
  }

  applyBulkStatus(nextStatus: 'Working' | 'Completed'): void {
    const ids = Array.from(this.selectedTodayIds);
    const userId = this.currentUserId;
    if (ids.length === 0 || !userId || this.isUpdatingBulk) {
      return;
    }

    this.isUpdatingBulk = true;
    const idSet = new Set(ids);

    this.taskService.bulkUpdateStatus(ids, nextStatus, userId).subscribe({
      next: () => {
        this.keepTodayScroll(() => {
          this.tasks = this.tasks.map((taskItem) =>
            idSet.has(taskItem.id) ? { ...taskItem, status: nextStatus } : taskItem
          );

          if (nextStatus === 'Completed') {
            const remainingIds = new Set(this.todaysActiveTasks.map((taskItem) => taskItem.id));
            this.selectedTodayIds.forEach((id) => {
              if (!remainingIds.has(id)) {
                this.selectedTodayIds.delete(id);
              }
            });
          } else {
            this.selectedTodayIds.clear();
          }
        });

        this.isUpdatingBulk = false;
        this.cdr.detectChanges();
        this.fetchTasks(true);
      },
      error: (err) => {
        console.error('Bulk status update error:', err);
        this.isUpdatingBulk = false;
        this.cdr.detectChanges();
      }
    });
  }

  private keepTodayScroll(updateFn: () => void): void {
    const tbody = this.todayTableBodyRef?.nativeElement;
    const savedScrollTop = tbody ? tbody.scrollTop : 0;
    updateFn();
    if (savedScrollTop > 0) {
      requestAnimationFrame(() => {
        if (this.todayTableBodyRef?.nativeElement) {
          this.todayTableBodyRef.nativeElement.scrollTop = savedScrollTop;
        }
      });
    }
  }

  /* ------------------------------------------------------------------------
     2.5 Pending Tasks Queue & Navigation
     ------------------------------------------------------------------------ */
  get filteredPendingTasks(): HomeTaskItem[] {
    return this.tasks
      .filter((taskItem) => taskItem.status === 'Pending')
      .sort((firstTask, secondTask) => this.sortByDueDate(firstTask, secondTask));
  }

  get visibleQueueTasks(): HomeTaskItem[] {
    return this.filteredPendingTasks.slice(0, this.maxPendingRows);
  }

  openPendingTasksPage(): void {
    this.router.navigate(['/pendingTasks']).catch((err) => {
      console.error('Failed to navigate to pending tasks:', err);
    });
  }

  /* ------------------------------------------------------------------------
     2.6 Quick Notes & Voice Typing
     ------------------------------------------------------------------------ */
  loadNotes(): void {
    const userId = this.currentUserId;
    if (!userId) {
      this.quickNotes = [];
      this.cdr.detectChanges();
      return;
    }

    this.noteService.getNotes(userId).subscribe({
      next: (items: QuickNoteItem[]) => {
        this.quickNotes = (items || []).map((note) => ({
          ...note,
          content: String(note.content || '').slice(0, this.maxNoteLength)
        }));
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Quick notes load error:', err);
        this.quickNotes = [];
        this.cdr.detectChanges();
      }
    });
  }

  addQuickNote(): void {
    if (this.isListeningNote && this.voiceRecognition) {
      this.voiceRecognition.stop();
    }

    const trimmedValue = this.newQuickNoteText.trim().slice(0, this.maxNoteLength);
    const userId = this.currentUserId;
    if (!trimmedValue || this.isSavingNote || !userId) {
      return;
    }

    this.isSavingNote = true;
    this.noteService.createNote(trimmedValue, userId).subscribe({
      next: (createdNote: QuickNoteItem) => {
        this.quickNotes = [createdNote, ...this.quickNotes];
        this.newQuickNoteText = '';
        this.textBeforeVoice = '';
        this.committedVoiceText = '';
        this.isSavingNote = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Quick note save error:', err);
        this.isSavingNote = false;
        this.cdr.detectChanges();
      }
    });
  }

  removeQuickNote(noteId: number): void {
    const userId = this.currentUserId;
    if (!userId) {
      return;
    }

    this.noteService.deleteNote(noteId, userId).subscribe({
      next: () => {
        this.quickNotes = this.quickNotes.filter((note) => note.id !== noteId);
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Quick note delete error:', err);
      }
    });
  }

  toggleVoiceNote(): void {
    if (!this.voiceRecognition) {
      return;
    }

    if (this.isListeningNote) {
      this.voiceRecognition.stop();
    } else {
      try {
        this.voiceRecognition.start();
      } catch {
        // Ignore if speech recognition is already active
      }
    }
  }

  private setupVoiceTyping(): void {
    const speechRecognitionCtor =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!speechRecognitionCtor) {
      return;
    }

    const recognition = new speechRecognitionCtor();
    recognition.lang = 'en-IN';
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      this.isListeningNote = true;
      this.textBeforeVoice = this.newQuickNoteText.trim();
      this.committedVoiceText = '';
    };

    recognition.onresult = (speechEvent: any) => {
      let finalChunk = '';
      let interimChunk = '';

      for (let i = speechEvent.resultIndex; i < speechEvent.results.length; i++) {
        const transcript = speechEvent.results[i]?.[0]?.transcript || '';
        if (speechEvent.results[i].isFinal) {
          finalChunk += transcript;
        } else {
          interimChunk += transcript;
        }
      }

      if (finalChunk.trim()) {
        this.committedVoiceText = [this.committedVoiceText, finalChunk.trim()]
          .filter(Boolean)
          .join(' ');
      }

      const combinedSpoken = [this.committedVoiceText, interimChunk.trim()]
        .filter(Boolean)
        .join(' ');

      this.newQuickNoteText = [this.textBeforeVoice, combinedSpoken]
        .filter(Boolean)
        .join(' ')
        .slice(0, this.maxNoteLength);
    };

    recognition.onerror = () => {
      this.isListeningNote = false;
    };

    recognition.onend = () => {
      this.isListeningNote = false;
      this.newQuickNoteText = this.newQuickNoteText.trim().slice(0, this.maxNoteLength);
      this.noteInputRef?.nativeElement.focus();
    };

    this.voiceRecognition = recognition;
  }

  /* ------------------------------------------------------------------------
     2.7 Date & String Helpers
     ------------------------------------------------------------------------ */
  formatTodayTitleMax43WithSpaces(title: string | null | undefined): string {
    const normalized = String(title || '').replace(/\s+/g, ' ').trim();
    if (!normalized) {
      return '';
    }
    if (normalized.length <= this.maxTodayTitleChars) {
      return normalized;
    }
    return normalized.slice(0, this.maxTodayTitleChars);
  }

  formatDescriptionMax120WithSpaces(desc: string | null | undefined): string {
    const normalized = String(desc || '').replace(/\s+/g, ' ').trim();
    if (!normalized) {
      return '';
    }
    if (normalized.length <= this.maxDescriptionChars) {
      return normalized;
    }
    return normalized.slice(0, this.maxDescriptionChars);
  }

  formatDdMmYyyy(isoDate: string): string {
    if (!isoDate) {
      return '';
    }
    const parts = isoDate.slice(0, 10).split('-');
    return parts.length === 3 ? `${parts[2]}-${parts[1]}-${parts[0]}` : isoDate;
  }

  private getTodayIso(): string {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
      now.getDate()
    ).padStart(2, '0')}`;
  }

  private cleanTitle(title: string): string {
    const cleaned = String(title || '').replace(/\s+/g, ' ').trim();
    if (cleaned.length <= this.maxTodayTitleLength) {
      return cleaned;
    }
    const sliced = cleaned.slice(0, this.maxTodayTitleLength);
    const lastSpaceIndex = sliced.lastIndexOf(' ');
    return (lastSpaceIndex > 20 ? sliced.slice(0, lastSpaceIndex) : sliced).trim();
  }

  private sortByDueDate(firstTask: HomeTaskItem, secondTask: HomeTaskItem): number {
    const a = firstTask.dueDate || '9999-12-31';
    const b = secondTask.dueDate || '9999-12-31';
    if (a === b) {
      return firstTask.id - secondTask.id;
    }
    return a < b ? -1 : 1;
  }
}