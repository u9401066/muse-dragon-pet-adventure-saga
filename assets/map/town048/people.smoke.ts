import { expect, test } from 'bun:test';
import { files } from '../../../src/content/maps/index.ts';
import { files as tasks } from '../../../src/content/quests/index.ts';
import { questSchema, zoneSchema } from '../../../src/content/schema.ts';
import type Phaser from 'phaser';
import { face } from '../../../src/ui/world/walker.ts';
import { bodyOf, SHEETS, townSheets } from '../../../src/ui/world/props.ts';
import { PEOPLE } from '../../../src/ui/art.ts';
import { PER_METER } from '../scale.ts';
import { neighbourScale } from './people.ts';

const zones = files.map(f => zoneSchema.parse(f));
const quests = tasks.map(f => questSchema.parse(f));

/** 還沒說出名字以前和說出以後是同一個人；雙胞胎本來就長得一樣 */
const who = (name: string) => (name === '安琪' ? PEOPLE.安妮! : PEOPLE[name] ?? name);

test('同一場景的住民含任務加人，異名人物不重複使用同一套立牌', () => {
  const repeats: string[] = [];
  for (const z of zones) {
    const extra = quests.filter(q => q.zone === z.id).flatMap(q => q.adds ?? []);
    for (const room of [z, ...z.rooms ?? []]) {
      const actors = new Map<string,string>();
      for (const o of [...room.objects,...extra.filter(o => (o.room ?? z.id) === room.id)]) {
        if (o.kind !== 'npc') continue;
        const key = bodyOf(o);
        if (!key.startsWith('npc-')) continue;
        if (actors.has(key) && actors.get(key) !== who(o.name)) repeats.push(room.id+' '+key+' '+o.name);
        actors.set(key,who(o.name));
      }
    }
  }
  expect(repeats).toEqual([]);
});

test('正式圖保留原比例，借圖按實際人物身高縮放，隱藏身分的旅人只露背影', () => {
  const people = [...zones.flatMap(z => [z,...z.rooms ?? []].flatMap(r => r.objects)), ...quests.flatMap(q => q.adds ?? [])];
  const get = (name: string) => people.find(o => o.kind === 'npc' && o.name === name)!;
  const bram = get('小布');
  expect(bodyOf(bram)).toBe('npc-bram');
  expect(neighbourScale(bram,bodyOf(bram))).toBeUndefined();
  expect(bodyOf(get('戴帽子的人'))).toBe('npc-slip-hat');
  const cook = get('伙房的大嬸');
  expect(bodyOf(cook)).not.toBe('npc-innkeeper');
  for (const [name,pixels,metres] of [['提水的小學徒',168,1.30],['艾文',227,1.72],['莉茲',209,1.62]] as const) {
    const o = get(name);
    expect(neighbourScale(o,bodyOf(o))! * pixels).toBeCloseTo(metres*PER_METER);
    expect(neighbourScale(o,'npc-special')).toBeUndefined();
  }
});

test('向左時木梭、臂巾、繩子與鑰匙留在原側，沒畫左向的同伴仍可轉身', () => {
  for (const body of ['npc-pena', 'npc-sabin', 'npc-gant', 'npc-duen', 'npc-bram', 'player']) {
    const independent = !['npc-bram','player'].includes(body);
    const loaded = new Set(body === 'player' ? [body, 'player-back', 'player-side'] : townSheets([body]));
    expect(loaded.has(body + '-left')).toBe(independent);
    if (independent) expect(townSheets([])).not.toContain(body + '-left');
    const picture = {
      scene: { textures: { exists: (key: string) => loaded.has(key) } },
      texture: { key: body }, flipX: false,
      setTexture(key: string) { this.texture.key = key; },
      setFlipX(mirror: boolean) { this.flipX = mirror; },
    };
    const see = (x: number, y: number, suffix: string, mirror: boolean) => {
      face(picture as unknown as Phaser.GameObjects.Image, body, x, y);
      expect([picture.texture.key, picture.flipX]).toEqual([body + suffix, mirror]);
    };
    see(-1, 0, independent ? '-left' : '-side', !independent);
    see(0, -1, '-back', body === 'player');
    see(1, 0, '-side', false);
    loaded.delete(body + '-left');
    see(-1, 0, '-side', true);
    see(0, 1, '', false);
  }
});

test('五隻羊、頭戴帽子的旅人和醫生都有自己的正側背三張圖', () => {
  const added = quests.flatMap(q => q.adds ?? []);
  const used = new Set<string>();
  for (const id of ['little-afternoon', 'qrc-wait', 'tune-lamb', 'tenth-goat', 'black-goat', 'slip-hat', 'donkey-doctor']) {
    const name = 'npc-' + id;
    expect(added.some(o => o.kind === 'npc' && bodyOf(o) === name)).toBe(true);
    const keys = townSheets([name]);
    for (const view of [name, name + '-side', name + '-back']) {
      expect(keys).toContain(view);
      const src = SHEETS[view]!.url;
      expect(src).toEndWith('/' + view + '.webp');
      used.add(src);
    }
  }
  expect(used.size).toBe(21);
});
