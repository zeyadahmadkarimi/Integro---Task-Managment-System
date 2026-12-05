import { Component, HostListener, OnDestroy, OnInit } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { filter } from 'rxjs/operators';

@Component({
  selector: 'app-root',
  standalone: false,
  template: `
    <router-outlet *ngIf="isAuthPage"></router-outlet>

    <div
      *ngIf="!isAuthPage"
      class="portal-shell"
      [class.sidebar-collapsed]="isSidebarCollapsed"
      [class.mobile-sidebar-open]="isMobileSidebarOpen"
    >
      <app-navbar (toggleSidebarClick)="toggleSidebar()"></app-navbar>

      <div class="portal-body">
        <div
          class="mobile-backdrop"
          *ngIf="isMobileSidebarOpen"
          (click)="closeMobileSidebar()"
        ></div>

        <app-sidebar
          [isCollapsed]="isSidebarCollapsed"
          [isMobileOpen]="isMobileSidebarOpen"
          (optionSelected)="closeMobileSidebar()"
        ></app-sidebar>

        <main class="main-content-area">
          <router-outlet></router-outlet>
        </main>
      </div>
    </div>
  `,
  styles: [`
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
      font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Arial, sans-serif;
    }

    .portal-body {
      flex: 1;
      display: flex;
      min-width: 0;
      min-height: calc(100vh - 58px);
    }

    .main-content-area {
      flex: 1;
      min-width: 0;
      max-width: 100%;
      padding: 18px 20px;
      box-sizing: border-box;
      overflow-x: clip;
    }

    .mobile-backdrop {
      display: none;
    }

    @media (max-width: 820px) {
      .main-content-area {
        width: 100%;
        padding: 12px;
      }

      .mobile-backdrop {
        display: block;
        position: fixed;
        top: 0;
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
  isSidebarCollapsed = false;
  isMobileSidebarOpen = false;
  isAuthPage = false;

  private routerSub: Subscription | null = null;

  constructor(private router: Router) {
    this.updateAuthRouteState(this.router.url);
  }

  @HostListener('window:resize')
  onResize(): void {
    if (window.innerWidth > 820) {
      this.isMobileSidebarOpen = false;
    }
  }

  ngOnInit(): void {
    document.body.classList.toggle('dark-mode', localStorage.getItem('darkMode') === 'true');

    this.routerSub = this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => {
        this.updateAuthRouteState(event.urlAfterRedirects);
        this.isMobileSidebarOpen = false;
      });
  }

  ngOnDestroy(): void {
    this.routerSub?.unsubscribe();
  }

  toggleSidebar(): void {
    if (window.innerWidth <= 820) {
      this.isMobileSidebarOpen = !this.isMobileSidebarOpen;
    } else {
      this.isSidebarCollapsed = !this.isSidebarCollapsed;
    }
  }

  closeMobileSidebar(): void {
    this.isMobileSidebarOpen = false;
  }

  private updateAuthRouteState(url: string): void {
    const cleanPath = url.split('?')[0].split('#')[0];
    this.isAuthPage = cleanPath === '/login' || cleanPath === '/';
  }
}