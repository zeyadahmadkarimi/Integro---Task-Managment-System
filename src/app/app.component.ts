import { Component, OnDestroy, OnInit } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { filter } from 'rxjs/operators';

@Component({
  selector: 'app-root',
  standalone: false,
  template: `
    <router-outlet *ngIf="isAuthPage"></router-outlet>

    <div *ngIf="!isAuthPage" class="portal-shell" [class.sidebar-collapsed]="isSidebarCollapsed">
      <app-navbar (toggleSidebarClick)="toggleSidebar()"></app-navbar>

      <div class="portal-body">
        <app-sidebar [isCollapsed]="isSidebarCollapsed"></app-sidebar>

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
      display: flex;
      flex-direction: column;
      background-color: #f4f6f9;
      color: #1e293b;
      font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Arial, sans-serif;
    }

    .portal-body {
      flex: 1;
      display: flex;
      min-height: calc(100vh - 58px);
    }

    .main-content-area {
      flex: 1;
      min-width: 0;
      padding: 18px 20px;
      box-sizing: border-box;
    }
  `]
})
export class AppComponent implements OnInit, OnDestroy {
  isSidebarCollapsed = false;
  isAuthPage = false;

  private routerSub: Subscription | null = null;

  constructor(private router: Router) {
    this.updateAuthRouteState(this.router.url);
  }

  ngOnInit(): void {
    document.body.classList.toggle('dark-mode', localStorage.getItem('darkMode') === 'true');

    this.routerSub = this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => {
        this.updateAuthRouteState(event.urlAfterRedirects);
      });
  }

  ngOnDestroy(): void {
    this.routerSub?.unsubscribe();
  }

  toggleSidebar(): void {
    this.isSidebarCollapsed = !this.isSidebarCollapsed;
  }

  private updateAuthRouteState(url: string): void {
    const cleanPath = url.split('?')[0].split('#')[0];
    this.isAuthPage = cleanPath === '/login' || cleanPath === '/';
  }
}