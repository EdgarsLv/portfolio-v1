import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DataTexture,
  ExtrudeGeometry,
  FloatType,
  Group,
  Mesh,
  NearestFilter,
  Path,
  RGBAFormat,
  Scene,
  ShaderMaterial,
  Shape,
  Vector2,
} from 'three';
import { ASCENT, GLYPHS } from './glyphs';
import { LIGHTING } from './lighting';
import { Pointer, StageColors, StageScene } from './stage';

const DEPTH = 80;
const DUST = 70;
const REACH = 330;
const STIFFNESS = 42;
const DAMPING = 6.5;

type Shard = { x: number; y: number; z: number; dust: boolean };

const VERTEX = /* glsl */ `
  uniform sampler2D uState;
  attribute float aShard;
  attribute float aSide;
  varying vec3 vNormal;
  varying vec3 vView;
  varying float vSide;

  vec3 turn(vec3 p, vec3 r) {
    float angle = length(r);
    if (angle < 0.0001) return p;
    vec3 axis = r / angle;
    return p * cos(angle) + cross(axis, p) * sin(angle) + axis * dot(axis, p) * (1.0 - cos(angle));
  }

  void main() {
    int id = int(aShard + 0.5);
    vec4 place = texelFetch(uState, ivec2(id, 0), 0);
    vec3 spin = texelFetch(uState, ivec2(id, 1), 0).xyz;
    vec4 view = modelViewMatrix * vec4(turn(position, spin) * place.w + place.xyz, 1.0);
    vNormal = normalMatrix * turn(normal, spin);
    vView = -view.xyz;
    vSide = aSide;
    gl_Position = projectionMatrix * view;
  }
`;

const FRAGMENT = /* glsl */ `
  uniform vec3 uFace;
  uniform vec3 uEdge;
  varying vec3 vNormal;
  varying vec3 vView;
  varying float vSide;
  ${LIGHTING}

  void main() {
    gl_FragColor = vec4(lit(mix(uFace, uEdge, vSide), normalize(vNormal), normalize(vView)), 1.0);
    #include <colorspace_fragment>
  }
`;

/** A word whose letters are built from loose 3D shards that react to the pointer. */
export class ShardWord implements StageScene {
  readonly scene = new Scene();
  private group = new Group();
  private shards: Shard[] = [];
  private offset: Float32Array;
  private velocity: Float32Array;
  private rotation: Float32Array;
  private spin: Float32Array;
  private seed: Float32Array;
  private state: DataTexture;
  private material: ShaderMaterial;
  private mesh: Mesh;
  private width = 0;
  private scale = 1;
  private burst = 0;
  private lastPointer = { x: 0, y: 0 };

