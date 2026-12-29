import { Color, Mesh } from 'three';
import { GLYPHS } from './glyphs';
import { ShardWord } from './shard-word';
import { Pointer } from './stage';
import { WordCube } from './word-cube';

const away: Pointer = { x: 0, y: 0, inside: false };
const colors = { ground: new Color('#000'), face: new Color('#fff'), edge: new Color('#0f0') };

describe('3D scenes', () => {
  it('should have shards for every letter used in a title', () => {
    for (const letter of 'EDGARSCRAFT') expect(GLYPHS[letter]?.shards.length).toBeGreaterThan(10);
  });

  it('should pull a shattered word back together', () => {
    const element = document.createElement('div');
    const word = new ShardWord('EDGARS', element, element);
    const offset = word['offset'] as Float32Array;
    const furthest = () => Math.max(...offset.map(Math.abs));
    word.shatter();
    for (let i = 0; i < 10; i++) word.update(1 / 60, i / 60, away);
    expect(furthest()).toBeGreaterThan(50);
    for (let i = 0; i < 300; i++) word.update(1 / 60, i / 60, away);
    expect(furthest()).toBeLessThan(1);
    word.dispose();
  });

  it('should return every cube piece to its place after a full round', () => {
    const cube = new WordCube();
    cube.setColors(colors);
    const places = () => cube['pieces'].map((p) => p.place.toArray().map((n) => n + 0));
    const start = places();
    for (let i = 0; i < 60 * 4; i++) cube.update(1 / 60, 0, away);
    expect(places()).not.toEqual(start);
    while (cube['queue'].length || cube['turn']) cube.update(1 / 60, 0, away);
    expect(places()).toEqual(start);
    for (const { facing } of cube['pieces']) expect(Math.abs(facing.w)).toBeCloseTo(1, 5);
    expect(cube.scene.children[0].children.every((c) => c instanceof Mesh)).toBeTrue();
    cube.dispose();
  });
});
