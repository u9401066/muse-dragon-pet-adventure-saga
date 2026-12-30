import {expect,test} from 'bun:test';
import {crowns} from '../../../maps/grounding/community.ts';
import {partsOf,proposals,shortlist,signature,type Key} from './recipes.ts';

test('每種樹的分件清單有千組可供試作，左右互換、季節和色差都不重計',()=>{
  for(const id of Object.keys(crowns) as Key[]){
    const all=proposals(id), batch=shortlist(id);
    expect(all.length).toBeLessThanOrEqual(1800);
    expect(new Set(all.map(signature)).size).toBe(all.length);
    expect(new Set(batch.map(signature)).size).toBe(1000);
    expect(batch.every(r=>r.left!==r.right&&signature(r)===signature({...r,left:r.right,right:r.left}))).toBe(true);
    expect(batch.every(r=>partsOf(r)[2]===r.left&&partsOf(r)[3]===r.right)).toBe(true);
    expect(batch.map(signature)).toEqual(shortlist(id).map(signature));
    expect(()=>shortlist(id,all.length+1)).toThrow();
  }
});
