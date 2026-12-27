import { bodyOf, spriteOf, zoneSheets } from '../../../src/ui/world/props.ts';
import { expect, test } from 'bun:test';
import { present, routeTo, standTiles, TILE } from '../../../src/engine/map.ts';
import { defaultSave } from '../../../src/save/types.ts';
import { scripts, zoneById, zones } from '../../../src/ui/content.ts';
import '../../../src/ui/packs-all.ts';
import { echoes, remember, routes } from './echoes.ts';

test('各地回音都能從入口走到，不改碰撞，每種結局都對得上正式劇本', () => {
  expect(new Set(routes.map(r=>r.id)).size).toBe(routes.length);
  expect(new Set(routes.map(r=>r.to+'/'+r.object)).size).toBe(routes.length);
  expect(new Set(routes.map(r=>r.to))).toEqual(new Set(zones.filter(z=>!z.ward).map(z=>z.id)));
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

test('回到哨塔和客棧時，結局換掉建築圖，保留原來的門、佔格和路線', () => {
  for (const [zone, id, quest, changes] of [
    ['chime-watch', 'watch-tower', 'm3-eleventh-ring', { 'ribbon-cut': '-free', 'ribbon-untied': '-free', 'ribbon-loosened': '-soft' }],
    ['east-bridge', 'bridge-inn', 'q5-three-inn-signs', { 'wrong-sign': '', 'sign-turned-over': '-turned' }],
  ] as const) {
    const z = present(zoneById(zone), true), original = z.objects.find(o => o.id === id)!;
    const art = zoneSheets(z.objects.map(bodyOf)), key = 'detail-' + id;
    const src = scripts.find(s => 'questId' in s && s.questId === quest)!;
    const endings = Object.values(src.nodes).flatMap(n => n.type === 'ending' ? [n.endingId] : []);
    expect(new Set(endings)).toEqual(new Set(Object.keys(changes)));
    expect(spriteOf(original)).toBe(key);
    for (const [ending, suffix] of Object.entries(changes)) {
      const p = defaultSave().progress;
      p.story[quest] = { beat: 9, at: null, ending, turns: [] };
      const view = remember(z, p), now = view.objects.find(o => o.id === id)!;
      expect(spriteOf(now)).toBe(key + suffix);
      expect(art).toContain(key + suffix);
      expect({ ...now, sprite: original.sprite }).toEqual(original);
      expect(standTiles(now)).toEqual(standTiles(original));
      expect(spriteOf(original)).toBe(key);
    }
  }
});
