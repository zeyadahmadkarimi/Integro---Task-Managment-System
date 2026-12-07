import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class ThemeService {
  private readonly darkModeClass = 'dark-mode';
  private readonly storageKey = 'integro_theme_mode';

  constructor() {
    this.syncSavedTheme();
  }

  initTheme(): void {
    this.syncSavedTheme();
  }

  private syncSavedTheme(): void {
    let savedMode: string | null = null;
    try {
      savedMode = localStorage.getItem(this.storageKey);
    } catch {}

    if (savedMode === 'dark') {
      this.setDarkMode();
    } else {
      this.setLightMode();
    }
  }

  setLightMode(): void {
    try {
      localStorage.setItem(this.storageKey, 'light');
    } catch {}

    if (typeof document !== 'undefined' && document.body) {
      document.body.classList.remove(this.darkModeClass);
      document.body.setAttribute('data-theme', 'light');
    }
  }

  setDarkMode(): void {
    try {
      localStorage.setItem(this.storageKey, 'dark');
    } catch {}

    if (typeof document !== 'undefined' && document.body) {
      document.body.classList.add(this.darkModeClass);
      document.body.setAttribute('data-theme', 'dark');
    }
  }

  toggleTheme(): void {
    if (this.isDarkMode()) {
      this.setLightMode();
    } else {
      this.setDarkMode();
    }
  }

  isDarkMode(): boolean {
    if (typeof document !== 'undefined' && document.body) {
      return document.body.classList.contains(this.darkModeClass);
    }
    return false;
  }

  resetOnLogout(): void {
    this.setLightMode();
  }
}