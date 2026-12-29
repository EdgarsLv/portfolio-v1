import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { AppComponent } from './app.component';
import { routes } from './app.routes';

describe('AppComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [provideRouter(routes)],
    }).compileComponents();
  });

  for (const [url, title] of [
    ['/', 'Edgars Pucens | Software Developer'],
    ['/about', 'About | Edgars Pucens'],
    ['/projects', 'Projects | Edgars Pucens'],
  ]) {
    it(`should open ${url}`, async () => {
      const fixture = TestBed.createComponent(AppComponent);
      fixture.autoDetectChanges();
      await TestBed.inject(Router).navigateByUrl(url);
      await fixture.whenStable();
      expect(document.title).toBe(title);
      expect(fixture.nativeElement.querySelectorAll('h1').length).toBe(1);
    });
  }
});
