import { alpineLake, tarnCenter } from '../engine/landform/alpine.ts';
import { memo } from 'react';
import { Lines, type Pt } from '../engine/realm.ts';
import { channelAt, courseNames, surveyStreams, waterPaths } from '../engine/landform/hydrograph.ts';
import { inferredStreams } from '../engine/landform/network.ts';
import { islandPeak, onIsland } from '../engine/landform/island.ts';
import { realm } from './realm.ts';

const local=new Lines(surveyStreams.map(s=>s.path));
// 只在看水文圖時展開格網。依流量分成三筆 SVG 路徑，避免為各段溪流建立獨立元件。
function prepare() {
  const r=realm(), lines=inferredStreams();
  const visible:Pt[][]=[], records:typeof lines=[];
  const strokes=['','',''];
  for(const row of lines){
    const band=row.flow<.6 ? 0 : row.flow<2 ? 1 : 2;
    let run:Pt[]=[];
    const finish=()=>{
      if(run.length>1){
        visible.push(run);records.push(row);
        strokes[band]+='M'+run.map(([x,y])=>x+' '+y).join('L');
      }
      run=[];
    };
    for(const p of row.path) {
      if(r.fade(...p))finish(); else run.push(p);
    }
    finish();
  }
  return {stops:r.stops,strokes,records,lines:new Lines(visible),courses:waterPaths(r)};
}

// retreat 每次重建可見地點陣列。退霧、換存檔時跟著重建水文線。
let cache:ReturnType<typeof prepare>|undefined;
function chart(){
  if(!cache || cache.stops!==realm().stops) cache=prepare();
  return cache;
}

export function readWater(at:Pt) {
  const r=realm();
  if(r.fade(...at))return;
  if(Math.hypot(at[0]-islandPeak[0],at[1]-islandPeak[1])<=3) return {at:islandPeak};
  if(alpineLake(...at))return {at:tarnCenter};
  if(r.isLake(...at) || onIsland(...at))return {at};
  const main=channelAt(r,at), near=local.near(...at,3);
  if(near && !r.fade(...near.at) && (!main || near.d<Math.hypot(main.at[0]-at[0],main.at[1]-at[1])))
    return {at:near.at,note:surveyStreams[near.line]!.name+'　沿著箭頭找找水往哪裡流。'};
  const {lines,records}=chart(), test=lines.near(...at,3);
  if(main && (!test || Math.hypot(main.at[0]-at[0],main.at[1]-at[1])<=test.d+.6))return {at:main.at};
  if(!test)return;
  const row=records[test.line]!;
  const dest=courseNames[row.sink] ?? (row.sink===5 ? '鏡湖' : '海洋');
  const note='推估流向'+dest+'，這段末端集水約 '+Math.round(row.area)+' 平方公里，年平均流量每秒約 '+row.flow.toFixed(1)+' 立方公尺。';
  return {at:test.at,note};
}

export const WaterChart=memo(function WaterChart(){
  const {strokes,courses}=chart();
  return <svg className="river-lines" viewBox="0 0 1200 1680" role="img" aria-label="水文圖，箭頭指向下游，淺藍細線為推估溪流">
    <rect x="118" y="75" width="429" height="83" fill="#f8e9c1" rx="6"/>
    <text x="332" y="124" textAnchor="middle" fontSize="50" fontWeight="700" letterSpacing="10" fill="#422712">洛恩水文圖</text>
    <text x="332" y="150" textAnchor="middle" fontSize="18" fill="#422712">深藍為已標河道　淺藍為推估溪流</text>
    <g fill="none" strokeLinejoin="round" strokeLinecap="round">
      {strokes.map((d,i)=><path key={i} d={d} stroke="#267caa" strokeWidth={[1,1.55,2.1][i]} opacity=".78"/>)}
      {courses.map(({d,marks,minor},i)=><g key={i}>
        <path d={d} stroke="#fff2c7" strokeWidth={minor?4.4:7} />
        <path d={d} stroke="#005779" strokeWidth={minor?2.6:4.5} />
        <path d={marks} stroke="#ffefb2" strokeWidth="1.3" fill="#003457"/>
      </g>)}
    </g>
  </svg>;
});
