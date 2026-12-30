// 在專案根目錄執行 bun assets/ref/resolution083/actors/audit.ts。ImageMagick 只讀透明度。
// 需求比是兩倍畫素下的顯示尺寸除以可用像素。原圖與中間畫布取較吃緊的一段。
// 身高、腳點、呼吸依地圖設定。取樣框為 x,y+寬×高，圖集座標從單格左上角起算。
// 學徒逐格檢查身體各片的來源與目標矩形，旅伴和鎮民檢查原畫及逐格裁切。
// 只在身體上換色的裝備沿用站姿與步態的結果。臨時備援的關節變形、陰影與特效不另計。
import {readFileSync, readdirSync} from 'node:fs';
import {relative} from 'node:path';
import {dimensions} from '../../../../scripts/webp.ts';
import {zones, foes} from '../../../../src/ui/content.ts';
import type {ZoneObject} from '../../../../src/content/schema.ts';
import {SHEETS, bodyOf} from '../../../../src/ui/world/props.ts';
import {animalArt, roadsideAnimals} from '../../../../src/ui/world/fauna.ts';
import {FOES, gentleUrl, wardrobe} from '../../../../src/ui/battle-art.ts';
import {ITEM} from '../../../../src/ui/art-list.ts';
import {mapPixels,scaleOf} from '../../../../src/ui/world/foe-map.ts';
import {crop} from '../../../map/town048/stream.ts';
import {neighbourScale} from '../../../map/town048/people.ts';
import {PER_METER, SHEET_SCALE, figureScale} from '../../../map/scale.ts';
import {streetOf} from '../../../map/streets/index.ts';
import {drawn} from '../../../map/streets/catalog.ts';
import {sheets} from '../../../map/folk066/atlas.ts';
import {cycles} from '../../../map/party/frames/files.ts';
import {size, columns, count, bounds} from '../../../map/party/frames/play.ts';
import {views} from '../../../map/party/appearance.ts';
import {apprenticeSheet,frames} from '../../../map/party/apprentice.ts';
import {dragonProfile} from '../../../dragon/growth.ts';
import egg from '../../../dragon/egg.webp';
import {walkingDetail} from '../../../map/party/layers.ts';
import {hatPair} from '../../../map/party/caps/sheet.ts';
import {stepMount, adjust, equipped, walkingKey, type Layer} from '../../../battle/worn/placement.ts';
import {armors} from '../../../battle/worn/armor/atlas.ts';
import {layout, walkingPattern} from '../../../battle/worn/armor/cut.ts';
import {fitting} from '../../../battle/worn/templates.ts';
import {runAudit} from './scan.ts';

const dpr = 2, breath = 1.02;
const magick = Bun.which('magick') ?? Bun.which('convert');
if (!magick) throw Error('請先安裝 ImageMagick');
const rows: string[][] = [], bad: string[] = [];
const dim = new Map<string, [number, number]>();
function image(url: string) {
  if (!dim.has(url)) dim.set(url, dimensions(readFileSync(url))!);
  const [w,h] = dim.get(url)!;
  return {w,h};
}
function record(group:string, id:string, url:string, n:number, cut:string, surface:string, ratio:number) {
  const {w,h}=image(url);
  if (!(ratio>0 && ratio<=1)) bad.push([group,id,ratio].join(' '));
  rows.push([group,id,relative(process.cwd(),url),w+'×'+h,String(n),cut,surface,ratio.toFixed(4)]);
}

