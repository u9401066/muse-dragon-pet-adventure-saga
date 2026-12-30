/**
 * 專案根目錄執行。用 bun assets/ref/resolution083/town/audit.ts --check 核對靜態清單。
 * 重建物件用量時先執行 LAYOUT=1 bun assets/ref/resolution083/town/site.mjs
 * 另一個終端機執行 LAYOUT=1 CHROMIUM=/usr/bin/chromium node assets/ref/resolution083/town/run.cjs /tmp/town
 * 最後執行 bun assets/ref/resolution083/town/audit.ts /tmp/town，目錄若有多個，依序取第一份符合的紀錄。
 *
 * LAYOUT 模式讀 WebP 標頭與遊戲原有的組合、裁切、貼圖和圖層變形，省略著色及解碼。
 * 拿掉服務和巡檢兩邊的 LAYOUT=1 即可實際解碼與繪圖。可另設 SHOTS=1 留下實景，或用 FOCUS=1 專拍換圖的街角。
 * 前後是進場和模擬修復狀態，並非枚舉支線的所有組合。每種圖層、來源及畫法取最大軸倍率。
 * 排除投影、光暈、文字與空白遮罩。以 390×844、兩倍畫布的鏡頭為準，倍率大於 1 是原圖需求缺口。
 * 另見 layout.tsv 的合成畫布，例如單張石紋夠用，但一整座大城的地面仍需限制記憶體。
 */
import { strict as assert } from 'node:assert';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { files } from '../../../../src/content/maps/index.ts';
import { zoneSchema } from '../../../../src/content/schema.ts';
import { roomZone, TILE } from '../../../../src/engine/map.ts';
import { dimensions } from '../../../../scripts/webp.ts';
import { footings } from '../../../map/millstone/footings.ts';
import { courtyard, roomEdges } from '../../../map/verge/room.ts';
import { hillsOf, ridgeWidth, RISE } from '../../../map/horizon/foothills.ts';
import { BED, NORTH, outskirts } from '../../../map/horizon/terrain.ts';
import { vistas } from '../../../map/horizon/vistas.ts';

import { scenerySheets } from '../../../map/millstone/scenery.ts';
import { objectScale } from '../../../maps/expedition/scale.ts';
import { PER_METER, SHEET_SCALE } from '../../../map/scale.ts';

