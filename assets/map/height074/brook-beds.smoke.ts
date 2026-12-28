import { test, expect } from 'bun:test';
import { Lines } from '../../../src/engine/realm.ts';
import { realm } from '../../../src/ui/realm.ts';
import { heights } from '../../../src/engine/landform/index.ts';
import { brooks } from '../../../src/engine/landform/brooks.ts';
import { outletPath } from '../../../src/engine/landform/outlet.ts';

test('八溪每段中點的兩岸比溪心高一至三公尺，進主河沖積地後岸差漸收',()=>{
  const z=heights().elevation;
  const main=new Lines([...realm().rivers.lines.slice(0,4),outletPath]);
  for(const {path,name,half} of brooks){
    let sections=0;
    for(let i=1;i<path.length;i++){
      const [a,b]=path[i-1]!,[u,v]=path[i]!,x=(a+u)/2,y=(b+v)/2;
      const scale=half/Math.hypot(u-a,v-b), dx=(b-v)*scale,dy=(u-a)*scale;
      if(main.near(x,y,14.5))continue;
      sections++;
      const center=z(x,y);
      for(const side of [-1,1]){
        const rise=z(x+side*dx,y+side*dy)-center;
        expect(rise,name+'第'+i+'段').toBeGreaterThanOrEqual(1);
        expect(rise,name+'第'+i+'段').toBeLessThanOrEqual(3);
      }
    }
    expect(sections,name).toBeGreaterThan(path.length/2);
  }
});

test('谷坡轉彎內側切換最近河段時沒有半公尺落差',()=>{
  const z=heights().elevation;
  // 三處舊斷階附近沿東西、南北兩方向掃過接縫，取相距 25 公分的兩點。
  for(const [x,y] of [[324.8,534.8],[701.9,494.7],[800.7,496.7]] as const){
    let jump=0;
    for(let i=-5;i<=5;i++)for(let j=-200;j<200;j++){
      const a=i*.03,b=j*.001;
      jump=Math.max(jump,Math.abs(z(x+a,y+b)-z(x+a,y+b+.001)),
        Math.abs(z(x+b,y+a)-z(x+b+.001,y+a)));
    }
    expect(jump).toBeLessThan(.5);
  }
});
