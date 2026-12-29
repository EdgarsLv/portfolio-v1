import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  effect,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { ThemeService } from '../../services/theme.service';
import type { ShardWord } from '../../stage/shard-word';
import { has3d, prefersCalm } from '../../stage/support';

/**
 * Full-screen title. It starts as plain text, then the 3D version loads and takes
 * its place. Scrolling blows the letters apart to uncover the projected content.
 */
@Component({
  selector: 'app-shard-title',
  templateUrl: './shard-title.component.html',
  styleUrl: './shard-title.component.css',
  host: { '[class.animated]': 'animated' },
})
export class ShardTitleComponent {
  readonly word = input.required<string>();
  readonly before = input('');
  readonly after = input('');
  /** What screen readers announce. */
  readonly label = input.required<string>();

  protected readonly animated = has3d() && !prefersCalm();
  protected readonly live = signal(false);

  private pin = viewChild.required<ElementRef<HTMLElement>>('pin');
  private letters = viewChild.required<ElementRef<HTMLElement>>('letters');
  private host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private theme = inject(ThemeService);
  private title?: ShardWord;
  private refresh?: () => void;
  private destroyed = false;

  constructor() {
    const destroy = inject(DestroyRef);
    destroy.onDestroy(() => (this.destroyed = true));
    effect(() => {
      this.theme.theme();
      this.refresh?.();
    });
    afterNextRender(() => {
      if (!this.animated) return;
      const onScroll = () => this.onScroll();
      window.addEventListener('scroll', onScroll, { passive: true });
      destroy.onDestroy(() => window.removeEventListener('scroll', onScroll));
      this.start(destroy).catch((error) => console.warn('3D title unavailable, using text.', error));
    });
  }

  private async start(destroy: DestroyRef): Promise<void> {
    const [{ getStage }, { ShardWord }] = await Promise.all([
      import('../../stage/stage'),
      import('../../stage/shard-word'),
      document.fonts.load('100px Twilight'),
    ]);
    if (this.destroyed) return;
    const stage = getStage();
    const title = new ShardWord(this.word(), this.pin().nativeElement, this.letters().nativeElement);
    stage.mount(this.pin().nativeElement, title);
    this.title = title;
    this.refresh = () => stage.refreshColors();
    this.live.set(true);
    this.onScroll();
    const timer = setTimeout(() => title.shatter(), 350);
    destroy.onDestroy(() => {
      clearTimeout(timer);
      stage.unmount(title);
    });
  }

  private onScroll(): void {
    const travel = this.host.offsetHeight - this.pin().nativeElement.offsetHeight;
    const progress = Math.min(1, Math.max(0, -this.host.getBoundingClientRect().top / travel));
    this.host.style.setProperty('--progress', progress.toFixed(3));
    this.host.classList.toggle('open', progress > 0.45);
    this.title?.setBurst(progress);
  }
}
