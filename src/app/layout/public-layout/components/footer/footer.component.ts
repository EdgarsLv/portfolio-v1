import { Component, DestroyRef, afterNextRender, inject, signal } from '@angular/core';

const RIGA_TIME = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  timeZone: 'Europe/Riga',
});

@Component({
  selector: 'app-footer',
  templateUrl: './footer.component.html',
  styleUrl: './footer.component.css',
})
export class FooterComponent {
  protected readonly time = signal(RIGA_TIME.format());
  protected readonly year = new Date().getFullYear();
  protected readonly shareLabel = signal('Share this site');

  constructor() {
    const destroy = inject(DestroyRef);
    afterNextRender(() => {
      const timer = setInterval(() => this.time.set(RIGA_TIME.format()), 1000);
      destroy.onDestroy(() => clearInterval(timer));
    });
  }

  /** Opens the system share sheet, or copies the link where there is none. */
  async share(): Promise<void> {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: document.title, url });
      } else {
        await navigator.clipboard.writeText(url);
        this.shareLabel.set('Link copied');
      }
    } catch (error) {
      if ((error as DOMException).name !== 'AbortError') this.shareLabel.set("Couldn't share the link");
    }
  }
}
