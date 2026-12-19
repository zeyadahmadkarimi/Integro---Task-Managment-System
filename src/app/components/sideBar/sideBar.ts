
import {
  Component,
  EventEmitter,
  Input,
  OnInit,
  OnDestroy,
  Output
} from '@angular/core';

import { Router, NavigationEnd } from '@angular/router';
import { Subscription } from 'rxjs';
import { filter } from 'rxjs/operators';

import { ThemeService } from '../../services/theme.service';

@Component({
  selector: 'app-sidebar',
  standalone: false,
  templateUrl: './sideBar.html',
  styleUrls: ['./sideBar.css']
})
export class SidebarComponent implements OnInit, OnDestroy {

  @Input() isCollapsed = false;
  @Input() isMobileOpen = false;

  @Output() optionSelected = new EventEmitter<void>();

  expandedMenu: string | null = null;

  private routerSubscription?: Subscription;

  constructor(
    private themeService: ThemeService,
    private router: Router
  ) {}

  ngOnInit(): void {

    if (!this.themeService.isDarkMode()) {
      this.themeService.setLightMode();
    }

    this.updateExpandedMenu(this.router.url);

    this.routerSubscription = this.router.events
      .pipe(
        filter(
          (event): event is NavigationEnd =>
            event instanceof NavigationEnd
        )
      )
      .subscribe(event => {
        this.updateExpandedMenu(event.urlAfterRedirects);
      });
  }

  // Open or close submenu
  toggleMenu(menuName: string): void {

    if (this.isCollapsed && !this.isMobileOpen) {
      return;
    }

    this.expandedMenu =
      this.expandedMenu === menuName
        ? null
        : menuName;
  }

  // Handle submenu option selection
  onOptionClick(): void {

    if (!this.themeService.isDarkMode()) {
      this.themeService.setLightMode();
    }

    this.optionSelected.emit();
  }

  // Expand parent menu according to current route
  private updateExpandedMenu(url: string): void {

    const currentPath = url
      .split('?')[0]
      .split('#')[0];

    // Task Management routes
    if (
      [
        '/tasks',
        '/pendingTasks',
        '/completedTasks',
        '/trash'
      ].includes(currentPath)
    ) {
      this.expandedMenu = 'tasks';
    }

    // Productivity routes
    else if (currentPath === '/taskReports') {
      this.expandedMenu = 'productivity';
    }

    // Account and Support routes
    else if (
      [
        '/helpCenter',
        '/profilePage'
      ].includes(currentPath)
    ) {
      this.expandedMenu = 'account';
    }

    else {
      this.expandedMenu = null;
    }
  }

  ngOnDestroy(): void {
    this.routerSubscription?.unsubscribe();
  }
}
