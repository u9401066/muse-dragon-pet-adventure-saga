/**
 * bun scripts/tree-scale.ts                地區逐格、野外固定網格抽樣
 * bun scripts/tree-scale.ts --all          野外改成逐磚盤點
 * 可加 --winter 看冬季及各地積雪。只讀配置和圖幅，不產生檔案。
 */
import { inspect, size } from '../assets/ref/resolution083/wild/survey.ts';
import { sun } from '../assets/map/daylight/sun.ts';
import { alternative, crowns, fitForm, formsFor, species } from '../assets/maps/grounding/community.ts';
import { townSpecies } from '../assets/map/horizon/grove.ts';
import { BED, outcrop, SIDE, SOUTH } from '../assets/map/horizon/terrain.ts';
import { hillsOf, passes, passStamps, ridgeStamps } from '../assets/map/horizon/foothills.ts';
import { vistas } from '../assets/map/horizon/vistas.ts';
import { fringe } from '../assets/map/verge/fringe.ts';
import { scaledTree } from '../assets/map/millstone/contact.ts';
import { scenerySheets, townKey } from '../assets/map/millstone/scenery.ts';
import { cleared } from '../assets/map/streets/index.ts';
import { files } from '../src/content/maps/index.ts';
import { zoneSchema } from '../src/content/schema.ts';
import { TILE as CELL } from '../src/engine/map.ts';
import { SCALE } from '../src/engine/realm.ts';
import { TILE } from '../src/ui/world/land.ts';
import { banyanAt } from '../src/ui/world/banyan.ts';
import { fieldBanyan, fieldForm } from '../src/ui/world/country.ts';
import { tallOf } from '../src/ui/world/survey.ts';
import { winterCrown } from '../src/ui/world/vegetation.ts';

const all = process.argv.includes('--all'), winter = process.argv.includes('--winter');
type Summary = { before:number[]; after:number[]; enlarged:number; reduced:number; min:number; example:string };
const groups = { 野外:new Map<string,Summary>(), 街上:new Map<string,Summary>(), 城外:new Map<string,Summary>() };
function record(scene:keyof typeof groups, kind:string, before:number, after:number, at:string) {
  if (!(before > 0 && Number.isFinite(before) && after > 0 && Number.isFinite(after)))
    throw Error(`${scene} ${kind} ${at} 高度異常 ${before} → ${after}`);
  const group = groups[scene], key = crowns[kind]?.name ?? kind;
  let g = group.get(key);
  if (!g) group.set(key, g = { before:[], after:[], enlarged:0, reduced:0, min:Infinity, example:'' });
  if (after < before - 1e-6) g.reduced++;
  if (after > before + 1e-6) g.enlarged++;
  if (after/before < g.min) {
    g.min = after/before;
    g.example = at+' ('+before.toFixed(1)+' → '+after.toFixed(1)+')';
  }
  g.before.push(before);
  g.after.push(after);
}

sun.term = winter ? 'winter' : 'first';
const { world, plan, fixtures } = inspect();
const ref = fixtures.find(f => f.key === 'south-camphor')!;
const point = (x:number, y:number) => (x/SCALE).toFixed(2) + ',' + (y/SCALE).toFixed(2);
console.log(`長明城東老樟樹 ${point(ref.x,ref.y)}，圖高 ${size(ref.url)[1]}，顯示高 ${tallOf(ref)} 地圖像素。`);

// 退霧完成、樹形圖到齊後，按正式勘地配置和地標淨空逐株換算。只量每棵樹所在的地磚一次。
const [width,height] = world.k.size, cols = Math.ceil(width*SCALE/TILE), rows = Math.ceil(height*SCALE/TILE);
const step = all ? 1 : 6;
let tiles = 0;
for (let j=0; j<rows; j+=step) for (let i=0; i<cols; i+=step) {
  const layout = plan.sow(i+'/'+j, fixtures);
  tiles++;
  for (const [g, {slot}] of formsFor(layout, sun.term, TILE)) {
    if (g.x < 0 || g.y < 0 || g.x >= width*SCALE || g.y >= height*SCALE) continue;
    const kind = species(g.key), at = point(g.x,g.y);
    if (kind === 'banyan') {
      // 額外空間為零時，合成榕樹保持原本的勘地尺寸。
      record('野外', kind, banyanAt(g,0).h, fieldBanyan(g,fixtures,world).h, at);
    } else {
      const snow = winterCrown(g.key,g.x,g.y);
      const form = alternative(g.key,sun.term,snow,slot) ?? snow ?? g.key;
      const before = fitForm(g,plan.art[form]!,form);
      record('野外', kind, before.h, fieldForm(g,plan.art,form,fixtures,undefined,world).h, at);
    }
  }
}

