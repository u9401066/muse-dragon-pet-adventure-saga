import { drifts } from './drifts.ts';
import { afterEach, expect, test } from 'bun:test';
import { giveBack, lend } from '../../../tests/kit/borrow.ts';
import { SeasonGround, SeasonFoliage, type Foliage } from './thaw.ts';

afterEach(giveBack);

test('換季等看得到的地磚都畫好才一起淡出，連著融雪也只留一張地面，離場就歸還', () => {
  const images = new Map<string, { width: number; height: number }>();
  const paint = { scale() {}, drawImage() {}, fillRect() {}, createLinearGradient: () => ({ addColorStop() {} }) };
  lend('document',{createElement: () => ({getContext: () => paint})});
  const textures = {
    create(id:string, canvas:HTMLCanvasElement) { images.set(id,canvas); return { add() {} }; },
    exists: (id:string) => images.has(id),
    remove: (id:string) => images.delete(id),
  };
  let destroyed = 0;
  const image = (x:number,y:number,key:string) => ({
    x,y,alpha:1,displayWidth:516,displayHeight:516,
    texture: { getSourceImage: () => images.get(key) },
    setAlpha(a:number) { this.alpha=a; }, setDepth() { return this; }, destroy() { destroyed++; },
    setDisplaySize(w:number,h:number) { this.displayWidth=w; this.displayHeight=h; return this; },
  });
  const overlays: ReturnType<typeof image>[] = [];
  const scene = { textures, add: { image(x:number,y:number,key:string) {
    const overlay = image(x,y,key); overlays.push(overlay); return overlay;
  } } };
  const ground = new SeasonGround();
  const tiles = new Map([['0/0',image(256,256,'北')],['0/1',image(256,768,'南')]]);
  const change = (w=390,h=844) => ground.begin(scene as never,tiles as never,[...tiles.keys()],256,512,w,h,1.5);
  const stale = new Set([...tiles.keys(),'遠山']);
  const step = () => { for (let i=0;i<30;i++) ground.step(50,stale); };
  change();
  stale.delete('0/0'); step();
  expect(overlays[0]!.alpha).toBe(1);
  stale.delete('0/1'); step();
  expect(overlays[0]!.alpha).toBeCloseTo(.5);
  change(6000,5000);
  expect(destroyed).toBe(1);
  expect(images.size).toBe(1);
  const sheet = [...images.values()][0]!;
  expect(sheet.width*sheet.height).toBeLessThanOrEqual(1536*1024);
  step(); step();
  expect(images.size).toBe(0);
  change(); ground.clear(); ground.clear();
  expect(images.size).toBe(0);
  expect(destroyed).toBe(3);
});

test('融雪帶跨過東西和南北磚縫，兩邊重疊的雪斑位置及濃度都相同',()=>{
  const tile=(x:number,y:number)=>{
    const data=new Uint8ClampedArray(132*132*4);
    const brush={createImageData:()=>({data}),putImageData(){}};
    const near=Array.from({length:100},(_,k)=>[.28+.002*(x/64+k%10)+.012*(y/64+Math.floor(k/10))]);
    drifts({getContext:()=>brush} as never,{drawImage(){}} as never,x,y,512,near);
    return (a:number,b:number)=>data[(b*132+a)*4+3]!;
  };
  const here=tile(0,0),east=tile(512,0),south=tile(0,512);
  for(let i=0;i<132;i++)for(let k=0;k<4;k++){
    expect(here(128+k,i)).toBe(east(k,i));
    expect(here(i,128+k)).toBe(south(i,k));
  }
});

test('掛雪時只換眼前改變的樹冠與嫩草，地面還沒畫好先保留原葉，折返和離場不留下舊圖',()=>{
  const view={x:0,y:0,width:390,height:844};
  const tree=(x:number,source:string)=>{
    const image={active:true,visible:true,x,y:420,alpha:1,rotation:0,displayWidth:80,displayHeight:140,
      originX:.5,originY:1,texture:{key:source},setRotation(){return this;},setVisible(){return this;},
      setAlpha(a:number){this.alpha=a;},destroy(){this.active=false;}};
    return {source,image};
  };
  const green=tree(132,'camphor'),white=tree(132,'camphor-winter'),fern=tree(211,'scatter-2');
  const rock=tree(43,'rock-a'),far=tree(1024,'fir');
  const site=(...items:ReturnType<typeof tree>[])=>new Map(items.map(item=>[String(item.image.x),item])) as unknown as Foliage;
  let loans=0;
  const leaves=new SeasonFoliage();
  const turn=()=>leaves.replace('0/0',site(green,fern,rock,far),site(white,rock),view,()=>{loans++;return ()=>loans--;});
  expect(turn().size).toBe(2);
  expect(loans).toBe(1);
  for(let n=0;n<40;n++)leaves.step(75,true);
  expect(green.image.alpha).toBe(1);
  expect(leaves.of(white.image as never)).toBe(0);
  for(let n=0;n<20;n++)leaves.step(75,false);
  expect(green.image.alpha).toBeCloseTo(.5);
  expect(fern.image.alpha).toBeCloseTo(.5);
  expect(leaves.of(white.image as never)).toBeCloseTo(.5);
  leaves.drop('0/0');
  expect(green.image.active).toBeFalse();
  expect(fern.image.active).toBeFalse();
  expect(rock.image.active).toBeTrue();
  expect(white.image.active).toBeTrue();
  expect(far.image.active).toBeTrue();
  expect(loans).toBe(0);
  leaves.replace('0/0',site(white),site(tree(132,'camphor')),view,()=>{loans++;return ()=>loans--;});
  for(let n=0;n<41;n++)leaves.step(75,false);
  expect(white.image.active).toBeFalse();
  expect(loans).toBe(0);
  leaves.drop();
  expect(loans).toBe(0);
});
