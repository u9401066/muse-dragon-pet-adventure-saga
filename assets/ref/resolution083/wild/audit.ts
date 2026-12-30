/** 執行 bun assets/ref/resolution083/wild/audit.ts 產生清單，另加 --check 只比對。
 * 直立手機 390×844、平板 1366×1024（game.css 將遊戲限制在 480×1024），均採遊戲上限 DPR 2。
 * 倍率取畫布兩軸相對原圖取樣區的較大值，超過 1 表示需放大。以取景座標站定計算，
 * 未將行走中的鏡頭過渡或視窗截去的邊緣計入。原圖欄相對 assets/，同檔可有多個位置與用途。
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { relative } from 'node:path';
import { seaStops } from '../../../../src/engine/ferry.ts';
import { habitatAt, habitatElevation } from '../../../../src/engine/landform/ecology.ts';
import { SCALE, type Pt } from '../../../../src/engine/realm.ts';
import { LIFE } from '../../../../src/ui/art-list.ts';
import { roadFile } from '../../../../src/ui/road/art.ts';
import { TILE, type Growth } from '../../../../src/ui/world/land.ts';
import { animalArt } from '../../../../src/ui/world/fauna.ts';
import { winterCrown } from '../../../../src/ui/world/vegetation.ts';
import { alternative, bedding, beds, fitForm, formsFor, formRoot, highForms } from '../../../maps/grounding/community.ts';
import { seasons } from '../../../map/daylight/calendar.ts';
import { district, localArt } from '../../../../src/ui/world/district.ts';
import { rootOf } from '../../../maps/grounding/forest.ts';
import { sun } from '../../../map/daylight/sun.ts';
import { snowOn } from '../../../map/daylight/weather.ts';
import { fixturePicture } from '../../../../src/ui/world/survey.ts';
import { deckLayout, deckScale } from '../../../map/crossings070/deck.ts';
import { PER_METER, SHEET_SCALE } from '../../../map/scale.ts';
import { frames, stalls } from '../../../map/watch050/layout.ts';
import { terraceUrl } from '../../../map/watch050/terrace.ts';
import { objectScale, groundDensity } from '../../../maps/expedition/scale.ts';
import { boroughs } from '../../../maps/boroughs/index.ts';
import { BOARD } from '../../../maps/wayside/board.ts';
import { inspect, size } from './survey.ts';

const { world, plan, marks, fixtures } = inspect();
const rows = ['類別\t圖鍵或位置\t原圖\t原圖寬高\t取樣寬高\t世界寬高\t取景座標\t手機鏡頭\t手機畫布寬高\t手機倍率\t平板鏡頭\t平板畫布寬高\t平板倍率\t備註'];
const pair = (x:number,y:number) => [x,y].map(v=>+v.toFixed(2)).join('×');
const at = ({x,y}:{x:number;y:number}): Pt => [x/SCALE,y/SCALE];
function add(group:string, key:string, file:string, draw:Pt, pos:Pt, note='', crop:Pt=size(file)) {
  const [x,y]=pos;
  const screen = (w:number,h:number) => {
    const z = plan.camera(x*SCALE,y*SCALE,w,h).zoom;
    const dx = draw[0]*z*2, dy = draw[1]*z*2;
    return [z.toFixed(4),pair(dx,dy),Math.max(dx/crop[0],dy/crop[1]).toFixed(4)];
  };
  rows.push([group,key,relative(import.meta.dir+'/../../..',file),pair(...size(file)),pair(...crop),pair(...draw),
    [x,y].map(v=>+v.toFixed(5)).join(','),...screen(390,844),...screen(480,1024),note || '—'].join('\t'));
}

// 依地圖實際掛圖的次序換算。木牌和指路石只量實際畫上去的圖，不將周圍的框算進去。
for (const f of fixtures) {
  if (f.resident || f.key.startsWith('mark-npc-')) continue;
  const { key,way,spot } = f;
  const group = spot ? '路口故事' : key.startsWith('st-') ? '小站' : f.main ? '城鎮入口' :
    key.startsWith('obj-') ? '小站物件' : key.startsWith('way-') ? '沿路見聞' : f.sheet ? '互動痕跡' :
    way && /^(taiwania|camphor)$/.test(key) ? '巨木' : '路旁景物';
  const mark = marks.find(m=>'way-'+m.id===key);
  const site = spot && world.spots.find(s=>s.fork===spot.fork && s.region===spot.region);
  const pos = mark?.at ?? site?.at ?? at(f.gate?.at ?? f);
  const urls = new Set([f.url,...(['first','winter','second','summer'] as const).map(t=>fixturePicture(f,t).url)]);
  for (const file of urls) {
    const [w,h] = size(file);
    let scale = f.sheet ? f.sheet.scale ?? SHEET_SCALE : way ? (way.tall ?? BOARD)*PER_METER/h :
      f.width ? f.width/w : objectScale(key,h);
    if (way?.tall===null) scale = BOARD*PER_METER/60*Math.min(50/w,41/h);
    let draw:Pt=[w*scale,h*scale], note=f.label?.() ?? '';
    if (key.startsWith('st-') && f.gate) draw=[f.gate.width,f.gate.height];
    if (key==='relief-knights') draw=[boroughs.騎士校場!.width,boroughs.騎士校場!.height];
    if (key.startsWith('forest-cairn-')) {
      const s=.95*PER_METER/96;
      draw=[60*s,82*s]; note='80×96 指路石畫布內的石面';
    }
    if (way?.tall===null) note='裱框 264×240，僅計牌面';
    if (!draw.every(v=>v>0 && isFinite(v))) throw Error('缺少放置尺寸 '+key);
    add(group,key,file,draw,pos,note);
  }
}

const city=world.k.center.at;
for (const [key,[x,y,w,h]] of Object.entries(frames)) {
  const stall=stalls.find(s=>s.id===key);
  const scale=stall ? stall.h/h : (key==='ridge'?461:key==='roofs'?482:207)/w;
  add('長明城門',key,terraceUrl,[w*scale,h*scale],city,'裁切起點 '+x+','+y,[w,h]);
}
for (const [key,tall] of [['taiwania',155],['camphor',168],['cypress',124],['camphor',143]] as const) {
  const file=roadFile(key),[w,h]=size(file);
  add('長明城門',key,file,[tall*w/h,tall],city);
}
for (const b of plan.ground.crossings) {
  const stone=b.gate.material==='stone', file=roadFile(stone?'stone-bridge':'footbridge');
  const {density,edge,rail}=deckLayout(stone);
  const px=(stone?224:228)*density, py=(stone?136:110)*2;
  const draw:Pt=[px*deckScale(stone,b.span),py/2];
  const [w,h]=size(file);
  add('橋面',b.gate.name,file,draw,at(b),'沿橋軸計，烘焙圖內有效區 '+pair(px,py),stone?[w,h]:[h,w]);
  if (Math.abs(Math.cos(b.angle))>Math.cos(1.12)) {
    const top=stone?-44:-55;
    const from=edge-top, visible=Math.min(rail,draw[1]-from);
    add('近欄',b.gate.name,file,[draw[0],visible],at(b),'沿橋軸計，裁在中線下 '+edge+' 格',
      [stone?w:h,(stone?h:w)*visible/draw[1]]);
  }
}
for (const p of seaStops(world)) for (const [key,edge] of [['boat-side',190],['boat-front',248],['boat-back',279]] as const) {
  const file=LIFE[key]!, [w,h]=size(file);
  add('渡船',key,file,[104,104*h/w],at(p),p.destination);
  add('船沿',key,file,[104,104*h/w*(1-edge/384)],at(p),'下緣遮擋',[w,h*(1-edge/384)]);
}

// 用完整配置規則抽查沿途地磚。同圖重複出現時選取樣中顯示最高的一株，保留可重訪的座標。
const tiles=new Set<string>(), growth=new Map<string,Growth & {note:string}>();
const rowsOfBeds=new Map<string,{pos:Pt;span:number;row:number;col:number}>();
const packs=new Map<number,Set<string>>();
function available(key:string,pos:Pt) {
  if (!highForms.has(key)) return true;
  const area=district(...pos);
  if (!packs.has(area)) packs.set(area,new Set(localArt(world,...pos)));
  return packs.get(area)!.has(key);
}
for (const f of fixtures) {
  const i=Math.floor(f.x/TILE), j=Math.floor(f.y/TILE);
  for (const dx of [-1,0,1]) tiles.add((i+dx)+'/'+j);
}
for (const term of ['first','winter','second','summer'] as const) {
  sun.term=term;
  for (const tile of tiles) {
    const plants=plan.sow(tile,fixtures);
    const forms=formsFor(plants,term,TILE);
    for (const g of plants) {
      const pos=at(g), z=habitatElevation(...pos);
      const winter=winterCrown(g.key,g.x,g.y,term);
      const candidate=forms.get(g)?.second ? alternative(g.key,term,winter) : undefined;
      const form=candidate && available(candidate,pos) ? candidate : undefined;
      const key=form ?? winter ?? g.key;
      const {w,h}=form ? fitForm(g,plan.art[form]!) : g;
      if (w>g.w+1e-6 || h>g.h+1e-6) throw Error('換樹形後超過配置範圍 '+key);
      if ((growth.get(key)?.h ?? 0)<h) {
        const note='抽樣最大高度，'+seasons[term].name+'，海拔 '+Math.round(z)+' 公尺';
        growth.set(key,{...g,w,h,key,note});
      }
      const [kind,,center]=rootOf(g.key);
      if (kind!=='tree' || snowOn(sun,...pos,z)>=.5) continue;
      const root=form ? formRoot(g.key,term) : undefined;
      const foot=g.x+((root?.[1]??center)-.5)*w*(g.flip?-1:1);
      const bed=bedding(world,g.key,habitatAt(world,...pos).id,foot,g.y,w,h,forms.get(g)?.col);
      if (!bed) continue;
      const patch=beds[bed.row]+'-'+bed.col;
      if ((rowsOfBeds.get(patch)?.span??0)<bed.span) rowsOfBeds.set(patch,{...bed,pos});
    }
  }
}
sun.term=undefined;
for (const [key,g] of growth) {
  const group=animalArt[key]?'野生動物抽樣':key.startsWith('form-')?'另一樹形抽樣':key.endsWith('-winter')?'林地換季':'林地抽樣';
  add(group,key,animalArt[key]??roadFile(key),[g.w,g.h],at(g),g.note);
}

// 原圖每格 256×128，向陽林緣去掉上方八列。烘焙成樹腳時留兩像素空隙。
for (const [key,{pos,span,row,col}] of rowsOfBeds) {
  const k=span/208;
  add('林床抽樣',key,roadFile('ground-litter'),[204*k,100*k],pos,
    '裁切起點 '+col*256+','+(row*128+(row===1?8:0))+'，烘焙有效區 204×100',[256,row===1?120:128]);
}
for (const key of ['ground-grass','ground-dirt','ground-snow','ground-humus']) {
  const file=roadFile(key);
  add('地面平鋪',key,file,size(file),city,'一個圖樣週期，投影前。一般地磚密度 '+groundDensity(2)+'，低記憶體 '+groundDensity(2,2));
}
const out=import.meta.dir+'/wild.tsv', table=rows.join('\n')+'\n';
if (process.argv.includes('--check')) {
  if (readFileSync(out,'utf8')!==table) throw Error('大地圖尺寸有變動，請重跑巡檢');
} else writeFileSync(out,table);
console.log('大地圖共 '+(rows.length-1)+' 筆，抽查 '+tiles.size+' 塊地磚、'+growth.size+' 種樹石與動物。');
