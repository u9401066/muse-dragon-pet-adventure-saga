import { test, expect } from 'bun:test';
import { questSchema, zoneSchema } from '../../../src/content/schema.ts';
import { dress } from '../../../src/engine/quest.ts';
import { defaultSave } from '../../../src/save/types.ts';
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

test('十一頭驢子上場後，葛蘭能繞過蒂爾達到西側，再走回原位', async () => {
  const raw = zoneSchema.parse(await Bun.file('src/content/maps/silent-granary.json').json());
  const quest = questSchema.parse(await Bun.file('src/content/quests/q5-eleven-donkeys.json').json());
  const p = defaultSave().progress;
  p.story[raw.story] = { beat: 9, at: null, ending: 'restored', turns: [] };
  const town = dress(present(raw,true),[quest],p);
  expect(town.objects.some(o => o.id === 'tilda')).toBe(true);
  const glenn = town.objects.find(o => o.id === 'glenn')!;
  const home = {x:(glenn.at[0]+.5)*TILE, y:(glenn.at[1]+.5)*TILE};
  const stops = patrol(town,home,glenn.path);
  expect(stops.filter(s => !s.bend).map(s => [s.x/TILE-.5,s.y/TILE-.5])).toEqual([glenn.at,...glenn.path!]);
  let pos = home;
  for (const end of [...stops.slice(1),home]) {
    for (let i=0; i<600; i++) {
      const dx = end.x-pos.x, dy = end.y-pos.y, d = Math.hypot(dx,dy);
      if (d < .01) break;
      const v = Math.min(d,1.2);
      pos = step(town,pos.x,pos.y,dx*v/d,dy*v/d);
    }
    expect(Math.hypot(end.x-pos.x,end.y-pos.y)).toBeLessThan(.01);
  }
});
