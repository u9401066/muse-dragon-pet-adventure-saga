#!/usr/bin/env bun
/** 立牌換圖後用 ImageMagick 重新量出腳點到頭頂的距離。固定採各方向中的最大高度，轉身時名牌不跳。 */
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { SHEETS } from '../src/ui/world/props.ts';
import { PERSON_FOOT } from '../assets/map/scale.ts';

const rise = new Map<string, number>();
const sprites = Object.entries(SHEETS).filter(([id]) => id.startsWith('npc-'));
for (let i = 0; i < sprites.length; i += 24) {
  const group = sprites.slice(i, i + 24);
  const text = execFileSync('magick', ['-limit','thread','1', ...group.map(([,s]) => s!.url),
    '-alpha', 'extract', '-threshold', '16%', '-format', '%h %@\n', 'info:'], {encoding:'utf8'});
  const sizes = text.trim().split('\n');
  if (sizes.length !== group.length) throw Error('立牌張數不合');
  group.forEach(([id, sheet], j) => {
    const match = /^(\d+) \d+x\d+\+\d+\+(\d+)$/.exec(sizes[j]!);
    if (!match) throw Error(id + ' 量不到頭頂');
    const pixels = Math.round(Number(match[1]) * (sheet!.foot ?? PERSON_FOOT)) - Number(match[2]);
    if (pixels <= 0) throw Error(id + ' 頭頂低於腳點');
    const key = id.replace(/-(side|back|left)$/, '');
    rise.set(key, Math.max(pixels, rise.get(key) ?? 0));
  });
}
const lines = [...rise].sort(([a],[b]) => a < b ? -1 : a > b ? 1 : 0).map(([id,h]) => "  '" + id + "': " + h + ",");
writeFileSync(import.meta.dir + '/../assets/map/town048/crowns.ts', [
  '/** 腳點到頭頂的原圖像素。由 bun scripts/actor-heights.ts 產生，手機不用讀回像素。 */',
  'export const crowns: Readonly<Record<string, number>> = {', ...lines, '};', ''
].join('\n'));
console.log(sprites.length + ' 張圖，' + rise.size + ' 組高度');
