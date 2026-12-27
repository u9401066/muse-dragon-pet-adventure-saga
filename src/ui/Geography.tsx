import { climate } from '../engine/landform/climate.ts';
import { heights } from '../engine/landform/index.ts';
import { brooks } from '../engine/landform/brooks.ts';
import { channels } from '../engine/landform/streams.ts';
import { crossSection, streams } from '../engine/landform/river.ts';
import { saddle, southRidge, southBasin } from '../engine/landform/south.ts';
import { coastalSpur, easternSpur } from '../engine/landform/spurs.ts';
import { length } from '../engine/realm.ts';
import { latLon } from '../engine/map.ts';
import type { Pt } from '../engine/realm.ts';
import { kingdom } from './content.ts';
import { realm } from './realm.ts';
import { mapHint } from './terrain-notes.ts';

const round=Math.round;
const lake:Pt=[298,1050];
const spine=[...coastalSpur.slice(1,-1),...southRidge,...easternSpur.slice(1,-1)].map(([x,y]):Pt=>[x,y]);
const northTurn:Pt=[525,1025];
const ridgeLength=round(length(spine)*kingdom.geo.kmPerUnit);
function lakeArea(){
  const shore=realm().rivers.lines[4]!;
  let sum=0;
  for(let i=1;i<shore.length;i++) {
    const [x,y]=shore[i-1]!, [u,v]=shore[i]!;
    sum+=x*v-y*u;
  }
  return round(Math.abs(sum)*kingdom.geo.kmPerUnit**2/2);
}

export function waterNote(at:Pt) {
  const r=realm();
  if(r.fade(...at)) return;
  if(r.isLake(...at)) return '鏡湖　湖面約 '+lakeArea()+' 平方公里。湖面的海拔和水深是兩回事。';
  const hit=r.rivers.near(...at,6), creek=channels.near(...at,4);
  if(creek && (!hit || creek.d<hit.d)) {
    const b=brooks[creek.line]!;
    return b.name+'流進'+streams[b.r]+'。沿著溪水往上找，兩邊的山脊在哪裡？';
  }
  if(!hit || hit.line>=4 || r.fade(...hit.at)) return;
  const s=crossSection(r.rivers.lines[hit.line]!,hit.line,hit.at)!;
  return streams[hit.line]+'　推估河寬約 '+round(s.width)+' 公尺，平均每秒流過 '+round(s.flow)+' 立方公尺的水。';
}

function Rain({at,name}:{at:Pt;name:string}) {
  const {rain,seasons,mean,west}=climate(heights(),...at);
  const {lat,lon}=latLon(kingdom,at);
  const max=Math.max(...seasons);
  return <>
    <h3>{name}的四季</h3>
    <p>北緯 {lat.toFixed(2)}°　{lon<0?'西':'東'}經 {Math.abs(lon).toFixed(2)}°<br/>海拔約 {round(heights().elevation(...at))} 公尺，年均溫約 {round(mean)}°C。</p>
    <figure aria-label="四季降水量">
      {seasons.map((value,i)=><div className="rain-bar" key={i}>
        {'春夏秋冬'[i]}<span style={{width:value/max*100+'%'}}/>{round(value)} 毫米
      </div>)}
      <figcaption>一年約 {round(rain)} 毫米，雪也算進去。</figcaption>
    </figure>
    <p>{west>1.08?'西風吹到這裡，得爬一段山坡。空氣往上升、慢慢變冷，水氣容易凝成雲。':west<.92?'西風翻過山，吹到這一面時，空氣往下沉、漸漸變暖，雨也少了。':'這裡的西風沒遇上太高的山。試著找一道山脊，量量兩邊的雨量。'}</p>
  </>;
}

