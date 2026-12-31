/** bun assets/ref/wildlife088/sites.ts [報表.json]。只巡查固定觀察點，隨機鳥獸和同一群的跟隨者不重複算。 */
import { writeFileSync } from 'node:fs';
import { sun } from '../../map/daylight/sun.ts';
import { lightHour, seasons, type Term } from '../../map/daylight/calendar.ts';
import { inspect } from '../resolution083/wild/survey.ts';
import { moonPhase } from '../../../src/engine/heavens.ts';
import { habitatAt, habitats, type Habitat } from '../../../src/engine/landform/ecology.ts';
import { SCALE, paceOf, type Pt } from '../../../src/engine/realm.ts';
import { animals, type Animal } from '../../../src/ui/nature/sightings.ts';
import { realm } from '../../../src/ui/realm.ts';
import { lookouts, watchAnimal } from '../../../src/ui/world/fauna.ts';
import { haunts } from '../../../src/ui/world/guests.ts';
import { TILE, type Growth } from '../../../src/ui/world/land.ts';
import { hold, on } from '../../../src/ui/world/link.ts';

const mist = realm().faded;
const { world, plan, fixtures } = inspect();
const terms = Object.keys(seasons) as Term[];
const empty: Partial<Record<Habitat['id'], Pt>> = {
  alpine:[505,350], frost:[500,350],
};
const tile = (v:number) => Math.floor(v*SCALE/TILE);
const walkable = ([x,y]:Pt) => paceOf(world.ground(x,y))>0;
function stand([x,y]:Pt) {
  const id=habitatAt(world,x,y).id;
  const near = world.roads.near(x,y,2.9);
  if (near && walkable(near.at) && habitatAt(world,...near.at).id===id) return near.at;
  let fallback:Pt|undefined;
  // 離路的溪岸與潮池也要有地方站。用王國格挑側邊空地，避開動物本身。
  for (const d of [1.4,2.2]) for (const [u,v] of [[0,1],[-1,0],[1,0],[0,-1]] as const) {
    const point:Pt = [x+u*d,y+v*d];
    if (!walkable(point)) continue;
    if (habitatAt(world,...point).id===id) return point;
    fallback??=point;
  }
  return fallback;
}

type Member=Parameters<typeof watchAnimal>[2];
const sites = Object.entries({...lookouts,...haunts}).flatMap(([key,points]) =>
  points.map((at:Pt) => ({
    key:key as Animal, at, player:stand(at), id:habitatAt(world,...at).id,
    placed:[] as Term[], observed:{} as Partial<Record<Term,number>>,
  })));

// 跑正式淡入、全身入鏡、距離和停留門檻。只代替圖片下載，不寫入存檔。
async function observe(g:Growth, player:Pt, term:Term) {
  const {x,y} = g;
  const pose = () => ({x,y,visible:false,alpha:0,rotation:0,flipX:false});
  const party = {x:player[0]*SCALE,y:player[1]*SCALE};
  const view = {x:party.x-180,y:party.y-300,right:party.x+180,bottom:party.y+300};
  let seen=false;
  const off=on('sighting',key=>{ if (key===g.key) seen=true; });
  try {
    // 優先保留日間或傍晚的複驗時間，再補齊其他整點。
    for (const hour of hours) {
      sun.now=lightHour(hour,term);
      let loaded=false;
      const step=watchAnimal(pose(),pose(),g,false,async()=>{loaded=true;return true;});
      step(0,50,1,view,party);
      if (!loaded) continue;
      await Promise.resolve();
      for (let ms=50;ms<=1000&&!seen;ms+=50) step(ms,50,1,view,party);
      if (seen) return hour;
    }
  } finally {
    off();
    sun.now=12;
  }
}
const hours = new Set([12,17,20,7,...Array.from({length:24},(_,h)=>h)]);
const before = {term:sun.term, hour:sun.now, weather:sun.weather, paused:hold.on};
const date=new Date();
try {
  hold.on=false;
  sun.weather='still';
  sun.now=12;
  for (const term of terms) {
    sun.term=term;
    for (const site of sites) {
      const [x,y]=site.at;
      // Survey.sow 呼叫 Ground.scatter，並避讓正式建築、路肩與路邊故事圖。
      const tileObjects:Member[]=plan.sow(tile(x)+'/'+tile(y),fixtures);
      const g=tileObjects.find(t=>t.key===site.key && t.x===x*SCALE && t.y===y*SCALE);
      if (!g) continue;
      site.placed.push(term);
      if (!site.player) continue;
      // 蜜源稀少時有時只有同群的另一隻肯停下。只要手札能記到一次，就算這處。
      const flock=g.flock;
      const group=flock ? tileObjects.filter(t=>t.key===g.key && t.flock?.seed===flock.seed) : [g];
      for (const member of group) {
        const hour=await observe(member,site.player,term);
        if (hour!==undefined) { site.observed[term]=hour; break; }
      }
    }
  }
  console.log('平靜天氣、當日潮位。依序為固定點數、各季至少能觸發一次手札的點數、玩家位置及動物位置。');
  console.log('棲地　固定',terms.map(t=>seasons[t].name).join(' '));
  const rows=Object.values(habitats).map(({id,name})=>{
    const points=sites.filter(s=>s.id===id);
    const counts=terms.map(t=>points.filter(s=>s.observed[t]!==undefined).length);
    const example=points.find(p=>Object.keys(p.observed).length && p.player && habitatAt(world,...p.player).id===id);
    const term=terms.find(t=>example?.observed[t]!==undefined);
    const player=example?.player??empty[id];
    if (!player || !walkable(player) || (!example && habitatAt(world,...player).id!==id))
      throw Error(name+' 缺少可站立的複驗位置');
    const note=example && term ? [animals[example.key],example.at.join(','),seasons[term].name,example.observed[term]+' 時'].join(' ')
      : '林線以上留白，觀察風雪與坡面';
    console.log(name,points.length,...counts,player.map(v=>v.toFixed(2)).join(','),note);
    return {id,name,fixed:points.length,counts,player,note};
  });
  for (const s of sites) if (!Object.keys(s.observed).length)
    console.warn('四季未觀察到',animals[s.key],s.at,s.placed.length?'檢查站位及活動條件':'檢查落點遮擋');
  if (process.argv[2]) writeFileSync(process.argv[2],JSON.stringify({date,phase:moonPhase(date),terms,rows,sites}));
} finally {
  hold.on=before.paused;
  sun.term=before.term;
  sun.now=before.hour;
  if (before.weather) sun.weather=before.weather;
  else delete sun.weather;
  world.retreat(mist);
}
