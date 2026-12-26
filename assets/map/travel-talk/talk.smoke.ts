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
test('橋頭教唱沿用主線的三個旗標，讀舊檔不替玩家選', () => {
  const bridge = (flag = '') => available({...w, place:'millstone', hasFlag:id=>id===flag}).find(p=>p.spot==='石橋頭')!;
  expect(bridge('song-reed').lines[0]!.text).toContain('蘆花');
  expect(bridge('song-bell').lines[0]!.text).toContain('空桶');
  expect(bridge('song-both').lines[0]!.text).toContain('兩頭');
  expect(bridge().lines[1]!.text).not.toContain('小布');
});
test('穀窖重遊只提發生過的事，兩條線和舊檔各自獨立', () => {
  const board = (flag:string) => available({...w, place:'silent-granary', hasFlag:id=>id===flag}).find(p=>p.spot==='倉門簿旁')!;
  expect(board('coal-stopped').lines[0]!.text).toContain('先問為什麼');
  expect(board('coal-hurt').lines[0]!.text).toContain('票數');
  expect(board('').lines[0]!.text).not.toContain('票數');
});
