import { readRoad } from './road/read.ts';
import { dragonSpeaks } from '../engine/ponder.ts';
import { metNoOne } from './met.ts';
import { sitesOf, relicsOf, walkOf } from '../../assets/map/road051/observations.ts';
import { traces } from './world/old-shores.ts';
import { giants } from './world/exploration.ts';
import { fieldId, fieldNote } from './nature/field-notes.ts';
import { spans } from '../engine/bridges.ts';
import stone from '../../assets/maps/depth/stone-bridge.webp';
import plank from '../../assets/maps/depth/plank-bridge.webp';
import { covered } from './world/vegetation.ts';
import { landmarks, textures } from '../../assets/maps/depth/textures.ts';
import { flagOf, towns, type Crossing } from '../content/crossings.ts';
import { seaStops } from '../engine/ferry.ts';
import { tarnCenter } from '../engine/landform/alpine.ts';
import { brooks } from '../engine/landform/brooks.ts';
import { defiles } from '../engine/landform/defiles.ts';
import { channelAt, courseNames, courses, surveyStreams } from '../engine/landform/hydrograph.ts';
import { islandPeak } from '../engine/landform/island.ts';
import { ranges } from '../engine/landform/mountains.ts';
import { feeders } from '../engine/landform/streams.ts';
import { tributaries } from '../engine/landform/tributaries.ts';
import { SCALE, type Pt } from '../engine/realm.ts';
import type { SaveData } from '../save/types.ts';
import { BACKDROP, STATION } from './art-list.ts';
import { latLon } from '../engine/map.ts';
import { kingdom, zones } from './content.ts';
import { entries } from './nature/entries.ts';
import { more } from './nature/more.ts';
import { pictures } from './nature/pictures.ts';
import { natureId } from './nature/trail.ts';
import { lookedAt, pageAt, realm, roadPages, stampOf, taleAt } from './realm.ts';
import { glimpseId, glimpses } from './road/glimpses.ts';
import { landmarkOf, roadFile } from './road/art.ts';
import { mapHint } from './terrain-notes.ts';

export interface Place {
  id:string;
  kind:'城鎮'|'小站'|'橋渡'|'沿途見聞'|'山群'|'溪谷湖泊'|'自然觀察';
  at:Pt;
  name:string;
  note:string;
  image?:string|undefined;
  chart?:'water'|'peaks';
  keyword?:string;
  answer?:string;
  profile?:readonly Pt[];
}

const builtIn:Record<string,string>={長明城:'castle',學徒庭:'practice',玻璃匠村:'glass-lake',騎士校場:'knights',燭匠街:'lantern-street'};
const placesByName=new Map(zones.map(z=>[z.name,z.id]));
const streams=[...brooks,...surveyStreams];
const riverReadings:Record<string,string>={
  墨水河:'從銀脊南坡順水往下走，到了紙坊附近，河水分往兩邊。找找哪一股往西入海，哪一股流進湖裡。',
  灰河:'河水從風切高原往南流，流經舊渡口。換到「河道今昔」，看看哪一段離舊河道最遠。',
  王城河:'從無聲穀窖以南往下游看。石磨溪從西邊流進來，風切河從哪一邊來？',
  墨水河入湖分流:'在鏡湖北岸找到入湖口，沿著藍線往回走。哪裡能接回墨水河？',
  鏡湖出湖河:'從鏡湖西岸走到海邊，湖面只比海面高 28 公尺。水流過的這段路，有沒有比你想像的長？',
  石磨溪:'溪水經過水車，轉向東邊，最後流進王城河。把磨坊附近和溪口的坡度比一比，哪裡的水推得動水車？',
  南溪:'從岔路旅店附近出發，沿著南溪往東南找。溪水從長明城的哪一側繞過去？',
  灰渡河口灣:'從灰河分出來的這股水，先往北流過碼頭。沿著河灣找找看，它在哪裡又往東轉？',
  風切河:'這條河和風切山溪都往王城河去。兩條水路一長一短，河口卻很近。哪一條從高原更東邊流下來？',
  北倉出海谷:'北倉鎮四面都有山。從鎮上沿谷地往北找，哪兩道山脊之間留了一條水路？',
  南嶺東谷:'從南嶺東側的低地往西走，谷地先往南彎，又折向西北。沿著谷底走，最後會到哪座湖？',
  冰斗湖出水口:'冰斗西邊的岩檻比東邊低。水漫過岩檻後，這一小段朝哪邊流？再往下的水路還沒量完。',
  第二村溪:'沿著溪水從路塔往海邊找。量一量村子附近和海邊的高度，送信的人回程得爬多高？',
};
function riverNote(name:string){
  const b=brooks.find(p=>p.name===name);
  if(b)return name+'流進'+courseNames[b.r]+'。雨落在上游約 '+Math.round(b.area)+' 平方公里的土地上，水往這條溪集中。溪口平均每秒約有 '+b.flow.toFixed(1)+' 立方公尺的水流過。';
  return riverReadings[name]!;
}
export const ringNote='老一輩說，這裡掉過一顆星。斷了的石拱下，馬正低著頭吃草。騎士把草靶排成一列，背後就是環形谷的岩壁。北哨的騎士朝南望，剛好看見一輛馬車駛過南門。下大雨時，哪一邊要當心水漲上來？';

