import { expect, test } from 'bun:test';
import type Phaser from 'phaser';
import { Trail } from '../assets/map/atlas/Trail.ts';
import type { Zone } from '../src/content/schema.ts';
import { Ferry } from '../src/ui/world/ferry.ts';
import { Party } from '../src/ui/world/walker.ts';
import { attire } from '../src/ui/world/link.ts';

/** 只記錄遊戲物件的變化，不開 WebGL。用正式隊伍走過陸地、航線和岸邊。 */
function voyage(still = false) {
  const images: Picture[] = [];
  const scene = {
    time: { now: 0 }, scene: { key: 'kingdom' }, events: { once() {} },
    textures: { exists: () => true },
    add: { image(x: number, y: number, key: string) {
      const img = new Picture(x, y, key);
      images.push(img);
      return img;
    } },
  };
  class Picture {
    scene = scene; frame = { name: '__BASE' };
    visible = true; alpha = 1; flipX = false; rotation = 0; depth = 0;
    width = 384; height = 384; scaleX = 1; scaleY = 1; originY = 0;
    cuts = 0; top = 0; bottom = 0;
    texture: { key: string };
    constructor(public x: number, public y: number, key: string) {
      this.texture = { key };
      if (key === 'player') this.height = 768;
    }
    setTexture(key: string, frame?: number) { this.texture.key = key; this.frame.name = String(frame ?? '__BASE'); return this; }
    setFrame(name: string) { this.frame.name = name; return this; }
    setFlipY() { return this; }
    setScale(k: number) { this.scaleX = this.scaleY = k; return this; }
    setPosition(x: number, y: number) { this.x = x; this.y = y; return this; }
    setRotation(a: number) { this.rotation = a; return this; }
    setOrigin(_: number, y: number) { this.originY = y; return this; }
    setFlipX(b: boolean) { this.flipX = b; return this; }
    setAlpha(a: number) { this.alpha = a; return this; }
    setDepth(d: number) { this.depth = d; return this; }
    setVisible(b: boolean) { this.visible = b; return this; }
    setCrop(_: number, y: number, w: number, h: number) { this.cuts++; this.top = y; this.bottom = y+h; return this; }
    setTint() { return this; }
    setDisplaySize() { return this; }
  }
  const stage = scene as unknown as Phaser.Scene;
  const party = new Party(stage, 0, 0, 64, still);
  const ferry = new Ferry(stage, party, still);
  const hull = images.at(-3)!, rim = images.at(-2)!, rider = images.at(-1)!;
  const move = (x: number, y: number, sea = true, t = 250) => ferry.moveTo(x, y, 16, false, sea, t);
  return { images, party, hull, rider, rim, move, stage };
}

test('走路中上船、轉向、頂岸停住，乘客與船沿共軸，直航不重做裁切', () => {
  const { images, party, hull, rider, rim, move } = voyage();
  move(6, 0, false);
  expect(party.hero.texture.key).toEndWith('~walk');
  move(8, 0);
  expect(images.filter(i => i.visible && i.alpha)).toEqual([hull, rim, rider]);
  expect(rider.texture.key).toBe('player-side');
  expect(rider.bottom).toBeLessThan(722);
  for (let i = 1; i <= 100; i++) {
    move(8 + i, i, true, i * 16);
    for (const img of [hull, rim]) {
      expect([img.x, img.y, img.rotation]).toEqual([rider.x, rider.y, rider.rotation]);
    }
    expect(rim.top).toBe(rim.height * hull.originY);
    expect(rider.depth).toBeGreaterThan(hull.depth);
    expect(rider.depth).toBeLessThan(rim.depth);
  }
  expect([rim.cuts, rider.cuts]).toEqual([1, 1]);
  move(106, 100);
  move(106, 100);
  expect([hull.flipX, rider.flipX, rim.flipX]).toEqual([true, true, true]);
  move(106, 96);
  move(106, 96);
  // 船保持船首朝上，背向乘客的皮包應在畫面右側。
  expect([hull.texture.key, hull.flipX, rider.texture.key, rider.flipX]).toEqual(['life-boat-back', false, 'player-back', true]);
  move(106, 98);
  expect([hull.texture.key, rider.texture.key, rider.flipX]).toEqual(['life-boat-front', 'player', false]);
  move(106, 102, false);
  expect([hull.visible, rider.visible, rim.visible]).toEqual([false, false, false]);
  expect(party.hero.visible).toBe(true);
  expect(party.hero.texture.key).toBe('player~walk');
  expect([party.guide.alpha, party.dragon.alpha]).toEqual([1, 1]);
});

test('航線讀檔立即搭船，減少動態時不晃，靠岸尊重同行狀態', () => {
  const { party, rider, hull, move } = voyage(true);
  move(0, 0);
  expect([hull.visible, hull.texture.key, rider.texture.key]).toEqual([true, 'life-boat-front', 'player']);
  move(-10, 0);
  expect([hull.rotation, rider.rotation, rider.y]).toEqual([0, 0, -12]);
  const original = { ...attire };
  try {
    attire.resting = attire.away = true;
    move(-11, 0, false);
    expect([party.hero.visible, party.guide.visible, party.dragon.visible]).toEqual([true, false, false]);
    expect(party.hero.flipX).toBe(true);
  } finally { Object.assign(attire, original); }
});

test('雪地慢走、停步、轉向再加速，30、60、120 格的落腳位置相同，雪花跟腳步同一格出現', () => {
  function walk(fps: number) {
    const { party, images, stage } = voyage();
    const snow = { rows: ['......'], ground: 'snow' } as Zone;
    const trail = new Trail(stage, 0, 0, 24, snow);
    const marks = images.slice(-28), steps: number[][] = [];
    let x = 0, y = 0;
    const dt = 1000 / fps;
    for (const [vx, vy] of [[30, 0], [0, 0], [0, 76], [136, 0]] as const) {
      for (let i = 0; i < fps; i++) {
        x += vx / fps; y += vy / fps;
        party.moveTo(x, y, dt);
        const next = marks[steps.length]!;
        trail.update(x, y, '', dt, party.steps);
        expect(next.visible).toBe(!!party.steps.landed);
        if (party.steps.landed) {
          expect(next.frame.name).toBe('snow');
          const frame = Number(party.hero.frame.name);
          expect(frame < 12 ? -1 : 1).toBe(party.steps.landed);
          steps.push([party.steps.landed, Math.round(x - (vx ? party.steps.overrun : 0)), Math.round(y - (vy ? party.steps.overrun : 0))]);
        }
      }
    }
    expect([Math.round(party.x), Math.round(party.y)]).toEqual([166, 76]);
    expect(steps.length).toBeGreaterThan(8);
    expect(steps.every(([side], i) => side === (i % 2 ? -1 : 1))).toBeTrue();
    return steps;
  }
  const slow = walk(30);
  expect(walk(60)).toEqual(slow);
  expect(walk(120)).toEqual(slow);
});

test('靠回橋面原地受阻時夥伴不踏步，登船清空步伐，靠岸不補播海上的腳步聲', () => {
  const { party, move } = voyage();
  party.constrain = p => { p.x = 0; p.y = 0; };
  for (let i = 1; i <= 70; i++) move(i * 2, 0, false);
  expect([party.dragon.texture.key, party.guide.texture.key].some(k => k.endsWith('~walk'))).toBeFalse();
  expect(party.steps.distance).toBeGreaterThan(0);
  move(144, 0);
  move(244, 0);
  expect([party.steps.distance, party.steps.landed]).toEqual([0, 0]);
  move(246, 0, false);
  expect(party.steps.landed).toBe(0);
});
