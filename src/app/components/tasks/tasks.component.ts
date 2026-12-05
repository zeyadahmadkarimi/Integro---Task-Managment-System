import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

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
  taskTitle = '';
  taskDescription = '';
  taskStatus: TaskStatus = 'Pending';
  taskDueDate = '';
  editingTaskId: number | null = null;

  sortBy: 'newest' | 'dueDate' | 'title' = 'newest';
  searchText = '';
  popupData: TaskPopupInfo | null = null;
  private popupTimerId: ReturnType<typeof setTimeout> | null = null;

  formattedToday = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  tasks: TaskItem[] = [
    {
      id: 1,
      title: 'DBMS SQL Joins Lab Worksheet',
      description: 'Practice inner, left, and right join queries',
      status: 'Pending',
      dueDate: '2026-12-01',
      createdAt: 1700000001
    },
    {
      id: 2,
      title: 'Operating System Deadlock Notes',
      description: 'Revise banker algorithm and resource allocation graph',
      status: 'Working',
      dueDate: '2026-12-03',
      createdAt: 1700000002
    }
  ];

  private nextId = 3;

  constructor(private route: ActivatedRoute) {}

  ngOnInit(): void {
    this.route.queryParams.subscribe((params) => {
      if (typeof params['q'] === 'string') {
        this.searchText = params['q'];
      }
    });
  }

  ngOnDestroy(): void {
    this.clearPopupTimer();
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
    const title = this.taskTitle.trim();
    if (!title) {
      this.showPopup('Missing Title', 'Not provided', this.taskStatus, this.taskDueDate, 'Enter a task title.');
      return;
    }

    const description = this.taskDescription.trim();

    if (this.editingTaskId !== null) {
      const existing = this.tasks.find((t) => t.id === this.editingTaskId);
      const updated: TaskItem = {
        id: this.editingTaskId,
        title,
        description,
        status: this.taskStatus,
        dueDate: this.taskDueDate,
        createdAt: existing ? existing.createdAt : Date.now()
      };

      this.tasks = this.tasks.map((t) => (t.id === this.editingTaskId ? updated : t));
      this.showPopup('Task Updated', updated.title, updated.status, updated.dueDate, updated.description);
      this.resetForm();
      return;
    }

    const created: TaskItem = {
      id: this.nextId++,
      title,
      description,
      status: this.taskStatus,
      dueDate: this.taskDueDate,
      createdAt: Date.now()
    };

    this.tasks = [created, ...this.tasks];
    this.showPopup('Task Added', created.title, created.status, created.dueDate, created.description);
    this.resetForm();
  }

  startEdit(task: TaskItem): void {
    this.editingTaskId = task.id;
    this.taskTitle = task.title;
    this.taskDescription = task.description;
    this.taskStatus = task.status;
    this.taskDueDate = task.dueDate;
    this.closePopup();
  }

  cancelEdit(): void {
    this.resetForm();
    this.closePopup();
  }

  quickStatusChange(taskId: number, event: Event): void {
    const nextStatus = (event.target as HTMLSelectElement).value as TaskStatus;
    let changedTask: TaskItem | undefined;

    this.tasks = this.tasks.map((t) => {
      if (t.id === taskId) {
        changedTask = { ...t, status: nextStatus };
        return changedTask;
      }
      return t;
    });

    if (changedTask) {
      this.showPopup(
        'Task Updated',
        changedTask.title,
        changedTask.status,
        changedTask.dueDate,
        changedTask.description
      );
    }
  }

  deleteTask(taskId: number): void {
    const target = this.tasks.find((t) => t.id === taskId);
    this.tasks = this.tasks.filter((t) => t.id !== taskId);
    if (this.editingTaskId === taskId) {
      this.resetForm();
    }
    if (target) {
      this.showPopup('Task Deleted', target.title, target.status, target.dueDate, target.description);
    }
  }

  closePopup(): void {
    this.clearPopupTimer();
    this.popupData = null;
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
  }
}