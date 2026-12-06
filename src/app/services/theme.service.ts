import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class ThemeService {
  private readonly darkModeClass = 'dark-mode';

  constructor() {
    this.setLightMode();
  }

  setLightMode(): void {
    document.body.classList.remove(this.darkModeClass);
  }

  setDarkMode(): void {
    document.body.classList.add(this.darkModeClass);
  }

  toggleTheme(): void {
    if (this.isDarkMode()) {
      this.setLightMode();
    } else {
      this.setDarkMode();
    }
  }

  isDarkMode(): boolean {
    return document.body.classList.contains(this.darkModeClass);
  }

  resetOnLogout(): void {
    this.setLightMode();
  }
}