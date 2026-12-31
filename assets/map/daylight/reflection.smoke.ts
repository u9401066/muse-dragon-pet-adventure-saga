import { afterEach, expect, test } from 'bun:test';
import type Phaser from 'phaser';
import { realm } from '../../../src/ui/realm.ts';
import { spans } from '../../../src/engine/bridges.ts';
import { SCALE as S } from '../../../src/engine/realm.ts';
import { giveBack, lend } from '../../../tests/kit/borrow.ts';
import { Reflection, riverBeds, shoreLights } from './reflection.ts';
import { daylight } from './sun.ts';

afterEach(giveBack);

test('全境近岸光斑的邊緣避開陸地、最大退潮線、入湖河道與道路', () => {
  const r=realm().retreat(99), [width,height]=r.k.size;
  const lights=shoreLights(r,{x:0,y:0,width:width*S,height:height*S});
  const leaks: number[][]=[];
  for (const {x,y,radius} of lights) {
    const u=x/S, v=y/S, sea=!r.isLand(u,v);
    if ((sea && r.coast.near(u,v,(radius+61)/S)) || r.rivers.near(u,v,(radius+10)/S) ||
        r.verge(u,v,6)*S-radius<67.99) leaks.push([u,v]);
    for(let i=0;i<8;i++) {
      const a=u+radius*Math.cos(i*Math.PI/4)/S, b=v+radius*Math.sin(i*Math.PI/4)/S;
      if (sea ? r.isLand(a,b) : !r.isMirrorLake(a,b)) leaks.push([a,b]);
    }
  }
  expect(leaks).toEqual([]);
  const at=(x:number,y:number)=>shoreLights(r,{x:x*S-195,y:y*S-422,width:390,height:844});
  expect(at(289,1003.5).length,'鏡湖').toBeGreaterThan(0);
  expect(at(595.5,1116.5).length,'三燈港').toBeGreaterThan(0);
  expect(at(212.873,686)).toBeEmpty();
});

test('實際橋位都有順流的反射，橋板與欄杆留白，原地等候不重傳紋理', () => {
  const world = realm().retreat(99);
  const view = {x:0, y:0, width:390, height:844, get right(){return this.x+390;}, get bottom(){return this.y+844;}};
  const issued: string[] = [], uploads: string[] = [], cleanup: (()=>void)[] = [];
  const gl = { visible: false, setDepth(){return this;}, setVisible(v:boolean){this.visible=v;return this;},
    setPosition(){return this;}, setOrigin(){return this;}, setSize(){return this;} };
  const clear: [number,number,number,number,number][] = [];
  const ink = {
    canvas:{width:160,height:224}, globalCompositeOperation:'source-over', lineWidth:0, x:0, y:0,
    clearRect(){clear.length=0;}, save(){}, restore(){this.globalCompositeOperation='source-over';},
    scale(){}, translate(){}, beginPath(){}, stroke(){}, moveTo(x:number,y:number){this.x=x;this.y=y;},
    lineTo(x:number,y:number){
      if (this.globalCompositeOperation==='destination-out') clear.push([this.x,this.y,x,y,this.lineWidth/2]);
      this.moveTo(x,y);
    },
  };
  const scene = {
    sys:{settings:{data:{realm:world}},renderer:{gl:{}}},
    cameras:{main:{worldView:view}},
    textures:{exists:()=>true, createCanvas(key:string,w:number,h:number){
      expect(w*h).toBeLessThanOrEqual(160*224);
      issued.push(key);
      return {key, width:w, height:h, context:key==='river-flow'?ink:{...ink,clearRect(){}}, refresh(){ uploads.push(key); }};
    },remove(key:string){issued.splice(issued.indexOf(key),1);}},
    add:{existing(){}}, make:{shader:()=>gl}, events:{once(_:string,fn:()=>void){cleanup.push(fn);}},
  } as unknown as Phaser.Scene;
  const layer = Reflection.make(scene)!;
  const update=(strength:number)=>layer.update(16,false,daylight(12),strength,[]);
  for (const b of spans(world)) {
    view.x=b.x-195; view.y=b.y-422;
    const beds=riverBeds(world,view);
    expect(beds.length,b.gate.name).toBeGreaterThan(0);
    for (const row of beds) {
      expect((row.endX-row.x)*row.vx+(row.endY-row.y)*row.vy).toBeGreaterThan(0);
      expect(Math.hypot(row.vx,row.vy)).toBeLessThan(.5);
    }
    update(1);
    expect(gl.visible,b.gate.name).toBeTrue();
    for (const u of [-.4,0,.4]) for(const v of [-40,0,40]) {
      const x=b.x+u*b.span*b.c-v*b.s, y=b.y+u*b.span*b.s+v*b.c;
      const dry = clear.some(([a,b,c,d,r])=>{
        const dx=c-a,dy=d-b,t=Math.max(0,Math.min(1,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy||1)));
        return Math.hypot(x-a-dx*t,y-b-dy*t)<r;
      });
      expect(dry,b.gate.name).toBeTrue();
    }
    const n=uploads.length;
    for(let i=0;i<45;i++)update(.6);
    expect(uploads.length).toBe(n);
    update(0);
    expect(gl.visible).toBeFalse();
  }
  expect(issued).toEqual(['river-flow','river-shore']);
  cleanup.forEach(f=>f());
  expect(issued).toBeEmpty();
});

test('鎮內倒影沿用靜態立牌的原點、轉角與翻面，離開水邊或切省電就停下', () => {
  class Source {width=160; height=240;}
  lend('HTMLCanvasElement', Source);
  const draws: number[][]=[], transforms:number[][]=[];
  const ink={save(){}, restore(){}, clearRect(){}, translate(){}, rotate(n:number){transforms.push([n]);},
    scale(x:number,y:number){transforms.push([x,y]);}, drawImage(_img:unknown,...coords:number[]){draws.push(coords);}};
  const view={x:0,y:0,width:390,height:844,right:390,bottom:844};
  const scene={
    sys:{renderer:{gl:{}}},cameras:{main:{worldView:view}},events:{once(){}},
    textures:{createCanvas:(key:string,width:number,height:number)=>({key,width,height,context:ink,refresh(){}})},
  } as unknown as Phaser.Scene;
  const town = {} as Parameters<typeof Reflection.make>[1];
  expect(Reflection.make(scene,town)).toBeNull();
  const bank=Reflection.town(scene,{x:0,y:672,width:768,height:96});
  const layer=Reflection.make(scene,town)!;
  const house={
    x:96,y:674,active:true,visible:true,displayHeight:120,displayWidth:80,alpha:1,scaleX:.5,scaleY:.5,
    rotation:.1,flipX:true,flipY:false,displayOriginX:58,displayOriginY:235,
    texture:{key:'town-mill',getSourceImage:()=>new Source()},
    frame:{name:'house',x:0,y:0,cutX:0,cutY:0,realWidth:160,realHeight:240,cutWidth:160,cutHeight:240},
  } as unknown as Phaser.GameObjects.Image;
  const draw=(strength:number)=>layer.update(400,false,daylight(12),strength,[house]);
  draw(0); expect(draws).toBeEmpty(); expect(bank.sun[1]).toBe(0);
  draw(1); draw(1);
  expect(draws).toEqual([[0,0,160,240,-102,-235,160,240]]);
  expect(transforms).toContainEqual([.1]);
  expect(transforms).toContainEqual([-.5,.5]);
  view.y=890; house.x=150; draw(1);
  expect(draws.length).toBe(1);
  expect(Reflection.make({sys:{renderer:{}}} as unknown as Phaser.Scene,town)).toBeNull();
});
