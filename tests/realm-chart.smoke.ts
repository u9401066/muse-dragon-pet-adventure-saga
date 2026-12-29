/** 從遊戲的地圖按鈕開全圖，換存檔後白霧、道路與可查的水系一起更新。 */
import { expect, test } from 'bun:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { defaultSave } from '../src/save/types.ts';
import { pagesOf } from '../src/ui/pages.ts';
import { RealmMap } from '../src/ui/RealmMap.tsx';
import { WaterChart, readWater, tributaries } from '../src/ui/WaterChart.tsx';
import { FAR, zones } from '../src/ui/content.ts';
import { realm } from '../src/ui/realm.ts';
import { courses, surveyStreams, waterPaths } from '../src/engine/landform/hydrograph.ts';
import { spill } from '../src/engine/landform/alpine.ts';
import { heights } from '../src/engine/landform/index.ts';
import { inferredStreams } from '../src/engine/landform/network.ts';
import { Lines, type Pt } from '../src/engine/realm.ts';
import { brooks } from '../src/engine/landform/brooks.ts';
import { townStreams } from '../src/engine/landform/townwater.ts';
import { DRAWN, MARK, markSides, nameBoxes, pinAt, RING, ringLift } from '../src/ui/map-names.ts';
import { stopNamed } from '../src/ui/content.ts';
import { easternPath } from '../src/engine/landform/eastern-bed.ts';

const none=()=>{};
test('野外和城鎮開全圖都依當前存檔退霧，換回早期存檔時灰渡支路與河口灣重新隱藏',()=>{
  const r=realm(), previous=r.mistStep;
  const start=defaultSave('旅人',7), late=defaultSave('旅人',7);
  const target=zones.find(z=>z.name==='灰渡')!, mill=zones.find(z=>z.name==='石磨鎮')!;
  late.progress.story['m7-close-from-outside']={beat:1,at:null,ending:'end',turns:[]};
  const open=(save:typeof start,zone:typeof mill|null)=>{
    let page:unknown;
    const reader={shelf:{save},walk:{where:zone?'zone':'kingdom',zone},trip:{mark:none},show:(o:unknown)=>{page=o;}};
    pagesOf(reader as Parameters<typeof pagesOf>[0]).turn('map');
    expect(page).toEqual({kind:'panel',tab:'map'});
    const map=renderToStaticMarkup(h(RealmMap,{head:null,save,zone,at:[610,761],target,onRide:none}));
    expect(map).toContain('kingdom.webp');
    expect(map).toContain('aria-label="你在這裡"');
    return map;
  };
  try {
    const trail=defaultSave('旅人',7);
    trail.progress.flags.push('volume-7');
    for(const {step,after} of FAR){
      if(after)trail.progress.story[after]={beat:1,at:null,ending:'end',turns:[]};
      const chart=open(trail,null);
      for(const place of FAR)expect(chart.includes('>'+place.name+'</text>')).toBe(place.step<=step);
    }
    trail.progress.story['ch-g7-wind-from-east']={beat:1,at:null,ending:'end',turns:[]};
    const wind=open(trail,null);
    expect(wind).toContain('>梨坡關</text>');
    expect(wind).not.toContain('晚梨村');
    expect(wind).not.toContain('灰渡');
    for(const zone of [null,mill]){
      const clear=open(late,zone);
      expect(clear).toContain('aria-label="灰渡"');
      expect(clear).toContain('L1000.0 1010.0');
      expect(clear).not.toContain('此處無圖');
      expect(readWater([1003,1010])?.note).toContain('灰渡河口灣');
      const hidden=open(start,zone);
      expect(hidden).not.toContain('灰渡');
      expect(hidden).not.toContain('L1000.0 1010.0');
      expect(hidden).toContain('此處無圖');
      expect(readWater([1003,1010])).toBeUndefined();
    }
  } finally {r.retreat(previous);}
});

test('水文圖畫出石磨溪下游與風切河，北海谷只沿推估溪段讀取，八條溪仍用河道標示',()=>{
  const water=renderToStaticMarkup(h(WaterChart));
  const paths=waterPaths(realm());
  for(const path of [townStreams.find(s=>s.name==='石磨溪')!.path,easternPath]){
    const name=surveyStreams.find(s=>s.path===path)!.name;
    const [x,y]=path.at(-1)!;
    const line=paths.find(s=>s.survey && s.d.endsWith('L'+x.toFixed(1)+' '+y.toFixed(1)))!;
    expect(water).toContain(line.d);
    expect(readWater(path.at(-12)!)?.note).toContain(name);
  }
  expect(paths.filter(s=>s.minor&&!s.survey)).toHaveLength(brooks.length);
  for(const p of [[680.5,413.5],[655.5,410.5],[610.5,378.5]] as const)
    expect(readWater(p)?.note).toContain('北海谷　推估流向海洋');
});

