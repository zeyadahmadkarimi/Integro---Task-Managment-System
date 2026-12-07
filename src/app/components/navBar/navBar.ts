import {
  Component, EventEmitter, Inject, Input, OnChanges, OnDestroy, OnInit, Output, SimpleChanges
}
from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { filter } from 'rxjs/operators';
import { ThemeService } from '../../services/theme.service';

interface ActiveUserSession {
  id?: number;
  email?: string;
  firstName?: string;
  lastName?: string;
}

interface MobileNavItem {
  label: string;
  icon: string;
  route: string;
  exact?: boolean;
}

@Component({
  selector: 'app-navbar',
  standalone: false,
  templateUrl: './navBar.html',
  styleUrls: ['./navBar.css']
})
export class NavbarComponent implements OnInit, OnChanges, OnDestroy {
  private readonly sessionStorageKey = 'integro_active_user';

  @Input() username = '';
  @Output() toggleSidebarClick = new EventEmitter<void>();

  isDarkMode = false;
  private routerSub: Subscription | null = null;

  readonly mobileNavItems: MobileNavItem[] = [
    { label: 'Home', icon: 'bi-house-door', route: '/homePage', exact: true },
    { label: 'Tasks', icon: 'bi-list-check', route: '/tasks' },
    { label: 'Pending', icon: 'bi-hourglass-split', route: '/pendingTasks' },
    { label: 'Completed', icon: 'bi-check2-square', route: '/completedTasks' },
    { label: 'Reports', icon: 'bi-bar-chart-line', route: '/taskReports' },
    { label: 'Profile', icon: 'bi-person-circle', route: '/profilePage' }
  ];

  constructor(
    private router: Router,
    @Inject(ThemeService) private themeService: ThemeService
  ) {}

  ngOnInit(): void {
    this.themeService.initTheme();
    this.isDarkMode = this.themeService.isDarkMode();
    this.loadLoggedInUserName();

    this.routerSub = this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe(() => {
        this.isDarkMode = this.themeService.isDarkMode();
        this.loadLoggedInUserName();
        this.scrollToTopOnRouteChange();
      });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['username']) {
      this.loadLoggedInUserName();
    }
  }

  ngOnDestroy(): void {
    this.routerSub?.unsubscribe();
    this.routerSub = null;
  }

  private scrollToTopOnRouteChange(): void {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      return;
    }

    requestAnimationFrame(() => {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;

      const scrollableSelectors = [
        '.portal-main',
        '.portal-content',
        '.main-content',
        '.content-area',
        '.page-container'
      ];

      scrollableSelectors.forEach((selector) => {
        document.querySelectorAll<HTMLElement>(selector).forEach((el) => {
          el.scrollTop = 0;
          el.scrollLeft = 0;
        });
      });
    });
  }

  private loadLoggedInUserName(): void {
    const rawUser =
      sessionStorage.getItem(this.sessionStorageKey) ||
      localStorage.getItem(this.sessionStorageKey);

    if (!rawUser) {
      this.username = '';
      return;
    }

    try {
      const user: ActiveUserSession = JSON.parse(rawUser);
      const fullName = [user.firstName, user.lastName]
        .map((part) => (part || '').trim())
        .filter(Boolean)
        .join(' ');

      if (fullName) {
        this.username = fullName;
      } else if (user.email) {
        this.username = user.email.trim();
      } else {
        this.username = '';
      }
    } catch {
      this.username = '';
    }
  }

  toggleDarkMode(): void {
    this.themeService.toggleTheme();
    this.isDarkMode = this.themeService.isDarkMode();
  }

  onToggleSidebar(): void {
    this.toggleSidebarClick.emit();
  }

  onLogout(): void {
    this.themeService.resetOnLogout();
    this.isDarkMode = false;
    this.username = '';

    try {
      localStorage.removeItem(this.sessionStorageKey);
      localStorage.removeItem('loggedInUser');
      localStorage.removeItem('studentName');
    } catch {}

    try {
      sessionStorage.removeItem(this.sessionStorageKey);
      sessionStorage.removeItem('loggedInUser');
      sessionStorage.removeItem('studentName');
    } catch {}

    this.router.navigate(['/login'], { replaceUrl: true });
  }
}