
import { Component, OnInit, OnDestroy } from '@angular/core';

type TrashSort = 'recent' | 'oldest' | 'title';

type ModalType =
  | 'restore'
  | 'delete'
  | 'empty'
  | 'bulkRestore'
  | 'bulkDelete'
  | null;

interface TrashTask {
  id: number;
  title: string;
  description: string;
  deletedAt: number;
}

@Component({
  selector: 'app-trash',
  standalone: false,
  templateUrl: './trash.html',
  styleUrl: './trash.css'
})
export class TrashComponent implements OnInit, OnDestroy {

  // SAME CHARACTER LIMIT AS COMPLETED TASKS
  readonly maxTitleChars = 55;
  readonly maxDescriptionChars = 90;

  trashTasks: TrashTask[] = [];

  loading = false;
  actionLoading = false;

  errorMessage = '';
  successMessage = '';

  searchTerm = '';
  sortBy: TrashSort = 'recent';

  showFilterMenu = false;

  selectedTaskIds: number[] = [];

  modalType: ModalType = null;
  selectedTask: TrashTask | null = null;

  private successTimeout?: ReturnType<typeof setTimeout>;

  ngOnInit(): void {
    this.loadTrashTasks();
  }

  ngOnDestroy(): void {
    if (this.successTimeout) {
      clearTimeout(this.successTimeout);
    }
  }

  // HARDCODED DEMO TASKS
  loadTrashTasks(): void {
    this.loading = true;

    this.trashTasks = [
      {
        id: 101,
        title: 'Prepare Project Report SADFDSADFGBFDFS DASFGF SAHASC SCJHA DSCJSAC JSDV ',
        description: 'Complete the final year project report MNBVBNKL;KB JHGFMNMNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN JN HHHHHHHHHHHHHHHHHHHHHH  BHHHHHHHHHHHHHHHH HJHHHHHHHHHHHHHH HGVYC TDT RTD  RD UGHJKL HJGFHJKMNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNMMMMMMMMMMMHGFDSDFGHIOIUYMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMJB HGVUYTCTXERTCYVUI YTXERT678G9IO CRXTCYVUBIONP(70 pages).BDCS SJJA SBHJEFW FJVJB DSJVD JAZDJKDS DSJDSJV FDVFD E DF TGRS RSTHFDBS WRBFD BGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGD DVBDJBDV MJDASVBAJ SVDKJVDS JKDSVJWVV  DSJKSD KJDSNB VCHJKHGFDG HJKHGF ',
        deletedAt: 1797322800
      },
      {
        id: 102,
        title: 'Update PPT',
        description: 'Add module wise screenshots and system flow.',
        deletedAt: 1797248160
      },
      {
        id: 103,
        title: 'Client Meeting Notes',
        description: 'Discussion points and feature changes.',
        deletedAt: 1797162900
      },
      {
        id: 104,
        title: 'Fix Dashboard UI',
        description: 'Improve dashboard layout and responsive design.',
        deletedAt: 1797076500
      },
      {
        id: 105,
        title: 'Update User Profile',
        description: 'Add profile information and update user details.',
        deletedAt: 1796990100
      },
      {
        id: 106,
        title: 'Update User Profile',
        description: 'Add profile information and update user details.',
        deletedAt: 1796990100
      },
      {
        id: 107,
        title: 'Update User Profile',
        description: 'Add profile information and update user details.',
        deletedAt: 1796990100
      },
      {
        id: 108,
        title: 'Update User Profile',
        description: 'Add profile information and update user details.',
        deletedAt: 1796990100
      },
      {
        id: 109,
        title: 'Update User Profile',
        description: 'Add profile information and update user details.',
        deletedAt: 1796990100
      },
      {
        id: 110,
        title: 'Update User Profile',
        description: 'Add profile information and update user details.',
        deletedAt: 1796990100
      },
      {
        id: 111,
        title: 'Update User Profile',
        description: 'Add profile information and update user details.',
        deletedAt: 1796990100
      }
    ];

    this.selectedTaskIds = [];
    this.loading = false;
  }

  // LIMIT CHARACTERS (SAME AS COMPLETED TASKS)
  private limitCharsWithSpace(text: string, maxChars: number): string {
    return (text || '').slice(0, maxChars).trimEnd();
  }

  // FILTERED AND SORTED TASKS
  get filteredTasks(): TrashTask[] {
    const term = this.searchTerm.trim().toLowerCase();

    let tasks = this.trashTasks
      .map(task => ({
        ...task,
        title: this.limitCharsWithSpace(
          task.title,
          this.maxTitleChars
        ),
        description: this.limitCharsWithSpace(
          task.description,
          this.maxDescriptionChars
        )
      }))
      .filter(task =>
        task.title.toLowerCase().includes(term) ||
        task.description.toLowerCase().includes(term)
      );

    tasks = [...tasks];

    switch (this.sortBy) {
      case 'oldest':
        tasks.sort((a, b) => a.deletedAt - b.deletedAt);
        break;

      case 'title':
        tasks.sort((a, b) => a.title.localeCompare(b.title));
        break;

      default:
        tasks.sort((a, b) => b.deletedAt - a.deletedAt);
    }

    return tasks;
  }

  // SELECT ALL CHECKBOX
  get isAllSelected(): boolean {
    return this.filteredTasks.length > 0 &&
      this.filteredTasks.every(task =>
        this.selectedTaskIds.includes(task.id)
      );
  }

  // CHECK INDIVIDUAL TASK
  isTaskSelected(id: number): boolean {
    return this.selectedTaskIds.includes(id);
  }

