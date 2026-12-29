import { DestroyRef, Directive, ElementRef, afterNextRender, inject } from '@angular/core';

/** Slides an element in the first time it is scrolled into view. */
@Directive({ selector: '[appReveal]', host: { class: 'reveal' } })
export class RevealDirective {
  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destroy = inject(DestroyRef);
    afterNextRender(() => {
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) return;
          element.classList.add('shown');
          observer.disconnect();
        },
        { rootMargin: '0px 0px -12% 0px' },
      );
      observer.observe(element);
      destroy.onDestroy(() => observer.disconnect());
    });
  }
}
