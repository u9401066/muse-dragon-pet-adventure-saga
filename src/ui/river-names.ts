import type { Pt } from '../engine/realm.ts';
import type { inferredStreams } from '../engine/landform/network.ts';

type Reach=ReturnType<typeof inferredStreams>[number];
export type RiverLabel={name:string;kind:'已標河道'|'沿海暫名'|'推估水系';near?:string;mouth?:Pt};

// 沿海十處還在複核。依河口與上游集水辨認，不綁定格網輸出順序。
// 座標只用來找溪，畫線和定位仍用當版水文圖。
export const coastalNames:{name:string;near:string;mouth:Pt}[]=[
  {name:'港北溪',near:'三燈港北側',mouth:[597.5,1115.5]},
  {name:'七井西溪',near:'七井西北',mouth:[198.5,402.5]},
  {name:'雷痕南溪',near:'雷痕崖南方',mouth:[1061.5,661.5]},
  {name:'青竹溪',near:'青竹渡西北',mouth:[192.5,530.5]},
  {name:'星背溪',near:'星塔西北',mouth:[904.5,324.5]},
  {name:'白浪溪',near:'雷痕崖東南',mouth:[1012.5,717.5]},
  {name:'衡北溪',near:'衡塔東北',mouth:[697.5,195.5]},
  {name:'銀杉溪',near:'銀脊西北',mouth:[306.5,298.5]},
  {name:'渡東溪',near:'舊渡口東北',mouth:[1074.5,884.5]},
  {name:'雪嶺溪',near:'銀脊西北的北岸',mouth:[328.5,251.5]},
];

// 供讀圖辨認的溪名。以末段所在區域冠名，採臺灣地名常見的坑、崁、坪、埔等字。
const districts:[string,number,number][]=[
  ['銀脊',398,350],['北倉',587,337],['雪嶺',691,240],['七井',450,520],['西稜',234,455],
  ['石磨',575,632],['青竹',307,708],['杉林',172,780],['書塔',140,905],['鏡湖',298,1050],
  ['南嶺',438,1120],['三燈',590,1105],['南原',585,975],['長明',600,800],['燭匠',500,925],
  ['風切',795,535],['星塔',1005,425],['雷痕',1015,590],['風鈴',765,690],['東丘',989,790],
  ['舊渡',868,950],['東灣',1000,1010],['環谷',770,1100],['月牙',951,1189],['路塔',985,1245],
];
const creeks=('石門 白石 石壁 大石 石龜 石角 石崁 青石 雙石 烏石 石厝 石頭坑 白沙 細砂 '+
  '南坑 長坑 大坑 深坑 竹坑 頭坑 雙坑 小坑 後坑 青坑 圓山 獅頭 望山 山腳 雙峰 崁頂 崁下 大崁 '+
  '清水 冷水 白水 水尾 出水 湧泉 水源 水頭 曲水 雙潭 龍潭 深潭 碧潭 石潭 石坪 新埔 大埔 平埔 '+
  '竹林 竹圍 竹仔 林尾 林口 樹林 茶園 松林 楓林 梅林 中坪 大坪 平頂 長坪 草坪 草山 草埔').split(' ');
const key=(row:Reach,at:Pt)=>row.sink+':'+at.join();
const distance=([x,y]:Pt,[a,b]:Pt)=>Math.hypot(x-a,y-b);
function creekName(at:Pt,used:Set<string>){
  const [x,y]=at;
  const [district]=districts.reduce((a,b)=>Math.hypot(x-a[1],y-a[2])<=Math.hypot(x-b[1],y-b[2])?a:b);
  const start=Math.round(x/4)*17+Math.round(y/4)*31;
  for(let n=0;n<creeks.length;n++){
    const suffix=creeks[(start+n)%creeks.length]!;
    const name=district+suffix+'溪';
    if(!used.has(name)&&!district.endsWith(suffix[0]!))return name;
  }
  // 新增溪流使同區的字根用完時，仍能按出口辨認。
  return district+'支溪（'+at.join('、')+'）';
}

// 依未裁霧、未收筆的原始水線追到末段。只合併端點相接、出口相同的溪。
// 兩段隔著空白，即使推估都流向同一條河，也不跨過分水嶺替它們接線。
export function nameBasins(rows:Reach[],north:Set<Reach>,reserved:string[]){
  const heads=new Map(rows.map(row=>[key(row,row.path[0]!),row]));
  const groups=new Map<string,{at:Pt;rows:Reach[];area:number}>();
  for(const row of rows){
    let last=row;
    for(let n=0;;n++){
      const next=heads.get(key(last,last.path.at(-1)!));
      if(!next)break;
      if(n>=rows.length)throw Error('推估水系形成迴圈');
      last=next;
    }
    const at=last.path.at(-1)!,id=key(last,at);
    let group=groups.get(id);
    if(!group)groups.set(id,group={at,rows:[],area:0});
    group.rows.push(row);
    group.area=Math.max(group.area,row.area);
  }
  const used=new Set([...reserved,...coastalNames.map(c=>c.name),'北海谷']);
  const names=new Map<Reach,RiverLabel>();
  // 先找集水較大的出口，避免小排水溝搶走鄰溪的暫名。容許三格的河口位移。
  const assigned=new Set<string>();
  const ordered=[...groups.values()].sort((a,b)=>b.area-a.area||a.at[0]-b.at[0]||a.at[1]-b.at[1]||a.rows[0]!.sink-b.rows[0]!.sink);
  for(const {at,rows:parts,area} of ordered){
    const coast=parts[0]!.sink===6&&area>50&&coastalNames.find(c=>!assigned.has(c.name)&&distance(c.mouth,at)<=3);
    let label:RiverLabel;
    if(coast){
      assigned.add(coast.name);
      label={name:coast.name,kind:'沿海暫名',near:coast.near};
    }else label={name:parts.some(row=>north.has(row))?'北海谷':creekName(at,used),kind:'推估水系'};
    label.mouth=at;
    used.add(label.name);
    for(const row of parts)names.set(row,label);
  }
  return names;
}
