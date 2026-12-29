import { Color, PerspectiveCamera, Scene, WebGLRenderer } from 'three';

export type Pointer = {
  /** Position in pixels from the centre of the host, y pointing up. */
  x: number;
  y: number;
  inside: boolean;
};

export type StageColors = { ground: Color; face: Color; edge: Color };

export interface StageScene {
  readonly scene: Scene;
  resize(width: number, height: number): void;
  setColors(colors: StageColors): void;
  update(dt: number, time: number, pointer: Pointer): void;
  dispose(): void;
}

const FOV = 35;
const MAX_RATIO = 1.75;
/** The scene pauses once less than this share of it is on screen. */
const MIN_VISIBLE = 0.25;

/**
 * One WebGL canvas for the whole site. Pages borrow it, so moving between them
 * does not create a new GPU context. At depth 0, one unit is one CSS pixel.
 */
class Stage {
  private renderer = new WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  private camera = new PerspectiveCamera(FOV, 1, 10, 10000);
  private pointer: Pointer = { x: 0, y: 0, inside: false };
  private host?: HTMLElement;
  private view?: StageScene;
  private rect = { width: 0, height: 0 };
  private ratio = Math.min(window.devicePixelRatio, MAX_RATIO);
  private visible = false;
  private frame = 0;
  private last = 0;
  private slowFrames = 0;

  private resizes = new ResizeObserver(() => this.resize());
  private sightings = new IntersectionObserver(
    (entries) => {
      this.visible = entries[entries.length - 1].intersectionRatio >= MIN_VISIBLE;
      this.toggle();
    },
    { threshold: [0, MIN_VISIBLE] },
  );

  constructor() {
    const canvas = this.renderer.domElement;
    canvas.className = 'stage-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    document.addEventListener('visibilitychange', () => this.toggle());
    window.addEventListener('pointermove', (e) => this.track(e), { passive: true });
    document.documentElement.addEventListener('pointerleave', () => (this.pointer.inside = false));
    window.addEventListener('pointerup', (e) => {
      if (e.pointerType !== 'mouse') this.pointer.inside = false;
    });
  }

  mount(host: HTMLElement, view: StageScene): void {
    this.release();
    this.host = host;
    this.view = view;
    this.refreshColors();
    host.append(this.renderer.domElement);
    this.resize();
    this.resizes.observe(host);
    this.sightings.observe(host);
  }

  unmount(view: StageScene): void {
    if (this.view === view) this.release();
  }

  refreshColors(): void {
    const css = getComputedStyle(document.body);
    const read = (name: string) => new Color(css.getPropertyValue(name).trim());
    this.view?.setColors({ ground: read('--bg'), face: read('--face'), edge: read('--green') });
  }

  private release(): void {
    this.resizes.disconnect();
    this.sightings.disconnect();
    this.visible = false;
    this.toggle();
    this.view?.dispose();
    this.renderer.domElement.remove();
    this.view = undefined;
    this.host = undefined;
  }

  private resize(): void {
    if (!this.host || !this.view) return;
    const { clientWidth: width, clientHeight: height } = this.host;
    if (!width || !height) return;
    this.rect = { width, height };
    this.renderer.setPixelRatio(this.ratio);
    this.renderer.setSize(width, height);
    const distance = height / 2 / Math.tan((FOV * Math.PI) / 360);
    this.camera.aspect = width / height;
    this.camera.near = distance * 0.02;
    this.camera.far = distance * 5;
    this.camera.position.z = distance;
    this.camera.updateProjectionMatrix();
    this.view.resize(width, height);
    this.renderer.render(this.view.scene, this.camera);
  }

  private track(event: PointerEvent): void {
    if (!this.host || !this.visible) return;
    const box = this.host.getBoundingClientRect();
    this.pointer.x = event.clientX - box.left - box.width / 2;
    this.pointer.y = box.top + box.height / 2 - event.clientY;
    this.pointer.inside =
      Math.abs(this.pointer.x) < box.width / 2 && Math.abs(this.pointer.y) < box.height / 2;
  }

  /** Renders only while the canvas is on screen and the tab is open. */
  private toggle(): void {
    const run = this.visible && !document.hidden && !!this.view;
    if (run && !this.frame) {
      this.last = performance.now();
      this.frame = requestAnimationFrame((now) => this.tick(now));
    } else if (!run && this.frame) {
      cancelAnimationFrame(this.frame);
      this.frame = 0;
    }
  }

  private tick(now: number): void {
    this.frame = requestAnimationFrame((next) => this.tick(next));
    if (!this.view) return;
    const elapsed = now - this.last;
    this.last = now;
    this.view.update(Math.min(elapsed / 1000, 1 / 30), now / 1000, this.pointer);
    this.renderer.render(this.view.scene, this.camera);
    this.adapt(elapsed);
  }

  /** Lowers the resolution on devices that cannot hold about 45 frames a second. */
  private adapt(elapsed: number): void {
    this.slowFrames = Math.max(0, this.slowFrames + (elapsed > 22 ? 1 : -1));
    if (this.slowFrames > 40 && this.ratio > 0.75) {
      this.ratio = Math.max(0.75, this.ratio - 0.35);
      this.slowFrames = 0;
      this.renderer.setPixelRatio(this.ratio);
      this.renderer.setSize(this.rect.width, this.rect.height);
    }
  }
}

let stage: Stage | undefined;

export const getStage = (): Stage => (stage ??= new Stage());
