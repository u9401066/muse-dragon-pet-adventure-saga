/** Smoke：路上聽見的話（docs/small-map.md「路上的話」） */
import { expect, test } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import type { Overheard, Talk } from '../src/content/overheard.ts';
import { ABSENCES } from '../src/engine/company.ts';
import { isBlocked, TILE } from '../src/engine/map.ts';
import { heardTalks, nextTalk, quietLeft, TALK, tellable } from '../src/engine/overheard.ts';
import { apply } from '../src/save/actions.ts';
import { parseSave } from '../src/save/schema.ts';
import { settleBatch } from '../src/save/server.ts';
import { defaultSave, type SaveData } from '../src/save/types.ts';
import { content, overheard, zoneById } from '../src/ui/content.ts';
import { fieldIds } from '../src/content/field-talks.ts';
import { fieldArt, heardInField, nextInField } from '../src/ui/field-talks.ts';
import { realm } from '../src/ui/realm.ts';

const file: Overheard = overheard, all = file.overheard.flatMap((p) => p.talks.map((t) => ({ ...t, zone: p.zone, gates: p.gates })));
/** 主線與支線的原始檔：代號、結局與會立的旗標 */
const scripts = ['story', 'quests'].flatMap((d) => readdirSync(`${import.meta.dir}/../src/content/${d}`).filter((f) => f.endsWith('.json')).map((f) => {
  const s = JSON.parse(readFileSync(`${import.meta.dir}/../src/content/${d}/${f}`, 'utf8')), text = JSON.stringify(s);
  return { id: (s.chapterId ?? s.questId) as string, endings: [...text.matchAll(/"endingId":"([^"]+)"/g)].map((m) => m[1]!), flags: [...text.matchAll(/"flag":"([^"]+)"/g)].map((m) => m[1]!) };
}));
const NOW = new Date('2026-12-26T03:00:00Z');
/** 走完這些幕（可寫「幕:結局」）、立了這些旗標的進度 */
const at = (done: readonly string[], flags: readonly string[] = []): SaveData['progress'] => {
  const p = defaultSave().progress;
  for (const d of done) { const [id, ending = 'z'] = d.split(':'); p.story[id!] = { beat: 1, at: null, ending, turns: [] }; }
  p.flags.push(...flags);
  return p;
};
const ids = (zone: string, p: SaveData['progress']) => tellable(file, zone, p).map((t) => t.id);
const byId = (zone: string, p: SaveData['progress'], id: string) => tellable(file, zone, p).find((t) => t.id === id);
const middle = (t: Talk): [number, number] => [(t.area[0] + t.area[2] / 2) * TILE, (t.area[1] + t.area[3] / 2) * TILE];

test('四地六十三段：代號不重複，條件寫的幕與結局都存在，說話的地方走得到', () => {
  expect(all.length).toBe(63);
  expect(new Set(all.map((t) => t.id)).size).toBe(63);
  const endings = new Map(scripts.map((s) => [s.id, s.endings]));
  for (const f of [file.hush.from, file.hush.until, ...all.flatMap((t) => [...t.gates.map((g) => `done:${g}`), ...(t.needs ?? []), ...(t.until ?? []), ...(t.versions ?? []).map((v) => v.if)])]) {
    if (!f.startsWith('done:')) { expect(scripts.some((s) => s.flags.includes(f)), f).toBe(true); continue; }
    const [, id, ending] = f.split(':');
    expect(endings.has(id!), f).toBe(true);
    if (ending) expect(endings.get(id!), f).toContain(ending);
  }
  for (const t of all) {
    const zone = zoneById(t.zone)!, [c, r, w, h] = t.area;
    expect(t.id.startsWith(`${t.zone}/`) && t.id.endsWith(`/${t.visit}`), t.id).toBe(true);
    expect(c + w <= zone.rows[0]!.length && r + h <= zone.rows.length, t.id).toBe(true);
    const free = Array.from({ length: w * h }, (_, i) => [c + (i % w), r + Math.floor(i / w)] as const).filter(([x, y]) => !isBlocked(zone, x, y));
    expect(free.length, t.id).toBeGreaterThanOrEqual(4);
  }
});

