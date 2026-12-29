import { crop } from './town048/stream.ts';
/** 在專案根目錄執行 bun assets/map/measure.ts，需安裝 ImageMagick 7。 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import stationHeights from './station-heights.ts';
import { gestureImages } from './gestures/index.ts';
import { figureScale, PERSON_FOOT, PER_METER } from './scale.ts';

const heights: Record<string, number> = { player: 1.35, sylvie: 1.60, dragon: 0.70, juvenile: 1.50, 'npc-clerk': 1.58, 'npc-bran': 1.82, 'npc-molly': 1.61 };
// map-figures.md 已改為自動清單。直接比對人物設定裡人名下一行的身高。
const list = readFileSync('docs/npc-list.md', 'utf8');
for (const [, id, height] of list.matchAll(/^### .+? `([a-z-]+)`\r?\n(?:\r?\n)*(?:（借用[^\n]*\r?\n(?:\r?\n)*)?[^\n]*?(\d+\.\d+) 公尺/gm)) {
  // 七井礦場達克與趕驢車的古斯都在正文，後面的同代號支線人物另有其人。
  const key = 'npc-' + (id === 'boy' ? 'bram' : id);
  if ((id === 'dirk' || id === 'gus') && heights[key]) continue;
  heights[key] = Number(height);
}
// 柯提坐著補鞋，納入矮凳。伯爵夫人的高度從木盆底算到頭頂。
heights['npc-cobbler'] = 1.20;
// 露薏阿嬤在蘿絲家坐矮凳，依坐姿實高核對。
heights['npc-luyi'] = 1.12;
heights['npc-ida'] = 1.12;
heights['npc-goose'] = 0.85;
// 傑洛盤腿吹笛、芮塔坐在樹樁上，按實際坐姿量高，保留原人物設定。
heights['npc-jarro'] = 1.03;
heights['npc-rita'] = 1.12;
// 小站住民由大地圖 Country 原地呈現，只登記正面，仍需核對身高與腳點。
const stations = new Set(Object.keys(stationHeights).map(id => 'npc-' + id));
const standalone = new Set(['npc-king-dog-rest', ...gestureImages]);
const files = readdirSync('assets/map').filter(name => /^(?:npc-.+|(?:player|sylvie|dragon|juvenile)(?:-back|-side)?)\.webp$/.test(name));
// 一次展開全套立牌會佔用超過 1 GB 記憶體。分批取透明邊界，只比較有效像素。
// 有隊伍紙娃娃時也校準三套旅行裝，各有三個方向。
const folders = new Map(files.map(name => [name, 'assets/map/']));
if (existsSync('assets/map/party/suits.ts')) {
  for (const suit of ['road-3', 'road-3-helm', 'road-3-coat']) {
    heights[suit] = heights.sylvie!;
    for (const face of ['', '-back', '-side']) {
      const name = suit + face + '.webp';
      folders.set(name, 'assets/map/party/');
      files.push(name);
    }
  }
}
const source = (name: string) => folders.get(name)! + name;
const lines: string[] = [];
for (let i = 0; i < files.length; i += 16) {
  const result = Bun.spawnSync(['magick', '-limit', 'thread', '1', ...files.slice(i, i + 16).map(source), '-alpha', 'extract', '-threshold', '12%', '-format', '%f %w %h %@\n', 'info:']);
  if (!result.success) throw Error(result.stderr.toString());
  lines.push(...result.stdout.toString().trim().split('\n'));
}
if (lines.length !== files.length || !files.length) throw Error('圖片數量不符');
const errors: string[] = [];
for (const key of standalone) if (!files.includes(key + '.webp')) errors.push('缺動作 ' + key);
for (const key of stations) {
  if (!files.includes(key + '.webp') || !heights[key]) errors.push('缺小站立牌或身高 ' + key);
}
const measured = new Map<string, number>();
for (const line of lines) {
  const match = /^(.*)\.webp 512 768 \d+x(\d+)\+\d+\+(\d+)$/.exec(line);
  if (!match) { errors.push(line); continue; }
  const body = match[1]!.replace(/-(?:side|back|left)$/, ''), h = Number(match[2]), y = Number(match[3]), target = heights[body];
  const scale = figureScale(body);
  if (body.startsWith('npc-')) {
    const [,w,,x] = /(\d+)x(\d+)\+(\d+)\+\d+$/.exec(line)!;
    if (Number(x)<crop.x || Number(x)+Number(w)>crop.x+crop.width ||
      y<crop.y || y+h>crop.y+crop.height) errors.push('縮減透明邊會切到立牌 ' + line);
  }
  if (Math.abs(h + y - 768 * PERSON_FOOT) * scale > 0.5) errors.push('腳底偏移 ' + line);
  if (Bun.file(source(match[1] + '.webp')).size > 120_000) errors.push('立牌超出 120 KB ' + line);
  if (standalone.has(body)) continue;
  measured.set(match[1]!, h * scale);
  if (target && Math.abs(h * scale - target * PER_METER) > 0.5) errors.push('身高不符 ' + line);
}
const bodies = new Set([...measured.keys()].map(id => id.replace(/-(?:side|back|left)$/, '')));
const missing = [...bodies].filter(id => !heights[id]).sort();
for (const body of bodies) {
  const front = measured.get(body);
  if (!front) errors.push('缺正面 ' + body);
  if (stations.has(body)) continue;
  for (const view of ['-side', '-back']) {
    const h = measured.get(body + view);
    if (!h) errors.push('缺立牌 ' + body + view);
    // 學徒庭等未指定身高的人物以正面為基準，避免轉向時忽然長高。
    else if (!heights[body] && front && Math.abs(h - front) > 0.5) errors.push('與正面不等高 ' + body + view);
  }
}
console.log('檢查腳底', files.length, '張，三向', bodies.size, '組，依正面核對身高', missing, '異常', errors);
if (errors.length) process.exitCode = 1;