// 與城鎮普查共用配置器。跳過空筆畫，只量一次貼圖，不重複計入分塊、投影和換季過場。
const noop = () => {};
const ink = { beginPath:noop, ellipse:noop, fill:noop, fillRect:noop, moveTo:noop, quadraticCurveTo:noop,
  stroke:noop, createLinearGradient:()=>({addColorStop:noop}) } as unknown as CanvasRenderingContext2D;
const images = new Map<string,{width:number; height:number}>();
let distant = 0;
const countDistant = (id:string) => { if (townSpecies(id)) distant++; };
for (const raw of files) {
  const zone = zoneSchema.parse(raw);
  if (winter) zone.ground = 'snow';
  const map = cleared(zone);
  function measure(layer:'street'|'outskirts', plant:Parameters<typeof scaledTree>[1], c:number, r:number) {
    const id = plant.id, kind = townSpecies(id);
    if (!kind) return;
    const key = townKey('town-'+id, zone.ground === 'snow');
    let image = images.get(key);
    if (!image) {
      const [width,height] = size(scenerySheets[key]!.url);
      images.set(key, image = {width,height});
    }
    const after = scaledTree(layer === 'street' ? map : zone, plant, image, layer);
    const ratio = image.height / image.width;
    record(layer === 'street' ? '街上' : '城外', id === 'pine' ? '矮松' : kind,
      plant.width*ratio, after.width*ratio, zone.id+' '+c+','+r);
  }
  for (const [r,row] of map.rows.entries()) for (const [c,t] of [...row].entries()) {
    if (t !== 'T' && t !== '#') continue;
    const plant = outcrop(map,c,r);
    if (!plant) throw Error('未配置街景 '+zone.id+' '+[c,r]);
    measure('street',plant,c,r);
  }
  fringe(ink,zone,BED,SOUTH,noop,(id,x,y,width,foot,flip,c,r)=>{
    if (foot === .96 && c !== undefined && r !== undefined) measure('outskirts',{id,x,y,width,flip},c,r);
  },SIDE);
  if (vistas[zone.id]) {
    const hills = hillsOf(zone);
    if (hills) ridgeStamps(zone,hills,countDistant,noop);
    for (const centre of passes(zone)) passStamps(zone,centre,zone.rows[0]!.length*CELL,countDistant,noop);
  }
}

function median(values:number[]) {
  values.sort((a,b)=>a-b);
  const i = values.length/2;
  return ((values[Math.floor(i)]! + values[Math.ceil(i)-1]!)/2).toFixed(1);
}
console.log(`野外${winter?'冬季':'秋季'}${all?'逐磚':'抽樣'} ${tiles}/${cols*rows} 磚，城鎮${winter?'全雪':'原地面'} ${files.length} 區。遠山及北口 ${distant} 株另計。`);
console.log('場景\t樹種\t株數\t放大\t縮小\t顯示高中位數（前→後）\t最低比例\t該株座標或城鎮格（前→後）');
for (const [scene,group] of Object.entries(groups)) {
  let total = 0, enlarged = 0, reduced = 0;
  for (const [kind,g] of group) {
    console.log([scene,kind,g.before.length,g.enlarged,g.reduced,median(g.before)+' → '+median(g.after),
      (100*g.min).toFixed(2)+'%',g.example].join('\t'));
    total += g.before.length;
    enlarged += g.enlarged;
    reduced += g.reduced;
  }
  console.log([scene,'合計',total,enlarged,reduced].join('\t'));
}
console.log('按同株同季正式樹形估算顯示高，榕樹採合成圖。含透明邊，未套鏡頭縮放。');
console.log('未計載入備圖、地標與劇情立牌。樹齡與視覺效果仍須看實景。');
