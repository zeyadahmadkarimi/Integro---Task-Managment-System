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

/* ==========================================================================
1. Types & Interfaces
   ========================================================================== */
export type HomeTaskStatus = 'Pending' | 'Working' | 'Completed';

export interface HomeTaskItem {
  id: number;
  title: string;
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
  private readonly maxPendingRows = 5;
  private readonly maxNoteLength = 499;
  private readonly notesStorageKey = 'taskportal_quick_notes_v1';

  todayIso = this.getTodayIso();

  tasks: HomeTaskItem[] = [];
  selectedTodayIds = new Set<number>();
  isLoadingTasks = false;

  quickNotes: string[] = [];
  newQuickNoteText = '';
  isListeningNote = false;

  private voiceRecognition: any = null;
  private textBeforeVoice = '';
  private committedVoiceText = '';

  @ViewChild('todaysTbody') todayTableBodyRef?: ElementRef<HTMLElement>;
  @ViewChild('quickNoteInput') noteInputRef?: ElementRef<HTMLInputElement>;

  constructor(
    private router: Router,
    private taskService: TaskService,
    private cdr: ChangeDetectorRef
  ) {}

  /* ------------------------------------------------------------------------
     2.2 Lifecycle Hooks
     ------------------------------------------------------------------------ */
  ngOnInit(): void {
    this.fetchTasks();
    this.quickNotes = this.loadNotes();
    this.setupVoiceTyping();
  }

  ngOnDestroy(): void {
    if (this.voiceRecognition && this.isListeningNote) {
      this.voiceRecognition.stop();
    }
  }

  /* ------------------------------------------------------------------------
     2.3 API Data Loading & Summary Metrics
     ------------------------------------------------------------------------ */
  fetchTasks(): void {
    this.isLoadingTasks = true;

    this.taskService.getTasks().subscribe({
      next: (items: ApiTaskItem[]) => {
        console.log('API items received:', items);
        const mapped: HomeTaskItem[] = (items || []).map((item) => ({
          id: item.id,
          title: item.title,
          assignedDate: item.assignedDate || '',
          dueDate: item.dueDate || '',
          status: item.status
        }));
        this.loadTasks(mapped);
        console.log('Home tasks loaded:', this.tasks.length);
        this.isLoadingTasks = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Home tasks API error:', err);
        this.loadTasks([]);
        this.isLoadingTasks = false;
        this.cdr.detectChanges();
      }
    });
  }

  loadTasks(rawTasks: HomeTaskItem[]): void {
    this.tasks = (rawTasks || []).map((taskItem, itemIndex) => ({
      ...taskItem,
      id: taskItem.id || itemIndex + 1,
      title: taskItem.dueDate === this.todayIso ? this.cleanTitle(taskItem.title) : taskItem.title
    }));
    this.selectedTodayIds.clear();
  }

  get totalTasksCount(): number {
    return this.tasks.length;
  }

  get pendingTasksCount(): number {
    return this.filteredPendingTasks.length;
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
    if (ids.length === 0) {
      return;
    }

    this.taskService.bulkUpdateStatus(ids, nextStatus).subscribe({
      next: () => {
        this.keepTodayScroll(() => {
          this.tasks = this.tasks.map((taskItem) =>
            this.selectedTodayIds.has(taskItem.id) ? { ...taskItem, status: nextStatus } : taskItem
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
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Bulk status update error:', err);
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
      .filter((taskItem) => taskItem.status === 'Pending' && taskItem.dueDate < this.todayIso)
      .sort((firstTask, secondTask) => this.sortByDueDate(firstTask, secondTask));
  }

  get visibleQueueTasks(): HomeTaskItem[] {
    return this.filteredPendingTasks.slice(0, this.maxPendingRows);
  }

  openPendingTasksPage(): void {
    this.router.navigate(['/pending-tasks']).catch(() => {});
  }

  /* ------------------------------------------------------------------------
     2.6 Quick Notes & Voice Typing
     ------------------------------------------------------------------------ */
  addQuickNote(): void {
    if (this.isListeningNote && this.voiceRecognition) {
      this.voiceRecognition.stop();
    }

    const trimmedValue = this.newQuickNoteText.trim().slice(0, this.maxNoteLength);
    if (!trimmedValue) {
      return;
    }

    this.quickNotes = [trimmedValue, ...this.quickNotes];
    this.saveNotes();
    this.newQuickNoteText = '';
    this.textBeforeVoice = '';
    this.committedVoiceText = '';
  }

  removeQuickNote(noteIndex: number): void {
    this.quickNotes = this.quickNotes.filter((_, currentIndex) => currentIndex !== noteIndex);
    this.saveNotes();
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

  private loadNotes(): string[] {
    try {
      const parsed = JSON.parse(localStorage.getItem(this.notesStorageKey) || '[]');
      return Array.isArray(parsed)
        ? parsed.map((noteItem) => String(noteItem || '').slice(0, this.maxNoteLength)).filter(Boolean)
        : [];
    } catch {
      return [];
    }
  }

  private saveNotes(): void {
    try {
      localStorage.setItem(this.notesStorageKey, JSON.stringify(this.quickNotes));
    } catch {
      // Ignore storage quota errors
    }
  }

  /* ------------------------------------------------------------------------
     2.7 Date & String Helpers
     ------------------------------------------------------------------------ */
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
    if (firstTask.dueDate === secondTask.dueDate) {
      return firstTask.id - secondTask.id;
    }
    return firstTask.dueDate < secondTask.dueDate ? -1 : 1;
  }
}