test('推估溪與測線重合時只畫一條，匯流點沿地表順降，隔著分水嶺的支流仍可讀',()=>{
  const rows=inferredStreams(), paths=tributaries(rows), z=heights().elevation;
  const named=new Lines([...courses(realm()),...brooks.map(b=>b.path),...surveyStreams.map(s=>s.path)]);
  const visible=paths.filter(p=>p.length);
  const heads=new Set(visible.map(p=>p[0]!.join())), ends=new Set(visible.map(p=>p.at(-1)!.join()));
  const originalHeads=new Set(rows.map(r=>r.path[0]!.join())), originalEnds=new Set(rows.map(r=>r.path.at(-1)!.join()));
  const check=([x,y]:Pt,[a,b]:Pt)=>{
    let h=z(x,y);
    for(let i=1;i<=32;i++){
      const next=z(x+(a-x)*i/32,y+(b-y)*i/32);
      if(next>h+.00001)throw Error('新增河段逆坡 '+[x,y,a,b]);
      h=next;
    }
    expect(h).toBeLessThan(z(x,y));
  };
  let joins=0;
  for(const [i,p] of paths.entries()){
    if(!p.length)continue;
    const old=rows[i]!.path, first=p[0]!, last=p.at(-1)!;
    if(originalEnds.has(first.join()))expect(ends.has(first.join())).toBeTrue();
    if(originalHeads.has(last.join()))expect(heads.has(last.join())).toBeTrue();
    if(first!==old[0]){
      expect(first).toEqual(spill.at(-1)!);
      check(first,p[1]!);
    }
    if(last!==old.at(-1)){
      expect(named.near(...last,.00001)).toBeTruthy();
      check(p.at(-2)!,last);
      joins++;
    }
  }
  expect(joins).toBeGreaterThan(200);
  expect(rows.length-visible.length).toBeGreaterThan(150);
  const at=(x:number,y:number)=>paths[rows.findIndex(r=>r.path[0]![0]===x&&r.path[0]![1]===y)]!;
  // 下游每逢支流交會就另起一段，分別核對風切河下游和入王城河的末段。
  const network=new Lines(rows.map(row=>row.path));
  for(const [u,v] of [[731.5,649.5],[671.5,696.5]] as const){
    const reach=network.near(u,v,3);
    expect(reach).toBeTruthy();
    expect(rows[reach!.line]!.sink).toBe(2);
    expect(paths[reach!.line]).toHaveLength(0);
  }
  expect(at(967.5,516.5).at(-1)).toEqual([959.5,516.5]);
  expect(readWater([960.5,516.5])?.note).toContain('推估流向王城河');
  // 灰渡灣與灰河相鄰，這股水仍要進灰河。
  expect(realm().rivers.near(...at(993.5,1053.5).at(-1)!,.00001)?.line).toBe(1);
  expect(rows).toEqual(inferredStreams());
});

test('讀圖小註的兩處匯流口會同時標出支流和幹流',()=>{
  const brook=brooks.find(b=>b.name==='風切山溪')!.path.at(-1)!;
  const river=easternPath.at(-1)!;
  expect(readWater(brook)?.note).toBe('風切山溪在這裡流進王城河。');
  expect(readWater(river)?.note).toBe('風切河在這裡流進王城河。');
  expect(Math.hypot(brook[0]-river[0],brook[1]-river[1])*.25).toBeCloseTo(1,1);
});

test('水文圖各河段箭頭兩端都在同一條河心上，箭頭指向下游',()=>{
  const r=realm(), previous=r.mistStep;
  try{
    r.retreat(4);
    const field=heights(), sections=[...courses(r),...brooks.map(s=>s.path),...surveyStreams.map(s=>s.path)];
    for(const [i,{marks}] of waterPaths(r).entries()){
      const river=new Lines([sections[i]!]);
      const arrows=marks.split('Z').filter(Boolean);
      expect(arrows.length).toBeGreaterThan(0);
      for(const arrow of arrows){
        const [a,b,x,y,c,d]=arrow.slice(1).split(/[L ]/).map(Number);
        const tail=river.near((a!+c!)/2,(b!+d!)/2,.01), tip=river.near(x!,y!,.01);
        expect(tail).toBeTruthy();
        expect(tip).toBeTruthy();
        expect(field.elevation(...tip!.at)).toBeLessThanOrEqual(field.elevation(...tail!.at)+.00001);
      }
    }
  } finally {r.retreat(previous);}
});

test('全圖上，城鎮的圈、任務記號和「你在這裡」的圓頭都不蓋住地名；梨坡關、舊渡口、東橋遺址擠在一起也一樣',()=>{
  type Round={at:Pt;r:number};
  for(const topo of [false,true]) for(const step of [0,1,2,3]) {
    const far=FAR.filter(f=>f.step<=step), names=nameBoxes(topo,far);
    const covers=(o:Round)=>names.some(([l,t,r,b])=>Math.hypot(o.at[0]-Math.min(Math.max(o.at[0],l),r),o.at[1]-Math.min(Math.max(o.at[1],t),b))<o.r-1);
    const stops=zones.filter(z=>stopNamed(z.name)&&!FAR.some(f=>f.name===z.name&&f.step>step)).map(z=>({at:stopNamed(z.name).at as Pt,mark:true,name:z.name}))
      .filter((s,i,all)=>all.findIndex(o=>o.at.join()===s.at.join())===i);
    expect(stops.length).toBeGreaterThan(20);
    for(const {at,name} of stops) if(covers({at:[at[0],at[1]+ringLift(at,names)/DRAWN],r:RING/DRAWN})) throw Error(`${name}的圈蓋住地名`);
    // 站在每一站、以及梨坡關西邊的路上（那裡離三個地名都很近）
    for(const me of [...stops.map(s=>s.at),[873.4,978.3] as const]) {
      const {turn,head}=pinAt(me,names), tip=Math.hypot(head.at[0]-me[0],head.at[1]-me[1]);
      if(covers(head)) throw Error(`大頭針蓋住地名：${me} 倒向 ${turn}`);
      expect(tip*DRAWN).toBeCloseTo(15.6,5);
      markSides(stops,names,head).forEach(([dx,dy],i)=>{
        const s=stops[i]!, at:Pt=[s.at[0]+dx/DRAWN,s.at[1]+dy/DRAWN];
        if(covers({at,r:MARK/DRAWN})) throw Error(`${s.name}的記號蓋住地名（站在 ${me}）`);
      });
    }
  }
});
