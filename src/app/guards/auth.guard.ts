import { Injectable } from '@angular/core';
import { CanActivate, Router, UrlTree } from '@angular/router';

@Injectable({
  providedIn: 'root'
})
export class AuthGuard implements CanActivate {
  private readonly sessionStorageKey = 'integro_active_user';

  constructor(private router: Router) {}

  canActivate(): boolean | UrlTree {
    const rawUser =
      localStorage.getItem(this.sessionStorageKey) ||
      sessionStorage.getItem(this.sessionStorageKey);

    if (rawUser) {
      try {
        const parsed = JSON.parse(rawUser);
        if (parsed && (parsed.email || parsed.id)) {
          return true;
        }
      } catch {
        // Invalid JSON in storage
      }
    }

    return this.router.createUrlTree(['/login']);
  }
}