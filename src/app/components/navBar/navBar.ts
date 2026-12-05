import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { Router } from '@angular/router';

@Component({
  selector: 'app-navbar',
  standalone: false,
  templateUrl: './navBar.html',
  styleUrls: ['./navBar.css']
})
export class NavbarComponent implements OnInit {
  @Input() studentName = 'Zeyad Ahmad Karimi';
  @Output() toggleSidebarClick = new EventEmitter<void>();

  isDarkMode = false;

  constructor(private router: Router) {}

  ngOnInit(): void {
    this.isDarkMode = localStorage.getItem('darkMode') === 'true';
    document.body.classList.toggle('dark-mode', this.isDarkMode);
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
    localStorage.removeItem('loggedInUser');
    localStorage.removeItem('studentName');
    this.router.navigate(['/login']);
  }
}