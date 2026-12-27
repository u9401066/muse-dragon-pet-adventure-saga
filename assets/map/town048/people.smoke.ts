import { expect, test } from 'bun:test';
import { files } from '../../../src/content/maps/index.ts';
import { files as tasks } from '../../../src/content/quests/index.ts';
import { questSchema, zoneSchema } from '../../../src/content/schema.ts';
import { bodyOf, SHEETS } from '../../../src/ui/world/props.ts';
import { PEOPLE } from '../../../src/ui/art.ts';
import { PER_METER } from '../scale.ts';
import { neighbourScale, neighbours } from './people.ts';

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
  expect(SHEETS[bodyOf(get('戴帽子的人'))]!.url).toBe(neighbours.indigo[2]);
  const cook = get('伙房的大嬸');
  expect(bodyOf(cook)).not.toBe('npc-innkeeper');
  for (const [name,pixels,metres] of [['提水的小學徒',168,1.30],['艾文',227,1.72],['莉茲',209,1.62]] as const) {
    const o = get(name);
    expect(neighbourScale(o,bodyOf(o))! * pixels).toBeCloseTo(metres*PER_METER);
    expect(neighbourScale(o,'npc-special')).toBeUndefined();
  }
});
