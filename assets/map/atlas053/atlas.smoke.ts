import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { realm } from '../../../src/ui/realm.ts';
import { heights } from '../../../src/engine/landform/index.ts';
import { ranges } from '../../../src/engine/landform/mountains.ts';
import { brooks } from '../../../src/engine/landform/brooks.ts';
import { surveyStreams } from '../../../src/engine/landform/hydrograph.ts';
import { outletPath } from '../../../src/engine/landform/outlet.ts';
import { tarnBank } from '../../../src/engine/landform/alpine.ts';
import { lakeIsland } from '../../../src/engine/landform/island.ts';
import { dimensions } from '../../ref/art-review070/dimensions.ts';
import { spans } from '../crossings070/bridges.ts';

test('王國兩張底圖均為雙倍圖幅、每張不超過五十萬位元組，清冊與遊戲引用相同',()=>{
  const manifest=readFileSync('assets/MANIFEST.md','utf8');
  const panel=readFileSync('src/ui/RealmMap.tsx','utf8');
  for(const name of ['kingdom.webp','kingdom-height.webp']){
    const file='maps/'+name, bytes=readFileSync('assets/'+file);
    expect(panel).toContain('../../assets/'+file);
    expect(dimensions(bytes)).toEqual(realm().k.size.map(n=>2*n));
    expect(bytes.length).toBeLessThanOrEqual(500000);
    const sha=new Bun.CryptoHasher('sha256').update(bytes).digest('hex');
    expect(manifest.split('\n').find(s=>s.includes(file))).toContain('| '+bytes.length+' | `'+sha+'` |');
  }
});

test('道路、橋、站點、河湖與高程抽樣仍與最近重繪的底圖相符',()=>{
  const r=realm(),field=heights(),[w,h]=r.k.size;
  // 逐線核對遊戲座標。高程另取各山頂與每兩公里格心，避免提交時重繪整張圖。
  const heightsAt=ranges.flatMap(g=>g.peaks.map(p=>[...p.at,field.elevation(...p.at)]));
  for(let y=4;y<h;y+=8)for(let x=4;x<w;x+=8)heightsAt.push([field.elevation(x,y)]);
  const layers={
    road:[r.roads.lines,r.trails.lines,r.stations,spans(r).map(b=>[b.x,b.y,b.angle])],
    water:[r.coast.lines,r.rivers.lines,r.dry.lines,brooks.map(b=>b.path),surveyStreams,outletPath,tarnBank,lakeIsland],
    terrain:heightsAt,
  };
  // 路線或山水改動時先重畫兩圖，確認畫面和清冊後才更新快照。
  const hashes=Object.fromEntries(Object.entries(layers).map(([k,values])=>[
    k,new Bun.CryptoHasher('sha256').update(JSON.stringify(values,(_,n)=>typeof n==='number'?Math.round(n*100):n)).digest('hex'),
  ]));
  expect(hashes).toMatchInlineSnapshot(`
    {
      "road": "ba3e7fe66133c8e89e290de343ecd4ab52e863f2625a4f8879d9c1ad2f28f2b7",
      "terrain": "8a5b3134961ea062fd96f7ca094880a96417c15eea93e56e74cced9472b65f7d",
      "water": "90f6316061cdadf2aab33fb8a8435530ecf1cadfcf9eb06660ace9f077131ff3",
    }
  `);
});
