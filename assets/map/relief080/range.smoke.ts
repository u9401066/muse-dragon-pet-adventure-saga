import { test, expect, afterEach } from 'bun:test';
import { EventEmitter } from 'node:events';
import { lend, giveBack, drawer } from '../../../tests/kit/borrow.ts';
import { rich, setRich } from '../../../src/ui/world/fx/level.ts';
import { daylight, sun } from '../daylight/sun.ts';
import { skyAt } from '../daylight/weather.ts';
import { snowCover } from '../../../src/engine/landform/snow.ts';
import { SCALE as S, type Pt } from '../../../src/engine/realm.ts';
import { realm } from '../../../src/ui/realm.ts';
import { reliefWeight, Relief } from '../route-depth/relief.ts';
import { uphill, hillshade, strata, ledges } from '../../../src/ui/world/range.ts';
import { routeWeight } from '../../maps/route-land/route.ts';

const r=realm().retreat(4);
afterEach(giveBack);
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

import { opening, outlook, ridgeline } from '../../../src/ui/world/ridgeline.ts';

test('北倉過冬與融雪地磚，岩槽的冷色與明暗在四邊連續',()=>{
  const winter=(x:number,y:number,z:number)=>snowCover(x,y,z,'winter');
  const autumn=(x:number,y:number,z:number)=>snowCover(x,y,z,'first');
  function painted(X:number,Y:number,snow:typeof winter){
    let pixels:Uint8ClampedArray|undefined;
    const g={
      save(){},restore(){},drawImage(){},
      createImageData:(w:number,h:number)=>({data:new Uint8ClampedArray(w*h*4)}),
      putImageData(d:ImageData){pixels??=d.data.slice();},
    };
    hillshade(g as unknown as CanvasRenderingContext2D,{getContext:()=>g} as unknown as HTMLCanvasElement,r,X,Y,512,snow);
    const rgba=new Uint32Array(pixels!.buffer);
    const row=(j:number)=>rgba.slice((j+1)*19+1,(j+1)*19+18);
    const col=(i:number)=>Array.from({length:17},(_,j)=>rgba[(j+1)*19+i+1]);
    return {row,col,rgba};
  }
  for(const [x,y] of [[639.88,404.84],[620.04,460.13]] as Pt[]){
    const X=Math.floor(x*S/512)*512, Y=Math.floor(y*S/512)*512;
    const sheet=painted(X,Y,winter);
    expect(sheet.rgba).not.toEqual(painted(X,Y,autumn).rgba);
    expect(sheet.col(16)).toEqual(painted(X+512,Y,winter).col(0));
    expect(sheet.col(0)).toEqual(painted(X-512,Y,winter).col(16));
    expect(sheet.row(16)).toEqual(painted(X,Y+512,winter).row(0));
    expect(sheet.row(0)).toEqual(painted(X,Y-512,winter).row(16));
  }
});

test('山地遠景避開主路、小徑和岔口，霧林比背風坡濃，平地不出現山帶',()=>{
  const forest:Pt=[837.77,644.22], dry:Pt=[612.8,347.6];
  expect(outlook(...forest).mist).toBeGreaterThan(outlook(...dry).mist);
  expect(outlook(575,632).weight).toBe(0);
  for(const at of [forest,dry,[1010.62,592.88],[500,357]] as Pt[]){
    expect(r.settle(...at)).toEqual(at);
    expect(outlook(...at).weight).toBeGreaterThan(.9);
    let exposed=0;
    for(let i=-4;i<=4;i++)for(let j=-8;j<=-4;j++)
      exposed+=opening(r,at[0]+i,at[1]+j);
    expect(exposed).toBeGreaterThan(0);
  }
  // 道路對角線上的遮罩也要是透明的，否則縮放後的內插會在路中央漏出雲帶。
  let seen=0, covered=0;
  for(const line of [...r.roads.lines,...r.trails.lines]) for(const [x,y] of line){
    if(!outlook(x,y).weight)continue;
    seen++;
    for(const u of [-1,1]) for(const v of [-1,1])
      covered+=opening(r,x+u,y+v);
  }
  expect(seen).toBeGreaterThan(0);
  expect(covered).toBe(0);
});

