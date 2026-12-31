import { version } from '../../../package.json';
/** 只供開發機離線執行。從實際路網取樣，不改遊戲、不讀存檔。 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { dimensions } from '../../../scripts/webp.ts';
import { sun } from '../../map/daylight/sun.ts';
import { lightHour, seasons, type Term } from '../../map/daylight/calendar.ts';
import { SCALE, length } from '../../../src/engine/realm.ts';
import { realm } from '../../../src/ui/realm.ts';
import { roadFile } from '../../../src/ui/road/art.ts';
import { animalArt, watchAnimal } from '../../../src/ui/world/fauna.ts';
import { hold } from '../../../src/ui/world/link.ts';
import { Ground, TILE, type Growth } from '../../../src/ui/world/land.ts';
import { LAND_ART } from '../../../src/ui/world/land-art.ts';
import { animals, type Animal } from '../../../src/ui/nature/sightings.ts';
import { moonPhase } from '../../../src/engine/heavens.ts';

const names: Record<string,string> = {
  'silver-ridge':'銀脊山脈', whisperwood:'低語林', windcut:'風切高原', 'old-riverbed':'舊河原', 'three-lamps':'三燈灣',
  'lane-0':'西南支道', 'lane-1':'東南支道', shore:'濱海大道', 'mist-road':'霧路',
};
const r = realm();
for (const c of r.crossroads) names[c.id] = c.name;
const art = Object.fromEntries(LAND_ART.map(key => {
  const [width,height] = dimensions(readFileSync(roadFile(key)))!;
  return [key,{width,height,naturalWidth:width,naturalHeight:height}];
}));
// 沿用實際地磚的散布與植被避讓，省去顯示物件、下載和鏡頭渲染。
const ground: Ground = Object.assign(Object.create(Ground.prototype), {realm:r,art,entries:[]});
const radius = 3, tiles = new Set<string>();
const roads = r.roads.lines.map((line,index) => {
  for (let j=1;j<line.length;j++) {
    const [x,y]=line[j-1]!, [u,v]=line[j]!, steps=Math.max(1,Math.ceil(Math.hypot(u-x,v-y)));
    for (let k=0;k<=steps;k++) {
      const a=x+(u-x)*k/steps, b=y+(v-y)*k/steps;
      // 每隔至多一格取樣。半徑多留一格，路彎和跨磚都能列入候選，最後再精算垂距。
      const tile=(p:number)=>Math.floor(p*SCALE/TILE);
      for (let i=tile(a-radius-1);i<=tile(a+radius+1);i++)
        for (let l=tile(b-radius-1);l<=tile(b+radius+1);l++) tiles.add(i+'/'+l);
    }
  }
  const id=r.roadIds[index]!;
  return {id,name:names[id]??id,length:Math.round(length(line)*10)/10};
});

// 和遊戲同一條路徑，記錄首次要求載圖的條件。候選不等於玩家停留滿 280 毫秒。
function candidate(g:Growth, rough:boolean) {
  const {x,y}=g;
  const pose=()=>({x,y,visible:false,alpha:0,rotation:0,flipX:false});
  let requested=false;
  const tick=watchAnimal(pose(),pose(),g,false,async()=>{requested=true;return true;});
  tick(0,16,1,{x:x-180,y:y-180,right:x+180,bottom:y+180},{x,y},0,rough);
  return requested;
}
const now = new Date();
const terms = Object.keys(seasons) as Term[];
function inspect(term:Term) {
  sun.term=term;
  sun.now=12;
  const sites=[];
  for (const key of tiles) {
    const [i,j]=key.split('/').map(Number);
    for (const g of ground.scatter(i!,j!)) {
      if (!animalArt[g.key]) continue;
      const x=g.x/SCALE,y=g.y/SCALE,near=r.roads.near(x,y,radius+1e-8);
      if (!near) continue;
      const active=[0,0];
      for(let hour=0;hour<24;hour++) {
        sun.now=lightHour(hour,term);
        if(candidate(g,false)) active[0]! |= 1<<hour;
        if(candidate(g,true)) active[1]! |= 1<<hour;
      }
      sun.now=12;
      sites.push({line:near.line,animal:animals[g.key as Animal],x:+x.toFixed(3),y:+y.toFixed(3),active});
    }
  }
  return {term,name:seasons[term].name,sites};
}

const old={term:sun.term,hour:sun.now,paused:hold.on,fade:r.faded};
try {
  hold.on=false;
  r.retreat(4);
  const result={roads,tiles:tiles.size,date:now.toISOString(),phase:moonPhase(now),samples:terms.map(inspect)};
  const path=process.argv[2]||'/tmp/kingdom-observation.html';
  const template=readFileSync(join(import.meta.dir,'index.html'),'utf8');
  writeFileSync(path,template.replace('__VERSION__',version).replace('__SURVEY__',()=>JSON.stringify(result).replaceAll('<','\\u003c')));
  console.log(path,roads.length,'條路',tiles.size,'塊地磚');
  for (const {name,sites} of result.samples) console.log(name,sites.length,'處候選',new Set(sites.filter(s=>s.active[0]).map(s=>s.animal)).size,'種');
} finally {
  hold.on=old.paused;
  sun.term=old.term;
  sun.now=old.hour;
  r.retreat(old.fade);
}
