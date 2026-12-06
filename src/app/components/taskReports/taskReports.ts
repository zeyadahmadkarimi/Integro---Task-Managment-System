import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { ApiTaskItem, TaskService } from '../../services/task.service';
import { ThemeService } from '../../services/theme.service';

/* ==========================================================================
1. Types & Interfaces
   ========================================================================== */
export type ReportTaskStatus = 'Pending' | 'Working' | 'Completed';

interface ReportTaskRow {
  taskId: number;
  taskTitle: string;
  dueDate: string;
  status: ReportTaskStatus;
}

/* ==========================================================================
2. Component Definition
   ========================================================================== */
@Component({
  selector: 'app-task-reports',
  standalone: false,
  templateUrl: './taskReports.html',
  styleUrls: ['./taskReports.css']
})
export class TaskReportsComponent implements OnInit {
  /* ------------------------------------------------------------------------
     2.1 Filter Bounds, State & Report List
     ------------------------------------------------------------------------ */
  readonly minDateIso = '2020-01-01';
  readonly maxDateIso = '2035-12-31';
  private readonly sessionStorageKey = 'integro_active_user';

  startDateIso = '';
  endDateIso = '';
  selectedStatus: 'all' | ReportTaskStatus = 'all';

  isLoadingReports = false;
  reportTasks: ReportTaskRow[] = [];

  todayDdMmYyyy = this.formatDdMmYyyy(this.toIsoDate(new Date()));

  constructor(
    private taskService: TaskService,
    private cdr: ChangeDetectorRef,
    private themeService: ThemeService
  ) {}

