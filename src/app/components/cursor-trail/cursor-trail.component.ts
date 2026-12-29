import { Component, DestroyRef, ElementRef, afterNextRender, inject } from '@angular/core';
import { prefersCalm } from '../../stage/support';

type Chip = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  angle: number;
  turn: number;
  flip: number;
  life: number;
  green: boolean;
};

const LIMIT = 90;
const SPACING = 16;
const TAIL_MS = 260;

/** Shards that break off behind the mouse. Draws nothing, and costs nothing, while the mouse is still. */
@Component({
  selector: 'app-cursor-trail',
  template: '',
  styles: `
    :host {
      display: contents;
    }
  `,
})
export class CursorTrailComponent {
  private chips: Chip[] = [];
  private tail: { x: number; y: number; at: number }[] = [];
  private frame = 0;
  private last = 0;
  private canvas = document.createElement('canvas');
  private ctx = this.canvas.getContext('2d');

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destroy = inject(DestroyRef);
    afterNextRender(() => {
      const mouse = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
      if (!this.ctx || !mouse || prefersCalm()) return;
      this.canvas.setAttribute('aria-hidden', 'true');
      this.canvas.style.cssText =
        'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:60';
      host.append(this.canvas);
      const listen = new AbortController();
      const options = { passive: true, signal: listen.signal };
      window.addEventListener('resize', () => this.resize(), options);
      window.addEventListener('pointermove', (e) => this.move(e), options);
      this.resize();
      destroy.onDestroy(() => {
        listen.abort();
        cancelAnimationFrame(this.frame);
      });
    });
  }

  private resize(): void {
    const ratio = Math.min(window.devicePixelRatio, 1.5);
    this.canvas.width = window.innerWidth * ratio;
    this.canvas.height = window.innerHeight * ratio;
    this.ctx?.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  private move(event: PointerEvent): void {
    if (event.pointerType !== 'mouse') return;
    const now = performance.now();
    const { clientX: x, clientY: y } = event;
    const from = this.tail.at(-1);
    this.tail.push({ x, y, at: now });
    if (from) {
      const distance = Math.hypot(x - from.x, y - from.y);
      const count = Math.min(5, Math.floor(distance / SPACING + Math.random()));
      for (let i = 0; i < count && this.chips.length < LIMIT; i++) {
        const t = Math.random();
        this.chips.push({
          x: from.x + (x - from.x) * t,
          y: from.y + (y - from.y) * t,
          vx: (x - from.x) * 2.2 + (Math.random() - 0.5) * 150,
          vy: (y - from.y) * 2.2 + (Math.random() - 0.5) * 150,
          size: 4 + Math.random() * 10,
          angle: Math.random() * 6.3,
          turn: (Math.random() - 0.5) * 9,
          flip: Math.random() * 6.3,
          life: 1,
          green: Math.random() < 0.65,
        });
      }
    }
    if (!this.frame) {
      this.last = now;
      this.frame = requestAnimationFrame((time) => this.draw(time));
    }
  }

  private draw(now: number): void {
    const ctx = this.ctx!;
    const dt = Math.min(Math.max(now - this.last, 0) / 1000, 0.05);
    this.last = now;
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    const css = getComputedStyle(document.body);
    const [green, face] = [css.getPropertyValue('--green'), css.getPropertyValue('--face')];

    this.tail = this.tail.filter((p) => now - p.at < TAIL_MS);
    ctx.fillStyle = green;
    this.ribbon(ctx, now);

    this.chips = this.chips.filter((c) => c.life > 0);
    for (const c of this.chips) {
      c.life -= dt * 1.25;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.vx *= 1 - 2.4 * dt;
      c.vy = c.vy * (1 - 2.4 * dt) + 260 * dt;
      c.angle += c.turn * dt;
      c.flip += c.turn * 1.4 * dt;
      const size = c.size * Math.min(1, Math.max(0, c.life) * 1.8);
      const [cos, sin, squash] = [Math.cos(c.angle), Math.sin(c.angle), Math.cos(c.flip)];
      ctx.fillStyle = c.green ? green : face;
      ctx.beginPath();
      for (const [px, py] of [
        [-0.9, -0.5],
        [1.1, -0.2],
        [-0.1, 0.9],
      ]) {
        const [x, y] = [px * size, py * size * squash];
        ctx.lineTo(c.x + x * cos - y * sin, c.y + x * sin + y * cos);
      }
      ctx.fill();
    }

    const busy = this.chips.length > 0 || this.tail.length > 1;
    this.frame = busy ? requestAnimationFrame((time) => this.draw(time)) : 0;
    if (!busy) ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  }

  /** A tapering blade that follows the pointer. */
  private ribbon(ctx: CanvasRenderingContext2D, now: number): void {
    const points = this.tail;
    if (points.length < 3) return;
    const left: [number, number][] = [];
    const right: [number, number][] = [];
    for (let i = 1; i < points.length; i++) {
      const [a, b] = [points[i - 1], points[i]];
      const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const width = 5 * (1 - (now - b.at) / TAIL_MS);
      const nx = (-(b.y - a.y) / length) * width;
      const ny = ((b.x - a.x) / length) * width;
      left.push([b.x + nx, b.y + ny]);
      right.unshift([b.x - nx, b.y - ny]);
    }
    ctx.beginPath();
    for (const [x, y] of [...left, ...right]) ctx.lineTo(x, y);
    ctx.fill();
  }
}
