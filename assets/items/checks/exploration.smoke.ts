/** 整合驗證。先套同目錄的 exploration.patch，再讀正式物品與地圖資料。 */
import { expect, test } from 'bun:test';
import type Phaser from 'phaser';
import base from '../../../src/content/gear.json';
import named from '../../../src/content/items.json';
import { files } from '../../../src/content/goods/index.ts';
import { itemFileSchema, type Gear } from '../../../src/content/schema.ts';
import { charted, SIGHT } from '../../../src/engine/chart.ts';
import { CAP } from '../../../src/engine/gear.ts';
import { apply, berries, BERRY, REWARD, type Content, type GameAction } from '../../../src/save/actions.ts';
import { defaultSave, type SaveData } from '../../../src/save/types.ts';
import { content, sets } from '../../../src/ui/content.ts';
import { trekOn, walk } from '../../../src/ui/road/walk.ts';
import { perksIn } from '../../../src/ui/useBattle.ts';
import { Blank } from '../../../src/ui/world/walker.ts';
import { mist } from '../../maps/expedition/mist.ts';

const gear = [named, base, ...files].flatMap(f => itemFileSchema.parse(f).items).filter((x): x is Gear => x.kind === 'gear');
const now = new Date('2026-12-25T01:00:00Z');
const book: Content = {
  ...content,
  question: () => ({ word: 'apple', subject: 'english', answer: 0, difficulty: 1 }),
  chest: (_, name) => ({ coins: 0, items: name === 'empty' ? [] : [BERRY, BERRY] }),
  ending: (_, name) => ({ coins: 0, items: [BERRY], quest: name === 'quest' }),
};
const act = (s: SaveData, a: GameAction) => apply(s, a, now, book);
function wear(...ids: string[]) {
  let s = defaultSave('小旅人', 3);
  for (const item of ids) {
    s.inventory.push({ item, count: 1 });
    const next = act(s, { type: 'equip', item });
    expect(next.refused, item).toBeNull();
    s = next.save;
  }
  return s;
}

function stride(s: SaveData, guided: boolean) {
  const t = trekOn(0, undefined);
  if (guided) t.target = 'ahead';
  for (let n = 0; n < 20; n++) walk(t, .05, { x: guided ? 0 : 1, y: 0 }, perksIn(s).pace);
  return t.x;
}