type Cell = {x:number,y:number,w:number,h:number};
type Scan = {url:string, run:(a:Buffer,w:number,h:number)=>void};
const scans: Scan[]=[];
function scan(url:string, run:Scan['run']) { scans.push({url,run}); }
function box(alpha:Buffer, stride:number, c:Cell) {
  let x0=c.w, y0=c.h, x1=-1, y1=-1;
  for(let y=0;y<c.h;y++) {
    let i=(c.y+y)*stride+c.x;
    for(let x=0;x<c.w;x++,i++) if(alpha[i]!>40) {
      x0=Math.min(x0,x); y0=Math.min(y0,y); x1=Math.max(x1,x); y1=Math.max(y1,y);
    }
  }
  if(x1<0) throw Error('空白圖格 '+JSON.stringify(c));
  return {x:x0,y:y0,w:x1-x0+1,h:y1-y0+1};
}
const rect=(c:Cell)=>c.x+','+c.y+'+'+c.w+'×'+c.h;
function clipped(key:string,b:Cell,c:Cell) {
  if (b.x<c.x||b.y<c.y||b.x+b.w>c.x+c.w||b.y+b.h>c.y+c.h) bad.push(key+' 可見範圍 '+rect(b)+' 超出 '+rect(c));
}

// 走訪所有城區、室內與任務新登場者，同一張圖保留最大的顯示比例。
const actors=new Map<string,number>(), maxFoe=new Map<string,number>();
const track=(key:string,scale:number)=>actors.set(key,Math.max(scale,actors.get(key)??0));
function cast(o:ZoneObject) {
  const foe=o.foe??o.sprite?.match(/^(.+)-(blank|restored)$/)?.[1];
  if(foe && o.height) maxFoe.set(foe,Math.max(o.height,maxFoe.get(foe)??0));
  if(o.kind!=='npc')return;
  const key=bodyOf(o);
  if(SHEETS[key])track(key,(neighbourScale(o,key)??figureScale(key))*(o.path?1:breath));
}
const people:Record<string,[number,number]>={apron:[210,1.62],flax:[222,1.74],indigo:[214,1.68],ochre:[168,1.28]};
const groups=new Set<string>();
for (const z of zones) {
  z.objects.forEach(cast);
  z.rooms?.forEach(r=>r.objects.forEach(cast));
  const street=streetOf(z.id);
  street.folk.forEach(({look},i)=>{
    const [tall,m]=people[look]!;
    track('npc-'+look,m*(.96+i*7%9/100)*PER_METER/tall);
  });
  for(const g of street.groups)groups.add(g.art);
}
for (const file of readdirSync('src/content/quests').sort()) if(file.endsWith('.json')) {
  const quest=JSON.parse(readFileSync('src/content/quests/'+file,'utf8'));
  if(quest.status==='published')quest.adds?.forEach(cast);
}
for(const key of groups) {
  const {url,scale}=drawn[key]!;
  record('街頭人群',key,url,1,'全圖','直接顯示',scale*dpr);
}
const folkScale=(key:string)=>Math.max(figureScale(key)*breath,actors.get(key)??0);
for (const [key,{url,scale}] of Object.entries(SHEETS)) {
  if(!key.startsWith('npc-')&&!actors.has(key)) {
    if(/^(?:town|detail)-.*(?:leopard-cat|night-heron|sheep|tiny-ox|king-dog)/.test(key))
      record('城鎮動物',key,url,1,'全圖','直接顯示',(scale??SHEET_SCALE)*dpr);
    continue;
  }
  const base=key.replace(/-(side|back)$/,'');
  scan(url,(alpha,w,h)=>{
    const b=box(alpha,w,{x:0,y:0,w,h});
    const trim=key.startsWith('npc-')&&w===512&&h===768;
    if(trim)clipped(key,b,{x:crop.x,y:crop.y,w:crop.width,h:crop.height});
    record(key.startsWith('npc-st-')?'小站住民':'城鎮角色',key,url,1,rect(b),
      trim?crop.width+'×'+crop.height+' 等距裁切':'直接顯示',folkScale(base)*dpr);
  });
}
for(const [key,{url,w,h}] of sheets)scan(url,(a,W,H)=>{
  if(W!==w*6||H!==h*3)throw Error('鎮民圖集尺寸不符 '+key);
  for(let i=0;i<18;i++){
    const b=box(a,W,{x:i%6*w,y:Math.floor(i/6)*h,w,h});
    record('鎮民步態',key+'#'+i,url,1,rect(b),w+'×'+h+' 等距分格',folkScale(key)*dpr);
  }
});

