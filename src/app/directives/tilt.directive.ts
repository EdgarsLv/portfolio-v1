import { Directive, ElementRef, inject } from '@angular/core';
import { prefersCalm } from '../stage/support';

/** Leans an element towards the mouse in 3D. */
@Directive({
  selector: '[appTilt]',
  host: {
    '[style.transition]': '"transform 0.5s cubic-bezier(0.2, 0.8, 0.2, 1)"',
    '(pointermove)': 'lean($event)',
    '(pointerleave)': 'reset()',
  },
})
export class TiltDirective {
  private element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  lean(event: PointerEvent): void {
    if (event.pointerType !== 'mouse' || prefersCalm()) return;
    const box = this.element.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width - 0.5;
    const y = (event.clientY - box.top) / box.height - 0.5;
    this.element.style.transform = `perspective(1100px) rotateX(${-y * 12}deg) rotateY(${x * 16}deg) scale(1.03)`;
  }

  reset(): void {
    this.element.style.transform = '';
  }
}
