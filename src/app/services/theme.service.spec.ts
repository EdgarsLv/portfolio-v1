import { TestBed } from '@angular/core/testing';
import { ThemeService } from './theme.service';

describe('ThemeService', () => {
  beforeEach(() => localStorage.removeItem('theme'));
  afterEach(() => localStorage.removeItem('theme'));

  it('should start dark', () => {
    expect(TestBed.inject(ThemeService).theme()).toBe('dark-theme');
    expect(document.body.classList).toContain('dark-theme');
  });

  it('should switch and remember the theme', () => {
    TestBed.inject(ThemeService).toggleTheme();
    expect(document.body.classList).toContain('light-theme');
    expect(document.body.classList).not.toContain('dark-theme');
    expect(localStorage.getItem('theme')).toBe('light-theme');
  });

  it('should restore a saved theme', () => {
    localStorage.setItem('theme', 'light-theme');
    expect(TestBed.inject(ThemeService).theme()).toBe('light-theme');
  });
});
