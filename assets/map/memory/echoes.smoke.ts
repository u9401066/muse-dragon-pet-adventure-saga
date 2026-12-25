import { expect, test } from 'bun:test';
import { present, routeTo, standTiles, TILE } from '../../../src/engine/map.ts';
import { defaultSave } from '../../../src/save/types.ts';
import { scripts, zoneById, zones } from '../../../src/ui/content.ts';
import '../../../src/ui/packs-all.ts';
import { echoes, remember, routes } from './echoes.ts';

test('各地回音都能從入口走到，不改碰撞，每種結局都對得上正式劇本', () => {
  expect(new Set(routes.map(r=>r.id)).size).toBe(routes.length);
  expect(new Set(routes.map(r=>r.to+'/'+r.object)).size).toBe(routes.length);
  expect(new Set(routes.map(r=>r.to))).toEqual(new Set(zones.map(z=>z.id)));
  for (const r of routes) {
    const z = present(zoneById(r.to),true), o = z.objects.find(o=>o.id===r.object)!;
    expect(o?.talk?.length,r.id).toBeGreaterThan(0);
    expect(o.path || o.shop || o.forge,r.id).toBeFalsy();
    expect(routeTo(z,(z.spawn[0]+.5)*TILE,(z.spawn[1]+.5)*TILE,standTiles(o)).length,r.id).toBeGreaterThan(0);
    const src = scripts.find(s=>('questId' in s ? s.questId : 'chapterId' in s ? s.chapterId : '')===r.from)!;
    const endings = Object.values(src.nodes).flatMap(n=>n.type==='ending' ? [n.endingId] : []);
    expect(new Set(endings),r.id).toEqual(new Set(Object.keys(r.endings)));
    for (const ending of endings) {
      const p = defaultSave().progress;
      p.story[r.from]={beat:9,at:null,ending,turns:[]};
      expect(echoes(z,p)).toEqual([]);
      p.story[z.story]={beat:z.beats.length,at:null,ending:'done',turns:[]};
      if (r.after) {
        const prev = routes.find(v=>v.id===r.after)!;
        expect(prev.from).toBe(r.from);
        expect(prev.to).not.toBe(r.to);
        p.flags.push('echo:'+r.after+':unknown');
        expect(echoes(z,p)).toEqual([]);
        p.flags.push('echo:'+r.after+':'+ending);
      }
      const mapped = remember(z,p), e = mapped.traces.find(t=>t.object===r.object)!;
      expect(mapped.objects).toBe(z.objects);
      expect(e.read).toBe(false);
      expect(e.flag.length).toBeLessThanOrEqual(80);
      p.flags.push(e.flag);
      expect(echoes(z,p)).toContainEqual({...e,read:true});
      expect(echoes(z,defaultSave().progress)).toEqual([]);
    }
  }
});
