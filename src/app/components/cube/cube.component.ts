import { Component, DestroyRef, ElementRef, afterNextRender, effect, inject } from '@angular/core';
import { ThemeService } from '../../services/theme.service';
import { has3d, prefersCalm } from '../../stage/support';
import type { WordCube } from '../../stage/word-cube';

/** A draggable 3D cube. Purely decorative, so it is hidden from screen readers. */
@Component({
  selector: 'app-cube',
  template: '',
  styleUrl: './cube.component.css',
  host: {
    'aria-hidden': 'true',
    '(pointerdown)': 'grab($event)',
    '(pointermove)': 'move($event)',
    '(pointerup)': 'release()',
    '(pointercancel)': 'release()',
  },
})
export class CubeComponent {
  private host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private theme = inject(ThemeService);
  private cube?: WordCube;
  private refresh?: () => void;
  private destroyed = false;
  private last?: { x: number; y: number; moved: number };

  constructor() {
    const destroy = inject(DestroyRef);
    destroy.onDestroy(() => (this.destroyed = true));
    effect(() => {
      this.theme.theme();
      this.refresh?.();
    });
    afterNextRender(() => {
      if (!has3d()) return;
      this.start(destroy).catch((error) => console.warn('3D cube unavailable.', error));
    });
  }

  grab(event: PointerEvent): void {
    this.host.setPointerCapture(event.pointerId);
    this.last = { x: event.clientX, y: event.clientY, moved: 0 };
  }

  move(event: PointerEvent): void {
    if (!this.last) return;
    const dx = event.clientX - this.last.x;
    const dy = event.clientY - this.last.y;
    this.last = {
      x: event.clientX,
      y: event.clientY,
      moved: this.last.moved + Math.hypot(dx, dy),
    };
    this.cube?.drag(dx, dy);
  }

  release(): void {
    if (this.last && this.last.moved < 6) this.cube?.burst();
    this.last = undefined;
    this.cube?.drop();
  }

  private async start(destroy: DestroyRef): Promise<void> {
    const [{ getStage }, { WordCube }] = await Promise.all([
      import('../../stage/stage'),
      import('../../stage/word-cube'),
      document.fonts.load('100px Twilight'),
    ]);
    if (this.destroyed) return;
    const stage = getStage();
    const cube = new WordCube(prefersCalm());
    stage.mount(this.host, cube);
    this.cube = cube;
    this.refresh = () => stage.refreshColors();
    this.host.classList.add('live');
    destroy.onDestroy(() => stage.unmount(cube));
  }
}
