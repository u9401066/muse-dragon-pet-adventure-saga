// bun assets/map/roads074/audit/districts.ts
// 每個預載區向外取樣，包含隔區的地磚和轉彎前尚未看到的岸。
import { world } from './routes.ts';
import { localArt } from '../../../../src/ui/world/district.ts';
import { groundCover } from '../../../../src/ui/world/vegetation.ts';
import { strata } from '../../../../src/ui/world/range.ts';

let cells=0, samples=0, missed=0;
for(let x=6;x<world.k.size[0];x+=12) for(let y=6;y<world.k.size[1];y+=12) {
  const local=localArt(world,x,y);
  cells++;
  for(let u=x-24;u<=x+24;u+=8) for(let v=y-24;v<=y+24;v+=8) {
    if(!world.isLand(u,v))continue;
    samples++;
    const required:string[]=[strata(u,v)];
    if(groundCover(world,u,v)[0]!>.12)required.push('ground-snow');
    if(world.rivers.near(u,v,5))required.push('range-wall');
    const missing=required.filter(k=>!local.includes(k));
    if(missing.length && ++missed<=5)console.error({x,y,u,v,missing});
  }
}
console.log({cells,samples,missed});
if(missed)process.exitCode=1;