test('跟著主線換版本：初訪、事後、重遊各說各的，過期的不補', () => {
  const g3 = ['ch-g0-last-line', 'ch-g3-millstone-wall'];
  expect(ids('millstone', at(['ch-g0-last-line']))).toEqual([]);
  expect(ids('millstone', at(g3))).toEqual(['wheel', 'blue', 'cat', 'rope'].map((k) => `millstone/${k}/0`));
  // 找到貓以後，不再猜腳印是誰的
  expect(ids('millstone', at([...g3, 'm3-growing-granary']))).not.toContain('millstone/cat/0');
  const winter = [...g3, 'm3-growing-granary', 'm3-stone-measure', 'm3-empty-bowl'];
  expect(ids('millstone', at(winter)).every((i) => i.endsWith('/1'))).toBe(true);
  // 小鳥春天才有
  expect(ids('millstone', at(winter))).not.toContain('millstone/blue/1');
  expect(ids('millstone', at([...winter, 'ch-g3-missing-sign']))).toContain('millstone/blue/1');
  expect(ids('three-lamps-harbor', at(['m3-empty-bowl']))).toContain('three-lamps-harbor/bell/0');
  expect(ids('three-lamps-harbor', at(['m3-empty-bowl', 'ch-g3-harbor-bowl']))).not.toContain('three-lamps-harbor/bell/0');
  // 中間那一關沒走過，就不當作讀過
  expect(ids('silent-granary', at(['m5-red-rope', 'm5-why-not-grab'])).every((i) => i.endsWith('/0'))).toBe(true);
  // 國一暑假起風以後安靜，讀完整套書又聽得到
  const late = ['ch-g0-last-line', 'm3-home-lamps', 'ch-g5-empty-chair', 'ch-g7-wind-from-east'];
  expect(ids('everlight', at(late))).toEqual([]);
  expect(ids('everlight', at([...late, 'm7-pick-up-the-pen'])).length).toBe(5);
});

test('離隊：希爾薇不在，她說的和說到她的都不出現；小龍不在就整套安靜', () => {
  const base = ['ch-g0-last-line', 'm3-home-lamps', 'ch-g5-empty-chair'];
  const left = ABSENCES.find((a) => a.who === 'sylvie')!, away = tellable(file, 'everlight', at([...base, left.after]));
  expect(away.length).toBeGreaterThan(0);
  expect(away.some((t) => t.lines.some((l) => l.who === 'sylvie' || l.text.includes('希爾薇')))).toBe(false);
  expect(ids('everlight', at([...base, left.after, left.until!])).length).toBe(5);
  const rest = ABSENCES.find((a) => a.who === 'dragon')!;
  expect(ids('everlight', at([...base, rest.after]))).toEqual([]);
});

test('分支照玩家選過的說，沒有旗標用中性的那一種', () => {
  const base = ['ch-g3-millstone-wall', 'm3-empty-bowl', 'ch-g4-eighth-well', 'q3-three-lines'];
  const rope = (flags: string[]) => byId('millstone', at(base, flags), 'millstone/rope/2')!;
  expect([[], ['song-reed'], ['song-bell'], ['song-both']].map((f) => rope(f).version)).toEqual(['', 'reed', 'bell', 'both']);
  expect(rope(['song-bell']).lines[0]!.text).toContain('銅鐘');
  const cat = (e: string) => byId('millstone', at([...base, `m3-growing-granary:${e}`]), 'millstone/cat/2')!.version;
  expect([cat('cat-bucket'), cat('long-table')]).toEqual(['bucket', 'table']);
  const night = ['m5-red-rope', 'ch-g5-silent-granary', 'm5-why-not-grab'];
  expect([[], ['coal-stopped'], ['coal-hurt']].map((f) => byId('silent-granary', at(night, f), 'silent-granary/numbers/2')!.version)).toEqual(['', 'stopped', 'hurt']);
});

test('走近了才說，聽過的不重複；重讀保留當時的說法', () => {
  let save: SaveData = { ...defaultSave(), progress: at(['ch-g3-millstone-wall', 'm3-empty-bowl', 'ch-g4-eighth-well', 'q3-three-lines'], ['song-reed']) };
  const spot = middle(all.find((t) => t.id === 'millstone/rope/2')!);
  expect(nextTalk(file, 'millstone', save.progress, [0, 0])).toBeNull();
  const said = nextTalk(file, 'millstone', save.progress, spot)!;
  expect([said.id, said.version]).toEqual(['millstone/rope/2', 'reed']);
  expect(heardTalks(file, save.progress)).toEqual([]);
  save = apply(save, { type: 'overheard', id: said.id, version: said.version }, NOW, content).save;
  expect(nextTalk(file, 'millstone', save.progress, spot)?.id).not.toBe(said.id);
  save = apply(save, { type: 'flag', flag: 'song-both' }, NOW, content).save;
  save = apply(save, { type: 'overheard', id: said.id, version: 'both' }, NOW, content).save;
  expect(heardTalks(file, save.progress).map((t) => t.lines[0]!.text)).toEqual([said.lines[0]!.text]);
});

test('間隔：不能說話時不倒數，說完一段要隔夠久，換檔馬上算數', () => {
  expect(TALK.gap.quiet > TALK.gap.normal && TALK.gap.normal > TALK.gap.chatty && TALK.gap.chatty > TALK.settle).toBe(true);
  expect(quietLeft(TALK.gap.normal, 1000, true, 'normal')).toBe(TALK.gap.normal - 1000);
  expect(quietLeft(50_000, 1000, false, 'normal')).toBe(50_000);
  expect(quietLeft(0, 1000, false, 'normal')).toBe(TALK.settle);
  expect(quietLeft(TALK.gap.quiet, 0, true, 'chatty')).toBe(TALK.gap.chatty);
});

