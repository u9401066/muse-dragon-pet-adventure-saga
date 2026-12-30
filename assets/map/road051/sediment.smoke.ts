import { expect, test } from 'bun:test';
import { habitatElevation, sedimentAt } from '../../../src/engine/landform/ecology.ts';
import { SCALE } from '../../../src/engine/realm.ts';
import { realm } from '../../../src/ui/realm.ts';
import { Ground, TILE } from '../../../src/ui/world/land.ts';
import { sedimentTile, soilBrush } from '../../../src/ui/world/substrate.ts';
import { sedimentMix } from './mix.ts';

const r=realm();
const edges=[
  ['marsh',323,1088],['dune',479,1200],['silt',889,996],
  ['badland',967,1204],['mudflat',1051,1036],
] as const;

test('草澤、沙丘、故道、惡地與河口各沿實際邊界走半公里，泥色逐漸過渡',()=>{
  for(const [kind,x,y] of edges){
    const row=Array.from({length:21},(_,i)=>sedimentMix(r,x-1+i/10,y)[kind]);
    expect([row[0],row.at(-1)].sort()).toEqual([0,1]);
    for(let i=1;i<row.length;i++){
      const change=Math.abs(row[i]!-row[i-1]!);
      expect(change).toBeGreaterThan(0);
      expect(change).toBeLessThan(.08);
    }
  }
  // 細查灰河口的狹窄泥灘，包括河道轉彎處。內插後原有泥灘不能斷掉。
  let count=0, lost=0;
  for(let y=1030;y<=1067;y+=.25)for(let x=966;x<=1090;x+=.25){
    if(sedimentAt(r,x,y,habitatElevation(x,y))!=='mudflat'||!r.isLand(x,y)||r.isLake(x,y))continue;
    count++;
    if(!sedimentMix(r,x,y).mudflat)lost++;
  }
  expect(count).toBeGreaterThan(20_000);
  expect(lost).toBe(0);
});

// 走地磚實際用的格點與畫筆，留下每筆暈染的位置、大小與濃度。
const ground=Object.create(Ground.prototype) as Ground;
function draw(X:number,Y:number,term:'winter'|'summer',water?:'low'|'bed') {
  const stack:number[]=[];
  const paint={
    globalAlpha:1,
    save(){stack.push(this.globalAlpha);},restore(){this.globalAlpha=stack.pop()!;},
    translate(){},rotate(){},beginPath(){},moveTo(){},lineTo(){},bezierCurveTo(){},quadraticCurveTo(){},
    stroke(){},fillRect(){},ellipse(){},fill(){},
  };
  const marks:{x:number;y:number;w:number;h:number;ink:string;strength:number}[]=[];
  const brush=soilBrush(paint as unknown as CanvasRenderingContext2D,r,term,
    (x,y,w,h,ink,a)=>marks.push({x,y,w,h,ink,strength:a*paint.globalAlpha}),()=>{},()=>water);
  if(sedimentTile(X,Y,TILE))ground['grid'](X,Y,47,110,brush);
  expect(stack).toHaveLength(0);
  expect(paint.globalAlpha).toBe(1);
  return marks;
}

test('相鄰地磚先後鋪設，跨過兩磚接縫的泥色和水光一致',()=>{
  for(const [,u,v] of edges){
    const X=Math.round(u*SCALE/TILE)*TILE, Y=Math.floor(v*SCALE/TILE)*TILE;
    const seam=(left:number)=>draw(left,Y,'summer').filter(({x,y,w,h})=>
      Math.abs(x-X)<w && y+h>Y && y-h<Y+TILE);
    const a=seam(X-TILE), b=seam(X);
    expect(a.length).toBeGreaterThan(0);
    expect(a).toEqual(b);
  }
});

test('故道雨季淺窪變大，泥地不換位，劇情指定乾涸時不留水光',()=>{
  const X=Math.floor(889*SCALE/TILE)*TILE, Y=Math.floor(996*SCALE/TILE)*TILE;
  const dry=draw(X,Y,'winter'), wet=draw(X,Y,'summer');
  const pool=(marks:typeof wet)=>marks.filter(p=>p.ink==='#96a29b');
  const soil=(marks:typeof wet)=>marks.filter(p=>p.ink==='#705c48');
  const water=(marks:typeof wet)=>pool(marks).reduce((a,p)=>a+p.w*p.h*p.strength,0);
  expect(soil(dry)).toEqual(soil(wet));
  expect(water(wet)).toBeGreaterThan(water(dry));
  expect(pool(wet).some(p=>p.strength>0 && p.strength<.8)).toBeTrue();
  expect(pool(draw(X,Y,'summer','low'))).toHaveLength(0);
  expect(pool(draw(X,Y,'summer','bed'))).toEqual(pool(draw(X,Y,'winter','bed')));
});
