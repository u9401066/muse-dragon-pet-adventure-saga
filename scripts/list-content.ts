#!/usr/bin/env bun
/** 重新產生各類內容的載入清單：bun run content。新增或刪除 JSON 後執行一次 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Pack } from '../src/content/pack.ts';
import { weatherFaults } from './story-weather.ts';
import { dimensions } from './webp.ts';

const root = resolve(import.meta.dir, '..');
export const LISTS = ['readings', 'story', 'quests', 'maps', 'maps/streets', 'goods', 'roads', 'traces', 'folk', 'heard', 'narration', 'clues', 'ponder'] as const;
export const indexOf = (dir: (typeof LISTS)[number]): string => {
  const files = readdirSync(`${root}/src/content/${dir}`).filter((f) => f.endsWith('.json') && !f.startsWith('kingdom')).sort();
  const name = (f: string) => f.replace('.json', '').replace(/-(\w)/g, (_, c: string) => c.toUpperCase());
  return `/** 自動產生，請勿手改：bun run content */\n${files.map((f) => `import ${name(f)} from './${f}';\n`).join('')}export const files: readonly unknown[] = [\n${files.map((f) => `  ${name(f)},\n`).join('')}];\n`;
};
/** 題庫：data/questions 底下每一個檔案都會載入 */
export const bankIndex = (): string => {
  const files = readdirSync(`${root}/data/questions`).filter((f) => f.endsWith('.json')).sort();
  return `/** 自動產生，請勿手改：bun run content */\n${files.map((f, i) => `import bank${i} from '../../data/questions/${f}';\n`).join('')}export const files: readonly unknown[] = [${files.map((_, i) => `bank${i}`).join(', ')}];\n`;
};
/** 一章的主線幕數 */
const ACTS = 5;
interface Loose { home?: boolean; term?: string; thread?: string; act?: number; nodes?: Record<string, { type: string; endingId?: string; rewards?: { kind: string; id?: string }[] }>; status?: string; chapterId?: string; questId?: string; taleId?: string; region?: string; stop?: number; station?: string; title?: string; note?: string; zone?: string; id?: string; story?: string; ward?: string; grade?: number; needs?: string[] }
const jsons = (dir: string): Loose[] => readdirSync(`${root}/${dir}`).filter((f) => f.endsWith('.json') && !f.startsWith('kingdom')).sort().map((f) => JSON.parse(readFileSync(`${root}/${dir}/${f}`, 'utf-8')) as Loose);
/** 每個結局都會給的東西，不重複 */
const giftsIn = (t: Loose): string[] => [...new Set(Object.values(t.nodes ?? {}).flatMap((n) => (n.rewards ?? []).flatMap((r) => (r.kind === 'item' && r.id ? [r.id] : []))))];
/** 目錄：一開始就要知道的章名與支線所在地。內文等走到那一區才下載（docs/packs.md） */
export const catalogIndex = (): string => {
  const row = (o: object) => `  ${JSON.stringify(o)},\n`;
  const stories = jsons('src/content/story').filter((s) => s.status === 'published');
  const live = jsons('src/content/quests').filter((q) => q.status === 'published');
  // 每個地點一盞燈（WORLD §8）。一季五幕都上架了，那一季的地點才列進來；暑假章分在兩個地點，各自算一盞。
  const towns = jsons('src/content/maps').flatMap((z) => {
    const first = stories.find((s) => s.chapterId === z.story);
    if (!first || z.home || z.ward) return [];
    return [{ z, acts: [first, ...live.filter((q) => q.zone === z.id && q.thread === 'main').sort((a, b) => a.act! - b.act!)] }];
  });
  const lamps = towns.filter(({ z }) => towns.filter((o) => o.z.grade === z.grade && o.z.term === z.term).reduce((n, o) => n + o.acts.length, 0) >= ACTS)
    .map(({ z, acts }) => row({ grade: z.grade, zone: z.id, acts: acts.map((a) => ({ id: a.chapterId ?? a.questId, endings: Object.values(a.nodes ?? {}).filter((n) => n.type === 'ending').map((n) => n.endingId) })) })).join('');
  const chapters = stories.map((s) => row({ id: s.chapterId, title: s.title })).join('');
  const quests = live.map((q) => row({ id: q.questId, zone: q.zone, ...(q.thread === 'main' ? { title: q.title } : {}) })).join('');
  const tales = jsons('src/content/roads').filter((t) => t.status === 'published').map((t) => row({ id: t.taleId, title: t.title, region: t.region, ...(t.station ? { station: t.station } : { stop: t.stop }), grade: t.grade, note: t.note, ...(t.needs ? { needs: t.needs } : {}), ...(giftsIn(t).length ? { gifts: giftsIn(t) } : {}) })).join('');
  return `/** 自動產生，請勿手改：bun run content */\nexport const lamps: readonly { grade: number; zone: string; acts: { id: string; endings: string[] }[] }[] = [\n${lamps}];\nexport const chapters: readonly { id: string; title: string }[] = [\n${chapters}];\nexport const questZones: readonly { id: string; zone: string; /** 只有主線 */ title?: string }[] = [\n${quests}];\n/** 長路上的路邊故事：在哪一條路的第幾個路口 */\nexport const roadTales: readonly { id: string; title: string; region: string; stop?: number; station?: string; grade: number; note: string; needs?: readonly string[]; /** 讀完會得到的東西 */ gifts?: readonly string[] }[] = [\n${tales}];\n`;
};
/** 分包：每個地區一包（主線＋支線），每個年級一包（題庫＋書庫）；聽過的海語跟著劇本 */
export const packsOf = (): Record<string, Pack> => {
  const packs: Record<string, Pack> = {}, at = (id: string) => (packs[id] ??= { stories: [], quests: [], banks: [], readings: [], tales: [], traces: [], folk: [], heard: [] });
  const zones = jsons('src/content/maps'), live = (x: Loose) => x.status === 'published';
  for (const s of jsons('src/content/story').filter(live)) { const z = zones.find((e) => e.story === s.chapterId && !e.ward); if (z) at(z.id!).stories.push(s); }
  // 城區沒有自己的主線，也是自己一包
  for (const z of zones) if (z.ward && packs[z.ward]) at(z.id!);
  for (const q of jsons('src/content/quests').filter(live)) if (packs[q.zone!]) at(q.zone!).quests.push(q);
  for (const t of jsons('src/content/traces')) if (packs[t.zone!]) at(t.zone!).traces.push(t);
  for (const f of jsons('src/content/folk')) if (packs[f.zone!]) at(f.zone!).folk.push(f);
  for (const b of jsons('data/questions')) at(`grade-${b.grade}`).banks.push(b);
  for (const r of jsons('src/content/readings')) if (r.status === 'verified') at(`grade-${r.grade}`).readings.push(r);
  for (const t of jsons('src/content/roads').filter(live)) at(`road-${t.region}`).tales.push(t);
  // 聽過的海語跟著它的劇本走：讀到那一段才用得到
  const held = new Map(Object.entries(packs).flatMap(([id, p]) => [...p.stories, ...p.quests, ...p.tales].map((s) => { const l = s as Loose; return [l.chapterId ?? l.questId ?? l.taleId!, id] as const; })));
  for (const h of jsons('src/content/heard') as unknown as { grade: number; lines: { at: string }[] }[]) for (const [id, p] of Object.entries(packs)) {
    const lines = h.lines.filter((l) => held.get(l.at.split('/')[0]!) === id);
    if (lines.length) p.heard.push({ grade: h.grade, lines });
  }
  // 主線的來龍去脈、線索、想一想：每一本都要，自己一包。檔案照年級排好，第幾卷就看順序
  at('notes').notes = { acts: jsons('src/content/narration'), clues: jsons('src/content/clues'), ponders: jsons('src/content/ponder') };
  return packs;
};
/** 圖放進資料夾就會自動登記：物品 item-<id>、立繪 <人物>-<表情>、頭像 avatars/<人物>、戰鬥背景 battle/<地圖編號>、劇情插圖 scenes/<章節編號>--<節點>、地圖立牌 map/npc-<代號>[-side|-back]、龍的外觀 battle/looks/<外觀>-<姿勢>、任務留下的東西 map/traces/<代號> */
const ART = [['SKILL_ART', 'ui/skills', /^([a-z0-9-]+)\.webp$/], ['TRACE', 'map/traces', /^([a-z0-9-]+)\.webp$/], ['ROAD', 'ref/expedition', /^([a-z0-9-]+)\.webp$/], ['LANDMARK', 'ref/expedition/muse', /^(r\d-\d\d)\.webp$/], ['STATION', 'maps/stations', /^([a-z0-9-]+)\.webp$/], ['WAYSIDE', 'maps/wayside', /^([a-z0-9-]+)\.webp$/], ['NOTE', 'notes', /^([a-z0-9-]+)\.webp$/], ['AVATARS', 'avatars', /^([a-z0-9-]+)\.webp$/], ['ITEM', 'items', /^item-([a-z0-9-]+)\.webp$/], ['PORTRAIT', 'portraits', /^([a-z0-9-]+-[a-z0-9]+)\.webp$/], ['BACKDROP', 'battle', /^([a-z0-9-]+)\.webp$/], ['SCENE', 'scenes', /^((?:ch|q|m|w|s[0-9]-)[a-z0-9-]+--[a-z0-9]+(?:-[a-z0-9]+)*)\.webp$/], ['NPC', 'map', /^npc-([a-z0-9-]+)\.webp$/], ['FORM', 'dragon/forms', /^([a-z-]+)\.webp$/], ['ICON', 'icons', /^([a-z-]+)\.webp$/], ['LIFE', 'maps/life', /^([a-z0-9-]+)\.webp$/], ['WORN', 'battle/worn', /^([a-z0-9-]+)\.webp$/], ['LOOK', 'battle/looks', /^([a-z]+-(?:idle|breath|hurt))\.webp$/]] as const;
export const artIndex = (): string => {
  const lists = ART.map(([name, dir, re]) => ({ name, dir, files: (existsSync(`${root}/assets/${dir}`) ? readdirSync(`${root}/assets/${dir}`) : []).flatMap((f) => { const key = re.exec(f)?.[1]; return key ? [{ f, key }] : []; }).sort((a, b) => (a.f < b.f ? -1 : 1)) }));
  const imports = lists.flatMap((l) => l.files.map(({ f }, i) => `import ${l.name.toLowerCase()}${i} from '../../assets/${l.dir}/${f}';\n`)).join('');
  return `/** 自動產生，請勿手改：bun run content */\n${imports}${lists.map((l) => `export const ${l.name}: Readonly<Record<string, string>> = {\n${l.files.map(({ key }, i) => `  '${key}': ${l.name.toLowerCase()}${i},\n`).join('')}};\n`).join('')}`;
};
/** 王國裡當主景的圖：代號開頭、資料夾、檔名。城鎮 relief-、小站 st-、五座塔與暫借的房子用原名 */
const SIGHTS = [['relief-', 'maps/depth', /^([a-z-]+)\.webp$/], ['st-', 'maps/stations', /^([a-z-]+(?<!-a|-b|-stamp))\.webp$/], ['', 'map/millstone', /^([a-z-]+)\.webp$/], ['', 'map', /^(bld-[a-z-]+)\.webp$/], ['', 'ref/expedition', /^(tower-[a-z]+)\.webp$/]] as const;
/** 主景的原圖寬高，從檔頭量 */
export const sizeIndex = (): string => {
  const rows = SIGHTS.flatMap(([prefix, dir, re]) => readdirSync(`${root}/assets/${dir}`).sort().flatMap((f) => { const id = re.exec(f)?.[1]; return id ? [`  '${prefix}${id}': [${dimensions(readFileSync(`${root}/assets/${dir}/${f}`))!.join(', ')}],\n`] : []; }));
  return `/** 自動產生，請勿手改：bun run content。主景原圖的寬高；圖片下載前就能算出佔地，到站時鏡頭不會突然移動 */\nexport const sizes: Readonly<Record<string, readonly [number, number]>> = {\n${rows.join('')}};\n`;
};
if (import.meta.main) {
  for (const d of LISTS) writeFileSync(`${root}/src/content/${d}/index.ts`, indexOf(d));
  writeFileSync(`${root}/src/content/banks.ts`, bankIndex());
  writeFileSync(`${root}/src/content/catalog.ts`, catalogIndex());
  writeFileSync(`${root}/src/ui/art-list.ts`, artIndex());
  writeFileSync(`${root}/assets/maps/station-fit/sizes.ts`, sizeIndex());
  // 電子小說的目錄要照整個故事走一遍，最後才排
  writeFileSync(`${root}/src/content/novel.json`, (await import('./novel.ts')).novelIndex());
  writeFileSync(`${root}/src/content/plan.json`, await (await import('./plan.ts')).planText());
  // 故事寫死的天氣要跟著劇本走：改了劇本、搬了地點，在這裡說
  const bad = weatherFaults();
  if (bad.length) { console.error(`故事的天氣對不上：\n${bad.join('\n')}`); process.exitCode = 1; }
}
