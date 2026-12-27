import { useState } from 'react';
import { Plate } from './Plate.tsx';
import art0 from '../../assets/map/height074/atlas/sketch/0.webp';
import art1 from '../../assets/map/height074/atlas/sketch/1.webp';
import art2 from '../../assets/map/height074/atlas/sketch/2.webp';
import art3 from '../../assets/map/height074/atlas/sketch/3.webp';
import art4 from '../../assets/map/height074/atlas/sketch/4.webp';
import art5 from '../../assets/map/height074/atlas/sketch/5.webp';
import art6 from '../../assets/map/height074/atlas/sketch/6.webp';
import art7 from '../../assets/map/height074/atlas/sketch/7.webp';
import art8 from '../../assets/map/height074/atlas/sketch/8.webp';
import art9 from '../../assets/map/height074/atlas/sketch/9.webp';
import art10 from '../../assets/map/height074/atlas/sketch/10.webp';
import art11 from '../../assets/map/height074/atlas/sketch/11.webp';

// 圖幅各寬 12 公里，標示中心以 960 像素為準。資料來源與讀法見圖冊 ranges.md。
type Pin=readonly [string,number,number];
type Page={name:string;src:string;pins:Pin[];note:string};
const single=(name:string,src:string,note:string):Page=>({name,src,pins:[['峰頂',728,295]],note});
const pages:Page[]=[
  {name:'王國的銀脊',src:art0,pins:[['主峰',299,611],['東峰',818,693],['西北峰',345,95]],
    note:'銀脊是故事裡的山。畫這三座峰時，我們翻了玉山的地圖。沿著稜線從主峰走向東峰，得先下坡，再上坡。中間最低的地方叫鞍部。'},
  {name:'玉山群峰',src:art1,pins:[['主峰',260,385],['北峰',565,142],['東峰',771,443],['南峰',594,826]],
    note:'台灣的玉山有好幾座峰。從主峰往北、往東，各有一道稜線。換到銀脊看看，哪一座山的主峰和東峰離得比較遠？'},
  {name:'合歡山',src:art2,pins:[['主峰',264,464],['北峰',721,114],['東峰',705,675]],
    note:'看星星的時候，山邊一片黑。天亮後，你能看出幾個山頭？找到主峰和東峰，再往北找找看。'},
  {name:'奇萊山',src:art3,pins:[['北峰',734,228],['主峰',266,742]],
    note:'奇萊北峰是十峻之一。沿著峰頂旁邊的線繞一圈，哪一邊的線擠得最緊？那裡的坡就特別陡。'},
  single('雪山',art4,'找找雪山西南邊那道長稜。隔壁的大劍山也在這一帶。把兩張圖輪流看，哪一段山稜兩張都畫到了？'),
  single('馬博拉斯山',art5,'圖中央的紅點是馬博拉斯山。往南看，還有一座山。你能順著兩座山之間的稜線走一遍嗎？'),
  single('關山',art6,'試著從峰頂往東走，再從峰頂往西走。同樣走一公里，哪一邊跨過的線比較多？'),
  single('大劍山',art7,'從大劍山往東北看，找找雪山的方向。山稜在哪裡轉了彎？彎道兩邊的谷地朝哪裡延伸？'),
  single('品田山',art8,'先順著稜線走一小段，再往兩邊的谷底看。兩條谷靠得很近的地方，中間還剩多少地方能走？'),
  single('無明山',art9,'找一條彎得像髮夾的線。再看看旁邊那條線，到了同一個地方，也跟著轉彎了嗎？'),
  single('能高南峰',art10,'用兩根手指，一根沿著稜線往南，另一根往北。哪一邊先遇到低下去的地方？'),
  single('新康山',art11,'在峰頂附近挑一圈線。從山頂到這條線，往哪個方向走最短？那一邊的坡有多陡？'),
];

// 手札沿用故事原本的取得條件。地理誌也能翻閱，不另存進度。
export function MountainSlip({start=0}:{start?:number}){
  const [open,setOpen]=useState(false),[index,setIndex]=useState(start);
  const page=pages[index]!;
  return <details onToggle={e=>setOpen(e.currentTarget.open)} style={{marginBlock:12}}>
    <summary style={{paddingBlock:10,cursor:'pointer'}}>讀圖小註　銀脊與台灣十峻</summary>
    {open && <>
      <select aria-label="選一座山來看" value={index} onChange={e=>setIndex(Number(e.target.value))}
        style={{width:'100%',minHeight:44,font:'inherit',color:'#413221',background:'#fffdf6'}}>
        {pages.map(({name},i)=><option key={name} value={i}>{name}</option>)}
      </select>
      <figure className="sketch" key={page.src}>
        <div role="img" aria-label={page.name+'等高線圖，紅點標出'+page.pins.map(([s])=>s).join('、')} style={{aspectRatio:'1'}}>
          <Plate src={page.src}/>
          {page.pins.map(([s,x,y])=><span key={s} style={{left:x/9.6+'%',top:y/9.6+'%'}}>{s}</span>)}
        </div>
        <figcaption><div style={{display:'flex',alignItems:'center',gap:6,justifyContent:'center'}}><i aria-hidden="true" style={{width:'8.3333%',height:6,border:'2px solid currentColor',borderTop:0,boxSizing:'border-box'}}/>1 公里</div>上方是北，圖寬約 12 公里。相鄰兩條線相差 200 公尺。線愈密，坡愈陡。</figcaption>
      </figure>
      <p aria-live="polite">{page.note}</p>
      <p>登山的人把台灣百岳裡十座山形特別險峻的山合稱「十峻」。玉山東峰、南峰和奇萊北峰都在裡頭。其餘七座，從選單裡的馬博拉斯山往下找就能找齊。</p>
      <small>台灣地形取自 Mapzen Terrain Tiles，依高程重繪。圖上的紅點標在山頂附近。</small>
    </>}
  </details>;
}