  toggleTaskSelection(id: number, checked: boolean): void {
    if (checked) {
      if (!this.selectedTaskIds.includes(id)) {
        this.selectedTaskIds.push(id);
      }
    } else {
      this.selectedTaskIds = this.selectedTaskIds.filter(
        taskId => taskId !== id
      );
    }
  }

  // SELECT ALL VISIBLE TASKS
  toggleSelectAll(checked: boolean): void {
    if (checked) {
      this.filteredTasks.forEach(task => {
        if (!this.selectedTaskIds.includes(task.id)) {
          this.selectedTaskIds.push(task.id);
        }
      });
    } else {
      const visibleIds = this.filteredTasks.map(task => task.id);

      this.selectedTaskIds = this.selectedTaskIds.filter(
        id => !visibleIds.includes(id)
      );
    }
  }

  clearSelection(): void {
    this.selectedTaskIds = [];
  }

  // FILTER MENU
  setSort(value: TrashSort): void {
    this.sortBy = value;
    this.showFilterMenu = false;
  }

  // SINGLE TASK MODALS
  openRestoreModal(task: TrashTask): void {
    this.selectedTask = task;
    this.modalType = 'restore';
  }

  openDeleteModal(task: TrashTask): void {
    this.selectedTask = task;
    this.modalType = 'delete';
  }

  // BULK ACTION MODALS
  openBulkRestoreModal(): void {
    if (!this.selectedTaskIds.length) return;
    this.modalType = 'bulkRestore';
  }

  openBulkDeleteModal(): void {
    if (!this.selectedTaskIds.length) return;
    this.modalType = 'bulkDelete';
  }

  // EMPTY TRASH MODAL
  openEmptyTrashModal(): void {
    if (!this.trashTasks.length) return;

    this.selectedTask = null;
    this.modalType = 'empty';
  }

  closeModal(): void {
    if (this.actionLoading) return;

    this.modalType = null;
    this.selectedTask = null;
  }

  // CONFIRM ACTION
  confirmAction(): void {
    if (this.actionLoading) return;

    switch (this.modalType) {
      case 'restore':
        if (this.selectedTask) {
          this.restoreTask(this.selectedTask);
        }
        break;

      case 'delete':
        if (this.selectedTask) {
          this.permanentlyDeleteTask(this.selectedTask);
        }
        break;

      case 'empty':
        this.emptyTrash();
        break;

      case 'bulkRestore':
        this.restoreSelectedTasks();
        break;

      case 'bulkDelete':
        this.deleteSelectedTasks();
        break;
    }
  }

  // RESTORE SINGLE TASK
  restoreTask(task: TrashTask): void {
    this.actionLoading = true;

    this.trashTasks = this.trashTasks.filter(
      item => item.id !== task.id
    );

    this.selectedTaskIds = this.selectedTaskIds.filter(
      id => id !== task.id
    );

    this.finishAction(`"${task.title}" restored successfully.`);
  }

  // DELETE SINGLE TASK
  permanentlyDeleteTask(task: TrashTask): void {
    this.actionLoading = true;

    this.trashTasks = this.trashTasks.filter(
      item => item.id !== task.id
    );

    this.selectedTaskIds = this.selectedTaskIds.filter(
      id => id !== task.id
    );

    this.finishAction(`"${task.title}" permanently deleted.`);
  }

  // RESTORE SELECTED TASKS
  restoreSelectedTasks(): void {
    if (!this.selectedTaskIds.length || this.actionLoading) return;

    this.actionLoading = true;

    const selectedIds = [...this.selectedTaskIds];
    const count = selectedIds.length;

    this.trashTasks = this.trashTasks.filter(
      task => !selectedIds.includes(task.id)
    );

    this.clearSelection();

    this.finishAction(`${count} task(s) restored successfully.`);
  }

  // DELETE SELECTED TASKS
  deleteSelectedTasks(): void {
    if (!this.selectedTaskIds.length || this.actionLoading) return;

    this.actionLoading = true;

    const selectedIds = [...this.selectedTaskIds];
    const count = selectedIds.length;

    this.trashTasks = this.trashTasks.filter(
      task => !selectedIds.includes(task.id)
    );

    this.clearSelection();

    this.finishAction(`${count} task(s) permanently deleted.`);
  }

  // EMPTY TRASH
  emptyTrash(): void {
    this.actionLoading = true;

    this.trashTasks = [];
    this.clearSelection();

    this.finishAction('Trash emptied successfully.');
  }

  // FINISH ACTION
  private finishAction(message: string): void {
    this.actionLoading = false;
    this.modalType = null;
    this.selectedTask = null;

    this.showSuccessPopup(message);
  }

  // SUCCESS POPUP
  private showSuccessPopup(message: string): void {
    if (this.successTimeout) {
      clearTimeout(this.successTimeout);
    }

    this.successMessage = message;

    this.successTimeout = setTimeout(() => {
      this.successMessage = '';
      this.successTimeout = undefined;
    }, 3000);
  }

  closeSuccessPopup(): void {
    this.successMessage = '';

    if (this.successTimeout) {
      clearTimeout(this.successTimeout);
      this.successTimeout = undefined;
    }
  }

  // DATE FORMAT
  formatDeletedDate(timestamp?: number | null): string {
    if (!timestamp) return 'Unknown date';

    return new Date(timestamp * 1000).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  }

  trackByTaskId(index: number, task: TrashTask): number {
    return task.id;
  }
}