for (const i of gear) {
  if (i.perk.kind === 'pace' || i.curse?.side.kind === 'pace') test('走路與帶路的實際距離符合裝備說明，解咒後不再減速：' + i.name, () => {
    const s = wear(i.id), change = (i.perk.kind === 'pace' ? i.perk.amount : 0) - (i.curse?.side.kind === 'pace' ? i.curse.side.amount : 0);
    for (const guided of [true, false]) {
      const normal = stride(wear(), guided);
      expect(stride(s, guided)).toBeCloseTo(normal * (1 + change));
      if (i.curse) {
        const clean = act(s, { type: 'lift', item: i.id }).save;
        expect(stride(clean, guided)).toBeCloseTo(normal * (i.perk.kind === 'pace' ? 1 + i.perk.amount : 1));
      }
    }
  });

  if (i.perk.kind === 'sight') test('原地換裝會退霧，城鎮地圖與長路也看得更遠：' + i.name, () => {
    const sight = perksIn(wear(i.id)).sight;
    expect(sight).toBeCloseTo(i.perk.amount);
    const sheet = new Uint8ClampedArray(100 * 100 * 4);
    const img = { x: 0, y: 0, setOrigin() { return this; }, setDisplaySize() { return this; }, setDepth() { return this; }, setAlpha() { return this; } };
    const canvas = { width: 100, height: 100, context: { createImageData: () => ({ width: 100, height: 100, data: sheet }), putImageData() {} }, refresh() {} };
    const fog = new Blank({ textures: { exists: () => false, createCanvas: () => canvas }, add: { image: () => img } } as unknown as Phaser.Scene, 'test', 100, 100, 1, .8);
    const shade = () => sheet.reduce((sum, n, k) => sum + (k % 4 === 3 ? n : 0), 0);
    fog.wipe(50, 50, 32);
    const before = shade();
    fog.wipe(50, 50, 32 * (1 + sight));
    expect(shade()).toBeLessThan(before);
    const far = SIGHT * (1 + sight / 2);
    expect(charted([[0, 0]], far, 0)).toBe(false);
    expect(charted([[0, 0]], far, 0, sight)).toBe(true);
    const t = trekOn(0, undefined), previous = structuredClone(t);
    const distances: number[] = [];
    const g = { createLinearGradient(x: number) { distances.push(x); return { addColorStop() {} }; }, fillRect() {} };
    for (const bonus of [0, sight]) mist(g as unknown as CanvasRenderingContext2D, 0, 0, 0, 320, 560, t.max, t.depths, bonus);
    expect(distances[1]).toBeCloseTo(distances[0]! * (1 + sight));
    expect(t).toEqual(previous);
  });

  if (i.perk.kind === 'berry') test('實際星莓入袋，結局和箱內多顆只加一次，重領不多給：' + i.name, () => {
    const s = wear(i.id);
    const events: GameAction[] = [
      { type: 'win', foe: 'stone-ox' }, { type: 'dictate', id: 'spell', text: 'apple' },
      { type: 'survey', place: 'hill' }, { type: 'ending', chapter: 'trip', ending: 'main' },
      { type: 'ending', chapter: 'trip', ending: 'quest' }, { type: 'open', zone: 'hill', object: 'box' },
    ];
    for (const event of events) {
      const plain = act(wear(), event), paid = act(s, event);
      expect(plain.refused).toBeNull();
      expect(berries(paid.save)).toBe(berries(plain.save) + i.perk.amount);
      expect(berries(paid.save) - berries(s)).toBe(paid.gains.berries + paid.gains.items.filter(id => id === BERRY).length);
      let again = act(paid.save, event);
      if (event.type === 'win') {
        expect(again.gains.berries).toBe(REWARD.practiceBerries + i.perk.amount);
        again = act(again.save, event);
      }
      expect(again.gains.berries).toBe(0);
    }
  });
}

test('戰利品不加在購買、空箱、答錯、路上遭遇，兩件裝備能合用', () => {
  const s = wear('net-menders-mitts', 'sheep-bell');
  s.player.coins = 50;
  expect(act(s, { type: 'survey', place: 'hill' }).gains.berries).toBe(REWARD.surveyBerries + CAP.berry);
  expect(berries(act(s, { type: 'buy', shop: 'lantern', item: BERRY }).save)).toBe(berries(s) + 1);
  expect(act(s, { type: 'open', zone: 'hill', object: 'empty' }).gains.berries).toBe(0);
  expect(act(s, { type: 'win', foe: 'stone-ox', road: true }).gains.berries).toBe(0);
  expect(act(s, { type: 'dictate', id: 'spell', text: 'pear' }).gains.berries).toBe(0);
});

test('旅人行裝湊齊才加快，裝備疊加不超過速度上限', () => {
  const normal = stride(wear(), true);
  for (const set of sets) for (const bonus of set.bonus) {
    if (bonus.perk.kind !== 'pace') continue;
    const parts = gear.filter(i => i.set === set.id).slice(0, bonus.pieces);
    if (parts.length < bonus.pieces) continue;
    for (const n of [bonus.pieces - 1, bonus.pieces]) {
      const worn = parts.slice(0, n);
      const base = worn.reduce((sum, g) => sum + (g.perk.kind === 'pace' ? g.perk.amount : 0), 0);
      expect(stride(wear(...worn.map(g => g.id)), true)).toBeCloseTo(normal * (1 + base + (n === bonus.pieces ? bonus.perk.amount : 0)));
    }
  }
  const top = wear('road-map', 'conch-bell', 'stamping-boots', 'oar-leather-vest');
  top.progress.tempered['road-map'] = 2;
  expect(stride(top, true)).toBeCloseTo(normal * (1 + CAP.pace));
});
