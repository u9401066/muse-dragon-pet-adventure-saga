import { turns } from '../../ref/span080/inspect/stories.ts';
import { expect, test } from 'bun:test';
import { realm } from '../../../src/ui/realm.ts';
import { approaches, waterAt } from '../../../src/engine/creeks.ts';
import { HALF, paceOf, SCALE as S } from '../../../src/engine/realm.ts';
import { storyBend } from '../road051/bends.ts';
import { roadSurface } from '../road051/surface.ts';

test('五十處支路從原路接到故事圈，彎內不折返，路心與兩側都能走', () => {
  const r=realm().whole, step=r.mistStep, wet=waterAt(r);
  try {
    r.retreat(4);
    const ink=roadSurface(r).path;
    expect(approaches(r)).toHaveLength(50);
    for(const q of approaches(r)){
      const path=storyBend(r,q), first=path[0]!, line=ink.lines[q.id]!;
      const entry=line.at(-1)!, before=line.at(-2)!, [u,v]=q.spot.at;
      expect(r.trails.lines[q.id]!.at(-1)).toEqual(q.spot.at);
      expect(Math.hypot(first.x-entry[0]*S,first.y-entry[1]*S)).toBeLessThan(.01);
      expect(first.radius).toBe(HALF.trail*S);
      expect(path.at(-1)!.radius).toBeLessThanOrEqual(12);
      expect(Math.min(...path.map(p=>Math.hypot(p.x-u*S,p.y-v*S)))).toBeLessThan(6);

      // 每三個世界像素最多轉六度。連同接頭一起量，避免整條支路突然回頭。
      const ax=entry[0]-before[0], ay=entry[1]-before[1];
      let dx=ax, dy=ay;
      for(const [i,p] of path.entries()){
        const prev=path[i-1];
        if(prev){
          const x=p.x-prev.x, y=p.y-prev.y;
          expect(Math.hypot(x,y)).toBeLessThanOrEqual(3.01);
          expect(Math.abs(Math.atan2(dx*y-dy*x,dx*x+dy*y))).toBeLessThan(Math.PI/30);
          expect(ax*x+ay*y).toBeGreaterThan(0);
          expect(Math.abs(p.radius-prev.radius)).toBeLessThan(1.5);
          dx=x; dy=y;
        }
        for(const k of [-1,-.5,0,.5,1]){
          const x=(p.x+k*p.nx*p.radius)/S, y=(p.y+k*p.ny*p.radius)/S;
          expect(!wet(x,y)&&paceOf(r.ground(x,y))>0,`支路 ${q.id} 的第 ${i} 段，橫向 ${k}`).toBe(true);
        }
      }
    }
  } finally { r.retreat(step); }
});

test('白霧下仍畫完整支路，封閉海岸路時保留空列，重開後仍接到石滬', () => {
  const r=realm().whole, step=r.mistStep;
  try {
    const closed=r.retreat(0).without(new Set(['shore']));
    const ink=roadSurface(closed).path;
    expect(ink.lines).toHaveLength(r.trails.lines.length);
    expect(ink.lines[41]).toHaveLength(0);
    for(const q of approaches(r)){
      const open=closed.spots.includes(q.spot);
      expect(ink.lines[q.id]!.length>0).toBe(open);
      expect(storyBend(closed,q).length>0).toBe(open);
      expect(storyBend(r,q).length).toBeGreaterThan(0);
    }
  } finally { r.retreat(step); }
});

test('巡檢必須攔下維克補石牆的舊折角，也不能用細分線段躲過回折量尺', () => {
  const r=realm().whole, q=approaches(r).find(s=>s.id===41)!;
  const old=turns(r.trails.lines[q.id]!, q.path);
  expect(old.bad).toBe(true);
  expect(old.bend).toBeGreaterThan(100);
  const current=turns(roadSurface(r).path.lines[q.id]!, storyBend(r,q));
  expect(current.bad).toBe(false);
  expect(current.bend).toBeLessThan(35);
  // 16 個小轉角，每次 9 度，合起來是一個半徑只有六像素的回頭彎。
  const hairpin=Array.from({length:17},(_,k)=>({
    x:6*Math.sin(k*Math.PI/20), y:6*(1-Math.cos(k*Math.PI/20)), radius:24,
  }));
  const loop=turns([[-1,0],[0,0]],hairpin);
  expect(loop.sharp).toBeLessThan(10);
  expect(loop.bad).toBe(true);
  expect(loop.bend).toBeGreaterThanOrEqual(70);
});
