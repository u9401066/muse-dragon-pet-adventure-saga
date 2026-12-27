/** 分包版建置時，把同卷幾個很小的地區合併。保留原本的地區順序和同幕圖片，
 * 不把未來年級送進前幾卷。主線只處理新卷，另收同路段的小件美術。 */
import { statSync } from 'node:fs';
import { basename } from 'node:path';

const LIMIT = 1400 * 1024;
export function groupChapters(groups: Record<string, string[]>, bytes = (file: string) => statSync(file).size) {
  groupRoadArt(groups,bytes);
  groupEncounters(groups, bytes);
  const batches = new Map<string, { name: string; size: number }[]>();
  for (const [name, files] of Object.entries(groups)) {
    if (!name.startsWith('scene-') || !files.length) continue;
    const grades = new Set(files.map(f => /^(?:ch-g|m)([467])-/.exec(basename(f))?.[1]));
    const grade = [...grades][0];
    if (!grade || grades.size !== 1) continue;
    const size = files.reduce((n, f) => n + bytes(f), 0);
    if (size > LIMIT) continue;
    const list = batches.get(grade) ?? [];
    // 各區仍以完整的一包為單位。後面的小包可以放進前一包剩下的空間。
    const target = list.find(b => b.size + size <= LIMIT);
    if (target) {
      groups[target.name]!.push(...files);
      target.size += size;
      delete groups[name];
    } else {
      list.push({ name, size });
      batches.set(grade, list);
    }
  }
}

/** 同一段路線上的零散地圖小物和戰鬥蓄力圖，各自併包。
 * 不改原圖版網址。後續加圖超過 384 KiB 或出現同名圖時，整組保留原分包。
 */
function groupRoadArt(groups: Record<string, string[]>, bytes: (file:string) => number) {
  const routes = {
    'map-tower-clues': ['map-book-tower','map-scale-tower','map-road-tower'],
    'map-g4-stops': ['map-seven-wells','map-evening-bell','map-cloud-pasture'],
    'foe-millstone-motion': ['foe-gate-gargoyle','foe-parchment-wyvern','foe-old-treant'],
    'foe-inn-motion': ['foe-tankard-imp','foe-chest-mimic','foe-hollow-armor'],
  };
  for (const [target,names] of Object.entries(routes)) {
    if (groups[target]) continue;
    const parts = names.filter(k => groups[k]?.length);
    if (parts.length < 2) continue;
    const files = parts.flatMap(k => groups[k]!);
    if (target.startsWith('foe-') && files.some(f => !f.endsWith('-charge.webp'))) continue;
    if (new Set(files.map(f => basename(f))).size !== files.length) continue;
    if (files.reduce((total,f) => total + bytes(f), 0) > 384 * 1024) continue;
    groups[target] = files;
    for (const key of parts) delete groups[key];
  }
}

/** 試玩頁的檔案數有限。只合併同一段旅程中常一起遇到的對手。
 * 網頁版仍逐張取得。安心替身與既有的跨區蓄力圖各自保留，避免為了替身載入原圖。 */
function groupEncounters(groups: Record<string, string[]>, bytes: (file: string) => number) {
  const stops = [
    ['net-crab', 'fog-bell'],
    ['lost-courier-horse', 'windless-griffin', 'torn-banner'],
    ['beam-giant', 'lamp-moth', 'scraped-sheep'],
    ['river-serpent', 'waiting-boots'],
    ['cairn-hound', 'straw-guard', 'grain-measure'],
    ['loose-page', 'bookworm', 'chained-tome'],
    ['prow-siren', 'half-thunderbird', 'barnacle-knight'],
    ['ink-wraith', 'bridge-colossus'],
    ['scale-sentinel', 'star-hound', 'quill-harpy'],
    ['tide-choir', 'last-footprint'],
    ['pass-latch', 'absent-slip', 'nodding-gavel'],
    ['door-keeper', 'leaning-wall'],
  ];
  for (const ids of stops) {
    const name='foe-route-'+ids[0];
    const keys=ids.map(id=>'foe-'+id);
    if (groups[name] || !keys.every(k=>groups[k]?.length)) continue;
    const files=keys.flatMap(k=>groups[k]!);
    if (new Set(files.map(f=>basename(f))).size!==files.length) continue;
    if (files.reduce((n,f)=>n+bytes(f),0)>1024*1024) continue;
    groups[name]=files;
    for(const k of keys) delete groups[k];
  }
}
