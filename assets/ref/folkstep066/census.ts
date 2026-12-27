/** 從儲存庫根目錄執行。配置、識別碼、名稱和立牌分開算。 */
import { bodyOf, SHEETS } from '../../../src/ui/world/props.ts';
import { canStride } from '../../../src/ui/world/gait.ts';
import type { ZoneObject } from '../../../src/content/schema.ts';
import { TILE } from '../../../src/engine/map.ts';

const all: {file:string; id:string; name:string; body:string; walk:boolean; side:boolean; back:boolean; enabled:boolean; dist:number}[] = [];
function visit(file: string, value: unknown) {
  if (!value || typeof value !== 'object') return;
  if ('kind' in value && value.kind === 'npc' && 'at' in value) {
    const o = value as ZoneObject;
    const body = bodyOf(o), path = [o.at,...(o.path ?? []),o.at];
    const cells = path.slice(1).reduce((d,p,i) => d + Math.hypot(p[0]-path[i]![0],p[1]-path[i]![1]),0);
    all.push({ file, id:o.id, name:o.name, body, walk:!!o.path?.length,
      side:!!SHEETS[body+'-side'], back:!!SHEETS[body+'-back'], enabled:canStride(body), dist:Math.round(cells*TILE) });
  }
  for (const child of Object.values(value)) visit(file,child);
}
for(const file of [...new Bun.Glob('src/content/**/*.json').scanSync()].sort()) visit(file,await Bun.file(file).json());
const patrol = all.filter(o=>o.walk);
for (const group of [all,patrol,patrol.filter(o=>o.enabled),patrol.filter(o=>!o.side||!o.back)]) {
  console.error(group.length,...(['id','name','body'] as const).map(k=>new Set(group.map(o=>o[k])).size));
}
console.log(Object.keys(all[0]!).join('\t'));
for (const item of all) console.log(Object.values(item).join('\t'));
