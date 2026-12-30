import { cleftPosts, cleftWalls } from '../src/ui/cleft-posts.ts';
import { junctionPosts } from '../src/ui/junction-posts.ts';
import { schoolPosts } from '../src/ui/school-posts.ts';
import { borderPosts } from '../src/ui/border-posts.ts';
import { visits } from '../assets/maps/ways070/visits.ts';
import { catalog } from '../assets/map/rooms069/catalog.ts';
import { groupChapters } from '../assets/runtime/capacity/chapters.ts';
import { addArtGroups } from '../assets/runtime/capacity/groups.ts';
import { blocks } from '../assets/maps/boroughs/streets.ts';
import { pages } from '../assets/map/atlas/index.ts';
/** 分包版的圖包與聲音包：哪些檔案放在一起（docs/packs.md）。只收走 loadImage 或 voice 載入的檔案 */
import { sceneryKeys, townKey } from '../assets/map/millstone/scenery.ts';
import { readdirSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import '../src/ui/packs-all.ts';
import { roadTales } from '../src/content/catalog.ts';
import { folkAt, mendAt, traceFiles, itemById, kingdom, quests, zones } from '../src/ui/content.ts';
import { SKILL_ART, STATION, WAYSIDE } from '../src/ui/art-list.ts';
import { markObject, past, vergePages, roadTraces, stations, traceSheets, waysides } from '../src/ui/realm.ts';
import { roadFile, roadKeys } from '../src/ui/road/art.ts';
import { landPack } from '../src/ui/world/district.ts';
import { LAND_ART } from '../src/ui/world/land-art.ts';
import { COMPANIONS } from '../src/ui/avatars.ts';
import { mendSprites } from '../src/engine/mends.ts';
import { plotKeys, spritesOf } from '../src/ui/sprites.ts';
import { bodyOf, partySheets, settle, SHEETS, suitSheets, townSheets, zoneSheets } from '../src/ui/world/props.ts';

const root = resolve(import.meta.dir, '..', 'assets');
const LAND_FILES = LAND_ART.map((k) => resolve(roadFile(k)));
/** 頭像與插圖一包多大。試玩頁最多 512 個檔案，五個年級的圖要放得下，包就不能切太小 */
const PACK = 3 * 1024 * 1024;
export function artPacks(): Record<string, string[]> {
  // 也當對話頭像的圖要留成單獨的檔案，<img> 才能直接用
  const alone = new Set(Object.values(COMPANIONS).map((f) => resolve(f)));
  const out: Record<string, string[]> = {}, put = (name: string, file: string) => { if (!alone.has(file)) (out[name] ??= []).push(file); };
  // 平地與樹石共用，河岸、源頭和雪地隨地形另外載入。
  LAND_FILES.forEach((file,i) => put(landPack(LAND_ART[i]!), file));
  for (const file of Object.values(SKILL_ART)) put('skills', resolve(file));
  for (const file of readdirSync(root + '/battle/spells').sort()) {
    if (file.endsWith('.webp')) put('spells', root + '/battle/spells/' + file);
  }
  // 地圖立牌：隊伍一包、三個以上地區都用的一包、兩個地區用的一包（進鎮才不必載太多）、其餘跟著地區走
  const party = new Set([...partySheets(), ...suitSheets()]), where = new Map<string, Set<string>>();
  for (const z of zones) {
    const objects = [...z.objects, ...(z.rooms ?? []).flatMap((r) => r.objects), ...quests.filter((q) => q.zone === z.id).flatMap((q) => q.adds ?? [])];
    for (const key of zoneSheets([...sceneryKeys(z.id), ...plotKeys(z.id), ...mendSprites(mendAt(z.id)).map(settle), ...(folkAt(z.id)?.chores ?? []).flatMap((c) => c.after.sprite ?? []), ...objects.flatMap((o) => [o.sprite, bodyOf(o)]), ...traceSheets(traceFiles.find((f) => f.zone === z.id)?.traces ?? [])])) where.set(key, (where.get(key) ?? new Set()).add(z.id));
  }
  // 同一張屋頂與樹石的兩種狀態，沿用相同的地區名單。
  for (const [key, places] of where) for (const snow of [false, true]) {
    const name = townKey(key, snow);
    if (name !== key) where.set(name, places);
  }
  // 大道旁的痕跡：只有一個鎮用的圖，也收進王國自己的包，走在路上不必下載整個鎮
  const marks = new Set(zoneSheets(roadTraces.map((t) => bodyOf(markObject(t)))).filter((k) => roadTraces.some((t) => bodyOf(markObject(t)) === k)));
  const camps = new Map(stations.map(s => ['st-' + s.id, 'stations-' + s.region]));
  const pack = new Map<string, string>();
  // 同一張圖可能有兩個名字（港邊的小船，也是老渡口一起蓋的船），要把用到的地方加在一起，不然只會放進其中一個鎮的包。遠景很大，照舊跟著自己的鎮，共用包才不會變胖
  const users = new Map<string, Set<string>>();
  for (const [key, s] of Object.entries(SHEETS)) for (const z of where.get(key) ?? []) users.set(s!.url, (users.get(s!.url) ?? new Set()).add(z));
  for (const [key, s] of Object.entries(SHEETS)) {
    // 街景一區一包：各區的檔名相同（front-a…），同一區的城鎮也只下載一次
    const file = resolve(s!.url), used = file.includes('/map/horizon/') ? where.get(key) : users.get(s!.url), street = /\/map\/streets\/([^/]+)\//.exec(file)?.[1], name = street ? `streets-${street}` : camps.get(key.replace(/^npc-/, '')) ?? (party.has(key) ? 'map-party' : marks.has(key) && (used?.size ?? 0) < 2 ? 'map-marks' : used?.size === 1 ? `map-${[...used][0]}` : used?.size === 2 ? 'map-shared' : used ? 'map-common' : 'map-rest');
    // 多鎮共用的融雪圖另成一包，免得沒有山景的村鎮也要先載滿它們。
    if (file.startsWith(`${root}/map/`) && !(pack.has(file) && pack.get(file) !== 'map-rest')) pack.set(file, name === 'map-common' && key.endsWith('~bare') ? 'map-thaw' : name);
  }
  // 散在不同城鎮的舊陳設改放共用包，避免進屋要讀其他鎮的圖。新圖另在進屋才取用。
  for (const {url} of Object.values(catalog)) {
    const file = resolve(url);
    pack.set(file, pack.has(file) ? 'map-common' : 'interiors');
  }
  for (const [file, name] of pack) if (!LAND_FILES.includes(file)) put(/\/(night-heron|leopard-cat)\.webp$/.test(file) ? 'wildlife' : name, file);
  // 人物按地區分小包。希爾薇與小龍還會直接放進龍巢與手札的 img，保留獨立檔。
  const faces = new Map<string, { part: number; bytes: number }>();
  for (const folder of ['avatars', 'portraits']) {
    for (const f of readdirSync(`${root}/${folder}`).sort()) {
      if (!f.endsWith('.webp') || /^(?:sylvie|dragon)(?:-|\.)/.test(f)) continue;
      const id = f.replace(folder === 'portraits' ? /-[^-]+\.webp$/ : /\.webp$/, '');
      const camp = camps.get(id);
      if (camp) { put(camp, `${root}/${folder}/${f}`); continue; }
      const used = where.get(`npc-${id === 'boy' ? 'bram' : id}`);
      const group = used?.size === 1 ? [...used][0]! : 'common';
      const file = `${root}/${folder}/${f}`, bytes = statSync(file).size;
      const batch = faces.get(group) ?? { part: 1, bytes: 0 };
      if (batch.bytes + bytes > PACK) { batch.part++; batch.bytes = 0; }
      put(`face-${group}-${batch.part}`, file);
      batch.bytes += bytes;
      faces.set(group, batch);
    }
  }
  // 新聚落隨附近城鎮取圖。沿用原圖包名稱和數量，避免只進王城就下載各境的屋群。
  const towns = new Map(blocks.map(b => [b.id + '.webp', 'map-' + b.pack]));
  // 出長明城就會一起看到的兩張固定同包，不隨檔案順序輪到別包。
  for (const f of ['castle', 'watch-hill']) towns.set(f + '.webp', 'map-realm-1');
  readdirSync(`${root}/maps/depth`).filter((x) => x.endsWith('.webp')).sort().filter((f) => !LAND_FILES.includes(`${root}/maps/depth/${f}`)).forEach((f, i) => put(towns.get(f) ?? `map-realm-${1 + (i % 2)}`, `${root}/maps/depth/${f}`));
  // 失名者：每一種的所有姿勢一包
  for (const f of readdirSync(`${root}/foes`).filter((x) => x.endsWith('.webp')).sort()) put(`foe-${f.replace(/-[a-z]+\.webp$/, '')}`, `${root}/foes/${f}`);
  // 封面一包先到，開場動畫另一包
  for (const f of readdirSync(`${root}/opening`).filter((x) => x.endsWith('.webp')).sort()) put(f.startsWith('cover') ? 'opening-cover' : 'opening', `${root}/opening/${f}`);
  // 劇情插圖：同一個地區（或同一條長路）的合成幾包，每包約 3 MB。一份劇本的圖盡量排在一起
  const home = new Map([...zones.filter((z) => !z.ward).map((z) => [z.story, z.id] as const), ...quests.map((q) => [q.questId, q.zone] as const), ...roadTales.map((r) => [r.id, `road-${r.region}`] as const)]), plates = new Map<string, { part: number; bytes: number }>();
  for (const f of readdirSync(`${root}/scenes`).filter((x) => x.endsWith('.webp')).sort()) {
    const zone = home.get(f.split('--')[0]!) ?? 'rest', file = `${root}/scenes/${f}`, bytes = statSync(file).size, batch = plates.get(zone) ?? { part: 1, bytes: 0 };
    if (batch.bytes && batch.bytes + bytes > PACK) { batch.part++; batch.bytes = 0; }
    put(`scene-${zone}-${batch.part}`, file);
    batch.bytes += bytes; plates.set(zone, batch);
  }
  // 手札小註的手稿圖：都是線稿，合成幾包就好
  let sheaf = { part: 1, bytes: 0 };
  for (const f of readdirSync(`${root}/notes`).filter((x) => x.endsWith('.webp')).sort()) {
    const file = `${root}/notes/${f}`, bytes = statSync(file).size;
    if (sheaf.bytes && sheaf.bytes + bytes > PACK) sheaf = { part: sheaf.part + 1, bytes: 0 };
    put(`notes-${sheaf.part}`, file); sheaf.bytes += bytes;
  }
  // 路上聽見的話配的小景：十幾張合成一包，聽到才下載
  for (const f of readdirSync(`${root}/map/wheel055`).filter((x) => x.endsWith('.webp')).sort()) put('talks', `${root}/map/wheel055/${f}`);
  // 山海手札按地區下載，每區最多六幅。
  for (const zone of new Set(pages.map(p => p.zone))) put('atlas-' + zone, root + '/map/atlas/' + zone + '.webp');
  // 戰場與地圖需要的裝備圖留在原處，行囊的其餘裝備和用品按種類分包。
  const direct = new Set(['weapon', 'shield', 'charm', 'cape', 'bell', 'crest']);
  const goods = new Map<string, { part: number; bytes: number }>();
  for (const f of readdirSync(root + '/items').sort()) {
    const id = /^item-([a-z0-9-]+)\.webp$/.exec(f)?.[1];
    const item = id && itemById(id);
    if (!item || (item.kind === 'gear' && (direct.has(item.slot) || id === 'rain-brim-helm' || id === 'wayfarer-quilted-coat'))) continue;
    const file = root + '/items/' + f, bytes = statSync(file).size;
    const batch = goods.get(item.kind) ?? { part: 1, bytes: 0 };
    if (batch.bytes && batch.bytes + bytes > 384 * 1024) { batch.part++; batch.bytes = 0; }
    put('goods-' + item.kind + '-' + batch.part, file);
    batch.bytes += bytes;
    goods.set(item.kind, batch);
  }
  // 同區的主景與物件一起讀取。木章集中一包，打開手札不用取回整個地區。
  for (const s of stations) for (const suffix of ['', '-a', '-b', '-stamp']) {
    const file = STATION[s.id + suffix];
    if (file) put(suffix === '-stamp' ? 'wood-stamps' : 'stations-' + s.region, resolve(file));
  }
  // 觀察牌：十張不大，跟著同一區的大道走，不必下載整區小站
  for (const post of [...borderPosts,...schoolPosts,...cleftPosts,...junctionPosts]) put('visits-' + post.region, resolve(post.url));
  for (const wall of Object.values(cleftWalls)) if(wall) put('visits-cleft-walls', resolve(wall));
  for (const v of visits) put('visits-' + v.region, resolve(v.url));
  for (const w of waysides) put('wayside-' + w.region, resolve(WAYSIDE[w.id]!));
  for (const w of past) put('wayside-past', resolve(WAYSIDE[w.id]!));
  addArtGroups(put);
  groupChapters(out);
  // 長路：沒有被別的包收走的圖，只有一條路用的跟著那條路，其餘放一包
  const packed = new Set(Object.values(out).flat()), treks = new Map<string, Set<string>>();
  kingdom.regions.forEach((r, i) => { for (const key of roadKeys(i)) { const file = resolve(roadFile(key)); if (!packed.has(file) && !alone.has(file)) treks.set(file, (treks.get(file) ?? new Set()).add(r.id)); } });
  for (const [file, used] of [...treks].sort(([a], [b]) => (a < b ? -1 : 1))) put(used.size === 1 ? `trek-${[...used][0]}` : 'trek-common', file);
  // 配音：每章一包
  for (const d of readdirSync(`${root}/voice`, { withFileTypes: true }).filter((x) => x.isDirectory())) for (const f of readdirSync(`${root}/voice/${d.name}`).filter((x) => x.endsWith('.mp3'))) put(`voice-${d.name}`, `${root}/voice/${d.name}/${f}`);
  // 切到最後剩下的零頭併回前一包，試玩頁的檔案數才夠用；太小的地區包併進共用包
  const size = (n: string) => out[n]!.reduce((sum, f) => sum + statSync(f).size, 0);
  for (const name of Object.keys(out)) {
    const cut = /^((?:scene|face)-.+)-(\d+)$/.exec(name), into = cut ? `${cut[1]}-${Number(cut[2]) - 1}` : /^map-(?!common$|shared$)/.test(name) ? 'map-common' : '';
    if (into && out[into] && size(name) < (cut ? 1024 : 64) * 1024) { out[into].push(...out[name]!); delete out[name]; }
  }
  splitTownArt(out);
  // 先借用已經登記的地景、立牌和物件包。其餘跟著各段路載入，不重複塞進首載。
  const registered=new Set(Object.values(out).flat());
  for(const p of vergePages){
    const file=resolve(p.url);
    if(registered.has(file)) continue;
    put('verge-'+p.region,file);
    registered.add(file);
  }
  return out;
}

/** 先按實際入城清單分開旅程最早的三站。分包版一讀就是整包，
 * 若把後期才見到的地景全塞進共用包，小手機連進城前的預抓都會被擠掉。
 * 網站版仍逐張取圖，分組只影響分包版，不改任何圖片的路徑或名稱。 */
function splitTownArt(out: Record<string, string[]>) {
  const stops = [['everlight'], ['millstone'], ['three-lamps-harbor', 'lamp-harbor-hill']];
  const visits = stops.map(ids => {
    const files = new Set<string>();
    for (const zone of zones) {
      if (!ids.includes(zone.id)) continue;
      for (const key of townSheets(spritesOf(zone), zone.ground)) files.add(resolve(SHEETS[key]!.url));
    }
    return { name: 'map-links-' + ids[0], files };
  });
  const files = [...out['map-common'] ?? [], ...out['map-shared'] ?? []];
  delete out['map-common'];
  delete out['map-shared'];
  for (const file of files) {
    const need = visits.filter(v => v.files.has(file));
    const name = need.length === 0 ? 'map-shared' : need.length === 1 ? need[0]!.name : 'map-common';
    (out[name] ??= []).push(file);
  }
}
