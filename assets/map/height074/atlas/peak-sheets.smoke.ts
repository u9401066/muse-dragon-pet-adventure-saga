import { expect,test } from 'bun:test';
import { edge,exampleSheet,examples,localSheet,overview,project,side,survey, type Sheet } from '../../../../src/ui/peak-survey.ts';
import { ranges,reliefOf } from '../../../../src/engine/landform/mountains.ts';
import { realm } from '../../../../src/ui/realm.ts';

function sample(s:Sheet){
  const it=survey(s,realm());
  let n=it.next();
  while(!n.done)n=it.next();
  return n.value;
}
test('各山群框住所有編號，各峰圖心和原測點一致，隱藏處不列高度',()=>{
  const world=realm(),mist=world.mistStep;
  try{
    world.retreat(4);
    for(const group of ranges){
      const sheet=overview(group);
      const d=sample(sheet);
      expect(d.intervals).toContain(d.auto);
      for(const p of group.peaks){
        for(const t of project(sheet,p.at))expect(t>0&&t<edge).toBeTrue();
        for(const km of [4,8]){
          const local=sample(localSheet(p,km));
          expect(local.intervals).toContain(local.auto);
          expect(local.z[(side*side-1)/2]).toBeCloseTo(reliefOf(p).altitude,2);
        }
      }
    }
    world.retreat(0);
    const fog=sample(overview(ranges.find(g=>g.name==='東支稜與東岸丘陵')!));
    expect(fog.mask.includes(2)).toBeTrue();
  }finally{world.retreat(mist);}
},30000);
test('四組臺灣和王國對照使用同圖幅、格距和預設等高距',()=>{
  for(const [i] of examples.entries()){
    const a=sample(exampleSheet(i,false)),b=sample(exampleSheet(i,true));
    expect(a.auto).toBe(b.auto);
    expect(a.s.km).toBe(b.s.km);
    expect(b.s.km/edge).toBe(i===3?.15625:.0625);
    expect(b.z.every(h=>Number.isFinite(h)&&h>=(i===3?-30:0)&&h<=4000)).toBeTrue();
    expect(b.hi-b.lo).toBeGreaterThan(500);
  }
});
