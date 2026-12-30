/** bun assets/ref/resolution083/wild/montane.ts
 * 自正式道路和山坡每隔至多 25 公尺取樣。量的是布景用的疏密係數，與個別畫面上
 * 實際的樹木數量不同。水面一定留空，過橋時不把水面和乾岸當成同一塊生長地。
 */
import { type Pt } from '../../../../src/engine/realm.ts';
import { realm } from '../../../../src/ui/realm.ts';
import { groundCover, vegetation, vegetationAt } from '../../../../src/ui/world/vegetation.ts';

const world = realm();
const waterside = new Set([vegetation.shore, vegetation.stream, vegetation.ravine, vegetation.marsh,
  vegetation.dune, vegetation.silt, vegetation.mudflat, vegetation.badland]);
function group() {
  return { samples:0, changes:0, oldTrees:0, oldLow:0, trees:0, low:0, ground:0, at:'' };
}
const dry = group(), wet = group(), mountain = group();
let water = 0;
function point(x:number,y:number) {
  const mix = vegetationAt(world,x,y,.5);
  if (mix === vegetation.sea) { water++; return; }
  const zone = vegetationAt(world,x,y);
  return { near: waterside.has(zone), zone, mix, tone:groundCover(world,x,y,'summer') };
}

function measure(line: readonly Pt[], name:string, high=false) {
  let prev: ReturnType<typeof point>;
  for (let i=1; i<line.length; i++) {
    const [a,b] = line[i-1]!, [c,d] = line[i]!;
    const count = Math.ceil(Math.hypot(c-a,d-b)*10);
    for (let j=0; j<count; j++) {
      const x=a+(c-a)*j/count, y=b+(d-b)*j/count;
      const p=point(x,y);
      if (p) {
        const group = high ? mountain : p.near || prev?.near ? wet : dry;
        group.samples++;
        if (prev) {
          if (prev.zone !== p.zone) group.changes++;
          group.oldTrees = Math.max(group.oldTrees,Math.abs(prev.zone.dense-p.zone.dense));
          group.oldLow = Math.max(group.oldLow,Math.abs(prev.zone.lush-p.zone.lush));
          const trees = Math.abs(prev.mix.dense-p.mix.dense), low = Math.abs(prev.mix.lush-p.mix.lush);
          if (Math.max(trees,low)>Math.max(group.trees,group.low)) {
            group.at = name+' ('+x.toFixed(3)+', '+y.toFixed(3)+')';
          }
          group.trees = Math.max(group.trees,trees);
          group.low = Math.max(group.low,low);
          for (let k=0;k<p.tone.length;k++) group.ground = Math.max(group.ground,Math.abs(p.tone[k]!-prev.tone[k]!));
        }
      }
      prev=p;
    }
  }
}

world.roads.lines.forEach((line,i)=>measure(line,'大道 '+(i+1)));
world.trails.lines.forEach((line,i)=>measure(line,'小徑 '+(i+1)));
measure([[450,330],[530,330]],'銀脊山腰',true);
measure([[498,350],[516,350]],'銀脊高寒岩坡',true);
measure([[742,421.28],[832,421.28]],'東北林線',true);
console.log('大道',world.roads.lines.length,'小徑',world.trails.lines.length,'額外山坡剖面 3 條，另略過水面',water,'點');
for (const [name,g] of [['陸地',dry],['臨水與沉積帶',wet],['山坡剖面',mountain]] as const) {
  console.log(name,g.samples,'點，跨棲地',g.changes,'次，相鄰最大差值',
    '樹冠',g.oldTrees.toFixed(4),'→',g.trees.toFixed(4),'低草',g.oldLow.toFixed(4),'→',g.low.toFixed(4),
    '夏季地色',g.ground.toFixed(4),'樹草變化最大處',g.at);
  if(!g.samples || !(Math.max(g.trees,g.low)<.08))throw Error(name+'植被過渡異常 '+g.at);
}
