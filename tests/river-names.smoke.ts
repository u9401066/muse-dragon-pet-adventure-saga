import { expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { brooks } from '../src/engine/landform/brooks.ts';
import { courseNames, surveyStreams } from '../src/engine/landform/hydrograph.ts';
import { inferredStreams } from '../src/engine/landform/network.ts';
import { RiverBook } from '../src/ui/RiverBook.tsx';
import { readWater, riverDirectory } from '../src/ui/WaterChart.tsx';
import { coastalNames, nameBasins } from '../src/ui/river-names.ts';
import { realm } from '../src/ui/realm.ts';

test('有共同下游的支流同名，隔著分水嶺不同名，河段重排或河口偏一格不改暫名',()=>{
  const [x,y]=coastalNames[0]!.mouth;
  const rows:ReturnType<typeof inferredStreams>=[
    {path:[[x-1,y-2],[x,y-1]],sink:6,area:70,flow:1},
    {path:[[x+1,y-2],[x,y-1]],sink:6,area:100,flow:2},
    {path:[[x,y-1],[x+1,y]],sink:6,area:170,flow:3},
    {path:[[x-2,y-1],[x,y]],sink:6,area:20,flow:.2},
    {path:[[x,y-1],[x+1,y]],sink:2,area:170,flow:3},
  ];
  const labels=nameBasins(rows,new Set(),[]);
  const reversed=nameBasins(rows.slice().reverse(),new Set(),[]);
  for(const row of rows)expect(labels.get(row)).toEqual(reversed.get(row));
  for(const row of rows.slice(0,3))expect(labels.get(row)?.name).toBe(coastalNames[0]!.name);
  expect(new Set(labels.values()).size).toBe(3);
  expect(labels.get(rows[3]!)?.name).not.toBe(labels.get(rows[4]!)?.name);
});

test('全圖河名可在水文圖原地回讀，沿海暫名不取代既有河名，退霧前不洩漏河口',()=>{
  const r=realm(), previous=r.mistStep;
  try{
    r.retreat(99);
    const all=riverDirectory();
    const names=all.map(s=>s.name);
    expect(new Set(names).size).toBe(all.length);
    expect(all.filter(s=>s.kind==='已標河道').map(s=>s.name)).toEqual([...courseNames,...[...brooks,...surveyStreams].map(s=>s.name)]);
    expect(all.filter(s=>s.kind==='沿海暫名').map(s=>s.name).sort()).toEqual(coastalNames.map(s=>s.name).sort());
    expect(names).toContain('北海谷');
    for(const entry of all){
      const water=readWater(entry.at);
      expect(water?.name).toBe(entry.name);
      if(entry.kind==='沿海暫名')expect(water?.note).toContain(entry.name+'（暫名）');
    }
    for(const step of [1,2,3]){
      r.retreat(step);
      expect(riverDirectory().some(s=>s.name.includes('灰渡'))).toBeFalse();
    }
    r.retreat(0);
    const hidden=riverDirectory();
    expect(hidden.length).toBeLessThan(all.length);
    expect(hidden.some(s=>s.name.includes('灰渡'))).toBeFalse();
    for(const entry of hidden){
      expect(r.fade(...entry.at)).toBe(0);
      if(entry.mouth)expect(r.fade(...entry.mouth)).toBe(0);
      expect(names).toContain(entry.name);
    }
    const summary=renderToStaticMarkup(createElement(RiverBook,{locate:()=>{}}));
    expect(summary).toContain('查河名與水系');
    expect(summary).not.toContain('河名索引');
  }finally{r.retreat(previous);}
});
