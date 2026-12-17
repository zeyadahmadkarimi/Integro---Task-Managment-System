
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

    /* =================================
       MAIN APPLICATION
    ================================= */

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

      font-family:
        'Segoe UI',
        -apple-system,
        BlinkMacSystemFont,
        Roboto,
        Arial,
        sans-serif;
    }

    /* =================================
       PORTAL BODY
    ================================= */

    .portal-body {
      flex: 1;
      display: flex;

      min-width: 0;
      min-height: calc(100vh - 58px);

      position: relative;
    }

    /* =================================
       MAIN CONTENT
    ================================= */

    .main-content-area {
      flex: 1;

      min-width: 0;
      max-width: 100%;

      padding: 18px 20px;

      box-sizing: border-box;
      overflow-x: clip;
    }

    /* =================================
       MOBILE BACKDROP
    ================================= */

    .mobile-backdrop {
      display: none;
    }

    /* =================================
       DARK MODE
    ================================= */

    :host-context(body.dark-mode) .portal-shell {
      background-color: #09090b;
      color: #f4f4f5;
    }

    /* =================================
       MOBILE RESPONSIVE
    ================================= */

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

  /* =================================
     SIDEBAR STATES
  ================================= */

  isSidebarCollapsed = false;
  isMobileSidebarOpen = false;

  /* =================================
     AUTHENTICATION STATE
  ================================= */

  isAuthPage = false;

  private routerSub: Subscription | null = null;

  constructor(private router: Router) {
    this.updateAuthRouteState(this.router.url);
  }

  /* =================================
     WINDOW RESIZE
  ================================= */

  @HostListener('window:resize')
  onResize(): void {

    if (window.innerWidth > 820) {
      this.isMobileSidebarOpen = false;
    }

  }

  /* =================================
     COMPONENT INITIALIZATION
  ================================= */

  ngOnInit(): void {

    document.body.classList.toggle(
      'dark-mode',
      localStorage.getItem('darkMode') === 'true'
    );

    this.routerSub = this.router.events
      .pipe(
        filter(
          (event): event is NavigationEnd =>
            event instanceof NavigationEnd
        )
      )
      .subscribe((event) => {

        this.updateAuthRouteState(event.urlAfterRedirects);

        // Close mobile drawer after navigation
        if (window.innerWidth <= 820) {
          this.isMobileSidebarOpen = false;
        }

      });

  }

  /* =================================
     COMPONENT DESTRUCTION
  ================================= */

  ngOnDestroy(): void {
    this.routerSub?.unsubscribe();
  }

  /* =================================
     SIDEBAR TOGGLE
  ================================= */

  toggleSidebar(): void {

    if (window.innerWidth <= 820) {

      // Mobile: Open / Close Drawer
      this.isMobileSidebarOpen = !this.isMobileSidebarOpen;

    } else {

      // Desktop: Collapse / Expand Sidebar
      this.isSidebarCollapsed = !this.isSidebarCollapsed;

    }

  }

  /* =================================
     SIDEBAR OPTION SELECTED
  ================================= */

  handleSidebarOptionSelected(): void {

    if (window.innerWidth <= 820) {

      // Mobile: Close sidebar after selection
      this.isMobileSidebarOpen = false;

    }

    // Desktop: Keep sidebar open
  }

  /* =================================
     CLOSE MOBILE SIDEBAR
  ================================= */

  closeMobileSidebar(): void {
    this.isMobileSidebarOpen = false;
  }

  /* =================================
     AUTHENTICATION ROUTE CHECK
  ================================= */

  private updateAuthRouteState(url: string): void {

    const cleanPath = url
      .split('?')[0]
      .split('#')[0];

    this.isAuthPage =
      cleanPath === '/login' ||
      cleanPath === '/';

  }

}
