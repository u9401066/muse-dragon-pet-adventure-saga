import { TarnPlate } from "./TarnPlate.tsx";
import { AtlasProfile } from './AtlasProfile.tsx';
import { useMemo, useState } from 'react';
import type { Pt } from '../engine/realm.ts';
import { latLon } from '../engine/map.ts';
import { habitatAt } from '../engine/landform/ecology.ts';
import type { SaveData } from '../save/types.ts';
import { kingdom } from './content.ts';
import { Plate } from './Plate.tsx';
import { placeIndex, type Place } from './place-index.ts';
import { realm } from './realm.ts';

const categories=['城鎮','小站','橋渡','沿途見聞','山群','溪谷湖泊','自然觀察'];
const normalize=(s:string)=>s.trim().replaceAll('台','臺');
function Habitat({at}:{at:Pt}){
  if(realm().fade(...at))return null;
  const h=habitatAt(realm(),...at);
  const species=[...h.plants,...h.animals];
  return <div className="habitat">
    <b>附近的生境　{h.name}</b>
    {!!species.length && <p>這一帶可能遇見{species.join('、')}。</p>}
    <p>{h.note}</p>
  </div>;
}

function Position({at}:{at:Pt}){
  const {lat,lon}=latLon(kingdom,at);
  return <small>北緯 {lat.toFixed(2)}°　{lon<0?'西':'東'}經 {Math.abs(lon).toFixed(2)}°</small>;
}

export function PlaceFinder({progress,shown,at,name,initial,jump}:{
  progress:SaveData['progress'];shown:readonly string[];at:Pt;name:string;
  initial:Place|undefined;jump:(place:Place)=>void;
}){
  const sites=useMemo(()=>placeIndex(progress,shown),[progress,shown]);
  const [query,search]=useState(''),[group,filter]=useState(''),[choice,select]=useState(initial?.id??sites.find(p=>p.kind==='城鎮'&&p.name===name)?.id??'');
  const term=normalize(query);
  const matches=sites.filter(p=>(!group||p.kind===group)&&(!term||normalize(p.name+(p.keyword??'')).includes(term)));
  const place=matches.find(p=>p.id===choice)??matches.find(p=>normalize(p.name)===term)??(term && matches.length===1?matches[0]:undefined);
  return <section className="place-finder" aria-label="地名索引">
    <div>
      <input aria-label="查地名或動植物" type="search" placeholder="查地名或動植物" value={query}
        onChange={e=>{search(e.target.value);select('');}}/>
      <select aria-label="地點分類" value={group} onChange={e=>{filter(e.target.value);select('');}}>
        <option value="">全部</option>
        {categories.map(g=><option key={g}>{g}</option>)}
      </select>
    </div>
    <select aria-label="選一處看小註" value={place?.id??''} onChange={e=>select(e.target.value)}>
      <option value="">{matches.length?'選一處看小註（'+matches.length+'）':'找不到相符的地點'}</option>
      {categories.filter(g=>matches.some(p=>p.kind===g)).map(g=><optgroup key={g} label={g}>
        {matches.filter(p=>p.kind===g).map(p=><option key={p.id} value={p.id}>{p.name}</option>)}
      </optgroup>)}
    </select>
    {place?<article>
      <h3>{place.name}</h3>
      <Position at={place.at}/>
      <button type="button" onClick={()=>jump(place)}>在{place.chart==='water'?'水文圖':place.chart==='peaks'?'山群圖':'等高線圖'}上找　›</button>
      {place.image ? <div className="place-art" role="img" aria-label={place.name+'示意圖'}><Plate src={place.image}/></div> : <AtlasProfile place={place}/>}
      {place.id==="tarn" && <TarnPlate/>}
      <p>{place.note}</p>
      {place.id.startsWith('field:') && place.profile && <details>
        <summary>從大道爬到樹下</summary>
        <p>圖從左邊的大道開始。過了大樹，再往前量一樣遠。哪一段比較陡？</p>
        <AtlasProfile place={place}/>
      </details>}
      {place.answer && <details><summary>沿著水溝走</summary><p>{place.answer}</p></details>}
      {place.id==='town:騎士校場' && <details>
        <summary>隕石坑裡可以做什麼？</summary>
        <p>小行星高速撞上地面，岩石碎裂、向外拋，地上留下大坑，邊緣隆起。這樣的坑叫「撞擊坑」，也常叫「隕石坑」。光看形狀還不夠，地質學家還得找岩石受過猛烈撞擊的痕跡。</p>
        <p>王國的環形谷直徑約 15 公里。雨水年年沖下泥沙，漸漸填平谷底。南邊的坑緣被水沖出一道缺口。很久以後，騎士沿著水溝西岸修了路，才把一車車的草靶運進谷裡。</p>
        <AtlasProfile place={place}/>
        <p>剖面圖連坑外的山腳也畫進去了。找找兩邊的山頂，猜猜看，量坑的寬度要從哪裡量到哪裡？</p>
        <h4>地球上的兩座隕石坑</h4>
        <p>德國的里斯隕石坑曾經有座湖。如今坑裡有大片農田，坑緣還有乾草地。</p>
        <p>美國亞利桑那州的巴林傑隕石坑也當過訓練場。阿波羅計畫的太空人登月前，曾到這裡練習觀察撞擊留下的地形。</p>
        <small>資料出處　里斯地質公園〈自然與景觀〉、巴林傑太空博物館〈阿波羅 11 號〉。騎士校場是王國的故事。</small>
      </details>}
      <Habitat at={place.at}/>
    </article>:<>
      <p className="soft">沿路看過的見聞、蓋過章的小站，都能在這裡找。喚回橋名後，還能查到橋上的詩句。</p>
      {!realm().fade(...at) && <><h3>{name}</h3><Habitat at={at}/></>}
    </>}
  </section>;
}
