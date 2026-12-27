// 第二步只檢查選線草案。不寫入橋梁旗標，也不覆寫第一步的橋址或直線盤點表。
import type { Pt } from '../../../src/engine/realm.ts';
import { flagOf } from '../../../assets/map/crossings070/bridges.ts';
import { drainage,type FlowGrid } from '../../../assets/map/height074/runoff.ts';
import { distance,unit,write,z } from '../../../assets/map/roads074/audit/routes.ts';
import { scan,namedBridges,waterIndex,header,describe } from '../../../assets/map/roads074/audit/water.ts';

type Draft={id:number,name:string,path:Pt[]};
type River={key:'east'|'north',path:Pt[],flow:number[]};
const names={east:'風切河',north:'北海谷'};
export const draftHeader='故事序,道路,'+header+',方案,共用點,備註';
const bridges=namedBridges().map(({b,h})=>({p:h.p,key:h.seg.water.key,name:b.gate.name,flag:flagOf(b.gate)}));

export function draftScanner(flows:River[]){
  if(flows.length!==2||new Set(flows.map(f=>f.key)).size!==2)throw Error('須提供風切河與北海谷');
  const index=waterIndex(flows.map(({key,path,flow},i)=>{
    if(!names[key]||path.length<2||path.length!==flow.length||!flow.every(q=>Number.isFinite(q)&&q>=0))
      throw Error('水量與格網河心未對齊 '+key);
    return {path,flow,i,key:names[key],source:'逐格內插'};
  }));
  return (path:Pt[])=>{
    const all=scan(path,index);
    // 風切河與北海谷取自同一套 250 公尺格網。同一里程的推估溪只留有名河，不刪隔壁支流。
    const named=all.filter(h=>h.seg.water.flow);
    return all.filter(h=>h.seg.water.source!=='格網'||!named.some(n=>Math.abs(n.km-h.km)<1e-6));
  };
}
function proposal(advice:string){
  if(advice.startsWith('先另找'))return '改線複查';
  if(advice.startsWith('緩流'))return '河槽待測';
  if(advice.startsWith('渡船'))return '渡船';
  if(advice.startsWith('多孔'))return '多孔石橋';
  if(advice.startsWith('石拱'))return '石拱或木橋';
  if(advice.startsWith('踏石'))return '踏石';
  return advice;
}
// 東門外的山溝小於全圖溪流的流域門檻。另查自然下坡的水格，不能直接補一條河。
function gateGully(path:Pt[],grid:FlowGrid) {
  const {parent,runoff,count,w,area}=grid;
  const at=(i:number):Pt=>[i%w+.5,Math.floor(i/w)+.5];
  const drains=[];
  for(let y=751;y<=796;y++)for(let x=602;x<=625;x++){
    const i=y*w+x,j=parent[i]!;
    if(i===j||j<0||count[i]!*area>=12||count[i]!*area<.4||z(...at(i))<=z(...at(j)))continue;
    drains.push({path:[at(i),at(j)],key:'東門外山溝',i,source:'小集水區'});
  }
  const crossings=scan(path,waterIndex(drains)).filter(h=>h.seg.water.source==='小集水區'&&h.km<12&&h.angle>=35);
  return crossings.sort((a,b)=>runoff[b.seg.water.i]!-runoff[a.seg.water.i]!)[0];
}
export function draftRows(drafts:Draft[],flows:River[],grid:FlowGrid){
  const find=draftScanner(flows);
  const stone=drafts.find(r=>r.id===35);
  const gully=stone&&gateGully(stone.path,grid);
  const shared=new Map<string,string>();
  return drafts.flatMap(({id,name,path})=>{
    if(path.length<2||path.some(([x,y])=>!Number.isFinite(x+y)))throw Error('道路座標有誤 '+name);
    const hits=find(path);
    if(gully&&(id===35||id===8&&stone?.path.every((p,k)=>path[k]&&distance(p,path[k]!)<.001)))hits.unshift(gully);
    return hits.map(h=>{
      const row=describe(h,grid), notes:string[]=[];
      const water=h.seg.water;
      let kind=proposal(row.at(-1)!);
      // 只認定實際走過原橋的幹流交點。鄰近 150 公尺的異線先提示共用，不當成已銜接。
      const nearby=water.source==='河段'?bridges.find(b=>b.key===water.key&&distance(h.p,b.p)*unit<=.15):undefined;
      if(nearby){
        if(distance(h.p,nearby.p)*unit<=.02){
          kind='保留原橋';
          notes.push(nearby.name+' '+nearby.flag);
        }else notes.push('核對能否共用'+nearby.name+'橋頭');
      }
      if(id===32){kind='閉路勘查';notes.push('封閉舊徑，不開放車行');}
      if(id===12)notes.push('兩處殘墩待選，不預設可通車');
      if(id===1||id===3&&h.km<=8.1)notes.push('梨坡段需石橋木板面，關側留三柏');
      if(h===gully){kind='石板小橋';notes.push('橋頭留石碑，季節性小溝，另查洪峰');}
      if(kind==='踏石'&&[5,8,10,11,13,15,31,33,34,35].includes(id)){
        kind='石板小橋';notes.push('車行線不以踏石通車');
      }
      const key=water.key+'@'+h.p.map(n=>n.toFixed(4)).join('/');
      if(!shared.has(key))shared.set(key,'渡點'+(shared.size+1));
      return [id,name,...row,kind,shared.get(key)!,notes.join('、')];
    });
  });
}
if(import.meta.main){
  const drafts:Draft[]=await Bun.file(import.meta.dir+'/draft.json').json();
  const flows:River[]=await Bun.file(import.meta.dir+'/north-flows.json').json();
  drainage(1,g=>{
    const rows=draftRows(drafts,flows,g);
    write('draft-water',draftHeader,rows);
    console.log('道路',drafts.length,'過水紀錄',rows.length,'按水系和座標合併',new Set(rows.map(r=>r.at(-2))).size);
    for(const [id,min] of [[1,1],[12,2],[13,3],[14,2],[18,1]] as const){
      if(rows.filter(r=>r[0]===id).length<min)console.warn('過水處少於故事所需，請複查第'+id+'線');
    }
    if(!rows.some(r=>r[0]===35&&Number(r[2])<12))console.warn('東門小橋尚未切到支溪，需另核山溝或調整選線');
  });
}
