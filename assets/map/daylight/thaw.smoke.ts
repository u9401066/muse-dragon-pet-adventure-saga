import { drifts } from './drifts.ts';
import { afterEach, expect, test } from 'bun:test';
import { giveBack, lend } from '../../../tests/kit/borrow.ts';
import { SeasonGround } from './thaw.ts';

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