  /** `anchor` is the page's own heading. The 3D letters sit exactly on top of it. */
  constructor(
    word: string,
    private host: HTMLElement,
    private anchor: HTMLElement,
  ) {
    const geometry = this.build(word);
    const count = this.shards.length;
    this.offset = new Float32Array(count * 3);
    this.velocity = new Float32Array(count * 3);
    this.rotation = new Float32Array(count * 3);
    this.spin = new Float32Array(count * 3);
    this.seed = Float32Array.from({ length: count * 3 }, () => Math.random() * 2 - 1);
    this.state = new DataTexture(new Float32Array(count * 8), count, 2, RGBAFormat, FloatType);
    this.state.minFilter = this.state.magFilter = NearestFilter;
    this.material = new ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      uniforms: {
        uState: { value: this.state },
        uFace: { value: new Color() },
        uEdge: { value: new Color() },
      },
    });
    this.mesh = new Mesh(geometry, this.material);
    this.mesh.frustumCulled = false;
    this.group.add(this.mesh);
    this.scene.add(this.group);
    this.upload(0);
  }

  /** 0 is assembled, 1 is fully blown apart. */
  setBurst(amount: number): void {
    this.burst = amount;
  }

  /** A single shock from the centre. The springs then pull the word back together. */
  shatter(): void {
    this.shards.forEach((shard, i) => {
      if (shard.dust) return;
      const k = i * 3;
      const force = 1500 + 1300 * Math.abs(this.seed[k]);
      this.velocity[k] += (shard.x / this.width) * force * 1.6 + this.seed[k + 1] * 500;
      this.velocity[k + 1] += this.seed[k + 2] * force * 0.8;
      this.velocity[k + 2] += force * (0.5 + this.seed[k]);
      for (let a = 0; a < 3; a++) this.spin[k + a] += this.seed[k + a] * 11;
    });
  }

  setColors({ face, edge }: StageColors): void {
    this.material.uniforms['uFace'].value.copy(face);
    this.material.uniforms['uEdge'].value.copy(edge);
  }

  resize(): void {
    const host = this.host.getBoundingClientRect();
    const box = this.anchor.getBoundingClientRect();
    this.scale = parseFloat(getComputedStyle(this.anchor).fontSize) / 1000;
    const baseline = box.top + ASCENT * this.scale;
    const middle = baseline - 350 * this.scale;
    this.group.scale.setScalar(this.scale);
    this.group.position.set(
      box.left + box.width / 2 - host.left - host.width / 2,
      host.top + host.height / 2 - middle,
      -DEPTH * this.scale,
    );
  }

  update(dt: number, time: number, pointer: Pointer): void {
    const { offset, velocity, rotation, spin, seed, shards, burst } = this;
    const px = (pointer.x - this.group.position.x) / this.scale;
    const py = (pointer.y - this.group.position.y) / this.scale;
    const speed = Math.min(Math.hypot(px - this.lastPointer.x, py - this.lastPointer.y) / 60, 3);
    this.lastPointer = { x: px, y: py };
    const push = pointer.inside && burst < 0.4;
    const spread = burst ** 1.4;

    for (let i = 0; i < shards.length; i++) {
      const shard = shards[i];
      if (shard.dust) continue;
      const k = i * 3;
      let ax = 0;
      let ay = 0;
      let az = 0;

      if (push) {
        const dx = shard.x + offset[k] - px;
        const dy = shard.y + offset[k + 1] - py;
        const distance = Math.hypot(dx, dy);
        if (distance < REACH) {
          const force = (1 - distance / REACH) ** 2 * (5200 + 12000 * speed);
          const inverse = 1 / Math.max(distance, 20);
          ax = dx * inverse * force;
          ay = dy * inverse * force;
          az = force * (0.9 + seed[k + 2] * 0.6);
          for (let a = 0; a < 3; a++) spin[k + a] += seed[k + a] * force * 0.012 * dt;
        }
      }

      const goalX = (shard.x * 1.5 + seed[k] * 900) * spread;
      const goalY = seed[k + 1] * 2600 * spread;
      const goalZ = (seed[k + 2] * 0.5 + 0.5) * 5200 * spread;
      velocity[k] += (ax + (goalX - offset[k]) * STIFFNESS - velocity[k] * DAMPING) * dt;
      velocity[k + 1] += (ay + (goalY - offset[k + 1]) * STIFFNESS - velocity[k + 1] * DAMPING) * dt;
      velocity[k + 2] += (az + (goalZ - offset[k + 2]) * STIFFNESS - velocity[k + 2] * DAMPING) * dt;
      for (let a = 0; a < 3; a++) {
        const goal = seed[k + a] * 7 * spread;
        spin[k + a] += ((goal - rotation[k + a]) * STIFFNESS - spin[k + a] * DAMPING) * dt;
        offset[k + a] += velocity[k + a] * dt;
        rotation[k + a] += spin[k + a] * dt;
      }
    }

    const calm = pointer.inside ? 1 : 0;
    const ease = 1 - Math.exp(-dt * 4);
    const tiltY = calm * Math.max(-1, Math.min(1, pointer.x / 900)) * 0.22;
    const tiltX = calm * Math.max(-1, Math.min(1, -pointer.y / 600)) * 0.16;
    this.group.rotation.y += (tiltY - this.group.rotation.y) * ease;
    this.group.rotation.x += (tiltX - this.group.rotation.x) * ease;
    this.upload(time);
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.material.dispose();
    this.state.dispose();
  }

  private upload(time: number): void {
    const data = this.state.image.data as Float32Array;
    const row = this.shards.length * 4;
    const fade = 1 - Math.min(1, Math.max(0, (this.burst - 0.45) / 0.4));
    this.shards.forEach((shard, i) => {
      const k = i * 3;
      const t = i * 4;
      const [a, b, c] = [this.seed[k], this.seed[k + 1], this.seed[k + 2]];
      if (shard.dust) {
        data[t] = shard.x + Math.sin(time * 0.15 + a * 9) * 120;
        data[t + 1] = shard.y + Math.cos(time * 0.12 + b * 9) * 90 + this.burst * 900 * (1 + c);
        data[t + 2] = shard.z;
        data[t + 3] = 1;
        data[row + t] = time * a * 0.5 + b * 6;
        data[row + t + 1] = time * b * 0.5 + c * 6;
        data[row + t + 2] = c * 6;
      } else {
        data[t] = shard.x + this.offset[k];
        data[t + 1] = shard.y + this.offset[k + 1];
        data[t + 2] = shard.z + this.offset[k + 2] + Math.sin(time * 0.9 + shard.x * 0.0022) * 14;
        data[t + 3] = fade;
        data[row + t] = this.rotation[k];
        data[row + t + 1] = this.rotation[k + 1];
        data[row + t + 2] = this.rotation[k + 2];
      }
    });
    this.state.needsUpdate = true;
  }

  private build(word: string): BufferGeometry {
    const shapes: Shape[] = [];
    this.width = [...word].reduce((sum, letter) => sum + GLYPHS[letter].advance, 0);
    let pen = -this.width / 2;
    for (const letter of word) {
      for (const [outline, ...holes] of GLYPHS[letter].shards) {
        const points = this.points(outline);
        const xs = points.map((p) => p.x);
        const ys = points.map((p) => p.y);
        const x = (Math.min(...xs) + Math.max(...xs)) / 2;
        const y = (Math.min(...ys) + Math.max(...ys)) / 2;
        const centre = new Vector2(x, y);
        const shape = new Shape(points.map((p) => p.sub(centre)));
        shape.holes.push(...holes.map((h) => new Path(this.points(h).map((p) => p.sub(centre)))));
        shapes.push(shape);
        this.shards.push({ x: pen + x, y: y - 350, z: 0, dust: false });
      }
      pen += GLYPHS[letter].advance;
    }

    for (let i = 0; i < DUST; i++) {
      const size = 14 + Math.random() * 38;
      const start = Math.random() * 6;
      shapes.push(
        new Shape(
          [0, 1.7 + Math.random(), 3.6 + Math.random()].map(
            (a) => new Vector2(Math.cos(start + a) * size, Math.sin(start + a) * size),
          ),
        ),
      );
      this.shards.push({
        x: (Math.random() - 0.5) * 7000,
        y: (Math.random() - 0.5) * 3600,
        z: -400 - Math.random() * 3200,
        dust: true,
      });
    }

    const parts = shapes.map((shape, i) => {
      const dust = this.shards[i].dust;
      const part = new ExtrudeGeometry(shape, {
        depth: dust ? 10 : DEPTH,
        curveSegments: 1,
        bevelEnabled: !dust,
        bevelThickness: 5,
        bevelSize: 3,
        bevelOffset: -3,
        bevelSegments: 1,
      });
      part.translate(0, 0, dust ? -5 : -DEPTH / 2);
      return part;
    });

    const total = parts.reduce((sum, part) => sum + part.attributes['position'].count, 0);
    const position = new Float32Array(total * 3);
    const normal = new Float32Array(total * 3);
    const shardId = new Float32Array(total);
    const side = new Float32Array(total);
    let at = 0;
    parts.forEach((part, i) => {
      const count = part.attributes['position'].count;
      position.set(part.attributes['position'].array, at * 3);
      normal.set(part.attributes['normal'].array, at * 3);
      shardId.fill(i, at, at + count);
      const sides = part.groups.find((g) => g.materialIndex === 1);
      if (sides) side.fill(1, at + sides.start, at + sides.start + sides.count);
      if (this.shards[i].dust && i % 3) side.fill(1, at, at + count);
      at += count;
      part.dispose();
    });

    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(position, 3));
    geometry.setAttribute('normal', new BufferAttribute(normal, 3));
    geometry.setAttribute('aShard', new BufferAttribute(shardId, 1));
    geometry.setAttribute('aSide', new BufferAttribute(side, 1));
    return geometry;
  }

  private points(flat: number[]): Vector2[] {
    return Array.from({ length: flat.length / 2 }, (_, i) => new Vector2(flat[i * 2], flat[i * 2 + 1]));
  }
}
