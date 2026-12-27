import { test, expect } from 'bun:test';
import { zoneSchema } from '../../../src/content/schema.ts';
import { present, step, TILE } from '../../../src/engine/map.ts';
import { bodyOf, zoneSheets } from '../../../src/ui/world/props.ts';
import { advance, fitOf, footFrame, STEPS } from './step.ts';
import { patrol } from './route.ts';

// 這批調整的地圖立牌。未來有新巡路人物，也要核對三面圖和步幅。
test('城鎮巡路有三面圖、步伐對得上距離，任務前後都能繞回起點', async () => {
  const names = new Set<string>(), bodies = new Set<string>();
  for (const file of new Bun.Glob('src/content/maps/*.json').scanSync()) {
    const data = await Bun.file(file).json();
    if (!data.story) continue;
    const town = zoneSchema.parse(data);
    for (const ending of [false,true]) {
      const zone = present(town, ending);
      for (const o of zone.objects) {
        if (o.kind !== 'npc' || !o.path?.length) continue;
        const body = bodyOf(o);
        names.add(o.id); bodies.add(body);
        expect(fitOf(body), body).toBeDefined();
        const keys = zoneSheets([body]);
        for (const s of ['', '-side', '-back']) expect(keys).toContain(body+s);
        const home = {x: (o.at[0]+.5)*TILE, y:(o.at[1]+.5)*TILE};
        const stops = patrol(zone,home,o.path);
        let p = home, progress = 0;
        const frames = new Set<number>();
        for (const end of [...stops.slice(1), home]) {
          for (let i=0; i<900; i++) {
            const dx=end.x-p.x, dy=end.y-p.y, d=Math.hypot(dx,dy);
            if (d < .01) break;
            const v=Math.min(1.2,d);
            const q=step(zone,p.x,p.y,dx*v/d,dy*v/d);
            const mx=q.x-p.x, my=q.y-p.y, moved=Math.hypot(mx,my);
            if (moved<v*.2) break;
            progress=advance(progress,moved,body,.25,mx,my);
            frames.add(footFrame(body,progress));
            p=q;
          }
          expect(Math.hypot(p.x-end.x,p.y-end.y),zone.id+'/'+o.id).toBeLessThan(.01);
        }
        expect(frames.size).toBeGreaterThanOrEqual(STEPS-1);
      }
    }
  }
  expect(names.size).toBeGreaterThanOrEqual(38);
  expect(bodies.size).toBeGreaterThanOrEqual(27);
});
