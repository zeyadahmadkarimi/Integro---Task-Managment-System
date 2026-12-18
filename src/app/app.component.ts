
import {
  Component,
  HostListener,
  OnDestroy,
  OnInit
} from '@angular/core';

import {
  NavigationEnd,
  Router
} from '@angular/router';

import { Subscription } from 'rxjs';
import { filter } from 'rxjs/operators';

@Component({
  selector: 'app-root',
  standalone: false,

  template: `
    <!-- Authentication Pages -->
    <router-outlet *ngIf="isAuthPage"></router-outlet>

    <!-- Main Application Layout -->
    <div
      *ngIf="!isAuthPage"
      class="portal-shell"
      [class.sidebar-collapsed]="isSidebarCollapsed"
      [class.mobile-sidebar-open]="isMobileSidebarOpen"
    >

      <!-- Navbar -->
      <app-navbar
        (toggleSidebarClick)="toggleSidebar()"
      ></app-navbar>

      <div class="portal-body">

        <!-- Mobile Backdrop -->
        <div
          class="mobile-backdrop"
          *ngIf="isMobileSidebarOpen"
          (click)="closeMobileSidebar()"
        ></div>

        <!-- Sidebar -->
        <app-sidebar
          [isCollapsed]="isSidebarCollapsed"
          [isMobileOpen]="isMobileSidebarOpen"
          (optionSelected)="handleSidebarOptionSelected()"
        ></app-sidebar>

        <!-- Main Content -->
        <main class="main-content-area">
          <router-outlet></router-outlet>
        </main>

      </div>
    </div>
  `,

  styles: [`

    /* Main Application */
    .portal-shell {
      box-sizing: border-box;
      min-height: 100vh;
      width: 100%;
      max-width: 100%;
      overflow-x: clip;

      display: flex;
      flex-direction: column;

      background-color: #f4f6f9;
      color: #1e293b;

      font-family: 'Segoe UI',
        -apple-system,
        BlinkMacSystemFont,
        Roboto,
        Arial,
        sans-serif;
    }

    /* Portal Body */
    .portal-body {
      flex: 1;
      display: flex;

      min-width: 0;
      min-height: calc(100vh - 58px);

      position: relative;
    }

    /* Main Content */
    .main-content-area {
      flex: 1;

      min-width: 0;
      max-width: 100%;

      padding: 18px 20px;

      box-sizing: border-box;
      overflow-x: clip;
    }

    /* Mobile Backdrop */
    .mobile-backdrop {
      display: none;
    }

    /* Dark Mode */
    :host-context(body.dark-mode) .portal-shell {
      background-color: #09090b;
      color: #f4f4f5;
    }

    /* Mobile Responsive */
    @media (max-width: 820px) {

      .portal-body {
        padding-top: 58px;
        box-sizing: border-box;
      }

      .main-content-area {
        width: 100%;
        padding: 12px;
      }

      .mobile-backdrop {
        display: block;

        position: fixed;

        top: 58px;
        left: 0;
        right: 0;
        bottom: 0;

        background-color: rgba(0, 0, 0, 0.45);

        z-index: 140;
      }

    }

  `]
})

export class AppComponent implements OnInit, OnDestroy {

  /* =====================================
     SIDEBAR STATES
  ===================================== */

  // Desktop: Sidebar collapsed by default
  isSidebarCollapsed = true;

  // Mobile: Drawer closed by default
  isMobileSidebarOpen = false;


  /* =====================================
     AUTHENTICATION STATE
  ===================================== */

  isAuthPage = false;

  private routerSub: Subscription | null = null;


  /* =====================================
     CONSTRUCTOR
  ===================================== */

  constructor(private router: Router) {
    this.updateAuthRouteState(this.router.url);
  }


  /* =====================================
     WINDOW RESIZE
  ===================================== */

  @HostListener('window:resize')
  onResize(): void {

    if (window.innerWidth > 820) {

      // Close mobile drawer when switching to desktop
      this.isMobileSidebarOpen = false;

    }

  }


  /* =====================================
     COMPONENT INITIALIZATION
  ===================================== */

  ngOnInit(): void {

    // Restore saved theme
    document.body.classList.toggle(
      'dark-mode',
      localStorage.getItem('darkMode') === 'true'
    );

    // Listen for route changes
    this.routerSub = this.router.events
      .pipe(
        filter(
          (event): event is NavigationEnd =>
            event instanceof NavigationEnd
        )
      )
      .subscribe((event) => {

        this.updateAuthRouteState(
          event.urlAfterRedirects
        );

        // Close drawer after navigation on mobile
        if (window.innerWidth <= 820) {
          this.isMobileSidebarOpen = false;
        }

      });

  }


  /* =====================================
     COMPONENT DESTRUCTION
  ===================================== */

  ngOnDestroy(): void {

    this.routerSub?.unsubscribe();

  }


  /* =====================================
     SIDEBAR TOGGLE
  ===================================== */

  toggleSidebar(): void {

    if (window.innerWidth <= 820) {

      // Mobile: Toggle drawer
      this.isMobileSidebarOpen =
        !this.isMobileSidebarOpen;

    } else {

      // Desktop: Collapse / Expand sidebar
      this.isSidebarCollapsed =
        !this.isSidebarCollapsed;

    }

  }


  /* =====================================
     SIDEBAR OPTION SELECTED
  ===================================== */

  handleSidebarOptionSelected(): void {

    if (window.innerWidth <= 820) {

      // Mobile: Close drawer after selection
      this.isMobileSidebarOpen = false;

    }

    // Desktop: Keep sidebar open
    // No collapse action here

  }


  /* =====================================
     CLOSE MOBILE SIDEBAR
  ===================================== */

  closeMobileSidebar(): void {

    this.isMobileSidebarOpen = false;

  }


  /* =====================================
     AUTHENTICATION ROUTE CHECK
  ===================================== */

  private updateAuthRouteState(url: string): void {

    const cleanPath = url
      .split('?')[0]
      .split('#')[0];

    this.isAuthPage =
      cleanPath === '/login' ||
      cleanPath === '/';

  }

}
