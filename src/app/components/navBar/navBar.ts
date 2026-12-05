import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { Router } from '@angular/router';

interface ActiveUserSession {
  id?: number;
  email?: string;
  firstName?: string;
  lastName?: string;
}

@Component({
  selector: 'app-navbar',
  standalone: false,
  templateUrl: './navBar.html',
  styleUrls: ['./navBar.css']
})
export class NavbarComponent implements OnInit {
  private readonly sessionStorageKey = 'integro_active_user';

  @Input() username = '';
  @Output() toggleSidebarClick = new EventEmitter<void>();

  isDarkMode = false;

  constructor(private router: Router) {}

  ngOnInit(): void {
    this.isDarkMode = localStorage.getItem('darkMode') === 'true';
    document.body.classList.toggle('dark-mode', this.isDarkMode);
    this.loadLoggedInUserName();
  }

  private loadLoggedInUserName(): void {
    const rawUser =
      sessionStorage.getItem(this.sessionStorageKey) ||
      localStorage.getItem(this.sessionStorageKey);

    if (!rawUser) return;

    try {
      const user: ActiveUserSession = JSON.parse(rawUser);
      const fullName = [user.firstName, user.lastName]
        .map((part) => (part || '').trim())
        .filter(Boolean)
        .join(' ');

      if (fullName) {
        this.username = fullName;
      } else if (user.email) {
        this.username = user.email;
      }
    } catch {
      // Keep existing username if JSON parsing fails
    }
  }

  toggleDarkMode(): void {
    this.isDarkMode = !this.isDarkMode;
    localStorage.setItem('darkMode', String(this.isDarkMode));
    document.body.classList.toggle('dark-mode', this.isDarkMode);
  }

  onToggleSidebar(): void {
    this.toggleSidebarClick.emit();
  }

  onLogout(): void {
    localStorage.removeItem(this.sessionStorageKey);
    sessionStorage.removeItem(this.sessionStorageKey);
    localStorage.removeItem('loggedInUser');
    localStorage.removeItem('studentName');
    this.router.navigate(['/login'], { replaceUrl: true });
  }
}