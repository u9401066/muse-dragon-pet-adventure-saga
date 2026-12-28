import { expect, test } from 'bun:test';
import { heights } from '../../../src/engine/landform/index.ts';
import { ranges } from '../../../src/engine/landform/mountains.ts';
import { realm } from '../../../src/ui/realm.ts';
import { incision } from '../../../src/engine/landform/incision.ts';

test('三地山麓有深淺不同的支溝，峰頂、道路中線與南口不受下切影響',()=>{
  const before=heights(undefined,'beforeSpurs'),now=heights();
  for(const [x,y] of [[225,392],[864,601],[313,1082]] as const){
    let changed=0,uncut=0;
    for(let i=x;i<x+199;i+=2)for(let j=y;j<y+113;j+=2){
      const delta=before.elevation(i,j)-now.elevation(i,j);
      if(delta>12)changed++;
      if(!delta)uncut++;
    }
    expect(changed).toBeGreaterThan(100);
    expect(uncut).toBeGreaterThan(100);
  }
  for(const g of ranges)for(const p of g.peaks)expect(incision(...p.at)).toBe(0);
  for(const line of realm().roads.lines)for(const p of line)expect(incision(...p)).toBe(0);
  for(let y=1060;y<=1140;y++)expect(incision(770,y)).toBe(0);
});
