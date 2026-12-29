import { Injectable, signal } from '@angular/core';

export type Theme = 'dark-theme' | 'light-theme';

const STORAGE_KEY = 'theme';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly current = signal<Theme>(this.saved());
  readonly theme = this.current.asReadonly();

  constructor() {
    this.apply(this.current());
  }

  toggleTheme(): void {
    const next = this.current() === 'dark-theme' ? 'light-theme' : 'dark-theme';
    this.apply(next);
    this.current.set(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Storage can be blocked. The theme still works for this visit.
    }
  }

  private apply(theme: Theme): void {
    document.body.classList.remove('dark-theme', 'light-theme');
    document.body.classList.add(theme);
  }

  private saved(): Theme {
    try {
      return localStorage.getItem(STORAGE_KEY) === 'light-theme' ? 'light-theme' : 'dark-theme';
    } catch {
      return 'dark-theme';
    }
  }
}