// 城鎮沿用全圖的可見名單，故事和圖鑑只收親自讀過的。村子有些只有地標，沒有獨立場景。
export function placeIndex(progress:SaveData['progress'], shown:readonly string[]):Place[] {
  const r=realm(), flags=new Set(progress.flags), list:Place[]=[];
  const visible=(p:Pt)=>!r.fade(...p);
  // 路邊的東西要等路打開；城鎮、山水照舊
  const add=(p:Place)=>{if(visible(p.at))list.push(p);};
  const bridge=(gate:Crossing,at:Pt,near:string,inside=false)=>{
    const named=flags.has(flagOf(gate)), rock=gate.material==='stone';
    const suffix=named||inside?'':'（北緯 '+latLon(kingdom,at).lat.toFixed(2)+'°）';
    add({kind:'橋渡',id:'bridge:'+gate.id,at,name:near+'・'+(named?gate.name:'未喚名的'+(rock?'石橋':'木橋'))+suffix,
      image:rock?stone:plank,chart:'water',
      note:(named?'橋上刻著「'+gate.verse+'」。':'第一次過橋，要先喚回橋的名字。')+
        (inside?'圖上標的是城鎮。進去後，再沿著水邊找橋。':'在橋上望向下游，水流向哪裡？')});
  };
  for(const {name,at} of r.stops){
    const zone=placesByName.get(name);
    if(zone && !shown.includes(name)) continue;
    const id=builtIn[name]??zone;
    const pair = id && landmarks[id], seasonal = pair && (covered(...at) ? pair.snow : pair.bare);
    add({kind:'城鎮',id:'town:'+name,name,at,image:id==='greyford'?roadFile('quayinn'):id && (seasonal??textures[id]??BACKDROP[id]),
      ...(id==='knights'?{note:ringNote,keyword:'環形谷 隕石坑 撞擊坑 遺跡 北哨 南門 南哨',profile:[[at[0]-44,at[1]],at,[at[0]+44,at[1]]] as Pt[],
        answer:'南門。草場看起來很平，從場中央往南走一公里，地面大約低了一公尺半。雨水順著淺溝，從南口流出去。'}:{note:mapHint(at)})});
    const gate=zone && towns[zone];
    if(gate) bridge(gate,at,name,true);
  }
  for(const s of r.stations){
    if(flags.has(stampOf(s.id)))add({kind:'小站',id:'station:'+s.id,name:s.name,at:s.isle??s.at,
      note:s.isle?'沿著航線找這座小島。船要從哪一面靠岸？':mapHint(s.at),image:STATION[s.id]});
  }
  for(const b of spans(r)){
    if(!b.gate.verse)continue; // 還沒取名的新橋
    const at:Pt=[b.x/SCALE,b.y/SCALE];
    const arm=feeders.near(...at,1);
    bridge(b.gate,at,arm?tributaries[arm.line]!.name:channelAt(r,at)?.name??'大道');
  }
  for(const pier of seaStops(r)){
    if(shown.includes(pier.destination))add({kind:'橋渡',id:'pier:'+pier.destination,name:'往'+pier.destination+'的碼頭',
      at:[pier.x/SCALE,pier.y/SCALE],image:roadFile('boat-side'),note:'找到木棧板，沿著它走到水邊。船離岸後，回頭看看海岸往哪邊彎。'});
  }
  const seen=(id:string)=>flags.has(lookedAt(id));
  // 同一個觀察點的四季、四潮、天候和不同走法共用一枚地圖記號。
  const fields=new Map<string,NonNullable<ReturnType<typeof fieldNote>>>();
  for(const flag of flags)if(flag.startsWith(lookedAt('field-verge-')) || flag.startsWith(lookedAt('field-relic-'))){
    const page=fieldNote(r,flag.slice(lookedAt('').length));
    if(page)fields.set(page.group,page);
  }
  for(const {at,mark,id,key} of walkOf(r).stops){
    if(!seen(id)||!visible(at)||!visible(mark))continue;
    const page=fieldNote(r,id);
    if(page)add({kind:'自然觀察',id,at,name:page.name,image:roadFile(key),note:page.note,keyword:'路上的故事 地形 '+page.profile?.from+' '+page.profile?.to});
  }
  for(const site of sitesOf(r)){
    if(!visible(site.at) || !visible(site.mark))continue;
    const page=fields.get('verge-'+site.road);
    if(page?.url)add({kind:'自然觀察',id:'field-verge-'+site.road,at:site.at,name:page.name.split('・')[0]!,
      image:page.url,note:page.note,keyword:page.remark?.title??'沿路生態'});
  }
  for(const {id,at} of relicsOf(r)){
    const page=fields.get(id);
    if(page?.url && visible(at))add({kind:'自然觀察',id,at,name:page.name.split('・')[0]!,
      image:page.url,note:page.note,keyword:'尋古 化石 古道'});
  }
  for(const {at,id,name,url} of traces){
    // 小龍在不在身邊各有一種寫法，看過哪一種就寫哪一種
    const read=[fieldId(id,true),fieldId(id,false)].find(seen);
    if(read && visible(at))add({kind:'自然觀察',id,at,name,note:fieldNote(r,read)!.note,image:url,keyword:'古地景'});
  }
  // 先看到林口的指路石，走到樹下才在圖上記下巨木與坡面剖線。
  for(const tree of giants) {
    const found=seen('field-tree-'+tree.id);
    const id=(found?'field-tree-':'field-trail-')+tree.id;
    if(!seen(id))continue;
    const note=fieldNote(r,id)!;
    add({kind:found?'自然觀察':'沿途見聞',id:'field:'+tree.id,at:found?tree.root:tree.start,
      image:note.url,name:note.name,note:note.note,keyword:tree.id==='mist'?'巨木 台灣杉 臺灣杉 撞月樹 石堆':'巨木 老樟樹 石堆',
      ...(found?{profile:[tree.start,tree.root,[2*tree.root[0]-tree.start[0],2*tree.root[1]-tree.start[1]] as Pt]}:{})});
  }
  const withDragon=!metNoOne(progress) && dragonSpeaks(progress);
  for(const entry of roadPages){
    if(!seen(entry.id))continue;
    const p=readRoad(entry,withDragon);
    if(visible(p.art)&&r.served(...p.at))add({kind:'沿途見聞',id:'page:'+p.id,name:p.name,at:p.at,image:p.url,
      note:p.look+(p.note?' '+p.note:''),keyword:p.topic??''});
  }
  for(const spot of r.spots){
    const glimpse=glimpses.get(glimpseId(spot));
    if(glimpse && seen(glimpse.id) && visible(spot.at))add({kind:'沿途見聞',id:'page:'+glimpse.id,at:spot.at,
      name:glimpse.name,note:glimpse.look+' '+glimpse.note,keyword:glimpse.topic,image:glimpse.url});
    const tale=taleAt(spot);
    if(tale && progress.story[tale.id]?.ending)add({kind:'沿途見聞',id:'tale:'+tale.id,name:tale.title,at:spot.at,note:tale.note,
      image:roadFile(landmarkOf(spot.region,spot.fork))});
  }
  for(const group of ranges)for(const [i,p] of group.peaks.entries()){
    const [,,name,former,hint,alias]=group.points[i]!;
    // 以座標辨認同一座山。舊圖的完整標題和方位簡稱都能查，不重複列出一座峰。
    const title=group.name+'・'+name;
    const keyword=former ? [group.range,title,group.name+'・'+former,group.name+former,alias].join(' ') : group.range;
    const note=former ? group.range+'・'+group.name+'（'+former+'）。'+hint : group.note;
    add({kind:'山群',id:'peak:'+p.at.join(),name:former?name:title,at:p.at,note,keyword,chart:'peaks'});
  }
  for(const d of defiles)add({kind:'溪谷湖泊',id:'pass:'+d.name,name:d.name,at:d.at,note:d.note,profile:[d.ends[0],d.at,d.ends[1]]});
  const lines=courses(r);
  const rivers=[...courseNames.map((name,i)=>({name,path:lines[i]!})),...streams];
  for(const {name,path} of rivers){
    // 不把霧中的河口名稱漏給上游。
    if(!visible(path.at(-1)!))continue;
    const at=path[Math.floor(path.length/2)]!;
    add({kind:'溪谷湖泊',id:'river:'+name,name,at,chart:'water',note:riverNote(name),profile:path});
  }
  add({kind:'溪谷湖泊',id:'lake',name:'鏡湖',at:[298,1050],chart:'water',note:'看看西岸。山坡之間有一道缺口，湖水從那裡流出去。'});
  add({kind:'溪谷湖泊',id:'island',name:'湖心島',at:islandPeak,chart:'water',note:'島頂海拔 68 公尺，湖面海拔 28 公尺。站在島頂，往下看湖面，相差多少公尺？'});
  add({kind:'溪谷湖泊',id:'tarn',name:'銀脊冰斗湖',at:tarnCenter,chart:'water',note:'冰河在山裡磨出了一個像碗的凹地。雪融了，水就流進碗裡。'});
  for(const e of [...entries,...more]){
    const p=pageAt.get(seen(natureId(e.id))?natureId(e.id):e.page);
    if(p && seen(p.id) && visible(p.art) && r.served(...p.at))add({kind:'自然觀察',id:'nature:'+e.id,name:e.name,at:p.at,
      image:pictures[e.id]??p.url,keyword:e.habitat,
      note:'洛恩見聞〈'+p.name+'〉。'+(pictures[e.id]?'':'圖中畫的是當地景物。')+'臺灣的'+e.habitat+'　'+e.fact+' '+e.observe});
  }
  return list;
}
