/** 分包版建置時，把同卷幾個很小的地區合併。保留原本的地區順序和同幕圖片，
 * 不把未來年級送進前幾卷。只處理新卷的主線，維持舊卷的快取。 */
import { statSync } from 'node:fs';
import { basename } from 'node:path';

const LIMIT = 1400 * 1024;
export function groupChapters(groups: Record<string, string[]>, bytes = (file: string) => statSync(file).size) {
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
