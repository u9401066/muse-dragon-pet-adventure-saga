import { test, expect } from 'bun:test';
import { passages, stops, type Place } from './passages.ts';
import { available, pick, type Walk } from './travel.ts';
import g3 from '../../../src/content/narration/g3.json';
import g4 from '../../../src/content/narration/g4.json';
import g5 from '../../../src/content/narration/g5.json';

const w: Walk = { place: 'everlight', completed: () => true, free: true, dragon: true, sylvie: true };
test('四地各三次、每次五則，無重複鍵與重複台詞，劇情門檻確實存在', () => {
  const acts = { ...g3.acts, ...g4.acts, ...g5.acts };
  expect(new Set(passages.map(p => p.id)).size).toBe(60);
  expect(new Set(passages.flatMap(p => p.lines.map(l => l.text))).size).toBe(120);
  for (const place of Object.keys(stops) as Place[]) {
    const gates = stops[place].gates;
    for (const [i, gate] of gates.entries()) {
      expect(gate in acts).toBe(true);
      const rows = available({ ...w, place, completed: id => Object.hasOwn(acts, id) && !gates.slice(i+1).some(g => g === id) });
      expect(rows.length).toBe(5);
      expect(rows.every(p => p.visit === i)).toBe(true);
    }
  }
});
test('離隊、非自由行走、舊檔缺線索不搶話，播完才記錄，間隔有效', () => {
  for (const mod of [{dragon:false},{free:false},{completed:()=>false}]) expect(available({...w,...mod})).toHaveLength(0);
  expect(available({...w, sylvie:false}).every(p=>p.lines.every(l=>l.speaker!=='希爾薇'))).toBe(true);
  expect(available({...w, place:'three-lamps-harbor', completed:id=>id!=='q3-three-lines'}).some(p=>p.spot==='舊鐘下')).toBe(false);
  const heard = new Set<string>();
  const first = pick(w, heard, 0, undefined, 'normal')!;
  expect(first).toBeDefined();
  heard.add(first.id);
  expect(pick(w, heard, 89_999, 0, 'normal')).toBeUndefined();
  expect(pick(w, heard, 90_000, 0, 'normal')?.id).not.toBe(first.id);
  expect(pick(w, heard, 90_000, 0, 'quiet')).toBeUndefined();
  expect(pick(w, new Set(passages.map(p=>p.id)), 999_000, 0, 'chatty')).toBeUndefined();
});