test('北倉雪槽與銀脊岩檻的三排稜線等比縮放，近山快於遠山，折返與減少動態都不漂移',()=>{
  const saved=rich();
  lend('localStorage',drawer());
  const events=new EventEmitter();
  const camera={width:390,height:844,centerX:0,centerY:0};
  const img={naturalWidth:1088,naturalHeight:182};
  const art=Object.fromEntries(ledges.map(k=>[k,img])) as unknown as Parameters<typeof ridgeline>[2];
  const gradients:number[]=[], peaks:{x:number,w:number,h:number}[]=[];
  let sheets=0, refreshes=0, removed=0;
  const brush={
    save(){}, restore(){}, scale(){}, translate(){}, fillRect(){}, putImageData(){},
    createImageData:(w:number,h:number)=>({data:new Uint8ClampedArray(w*h*4)}),
    createRadialGradient:()=>({addColorStop(){}}),
    createLinearGradient(x:number,_:number,u:number){
      if(u!==x)gradients.push(u-x);
      return {addColorStop(){}};
    },
    drawImage(source:unknown,x:number,_:number,w:number,h:number){
      if(source===img)peaks.push({x,w,h});
    },
  };
  lend('document',{createElement(){sheets++; return {getContext:()=>brush};}});
  const view={
    visible:true,setOrigin(){return this;}, setDepth(){return this;}, setScrollFactor(){return this;},
    setVisible(on:boolean){this.visible=on;return this;}, setPosition(){return this;},
    setDisplaySize(){return this;}, setAlpha(){return this;},
  };
  const scene={
    cameras:{main:{worldView:camera,width:390,height:844}},events,add:{image:()=>view},
    textures:{createCanvas:(_:string,width:number,height:number)=>({context:brush,width,height,refresh(){refreshes++;}}),
      remove(){removed++;}},
  } as unknown as Parameters<typeof ridgeline>[0];
  try {
    for(const [x,y] of [[639.88,404.84],[453.9,446.6]] as Pt[])for(const still of [false,true]){
      setRich('full');
      const update=ridgeline(scene,r,art,still);
      const weather=skyAt(sun,x,y);
      function visit(dx:number,hour:number){
        camera.centerX=x*S+dx; camera.centerY=y*S;
        peaks.length=gradients.length=0;
        update(300,false,weather,daylight(hour));
        return peaks.slice();
      }
      const origin=visit(0,6.5), made=sheets;
      expect(gradients.every(d=>d<0)).toBe(true);
      expect(gradients.length).toBeGreaterThan(0);
      const away=visit(48,17.75);
      expect(gradients.every(d=>d>0)).toBe(true);
      expect(gradients.length).toBeGreaterThan(0);
      const widths=[...new Set(origin.map(p=>p.w))];
      expect(widths.length).toBe(3);
      for(const [i,w] of widths.entries()){
        const k=8/(8+[48,25,11][i]!)*camera.height*.365/310;
        expect(w).toBeCloseTo(49*S*k);
        const p=origin.find(p=>p.w===w && p.x+w>48)!;
        expect(p.w/p.h).toBeCloseTo(img.naturalWidth/img.naturalHeight);
        expect(away.some(q=>q.w===w && Math.abs(q.x-p.x+(still?0:48*k))<.001)).toBe(true);
      }
      expect(visit(0,6.5)).toEqual(origin);
      const before=refreshes;
      update(400,true,weather,daylight(6.5));
      if(!still)setRich('plain');
      update(400,false,weather,daylight(6.5));
      expect(refreshes).toBe(before);
      expect(sheets).toBe(made);
      events.emit('shutdown');
    }
    expect(removed).toBe(4);
  } finally {setRich(saved);}
});
