/** 把巡檢用的試接資料交給正式鋪路程式。原來的規劃表和正式遊戲都不改。 */
import { mkdir } from 'node:fs/promises';
import { bridges, culverts, forks, roads } from './plan082.ts';
import edits from './changes082.ts';

const out = 'dist/roads082';
await mkdir(out, { recursive: true });
for (const key of ['routes', 'bridges', 'crossings']) {
  const data = await Bun.file('docs/roads080/' + key + '.json').json();
  if (key === 'routes' && !data.roads.some((r: { id: string }) => r.id === 'pass-spur')) {
    Object.assign(data.nodes, edits.nodes);
    data.version = '0.8.2 試鋪';
    data.roads = roads.map(r => r.id === 'pass-spur' ? { ...r, road: r.id, name: '梨坡關引道', openStory: null } : r);
    // 路口移到關下，進出關門多一段引道。往晚梨村走的舊路仍從關上出發。
    const below = new Set(roads.filter(r => r.id !== 'pass-spur' && [r.from,r.to].includes('梨坡關下')).map(r => r.id));
    for (const trip of data.journeys) {
      if (trip.from === '梨坡關' && below.has(trip.segments[0])) trip.segments.unshift('pass-spur');
      if (trip.to === '梨坡關' && below.has(trip.segments.at(-1))) trip.segments.push('pass-spur');
    }
  } else if (key === 'bridges') Object.assign(data, { bridges, culverts });
  else if (key === 'crossings') data.forks = forks;
  await Bun.write(out + '/' + key + '.json', JSON.stringify(data));
}
console.log('試鋪資料已寫入 ' + out);
