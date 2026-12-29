import {
  BufferAttribute,
  CanvasTexture,
  Color,
  Group,
  Mesh,
  Quaternion,
  Scene,
  ShaderMaterial,
  SRGBColorSpace,
  Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { LIGHTING } from './lighting';
import { Pointer, StageColors, StageScene } from './stage';

/** Order follows the box sides: right, left, top, bottom, front, back. */
const WORDS = ['FRONT END', 'EDG ARS', 'DEVEL OPER', 'PUC ENS', 'SOFT WARE', 'BACK END'];
const TILE = 512;
const TURN_SECONDS = 0.55;
const AXES = ['x', 'y', 'z'] as const;

type Piece = { mesh: Mesh; place: Vector3; facing: Quaternion };
type Turn = { axis: 0 | 1 | 2; layer: number; direction: 1 | -1 };

const VERTEX = /* glsl */ `
  attribute vec2 aAtlas;
  attribute float aInner;
  varying vec2 vAtlas;
  varying float vInner;
  varying vec3 vNormal;
  varying vec3 vView;

  void main() {
    vec4 view = modelViewMatrix * vec4(position, 1.0);
    vAtlas = aAtlas;
    vInner = aInner;
    vNormal = normalMatrix * normal;
    vView = -view.xyz;
    gl_Position = projectionMatrix * view;
  }
`;

const FRAGMENT = /* glsl */ `
  uniform sampler2D uAtlas;
  uniform vec3 uEdge;
  varying vec2 vAtlas;
  varying float vInner;
  varying vec3 vNormal;
  varying vec3 vView;
  ${LIGHTING}

  void main() {
    vec3 base = mix(texture2D(uAtlas, vAtlas).rgb, uEdge, step(0.5, vInner));
    gl_FragColor = vec4(lit(base, normalize(vNormal), normalize(vView)), 1.0);
    #include <colorspace_fragment>
  }
`;

/** The six-word cube as a real 3D puzzle: it scrambles, solves itself, and can be dragged. */
export class WordCube implements StageScene {
  readonly scene = new Scene();
  private group = new Group();
  private pieces: Piece[] = [];
  private canvas = document.createElement('canvas');
  private atlas = new CanvasTexture(this.canvas);
  private material = new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: { uAtlas: { value: this.atlas }, uEdge: { value: new Color() } },
  });
  private queue: Turn[] = [];
  private turn?: Turn;
  private progress = 0;
  private rest = 2.5;
  private gap = 0;
  private gapSpeed = 0;
  private spin = { x: 0, y: 0 };
  private dragging = false;
  private size = 1;

  constructor(private calm = false) {
    this.canvas.width = TILE * 3;
    this.canvas.height = TILE * 2;
    this.atlas.colorSpace = SRGBColorSpace;
    this.atlas.anisotropy = 8;
    for (let x = -1; x <= 1; x++)
      for (let y = -1; y <= 1; y++)
        for (let z = -1; z <= 1; z++) {
          const place = new Vector3(x, y, z);
          const mesh = new Mesh(this.pieceGeometry(place), this.material);
          this.pieces.push({ mesh, place, facing: new Quaternion() });
          this.group.add(mesh);
        }
    this.group.rotation.set(0.5, -0.65, 0);
    this.scene.add(this.group);
    this.pose();
  }

  drag(dx: number, dy: number): void {
    this.dragging = true;
    this.spin = { x: dy * 0.008, y: dx * 0.008 };
    this.rotate(this.spin.x, this.spin.y);
  }

  drop(): void {
    this.dragging = false;
  }

  /** Throws the pieces apart. They spring back on their own. */
  burst(): void {
    this.gapSpeed += 9;
  }

  setColors({ ground, face, edge }: StageColors): void {
    this.material.uniforms['uEdge'].value.copy(edge);
    this.draw(ground, face, edge);
  }

  resize(width: number, height: number): void {
    this.size = Math.min(width * 0.46, height * 0.44) / 3;
    this.group.scale.setScalar(this.size);
  }

  update(dt: number, _time: number, pointer: Pointer): void {
    if (!this.dragging) {
      const drift = this.calm ? 0 : 0.3 * dt;
      const friction = Math.exp(-dt * 2.5);
      this.spin.x *= friction;
      this.spin.y *= friction;
      this.rotate(this.spin.x, this.spin.y + drift);
    }
    const near = pointer.inside && Math.hypot(pointer.x, pointer.y) < this.size * 2.6;
    const goal = near ? 0.24 : 0;
    this.gapSpeed += ((goal - this.gap) * 60 - this.gapSpeed * 8) * dt;
    this.gap = Math.max(-0.02, this.gap + this.gapSpeed * dt);
    if (!this.calm) this.play(dt);
    this.pose();
  }

  dispose(): void {
    this.pieces.forEach((piece) => piece.mesh.geometry.dispose());
    this.material.dispose();
    this.atlas.dispose();
  }

  private rotate(x: number, y: number): void {
    this.group.quaternion
      .premultiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), y))
      .premultiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), x))
      .normalize();
  }

  /** Mixes the cube with a few turns, then plays them backwards so the words return. */
  private play(dt: number): void {
    if (!this.turn) {
      this.rest -= dt;
      if (this.rest > 0) return;
      if (!this.queue.length) this.queue = this.scramble();
      this.turn = this.queue.shift();
      this.progress = 0;
    }
    if (!this.turn) return;
    this.progress = Math.min(1, this.progress + dt / TURN_SECONDS);
    if (this.progress < 1) return;

    const done = this.turn;
    const quarter = this.quarter(done, 1);
    for (const piece of this.layer(done)) {
      piece.place.applyQuaternion(quarter).round();
      piece.facing.premultiply(quarter).normalize();
    }
    this.turn = undefined;
    this.rest = this.queue.length ? 0.08 : 4;
  }

  private scramble(): Turn[] {
    const out = Array.from({ length: 5 }, (_, i): Turn => ({
      axis: ((i + Math.floor(Math.random() * 2)) % 3) as 0 | 1 | 2,
      layer: Math.floor(Math.random() * 3) - 1,
      direction: Math.random() < 0.5 ? 1 : -1,
    }));
    const back = [...out].reverse().map((t): Turn => ({ ...t, direction: t.direction === 1 ? -1 : 1 }));
    return [...out, ...back];
  }

  private layer(turn: Turn): Piece[] {
    return this.pieces.filter((p) => Math.round(p.place.getComponent(turn.axis)) === turn.layer);
  }

  private quarter(turn: Turn, amount: number): Quaternion {
    const axis = new Vector3().setComponent(turn.axis, 1);
    return new Quaternion().setFromAxisAngle(axis, (turn.direction * amount * Math.PI) / 2);
  }

  private pose(): void {
    const spread = 1 + this.gap;
    for (const { mesh, place, facing } of this.pieces) {
      mesh.position.copy(place).multiplyScalar(spread);
      mesh.quaternion.copy(facing);
    }
    if (!this.turn) return;
    const t = this.progress;
    const eased = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
    const partial = this.quarter(this.turn, eased);
    for (const { mesh } of this.layer(this.turn)) {
      mesh.position.applyQuaternion(partial);
      mesh.quaternion.premultiply(partial);
    }
  }

  private pieceGeometry(place: Vector3): RoundedBoxGeometry {
    const geometry = new RoundedBoxGeometry(0.98, 0.98, 0.98, 3, 0.07);
    const position = geometry.attributes['position'];
    const atlas = new Float32Array(position.count * 2);
    const inner = new Float32Array(position.count);
    const point = new Vector3();
    for (const { start, count, materialIndex: side = 0 } of geometry.groups) {
      const sign = side % 2 ? -1 : 1;
      const outer = place[AXES[side >> 1]] === sign;
      for (let i = start; i < start + count; i++) {
        point.fromBufferAttribute(position, i).add(place).divideScalar(3).addScalar(0.5);
        const { x, y, z } = point;
        const [u, v] = [
          [1 - z, y],
          [z, y],
          [x, 1 - z],
          [x, z],
          [x, y],
          [1 - x, y],
        ][side];
        atlas[i * 2] = ((side % 3) + u) / 3;
        atlas[i * 2 + 1] = ((side < 3 ? 1 : 0) + v) / 2;
        inner[i] = outer ? 0 : 1;
      }
    }
    geometry.setAttribute('aAtlas', new BufferAttribute(atlas, 2));
    geometry.setAttribute('aInner', new BufferAttribute(inner, 1));
    return geometry;
  }

  private draw(ground: Color, face: Color, edge: Color): void {
    const ctx = this.canvas.getContext('2d');
    if (!ctx) return;
    const [dark, light, green] = [ground, face, edge].map((c) => `#${c.getHexString()}`);
    WORDS.forEach((word, i) => {
      const x = (i % 3) * TILE;
      const y = Math.floor(i / 3) * TILE;
      const onGreen = i < 2;
      ctx.fillStyle = onGreen ? green : light;
      ctx.fillRect(x, y, TILE, TILE);
      ctx.fillStyle = onGreen ? '#07120b' : dark;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      word.split(' ').forEach((line, row) => {
        ctx.font = '100px Twilight';
        const fit = Math.min((100 * TILE * 0.84) / ctx.measureText(line).width, 270);
        ctx.font = `${fit}px Twilight`;
        const middle = TILE * (row ? 0.72 : 0.28);
        ctx.fillText(line, x + TILE / 2, y + middle + fit * 0.35);
      });
    });
    this.atlas.needsUpdate = true;
  }
}