test('存檔：舊的打得開，預設適中；伺服器只收認得的片段', () => {
  const old = JSON.parse(readFileSync(`${import.meta.dir}/../dev-saves/midgame.json`, 'utf8'));
  delete old.progress.talks; delete old.settings.talk;
  const save = parseSave(old);
  expect([save.progress.talks, save.settings.talk]).toEqual([{}, 'normal']);
  const send = (actions: unknown[]) => settleBatch(old, { id: 'b1', actions }, NOW, content);
  const r = send([{ type: 'talk', mode: 'chatty' }, { type: 'overheard', id: 'millstone/wheel/0', version: '' }, { type: 'overheard', id: 'millstone/wheel/0', version: 'reed' }, { type: 'overheard', id: 'nowhere/a/0', version: '' }]);
  expect(r.refused).toEqual([null, null, 'unknown', 'unknown']);
  expect([r.save.settings.talk, r.save.progress.talks]).toEqual(['chatty', { 'millstone/wheel/0': '' }]);
  expect(r.save.dragon.xp).toBe(parseSave(old).dragon.xp);
  expect(() => send([{ type: 'talk', mode: 'loud' }])).toThrow();
});

test('野外只說當地見聞，北哨、南哨、草場、山口各有配圖。聽完才進手札，讀檔不重播', () => {
  const r = realm();
  const mist=r.mistStep;
  r.retreat(4);
  expect(fieldIds.size).toBe(25);
  for (const key of fieldIds.values()) expect(fieldArt[key], key).toBeTruthy();
  const saved = defaultSave();
  const fieldSites = [
    ['reeds',[837.5,902.3]], ['shoal',[574.43,1312.07]], ['north', [761, 1086]], ['south', [766.8, 1126]], ['school', [770, 1094]], ['pass', [405, 1144]],
    ['cleft', [744.4, 1068.4]], ['frost', [500, 350]], ['scrub',[500,330]], ['alpine',[505,350]],
    ['marsh',[264.9,1180.04]], ['silt',[868,950]], ['mudflat',[1044,1040]], ['badland',[950,1190]], ['dune',[563,1134]], ['ravine', [550, 330]], ['meadow', [764, 1094]],
    ['stream', [399, 1144]], ['cloud', [411, 1151]], ['grove', [399, 1144]], ['pasture', [614.5, 462.8]],
    ['fir', [566.03, 306.94]], ['shore', [590.07, 1115.98]], ['sea', [592.15, 1123.35]], ['dry', [483.04, 545.83]],
  ] as const;
  expect(new Set(fieldSites.map(([key])=>key)).size).toBe(fieldIds.size);
  for (const [key, spot] of fieldSites) {
    const visible = {reeds:['farmland-frog'],sea:['humpback-dolphin'],shoal:['milkfish','milkfish','humpback-dolphin'],stream:['magpie'],cloud:['mikado'],ravine:['dipper'],meadow:['leopard-cat']} as Record<string,string[]>;
    const said = nextInField(file, r, saved.progress, [...spot],visible[key]??[])!;
    expect(said.id).toBe('wild/' + key + '/0');
    expect(heardInField(saved.progress)).toEqual([]);
    const res = settleBatch(saved, { id:'b1', actions:['','other'].map(version=>({type:'overheard',id:said.id,version})) }, NOW, content);
    expect(res.refused).toEqual([null, 'unknown']);
    const p = parseSave(res.save).progress;
    expect(heardInField(p)).toEqual([said]);
    expect(nextInField(file, r, p, [...spot],visible[key]??[])).toBeNull();
  }
  r.retreat(mist);
});

test('動物要實際入鏡才會說話，沿溪不數藍鵲，夜裡等林邊貓出現才說耳朵的白斑',()=>{
  const r=realm(),p=defaultSave().progress;
  expect(nextInField(file,r,p,[592.15,1123.35],[])).toBeNull();
  expect(nextInField(file,r,p,[574.43,1312.07],['milkfish','milkfish'])).toBeNull();
  expect(nextInField(file,r,p,[574.43,1312.07],['milkfish','humpback-dolphin'])?.id).toBe('wild/sea/0');
  expect(nextInField(file,r,p,[575.5,709.5],['magpie'])).toBeNull();
  expect(nextInField(file,r,p,[764,1094],[])).toBeNull();
  expect(nextInField(file,r,p,[764,1094],['leopard-cat'])?.id).toBe('wild/meadow/0');
  expect(nextInField(file,r,p,[550,330],[])).toBeNull();
});

test('霧裡與同伴離隊時不插話', () => {
  const r = realm();
  expect(nextInField(file, Object.create(r, { fade:{value:()=>1} }), at([]), [770,1126])).toBeNull();
  for (const a of ABSENCES) expect(nextInField(file, r, at([a.after]), [770,1126])).toBeNull();
});
