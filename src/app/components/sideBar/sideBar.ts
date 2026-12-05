import { Component, Input } from '@angular/core';

interface NavItem {
  label: string;
  route: string;
  icon: string;
  exact: boolean;
}

@Component({
  selector: 'app-sidebar',
  standalone: false,
  templateUrl: './sideBar.html',
  styleUrls: ['./sideBar.css']
})
export class SidebarComponent {
  @Input() isCollapsed = false;

  readonly navItems: NavItem[] = [
    { label: 'Home', route: '/homePage', icon: 'bi-house-door', exact: true },
    { label: 'Tasks', route: '/tasks', icon: 'bi-list-task', exact: false },
    { label: 'Pending Tasks', route: '/pendingTasks', icon: 'bi-hourglass-split', exact: false },
    { label: 'Completed Tasks', route: '/completedTasks', icon: 'bi-check2-square', exact: false },
    { label: 'Task Reports', route: '/taskReports', icon: 'bi-bar-chart-line', exact: false },
    { label: 'Help Center', route: '/helpCenter', icon: 'bi-question-circle', exact: false },
    { label: 'Profile', route: '/profilePage', icon: 'bi-person-circle', exact: false }
  ];
}