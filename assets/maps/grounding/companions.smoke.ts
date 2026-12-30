import { expect, test } from 'bun:test';
import { companionsAt, townCompanions } from './companions.ts';
import { trunkFor } from './climbers.ts';
import { shapes } from './variants.ts';
import { stems } from '../banyan/sheet.ts';
import { inspect } from '../../ref/resolution083/wild/survey.ts';
import { zoneSchema } from '../../../src/content/schema.ts';
import { files } from '../../../src/content/maps/index.ts';
import { stopOf } from '../../../src/ui/flow.ts';
import { SCALE } from '../../../src/engine/realm.ts';
import { habitatElevation } from '../../../src/engine/landform/ecology.ts';
import { TILE } from '../../../src/ui/world/land.ts';
import { outcrop } from '../../map/horizon/terrain.ts';
import { townSeed, townSpecies } from '../../map/horizon/grove.ts';
import { cleared } from '../../map/streets/index.ts';
import { species } from './community.ts';

test('闊葉林、霧林和溪岸逐磚勘地，藤依附闊葉木，附生蕨也在樹蕨上。反向回訪仍在原位',()=>{
  const {world,plan,fixtures}=inspect(), seen=new Set<string>(),hosts=new Set<string>();
  let bare=0,paired=0;
  for(const [x,y] of [[224,494],[352,558],[528,766],[376,595],[484,546]] as const){
    const i=Math.floor(x*SCALE/TILE), j=Math.floor(y*SCALE/TILE);
    for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++){
      const trees=plan.sow(a+'/'+b,fixtures);
      const first=trees.map(g=>companionsAt(world,species(g.key),g.x,g.y));
      expect(trees.slice().reverse().map(g=>companionsAt(world,species(g.key),g.x,g.y))).toEqual(first.slice().reverse());
      trees.forEach((g,k)=>{
        const p=first[k];
        if (!p){ if(g.key==='camphor')bare++; return; }
        expect(habitatElevation(g.x/SCALE,g.y/SCALE)).toBeLessThan(2160);
        if(p.fern)hosts.add(species(g.key));
        if(p.vine){
          expect(['camphor','banyan','rain-tree']).toContain(species(g.key));
          seen.add(p.vine);
          if(p.fern)paired++;
        }
      });
    }
  }
  expect([...seen].sort()).toEqual(['creeper','saddle','trifoliate']);
  expect(hosts.has('fern-tree')).toBeTrue();
  expect(paired).toBeGreaterThan(0);
  expect(bare).toBeGreaterThan(0);
});

test('有攀附位置的樹形與榕樹分件都能沿幹定位，雪樹、岩石不借別株的樹幹',()=>{
  for(const [key,forms] of Object.entries(shapes)){
    if(key==='juniper'||key==='fir')continue;
    for(const p of forms)for(const id of [p.art,p.green,p.winter])if(id){
      const axis=trunkFor(id);
      expect(axis,id).toHaveLength(5);
      expect(axis!.every(x=>x>0&&x<100)).toBeTrue();
    }
  }
  for(const s of stems)expect(trunkFor(s.file)).toHaveLength(5);
  for(const name of ['crag','basalt','fir-snow','dead-tree'])expect(trunkFor(name)).toBeUndefined();
});

test('城鎮沿用實際林地，城門與街道不另立藤架，積雪和碼頭不長攀藤',()=>{
  let planted=0,clear=0;
  for(const file of files){
    const map=cleared(zoneSchema.parse(file)), at=stopOf(map).at;
    const snow={...map,ground:'snow' as const};
    for(const [r,line] of map.rows.entries())for(let c=0;c<line.length;c++){
      if(line[c]!=='T'&&line[c]!=='#')continue;
      const tree=outcrop(map,c,r), kind=tree&&townSpecies(tree.id);
      if(!kind)continue;
      const seed=townSeed(map.id,'street',c,r);
      expect(townCompanions(snow,at,kind,c,r,seed)).toBeUndefined();
      const group=townCompanions(map,at,kind,c,r,seed);
      if(!group){clear++;continue;}
      const near=map.rows.slice(Math.max(0,r-1),r+2).map(row=>row.slice(Math.max(0,c-1),c+2)).join('');
      if(map.water==='sea')expect(near).not.toContain('~');
      expect(near.split('T').length-1).toBeGreaterThan(Number(line[c]==='T'));
      expect(trunkFor(tree!.id)).toBeDefined();
      planted++;
    }
  }
  expect(planted).toBeGreaterThan(0);
  expect(clear).toBeGreaterThan(planted);
});