const num=(value:number)=>+value.toFixed(4);
const pair=(a:number,b:number)=>num(a)+'×'+num(b);
const shape=(path:string)=>dimensions(readFileSync(path))!;
// 以改版前的原圖和尺度為基準。重編後連同旅途場景，都不能改變房屋的實際長寬。
for(const [name,w,h,scale,way,door,meters] of [
  ['town-banyan-square',624,542,291.6/624], ['street-ridge/shed',192,166,.5],
  ['town-quayinn',379,309,.4,'quayinn',94,2],
  ['town-ivyinn',338,321,.45,'ivyinn',93,1.96],
  ['town-binder',283,338,.51,'binder',95,1.98],
  ['town-roadTower',324,520,.68,'tower-road',88,1.94],
  ['town-tide-awake',296,522,.66,'tower-tide',93,1.96],
] as const) {
  const sheet=scenerySheets[name]!, [x,y]=shape(sheet.url);
  assert.equal(pair(x*sheet.scale!,y*sheet.scale!),pair(w*scale,h*scale),name);
  if(way) assert.equal(num(objectScale(way,y)*y),num(h*meters*PER_METER/door),way);
}
// 亮燈版與光暈同組，在 run.cjs 略過。ZoneScene.light 切換燈柱前後共用腳點與倍率。
const lamp=shape('assets/map/prop-lamp.webp');
assert.deepEqual(lamp,shape('assets/map/prop-lamp-lit.webp'));
console.log('鎮燈與復甦版', pair(...lamp),'→',pair(lamp[0]*SHEET_SCALE*2,lamp[1]*SHEET_SCALE*2));
const rows=['地區\t房間\t圖層\t來源\t取樣寬高\t兩倍畫布需求\t倍率\t備註'];
const args=process.argv.slice(2), dirs=args.filter(arg=>!arg.startsWith('--'));
const save=(name:string,lines:string[])=>{
  const path=join(import.meta.dir,name+'.tsv'), body=lines.join('\n')+'\n';
  if(args.includes('--check')) assert.equal(readFileSync(path,'utf8'),body);
  else writeFileSync(path,body);
  console.log(name+' 清單 '+(lines.length-1)+' 筆');
};
const zones=files.map(f=>zoneSchema.parse(f));
const mib=({parts}:ReturnType<typeof outskirts>)=>num(parts.reduce((sum,p)=>sum+p.w*p.h*4,0)/1048576);
for(const z of zones){
  const a=outskirts(z,1), b=outskirts(z,2);
  assert.deepEqual(a.floor,b.floor);
  assert(b.scale>=a.scale && b.scale<=2 && mib(b)<=72);
  assert(b.parts.every(p=>Math.max(p.w,p.h)<2700));
  const cell=b.scale*TILE;
  rows.push([z.id,'外','每格地面','分塊繪製',pair(cell,cell),pair(96,96),num(2/b.scale),
    '原 '+a.scale*TILE+' 像素，RGBA '+mib(a)+' → '+mib(b)+' MiB，含重疊'].join('\t'));
  const sky=vistas[z.id]![0], [w,h]=shape(sky);
  assert(h*.5*(.84-.017)>(NORTH-BED)*TILE);
  rows.push([z.id,'外','遠景',sky.split('/assets/').at(-1),pair(w,h),pair(w,h),1,'早期逐行拉高後再放至 480 像素'].join('\t'));
  if(hillsOf(z)){
    const span=ridgeWidth(z), density=Math.min(2,4096/span);
    rows.push([z.id,'外','山腳林帶','直接繪製',pair(Math.ceil(span*density),Math.ceil(RISE*density)),pair(2*span,2*RISE),num(2/density),'原本固定最高 1.5 倍密度'].join('\t'));
  }
  for (const court of footings(z)) {
    const [w,h]=shape('assets/map/ground-stone.webp');
    rows.push([z.id,'外','石砌院落 '+court.id,'map/ground-stone.webp',pair(w,h),pair(w/2,h*.42),.5,
      '每次重複，原本一張鋪滿 '+pair(court.width*2,court.height*2)].join('\t'));
  }
  for(const room of z.rooms??[]){
    const map=roomZone(z,room.id), name='map/verge/'+courtyard(map,room.id)+'.webp';
    const [w,h]=shape('assets/'+name);
    const plan=roomEdges(map,390,844,74,150,w);
    for(const [wide,tall] of [[320,568],[390,844],[480,940],[480,1180],[480,320]] as const){
      const b=roomEdges(map,wide,tall,74,150,w);
      const gap=Math.max(0,tall-74-150-b.h)/2;
      assert(b.pathArt/2>=150+gap && b.roofArt/2>=74+gap);
      assert(b.pathArt*1.5>=b.path && b.roofArt*1.5>=b.roof);
    }
    rows.push([z.id,room.id,'室內地板','直接繪製',pair(2*plan.w,2*plan.h),pair(2*plan.w,2*plan.h),1,'地板按兩倍密度繪製'].join('\t'));
    const tablet=roomEdges(map,480,940,74,150,w);
    if(tablet.band) {
      assert(tablet.sideArt*2<=w);
      rows.push([z.id,room.id,'兩側',name,pair(w*.1,h*tablet.h/tablet.sideArt),pair(.2*tablet.sideArt,2*tablet.h),
        num(2*tablet.sideArt/w),'僅寬度超出房間才顯示，480 寬時每側露出 '+tablet.band+'，原倍率 '+num(4*tablet.h/w)].join('\t'));
    }
    for(const key of ['roof','path'] as const){
      const span=key==='roof'?plan.roofArt:plan.pathArt;
      rows.push([z.id,room.id,key==='roof'?'屋後':'門前',name,pair(w,h/2),pair(2*span,span),num(2*span/w),plan[key]-span>2?'中央保持原畫，邊角另接，原倍率 '+num(2*plan[key]/w):'完整圖取上下各一半'].join('\t'));
    }
  }
}
save('layout',rows);
if(!dirs.length) process.exit(0);

