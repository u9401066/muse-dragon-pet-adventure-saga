import { test, expect } from 'bun:test';
import { SCALE as S, type Pt } from '../../../src/engine/realm.ts';
import { realm } from '../../../src/ui/realm.ts';
import { reliefWeight, Relief } from '../route-depth/relief.ts';
import { uphill, hillshade, strata, ledges } from '../../../src/ui/world/range.ts';
import { routeWeight } from '../../maps/route-land/route.ts';

const r=realm().retreat(4);
test('走過糧道、高原、校場與石磨鎮，投影跨磚連續，路面不畫岩床',()=>{
  const land=new Relief(r,512,reliefWeight);
  const sites:Pt[]=[[612.8,347.6],[1017.4,475.6],[762.5,1075.7],[575,632]];
  for(const [x,y] of sites){
    const a=x*S,b=y*S;
    if(y<500){
      expect(routeWeight(r,a,b)).toBe(0);
      expect(land.lift(a,b)).toBeGreaterThan(0);
    }
    let steep=0, max=0;
    for(let j=-6;j<=6;j++)for(let i=-6;i<=6;i++){
      const u=x+i,v=y+j;
      const slab=uphill(r,u,v);
      if(slab){
        expect(r.verge(u,v)).toBeGreaterThan(slab.width/(2*S));
        steep++;
      }
      const border=Math.round(u*S/512)*512;
      const h=land.lift(border,v*S);
      max=Math.max(max,h);
      expect(land.lift(border-.01,v*S)).toBeCloseTo(h,2);
      expect(land.lift(u*S,Math.round(v*S/512)*512)).toBe(0);
    }
    expect(max).toBeLessThanOrEqual(21);
    if(y<500)expect(steep).toBeGreaterThan(0);
  }
});

test('高山、霧林、板岩與背風坡製磚時，山壁取樣和阻擋位置相符',()=>{
  const hits=new Set<string>();
  const sites:Pt[]=[[500,357],[752,1120],[710,375],[612.8,347.6]];
  for(const [u,v] of sites){
    hits.add(strata(u,v));
    const X=Math.floor(u*S/512)*512,Y=Math.floor(v*S/512)*512;
    let mask:ImageData|undefined;
    const pen={
      createImageData:(width:number,height:number)=>({width,height,data:new Uint8ClampedArray(width*height*4)}),
      putImageData:(image:ImageData)=>{mask=image;},
      save(){},restore(){},drawImage(){},
    };
    const tile={getContext:()=>pen};
    const solid=hillshade(pen as unknown as CanvasRenderingContext2D,tile as unknown as HTMLCanvasElement,r,X,Y,512);
    if(!solid)continue;
    const {width,height,data}=mask!;
    let mismatch=0, rocks=0;
    for(let j=0;j<height;j++)for(let i=0;i<width;i++){
      const x=(X+(i-1)*32)/S,y=(Y+(j-1)*32)/S;
      const painted=!!data[(j*width+i)*4+3];
      if(painted)rocks++;
      if(painted!==(r.ground(x,y)==='^'))mismatch++;
    }
    expect(rocks).toBeGreaterThan(0);
    expect(mismatch).toBe(0);
  }
  expect(hits).toEqual(new Set(ledges));
});