  ngOnInit(): void {
    if (!this.themeService.isDarkMode()) {
      this.themeService.setLightMode();
    }
    this.fetchReportTasks();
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

  fetchReportTasks(): void {
    const userId = this.currentUserId;
    if (!userId) {
      this.reportTasks = [];
      this.isLoadingReports = false;
      this.cdr.detectChanges();
      return;
    }

    this.isLoadingReports = true;

    this.taskService.getTasks({ userId }).subscribe({
      next: (items: ApiTaskItem[]) => {
        this.reportTasks = (items || []).map((item) => ({
          taskId: item.id,
          taskTitle: item.title,
          dueDate: item.dueDate || '',
          status: item.status
        }));
        this.isLoadingReports = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Task reports API error:', err);
        this.reportTasks = [];
        this.isLoadingReports = false;
        this.cdr.detectChanges();
      }
    });
  }

  /* ------------------------------------------------------------------------
     2.2 Computed Getters (Date Range Check, Filtered Rows & Summary Metrics)
     ------------------------------------------------------------------------ */
  get hasInvalidDateRange(): boolean {
    const startTs = this.parseIsoDateStart(this.startDateIso);
    const endTs = this.parseIsoDateEnd(this.endDateIso);
    return startTs !== null && endTs !== null && startTs > endTs;
  }

  get filteredReports(): ReportTaskRow[] {
    if (this.hasInvalidDateRange) {
      return [];
    }

    const startTs = this.parseIsoDateStart(this.startDateIso);
    const endTs = this.parseIsoDateEnd(this.endDateIso);

    return this.reportTasks.filter((reportItem) => {
      if (this.selectedStatus !== 'all' && reportItem.status !== this.selectedStatus) {
        return false;
      }

      const itemTs = this.parseTaskDate(reportItem.dueDate);
      if (startTs !== null && itemTs !== null && itemTs < startTs) {
        return false;
      }
      if (endTs !== null && itemTs !== null && itemTs > endTs) {
        return false;
      }

      return true;
    });
  }

  get completedCount(): number {
    return this.filteredReports.filter((task) => task.status === 'Completed').length;
  }

  get pendingCount(): number {
    return this.filteredReports.filter((task) => task.status === 'Pending').length;
  }

  get completionPercent(): number {
    const total = this.filteredReports.length;
    if (total === 0) {
      return 0;
    }
    return Math.round((this.completedCount / total) * 100);
  }

  /* ------------------------------------------------------------------------
     2.3 Date Picker, Filter & Reset Handlers
     ------------------------------------------------------------------------ */
  openDatePicker(event: Event): void {
    const inputEl = event.target as HTMLInputElement & { showPicker?: () => void };
    if (typeof inputEl.showPicker === 'function') {
      try {
        inputEl.showPicker();
      } catch {
        // Fallback to native browser date input behavior if picker is already open
      }
    }
  }

  onStartDateChange(event: Event): void {
    const inputEl = event.target as HTMLInputElement;
    if (this.startDateIso && this.endDateIso && this.endDateIso < this.startDateIso) {
      this.endDateIso = this.startDateIso;
    }
    inputEl.blur();
  }

  onEndDateChange(event: Event): void {
    const inputEl = event.target as HTMLInputElement;
    if (this.startDateIso && this.endDateIso && this.endDateIso < this.startDateIso) {
      this.endDateIso = this.startDateIso;
    }
    inputEl.blur();
  }

  onFilterChange(event: Event): void {
    const target = event.target as HTMLElement;
    if (target.tagName === 'SELECT' || target.tagName === 'INPUT') {
      target.blur();
    }
  }

  resetFilters(): void {
    this.startDateIso = '';
    this.endDateIso = '';
    this.selectedStatus = 'all';
  }

  /* ------------------------------------------------------------------------
     2.4 CSV Export & Print Sheet Actions
     ------------------------------------------------------------------------ */
  exportCsv(): void {
    const rows = this.filteredReports;
    if (rows.length === 0) {
      return;
    }

    const header = ['S.No', 'Task Title', 'Due Date', 'Status'];
    const lines = rows.map((reportItem, rowIndex) => [
      String(rowIndex + 1),
      this.escapeCsv(reportItem.taskTitle),
      this.escapeCsv(this.formatDdMmYyyy(reportItem.dueDate)),
      this.escapeCsv(reportItem.status)
    ]);

    const csvContent =
      '\uFEFF' + [header.join(','), ...lines.map((line) => line.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const downloadUrl = URL.createObjectURL(blob);

    const anchor = document.createElement('a');
    anchor.href = downloadUrl;
    anchor.download = 'task-report.csv';
    anchor.rel = 'noopener';
    anchor.click();

    setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
  }

  openPrintSheet(): void {
    const rows = this.filteredReports;
    if (rows.length === 0) {
      return;
    }

    const statusLabel = this.selectedStatus === 'all' ? 'All Status' : this.selectedStatus;
    const fromLabel = this.startDateIso ? this.formatDdMmYyyy(this.startDateIso) : 'All';
    const toLabel = this.endDateIso ? this.formatDdMmYyyy(this.endDateIso) : 'All';
    const workingCount = rows.filter((task) => task.status === 'Working').length;

    const tableRowsHtml = rows
      .map(
        (reportItem, rowIndex) => `
          <tr>
            <td class="colSno">${rowIndex + 1}</td>
            <td>${this.escapeHtml(reportItem.taskTitle)}</td>
            <td class="colDt">${this.escapeHtml(this.formatDdMmYyyy(reportItem.dueDate))}</td>
            <td class="colSt">${this.escapeHtml(reportItem.status)}</td>
          </tr>
        `
      )
      .join('');

    const htmlDoc = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Task Report Sheet</title>
  <style>
    @page {
      size: auto;
      margin: 12mm;
    }
    * {
      box-sizing: border-box;
    }
    body {
      margin: 0;
      padding: 0;
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      color: #111827;
      background-color: #ffffff;
    }
    .sheetHeader {
      text-align: center;
      border-bottom: 1.5px solid #1f2937;
      padding-bottom: 10px;
      margin-bottom: 12px;
    }
    .sheetOrg {
      margin: 0 0 3px;
      font-size: 17px;
      font-weight: 700;
      letter-spacing: 0.3px;
      color: #111827;
    }
    .sheetSubtitle {
      margin: 0 0 6px;
      font-size: 11.5px;
      font-weight: 600;
      color: #991b1b;
    }
    .sheetBadge {
      display: inline-block;
      padding: 3px 14px;
      font-size: 11.5px;
      font-weight: 700;
      letter-spacing: 0.5px;
      color: #111827;
      background-color: #f3f4f6;
      border: 1px solid #cbd5e1;
      border-radius: 3px;
    }
    .metaBox {
      border: 1px solid #cbd5e1;
      margin-bottom: 12px;
      font-size: 12px;
    }
    .metaRow {
      display: grid;
      grid-template-columns: 1fr 1fr;
      border-bottom: 1px solid #e5e7eb;
    }
    .metaRow:last-child {
      border-bottom: none;
    }
    .metaCell {
      padding: 6px 9px;
      border-right: 1px solid #e5e7eb;
    }
    .metaCell:last-child {
      border-right: none;
    }
    .sectionTitle {
      margin: 0 0 7px;
      font-size: 13px;
      font-weight: 700;
      color: #111827;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 12px;
    }
    th, td {
      border: 1px solid #cbd5e1;
      padding: 6px 8px;
      text-align: left;
    }
    th {
      background-color: #f3f4f6;
      font-weight: 700;
    }
    .colSno {
      width: 52px;
      text-align: center;
    }
    .colDt {
      width: 110px;
    }
    .colSt {
      width: 110px;
    }
    .sheetFooter {
      margin-top: 14px;
      padding-top: 6px;
      border-top: 1px solid #e5e7eb;
      display: flex;
      justify-content: space-between;
      font-size: 11px;
      color: #4b5563;
    }
  </style>
</head>
<body>
  <div class="sheetHeader">
    <h1 class="sheetOrg">INTEGRO &mdash; TASK MANAGEMENT SYSTEM</h1>
    <p class="sheetSubtitle">Student Task Progress &amp; Status Summary</p>
    <span class="sheetBadge">TASK REPORT SHEET</span>
  </div>

  <div class="metaBox">
    <div class="metaRow">
      <div class="metaCell"><strong>Generated On:</strong> ${this.escapeHtml(this.todayDdMmYyyy)}</div>
      <div class="metaCell"><strong>Status Filter:</strong> ${this.escapeHtml(statusLabel)}</div>
    </div>
    <div class="metaRow">
      <div class="metaCell"><strong>Date Range:</strong> ${this.escapeHtml(fromLabel)} to ${this.escapeHtml(toLabel)}</div>
      <div class="metaCell">
        <strong>Summary:</strong> Total ${rows.length} (Completed: ${this.completedCount}, Working: ${workingCount}, Pending: ${this.pendingCount})
      </div>
    </div>
  </div>

  <div class="sectionTitle">TASK LIST (${rows.length})</div>

  <table>
    <thead>
      <tr>
        <th class="colSno">S.No</th>
        <th>Task Title</th>
        <th class="colDt">Due Date</th>
        <th class="colSt">Status</th>
      </tr>
    </thead>
    <tbody>
      ${tableRowsHtml}
    </tbody>
  </table>

  <div class="sheetFooter">
    <span>Task Reports</span>
    <span>Printed On: ${this.escapeHtml(this.todayDdMmYyyy)}</span>
  </div>
</body>
</html>`;

    const printFrame = document.createElement('iframe');
    printFrame.style.position = 'fixed';
    printFrame.style.width = '0';
    printFrame.style.height = '0';
    printFrame.style.border = '0';
    printFrame.setAttribute('aria-hidden', 'true');
    document.body.appendChild(printFrame);

    const frameDoc = printFrame.contentDocument || printFrame.contentWindow?.document;
    const frameWin = printFrame.contentWindow;
    if (!frameDoc || !frameWin) {
      document.body.removeChild(printFrame);
      return;
    }

    frameDoc.open();
    frameDoc.write(htmlDoc);
    frameDoc.close();

    const cleanupFrame = () => {
      if (printFrame.parentNode) {
        printFrame.parentNode.removeChild(printFrame);
      }
    };

    frameWin.addEventListener('afterprint', cleanupFrame, { once: true });
    setTimeout(() => {
      frameWin.focus();
      frameWin.print();
      setTimeout(cleanupFrame, 1500);
    }, 100);
  }

  /* ------------------------------------------------------------------------
     2.5 Date Parsing & Escaping Helpers
     ------------------------------------------------------------------------ */
  formatDdMmYyyy(value: string): string {
    const trimmed = (value || '').trim();
    if (/^\d{2}-\d{2}-\d{4}$/.test(trimmed)) {
      return trimmed;
    }
    const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (isoMatch) {
      return `${isoMatch[3]}-${isoMatch[2]}-${isoMatch[1]}`;
    }
    return trimmed || '-';
  }

  private parseTaskDate(value: string): number | null {
    const trimmed = (value || '').trim();
    const ddMmMatch = trimmed.match(/^(\d{2})-(\d{2})-(\d{4})$/);
    if (ddMmMatch) {
      return new Date(
        Number(ddMmMatch[3]),
        Number(ddMmMatch[2]) - 1,
        Number(ddMmMatch[1]),
        12,
        0,
        0,
        0
      ).getTime();
    }

    const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (isoMatch) {
      return new Date(
        Number(isoMatch[1]),
        Number(isoMatch[2]) - 1,
        Number(isoMatch[3]),
        12,
        0,
        0,
        0
      ).getTime();
    }

    return null;
  }

  private parseIsoDateStart(isoValue: string): number | null {
    const match = (isoValue || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) {
      return null;
    }
    return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 0, 0, 0, 0).getTime();
  }

  private parseIsoDateEnd(isoValue: string): number | null {
    const match = (isoValue || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) {
      return null;
    }
    return new Date(
      Number(match[1]),
      Number(match[2]) - 1,
      Number(match[3]),
      23,
      59,
      59,
      999
    ).getTime();
  }

  private toIsoDate(dateValue: Date): string {
    const yyyy = String(dateValue.getFullYear());
    const mm = String(dateValue.getMonth() + 1).padStart(2, '0');
    const dd = String(dateValue.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }

  private escapeHtml(value: string): string {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  private escapeCsv(value: string): string {
    const raw = String(value ?? '');
    const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
    const safe = neutralized.replace(/"/g, '""');
    return `"${safe}"`;
  }
}