// 鏡頭上限為一，古龍使用少年龍圖。步態與呼吸不會同時執行，分開計算。
const scale=(actor:string)=>SHEET_SCALE*(actor==='juvenile'?dragonProfile('ancient').mapScale:1);
for(const face of views) {
  const url=SHEETS['player'+face]!.url;
  if(image(url).w!==512||image(url).h!==768) throw Error('學徒立牌尺寸不符');
  scan(url,(a,w,h)=>{
    const b=box(a,w,{x:0,y:0,w,h});
    record('學徒站姿','player'+face,url,1,rect(b),'直接顯示',figureScale('player')*1.008*dpr);
  });
}
record('旅伴站姿','egg',egg,1,'全圖','68×90',dragonProfile('egg').mapScale*SHEET_SCALE*dpr*breath);
for(const [actor,files] of Object.entries(cycles))for(const [j,face] of views.entries()) {
  const key=actor+face, stand=SHEETS[key]!.url, url=files[j]!;
  const {left,top,w,h}=bounds(actor);
  const pet=actor==='dragon'||actor==='juvenile';
  const factor=scale(actor)*dpr;
  scan(stand,(a,W,H)=>{
    const b=box(a,W,{x:0,y:0,w:W,h:H});
    clipped(key,b,{x:W/2-128,y:Math.round(.94*H)-226,w:256,h:256});
    record('旅伴站姿',key,stand,1,rect(b),'256×256 等距裁切',factor*(pet?breath:1));
    if(pet&&face==='-side')
      record('龍停步姿勢',key,stand,9,'沿用站姿',actor==='dragon'?'128×120':'256×224',factor*breath);
  });
  scan(url,(a,W,H)=>{
    if(W!==size*columns||H!==size*count/columns)throw Error('旅伴圖集尺寸不符 '+key);
    for(let i=0;i<count;i++){
      const b=box(a,W,{x:i%columns*size,y:Math.floor(i/columns)*size,w:size,h:size});
      clipped(key+'#'+i,b,{x:left,y:top,w,h});
      record('旅伴步態',key+'#'+i,url,1,rect(b),w+'×'+h+' 等距裁切',factor);
    }
  });
}

for(const [id,art] of Object.entries(FOES)) {
  const normal=id.replace(/-grey$/,'');
  const meters=Math.max(foes.find(f=>f.id===normal)!.height,maxFoe.get(normal)??0);
  for(const pose of ['blank','restored','gentle'] as const) {
    const safe=pose==='gentle', name=safe?'gentle-'+id:id;
    const url=safe?gentleUrl(name):art[pose], px=mapPixels(name);
    scan(url,(a,w,h)=>{
      const b=box(a,w,{x:0,y:0,w,h}), factor=scaleOf(meters,px);
      if(Math.abs(factor*px-meters*PER_METER)>1e-6)bad.push(id+' 顯示身高改變');
      record(safe?'安心版失名者':'失名者',id+'-'+pose,url,1,rect(b),'裁邊後高 '+px,
        Math.max(factor,meters*PER_METER/b.h)*breath*dpr);
    });
  }
}

const fauna:Record<string,number[]>={magpie:[18,18],'night-heron':[15,20],'leopard-cat':[25,19.5]};
for(const {key,w,h} of roadsideAnimals(0,0,1e6))fauna[key]=[w,h];
for(const [key,url] of Object.entries({...animalArt,'prop-sheep-gray':SHEETS['detail-sheep-gray']!.url})) {
  const [W,H]=fauna[key]??[26,30], {w,h}=image(url);
  const band=key==='magpie'||key==='egret'?1.03:1;
  record('野生動物',key,url,1,'全圖',W+'×'+H+' 世界像素',Math.max(W!/w,H!/h)*band*dpr);
}