type Hit={key:string;path:string;kind:string;w:number;h:number;x:number;y:number};
const used=new Map<string,Set<string>>();
let shots=0;
for(const z of zones) for(const room of ['外',...z.rooms?.map(r=>r.id)??[]]) for(const phase of [0,1]){
  const file=dirs.map(dir=>join(dir,[z.id,room,phase].join('_')+'.json')).find(path=>existsSync(path));
  assert(file,'尚缺 '+z.id+'/'+room+'/'+phase);
  const data=JSON.parse(readFileSync(file,'utf8')) as Hit[];
  assert(data.length>0);
  shots++;
  for(const {key,path,kind,w,h,x,y} of data){
    // 長卷與門外景依上表逐間換算，捨棄光束、陰影遮罩與地面再取樣的坡道。
    if(!path || /^(vista-|courtyard-)/.test(key))continue;
    if(key.includes('-ground-') && Math.abs(y/x-Math.hypot(.42,.19))<.001)continue;
    if(key.startsWith('north-bend-') && Math.abs(y-x)>1e-5)continue;
    assert(x>0 && y>0 && w>0 && h>0 && existsSync(path),key);
    const layer=key.replace(/-ground-\d+$/,'-ground');
    const p=[layer,path.slice(7),kind,pair(w,h),pair(w*x,h*y),num(Math.max(x,y))].join('\t');
    if(!used.has(p))used.set(p,new Set());
    used.get(p)!.add(z.id+(room==='外'?'':'/'+room)+(phase?' 後':' 前'));
  }
}
console.log(shots+' 組場景');
save('town',['圖層\t來源\t取樣方式\t取樣寬高\t兩倍畫布需求\t較大軸倍率\t地區與狀態',...[...used.keys()].sort().map(k=>k+'\t'+[...used.get(k)!].join('、'))]);

// 舊圖各取一個放大最多的圖層。裁切方式若改變，需回到那間屋子重新確認。
const samples=[
  ['town-banyan-square','map/millstone/banyan.webp',324,316,568.8],
  ['street-bay/front-a-shut','map/millstone/quayinn.webp',379,65,105],
  ['street-wood/front-b-shut','map/millstone/ivyinn.webp',338,66],
  ['street-wood/front-a-shut','map/millstone/binder.webp',283,74,103.2137],
  ['street-bay/barn-b-shut','map/streets/ridge/shed.webp',192,166],
  ['town-roadTower','ref/expedition/tower-road.webp',324,520],
  ['town-tide-awake','ref/expedition/tower-tide.webp',296,522],
] as const;
const focus=['來源\t圖層\t舊取樣寬高\t新取樣寬高\t舊兩倍畫布需求\t新兩倍畫布需求\t舊倍率\t新倍率'];
// 補高門片時舊兩倍畫布與新畫布的取整差會留在此欄。其餘圖層的畫布尺寸不變。
for(const [layer,path,w,h,previousHeight] of samples){
  const matching=[...used.keys()].filter(k=>k.startsWith(layer+'\t'+path+'\t')).map(k=>k.split('\t'));
  assert(matching.length>0,path);
  const hit=matching.sort((a,b)=>Number(b[5])-Number(a[5]))[0]!;
  const [x,y]=hit[4]!.split('×').map(Number);
  assert(Number(hit[5])<=1,layer+' 原圖不足');
  focus.push([path,layer,pair(w,h),hit[3],pair(x!,previousHeight??y!),hit[4],num(Math.max(x!/w,(previousHeight??y!)/h)),hit[5]].join('\t'));
}
save('focus',focus);