export function Geography({at,name,locate}:{at:Pt;name:string;locate:(p:Pt)=>void}) {
  const r=realm(), hidden=r.fade(...at)>.01;
  const hit=!hidden && r.rivers.near(...at,6);
  const here=hit && hit.line<4 && !r.fade(...hit.at) && !r.isLake(...at) ?
    crossSection(r.rivers.lines[hit.line]!,hit.line,hit.at) : undefined;
  const points=[...brooks.map(b=>({name:b.name,at:b.path[0]!,note:'流進'+streams[b.r]})),
    {name:'鏡湖',at:lake,note:'湖面約 '+lakeArea()+' 平方公里'}];
  return <section className="geo-book" aria-label="洛恩地理誌">
    <h2>洛恩地理誌</h2>
    <p className="soft">在等高線圖點一處，再翻開地理誌。雨量、氣溫和河寬都是依王國地形推估的。</p>
    {here && hit && <><h3>{streams[hit.line]}的這一段</h3>
      <p>河寬約 {round(here.width)} 公尺，最深處約 {here.depth.toFixed(1)} 公尺。平均流速每秒 {here.speed.toFixed(1)} 公尺，每秒約有 {round(here.flow)} 立方公尺的水流過。</p></>}
    {hidden ? <p>這一帶還有白霧。</p> : r.isLand(...at) && !r.isLake(...at) ?
      <Rain at={at} name={name}/> : <p>{waterNote(at) ?? '海上沒有雨量站。到岸上找找看。'}</p>}
    <h3>沿著溪水找山脊</h3>
    <p>雨落在山稜兩側，可能流進不同的河。選一條溪，從上游往下找。</p>
    {points.filter(p=>!r.fade(...p.at)).map(p=><button key={p.name} type="button" onClick={()=>locate(p.at)}>
      <b>{p.name}</b><span>{p.note}　›</span></button>)}
    <h3>南嶺在哪裡轉彎？</h3>
    <p>從海岸的低丘出發，沿著南嶺往東北走，山脊會轉向北方。連著兩頭的低丘量，這一路約 {ridgeLength} 公里。</p>
    <p>運糧的車隊想過山，得先找兩座山頭之間的低處。這種地方叫埡口。</p>
    <button type="button" onClick={()=>locate(saddle)}>找南嶺的埡口　›</button>
    <button type="button" onClick={()=>locate(northTurn)}>沿東段往北找山脊　›</button>
    <button type="button" onClick={()=>locate(southBasin)}>看看山腳的湖東盆地　›</button>
    <h3>河水有多急？</h3>
    <p>一片葉子落在河面上，數到十，它能漂多遠？選一段河，看看水流有多快。</p>
    {streams.map((title,i)=>{
      const line=r.rivers.lines[i]!, p=line[Math.floor(line.length*.6)]!;
      if(r.fade(...p)) return null;
      const s=crossSection(line,i,p)!;
      return <details key={title}><summary>{title}　河寬約 {round(s.width)} 公尺</summary>
        <p>這一段最深處約 {s.depth.toFixed(1)} 公尺。河水平均每秒往前流 {s.speed.toFixed(1)} 公尺，每秒約有 {round(s.flow)} 立方公尺的水流過。</p>
        <button type="button" onClick={()=>locate(p)}>到圖上找這一段　›</button></details>;
    })}
    <p>這裡用一整年的水量來估，河口還會受潮水影響。渡船開之前，船家得看看當天的水。</p>
    <h3>長明城的十字線</h3>
    <p>北緯 42 度的緯線穿過長明城。經度從長明塔算起，往東數是東經，往西數是西經。全圖連海面在內，東西 300 公里，南北 420 公里。</p>
    <p>王國常吹西風，夏天也有東南方來的海風。山上冷，冬天的雪要等天暖才會融化。圖裡先算一整年的水量。</p>
    <h3>一張圖有兩種大小</h3>
    <p>量兩座城的距離，可以用比例尺。橋和溪畫得比較寬，才看得清楚。想知道水面多寬，請在等高線圖上點河道。</p>
    <p>鏡湖的水面比海面高約 28 公尺。要知道船底離湖底多遠，還得拿繩子下去量。</p>
    <p>一路跟著墨水河的分流，會走到湖邊。水年年流進來，湖水又往哪裡去？在圖上找找看，還缺了什麼線索？</p>
    <details><summary>對照真實地圖　日本的琵琶湖</summary>
      <p>琵琶湖約有 669 平方公里。鏡湖約有 {lakeArea()} 平方公里。假如把琵琶湖的面積分成十份，鏡湖大約占六份。</p>
      <p>日本有 117 條一級河川流進琵琶湖。順著湖水往外找，天然流出的河卻只有一條，叫瀨田川。人們還開了水道，把一部分湖水送到京都。</p>
      <p>一年裡，河水和地下水流進湖裡，雨雪也落在湖面。有些水會蒸發，有些會被取走。要知道湖水會不會漲，還得算算這一年有多少水流出去。</p>
      <p className="soft">資料出自日本滋賀縣《琵琶湖手冊》第四次修訂版第 140、141 頁、〈琵琶湖概要〉及日本國土交通省琵琶湖河川事務所〈瀨田川〉。</p>
    </details>
    {!hidden && r.isLand(...at) && !r.isLake(...at) && <p>{mapHint(at)}</p>}
  </section>;
}