// 每一件使用地圖畫稿的裝備，在所有適用角色、方向、站姿與步伐逐次取樣，同圖取最吃解析度的一格。
const layers=['helm','weapon','shield','charm','cape','bell','crest'];
for(const {slot,id,url} of wardrobe) {
  if(!layers.includes(slot)||id==='rain-brim-helm')continue;
  const layer=slot as Layer, pet=['cape','bell','crest'].includes(slot);
  for(const actor of Object.keys(cycles)) {
    if(pet!==['dragon','juvenile'].includes(actor))continue;
    for(const face of views) {
      const pair=slot==='helm'&&face!=='-side'?hatPair(id):undefined;
      const file=pair??(walkingDetail(layer,face)?url:ITEM[id]!);
      const {w,h}=image(file), src=Math.min(pair?w/2:w,h);
      let n=0, target=0;
      for(let frame=-1;frame<count;frame++) {
        const mount=stepMount(actor,face,frame,layer,id,!!pair);
        if(!mount)continue;
        const m=adjust(mount,fitting(equipped,id,walkingKey(actor,face)));
        n++;target=Math.max(target,m.width);
      }
      if(n)record('行走裝備',actor+face+'/'+id,file,n,(pair?w/2:w)+'×'+h,'合成邊長 '+target.toFixed(1),
        Math.max(1,target/src)*scale(actor)*dpr*(pet?breath:1));
    }
  }
}
for(const [id,{url}] of Object.entries(armors)) {
  const {w,h}=image(url);
  if(w!==768||h!==244)throw Error('衣甲圖集尺寸不符 '+id);
  for(const face of views) {
    let ratio=1;
    for(let i=-1;i<count;i++) {
      const {view,part,fit}=walkingPattern(face,i);
      const m=layout({id,image:{width:w,height:h} as HTMLImageElement},view,fit,part);
      ratio=Math.max(ratio,m.w/188*Math.hypot(1,m.slope),m.length/240*Math.hypot(1,m.lean));
    }
    record('衣甲',id+face,url,count+1,'188×240','套用站姿與步伐',ratio*SHEET_SCALE*dpr);
  }
}
console.log(zones.length+' 個城區，'+zones.reduce((n,z)=>n+(z.rooms?.length??0),0)+' 個室內場景');

// 呼叫實際的合成流程，只記錄各格 drawImage 的來源與目標矩形，不重畫或寫回素材。
function child(face:typeof views[number]) {
  const url=SHEETS['player'+face]!.url, {w:width,h:height}=image(url);
  const ratios:number[]=[], samples:string[]=[];
  let frame=-1;
  const noop=()=>{};
  const g={save:noop,restore:noop,beginPath:noop,closePath:noop,translate:noop,rotate:noop,
    moveTo:noop,lineTo:noop,quadraticCurveTo:noop,clip:noop,transform:noop,
    rect(){frame++;ratios.push(1);},
    drawImage(_:unknown,x:number,y:number,w:number,h:number,dx:number,dy:number,W:number,H:number){
      const ratio=Math.max(W/w,H/h);
      if(ratio<=ratios[frame]!)return;
      ratios[frame]=ratio;
      samples[frame]=rect({x,y,w,h});
    }
  };
  const saved=Object.getOwnPropertyDescriptor(globalThis,'document');
  Object.defineProperty(globalThis,'document',{configurable:true,value:{createElement:()=>({getContext:()=>g})}});
  try {
    const sheet=apprenticeSheet({width,height} as HTMLImageElement,face);
    if(!sheet||ratios.length!==frames)throw Error('學徒格數不符');
    ratios.forEach((ratio,i)=>record('學徒步態','player'+face+'#'+i,url,1,samples[i]!,
      sheet.width+'×'+sheet.height+' 每格 120×216',ratio*figureScale('player')*dpr));
  }finally{
    if(saved)Object.defineProperty(globalThis,'document',saved);else Reflect.deleteProperty(globalThis,'document');
  }
}
views.forEach(child);
runAudit(scans,image,magick,rows,bad);
