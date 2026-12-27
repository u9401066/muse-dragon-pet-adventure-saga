import { ConfluenceSlip } from './ConfluenceSlip.tsx';
import { LookoutSlip } from './LookoutSlip.tsx';
import { useState } from 'react';
import { Plate } from './Plate.tsx';
import v0 from '../../assets/map/height074/atlas/sketch/valley0.webp';
import v1 from '../../assets/map/height074/atlas/sketch/valley1.webp';
import v2 from '../../assets/map/height074/atlas/sketch/valley2.webp';
import v3 from '../../assets/map/height074/atlas/sketch/valley3.webp';
import v4 from '../../assets/map/height074/atlas/sketch/valley4.webp';
import v5 from '../../assets/map/height074/atlas/sketch/valley5.webp';
import v6 from '../../assets/map/height074/atlas/sketch/valley6.webp';
import v7 from '../../assets/map/height074/atlas/sketch/valley7.webp';
import v8 from '../../assets/map/height074/atlas/sketch/valley8.webp';
import v9 from '../../assets/map/height074/atlas/sketch/valley9.webp';
import v10 from '../../assets/map/height074/atlas/sketch/valley10.webp';
import v11 from '../../assets/map/height074/atlas/sketch/valley11.webp';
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
type Page={name:string;src:string;pins?:Pin[];interval?:number;note:string};
const single=(name:string,src:string,note:string):Page=>({name,src,pins:[['峰頂',728,295]],note});
const pages:Page[]=[
  {name:'王國的銀脊',src:art0,pins:[['主峰',299,611],['東峰',818,693],['西北峰',345,95]],
    note:'銀脊是故事裡的山。畫這三座峰時，我們翻了玉山的地圖。沿著稜線從主峰走向東峰，得先下坡，再上坡。中間最低的地方叫鞍部。'},
  {name:'玉山群峰',src:art1,pins:[['主峰',260,385],['北峰',565,142],['東峰',771,443],['南峰',594,826]],
    note:'臺灣的玉山有好幾座峰。從主峰往北、往東，各有一道稜線。換到銀脊看看，哪一座山的主峰和東峰離得比較遠？'},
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

const pairs=[
  ['運糧道','塔塔加',200,200,
    '紅線是北倉鎮通往無聲穀窖的車道，虛線是封閉的舊徑。兩條路挨得近，中間卻隔著深谷。你能找到車道東北邊那片陡坡嗎？',
    '在塔塔加附近找找看，哪裡有兩座山之間比較低的地方？王國裡的車道也得找緩坡。圖上沒有畫出臺灣的登山步道。'],
  ['南嶺','大雪山西麓',50,200,
    '南嶺從左下往右上延伸。沿著山脊往前走，先下坡，再上坡。你能找到藏在兩邊高處中間的山口嗎？',
    '沿著大雪山西邊的山坡看。試著用手指順著一條支稜走，哪裡分出另一條？畫南嶺的時候，我們也把一條長稜分成好幾支。'],
  ['墨水河','濁水溪',50,100,
    '藍線是墨水河。河邊有一段坡比較緩，往山裡走，線又擠在一起了。你會把田開在哪裡？如果河水漲了呢？',
    '濁水溪流到集集一帶，兩岸的山往後退，河谷變寬了。看看圖中央那片線很少的地方。那是寬闊的谷地，只有一部分是河床。'],
  ['鏡湖東岸','日月潭',50,100,
    '鏡湖東岸有山伸進湖裡。先找藍色的水面，再沿岸走一圈。哪一段最靠近山坡？鏡湖很大，這張圖只畫了東邊一角。',
    '日月潭的水面周圍，有些山稜一路伸到水邊，兩道山稜之間，湖水往裡面彎。找找看，哪個小灣最深？這裡說的是岸線往裡彎了多遠。'],
  ['風切東岸','清水斷崖',200,200,
    '從海往陸地數，過了幾條線才能到高處？這一段海岸，山腳伸到了海邊。要留一條路給車走，哪裡最難？',
    '清水斷崖這一帶，山坡一路陡到海邊。先看海岸往哪個方向轉，再看看山坡上的線有沒有跟著轉。'],
  ['七井山道','蘭陽溪山谷',50,100,
    '紅線是七井往穀窖的糧道。找出路旁兩段等高線靠得最近的地方。路邊的坡很陡，走在路上也一定很陡嗎？',
    '蘭陽溪上游兩邊的山很高。沿著谷地找一段比較寬的坡腳，再找一段山壁靠得很近的地方。若是趕著一車糧食，你會在哪裡讓車？'],
] as const;
const sketches=[v0,v1,v2,v3,v4,v5,v6,v7,v8,v9,v10,v11];
const places=pairs.flatMap(([a,b,da,db,qa,qb],i)=>[
  {name:a,src:sketches[i*2]!,interval:da,note:qa},
  {name:b,src:sketches[i*2+1]!,interval:db,note:qb},
]);

// 共用舊小註的閱讀進度，只多附讀圖頁。地理誌也可以單獨翻看。
const references:Record<string,number>={
  'q5-hound-finds-home':1, 'w5-shells-on-the-ridge':3,
  'w3-river-that-carries':5, 'ch-g5-river-moved':4,
  'w3-the-lake-that-goes-away':7, 'w5-the-sea-moved-out':9,
  's5-012':8, 'q5-river-moved-my-field':11,
};
export function TerrainReference({id}:{id:string}){
  if(id==='m3-ship-that-waits')return <LookoutSlip/>;
  if(id==='w3-river-that-carries')return <><MountainSlip valleys start={references[id]!}/><ConfluenceSlip/></>;
  const start=references[id];
  return start===undefined?null:<MountainSlip key={id} valleys start={start}/>;
}

// 手札沿用故事原本的取得條件。地理誌也能翻閱，不另存進度。
export function MountainSlip({start=0,valleys=false}:{start?:number;valleys?:boolean}){
  const [open,setOpen]=useState(false),[index,setIndex]=useState(start);
  const list:Page[]=valleys?places:pages;
  const page=list[index]!;
  return <details onToggle={e=>setOpen(e.currentTarget.open)} style={{marginBlock:12}}>
    <summary style={{paddingBlock:10,cursor:'pointer'}}>讀圖小註　{valleys?'從山道到海岸':'銀脊與臺灣十峻'}</summary>
    {open && <>
      <select aria-label="選一張地形圖" value={index} onChange={e=>setIndex(Number(e.target.value))}
        style={{width:'100%',minHeight:44,font:'inherit',color:'#413221',background:'#fffdf6'}}>
        {list.map(({name},i)=><option key={name} value={i}>{name}</option>)}
      </select>
      {valleys && <button type="button" style={{width:'100%',minHeight:44}} onClick={()=>setIndex(index^1)}>對照{index%2?'王國':'臺灣'}的{places[index^1]!.name}　›</button>}
      <figure className="sketch" key={page.src}>
        <div role="img" aria-label={page.name+'等高線圖'+(page.pins?'，紅點標出'+page.pins.map(([s])=>s).join('、'):'')} style={{aspectRatio:'1'}}>
          <Plate src={page.src}/>
          {page.pins?.map(([s,x,y])=><span key={s} style={{left:x/9.6+'%',top:y/9.6+'%'}}>{s}</span>)}
        </div>
        <figcaption><div style={{display:'flex',alignItems:'center',gap:6,justifyContent:'center'}}><i aria-hidden="true" style={{width:'8.3333%',height:6,border:'2px solid currentColor',borderTop:0,boxSizing:'border-box'}}/>1 公里</div>上方是北，圖寬約 12 公里。相鄰兩條線相差 {page.interval??200} 公尺。線愈密，坡愈陡。</figcaption>
      </figure>
      <p aria-live="polite">{page.note}</p>
      {valleys ? <p>兩張圖一樣寬，等高線的間隔請看圖下方的數字。顏色依各圖的高低分開畫，不能只比顏色。</p> : <p>登山的人把臺灣百岳裡十座山形特別險峻的山合稱「十峻」。玉山東峰、南峰和奇萊北峰都在裡頭。其餘七座，從選單裡的馬博拉斯山往下找就能找齊。</p>}
      <small>臺灣地形取自 Mapzen Terrain Tiles，依高程重繪。{valleys?'水面為示意，不能用來判斷水深。':'圖上的紅點標在山頂附近。'}</small>
    </>}
  </details>;
}
