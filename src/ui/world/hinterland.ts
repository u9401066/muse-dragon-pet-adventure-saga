import { stampDetail } from '../../../assets/maps/grounding/scatter.ts';
import { SCALE, sample, type Realm } from '../../engine/realm.ts';
import { annualRain, habitatElevation } from '../../engine/landform/ecology.ts';
import { inCreek } from '../../engine/landform/streams.ts';
import { plotsAt, terraces } from '../../../assets/maps/route-land/fields.ts';
import { PER_METER } from '../../../assets/map/scale.ts';
import type { Term } from '../../../assets/map/daylight/calendar.ts';
import { paddies, paddyOnTile } from './field-corner.ts';
import { rootsBed, meadow } from './crops.ts';
import type { Art, Growth } from './land.ts';

export const yardArt = ['grain','wheat-terrace','prop-dorn-cart','prop-cart','logs','roots','prop-fishrack','rope'];
type Work = 'wheat'|'radish'|'mine'|'empty'|'tea'|'roots'|'grain'|'fish'|'pasture'|'wood';
type Yard = ReturnType<typeof plotsAt>[number] & { town:string; work:Work; side:number };
type Paint = CanvasRenderingContext2D;
const { abs, hypot, round, sin } = Math;

// 以城門為原點，在實際路肩外量出田界，留給岔口、橋頭、見聞牌和城前廣場。
// 晒場與作坊依聚落指定，其餘農地依高程與年雨量挑選。海上航點不造田。
const sites:Record<string, readonly [east:number,south:number,work?:Work][]> = {
  長明城:[[4,9],[-9,3,'grain'],[-10.5,-5,'roots'],[19,-5,'wood'],[-4,21]],
  石磨鎮:[[-8,-5,'grain'],[1,-9],[-10.5,20,'grain'],[-8,-19,'roots'],[11.5,16.5]],
  // 北邊那塊離屋頂遠一點，港名才不會寫在菜葉上
  三燈港:[[4,7,'fish'],[-5,10,'wood'],[-3,17.5,'fish'],[3.5,-9.5],[-9,-1,'roots']],
  學徒庭:[[0,-9.5],[-9,-2,'roots']], 玻璃匠村:[[-3,9,'wood'],[6,-9]],
  燭匠街:[[2,-10],[8.5,-3.5,'wood']], 北倉鎮:[[-1,-9,'grain'],[-9,-3,'mine']],
  七井礦場:[[3,-11.5,'wood'],[-2,10]], 無聲穀窖:[[2,-9,'empty']],
  岔路旅店:[[-16,3,'roots'],[15,-8]], 羊皮紙坊:[[-8,6,'wood'],[9,12.5]],
  封印書庫:[[-4,9]], 書塔:[[4,-9]], 風鈴哨塔:[[10,-12.5,'pasture'],[-13.5,3.5,'pasture']],
  雲上牧場:[[-6,9],[-9,0,'wood'],[8,-6]], 雷痕崖:[[-2,-9]],
  東境哨站:[[9,-1,'radish'],[-14,-12,'grain']], 舊渡口:[[0,19,'roots'],[-9,-6,'wood']],
  東橋遺址:[[1,-20],[10,9.5]], 路塔:[[-1,-10,'grain']],
};

function crop(r:Realm,u:number,v:number):Work {
  const z = habitatElevation(u,v), rain = annualRain(u,v);
  if (z >= 1600) return 'pasture';
  if (rain < 1100) return 'roots';
  if (z > 520 || r.isWoods(u,v)) return 'tea';
  return 'wheat';
}

const cache = new WeakMap<Realm,Yard[]>();
function plan(r:Realm) {
  const saved = cache.get(r);
  if (saved) return saved;
  const all:Yard[] = [];
  for (const {name,at} of r.stops) for (const [dx,dy,trade] of sites[name] ?? []) {
    const u = at[0]+dx, v = at[1]+dy;
    // 整塊地連同邊緣石頭仍要在乾岸。沿田界取樣，斜路過彎時不削掉路肩。
    if (!r.dryLand(u,v,3.5) || inCreek(u,v,3.5) || r.massif(u,v) > .2) continue;
    const road = r.roads.near(u,v,5.2);
    if (!road || [-2.8,-1.4,0,1.4,2.8].some(a=>[-1.72,0,1.72].some(b=>r.verge(u+a,v+b,1)<.5))) continue;
    const work = trade ?? crop(r,u,v);
    const seed = round(u*4096+v);
    // 曬架與車在靠路的一側，田隴退到後面。田界也供原有散景的 cultivated 判定。
    all.push({town:name,work,x:u*SCALE,y:v*SCALE,rx:134,ry:82,seed,
      kind:work==='tea'?'tea':work==='wheat'?'wheat':'coast', side:road.at[0] < u ? -1 : 1});
  }
  cache.set(r,all);
  return all;
}

export function hinterland(r:Realm,x:number,y:number,span:number):Yard[] {
  return plan(r).filter(p=>abs(p.x-x-span/2)<=span/2+p.rx+32 && abs(p.y-y-span/2)<=span/2+p.ry+48);
}

export const farmNames = { wheat:'麥田', radish:'蘿蔔田', rice:'稻田', tea:'茶園', roots:'番薯田', pasture:'牧草地' } as const;
export type Crop = keyof typeof farmNames;
const grows = (kind: string): kind is Crop => Object.hasOwn(farmNames,kind);

// 世界曆用四段主線呈現農事。這是王國的示範田，並非全臺各地都在同一季播種收成。
export const calendar:Record<Crop,Record<Term,[string,string]>> = {
  wheat: {
    second:['麥苗冒出來了','一排一排的麥苗冒出來了，又短又綠。沿著一行望過去，中間還看得到土。'],
    summer:['抽出麥穗','麥稈頂端抽出麥穗，慢慢變黃了。仔細看，穗上有一根一根細細的毛，那叫麥芒。'],
    first:['收麥子','割下來的麥子，一捆一捆站在田裡。地上留著短短的麥稈，摸起來有點扎手。'],
    winter:['翻土','麥子收完了，田裡空空的。犁把底下的土翻上來，把短短的麥稈埋進去，等著下一次播種。'],
  },
  radish: {
    second:['出苗','一排小苗擠在一起。農人拔掉幾棵，讓剩下的有地方長大。'],
    summer:['長葉','葉子越長越大，沿著葉子往下找，哪幾片葉子是從同一棵蘿蔔長出來的？'],
    first:['拔蘿蔔','土裡露出一截白白的蘿蔔。怎麼知道有多長？要拔起來才知道。'],
    winter:['整地','這塊田剛鋤過，土又細又鬆。摸摸看，還有沒有硬土塊？'],
  },
  rice: {
    second:['插秧','一叢叢秧苗之間映著天光。田埂能留住淺水，讓剛插下去的秧苗生根。'],
    summer:['長出新莖','一棵稻子從底下冒出好幾枝新莖，越長越密。水面快要看不見了。'],
    first:['稻穗成熟','穀粒長得飽滿，稻穗被壓彎了。找一找，哪一枝垂得最低？'],
    winter:['收割後','田裡剩下一截截短稻稈。看看田埂旁的水圳，猜猜春天的水會從哪裡進田？'],
  },
  tea: {
    second:['春芽','枝頭冒出較淺色的嫩芽。茶農說的「一心二葉」，就是頂芽和下面的兩片嫩葉。'],
    summer:['枝葉茂密','一排排樹冠連了起來。茶樹是多年生植物，採走嫩葉，枝上還能長出新芽。'],
    first:['茶花開','深綠的葉間有白花和黃色花蕊。泡茶用的是茶樹的芽和葉。'],
    winter:['修枝','修過的樹冠變矮了，茶樹仍留著綠葉。成排的矮茶樹也方便人伸手採茶。'],
  },
  roots: {
    second:['插藤','把一段番薯藤斜插進土堆。藤上的節能長出新根，土堆旁的溝能排走多餘的水。'],
    summer:['藤蔓伸展','番薯藤沿著土堆往外爬，心形的葉子蓋住泥土。泥土底下，有些根正在變粗。'],
    first:['挖番薯','翻開土，露出紅皮的番薯。番薯是變胖的根，馬鈴薯是變胖的莖，兩種不一樣。'],
    winter:['整地','收成後重新把土堆高。溝裡落了一層乾草，底下的泥土還有點溼。'],
  },
  pasture: {
    second:['新草','枯草間露出短短的新芽。山上比平地冷，春草長得也慢。'],
    summer:['青翠草坡','雨水充足，草葉密密地長。羊啃掉葉尖，靠近地面的部分還能長出新葉。'],
    first:['草籽成熟','草穗變成金褐色。牧人會留些乾草，好在冬天餵羊。'],
    winter:['枯草期','高處天冷，草長得慢。找找草根附近，還留著多少綠色？'],
  },
};

/** 只在換季時查已鋪過的地磚。像素範圍與繪圖相同，連跨磚的田埂也要更新。 */
export function seasonalTile(r:Realm,X:number,Y:number,span:number) {
  return paddyOnTile(X,Y,span) || hinterland(r,X,Y,span).some(p=>grows(p.work)||p.work==='grain')
    || plotsAt(r,X,Y,span).some(p=>grows(p.kind));
}

// 手札用固定的聚落、小站或大道段落代號。田界會隨道路移動，舊紀錄仍照原地名和作物讀。
export const farmPlaces:Record<string,string>={
  'castle-north':'長明城北邊大路旁','castle-south':'長明城南邊大路旁',
  'hundred-ponds':'百塘田','thousand-steps':'千階田',
  everlight:'長明城',practice:'學徒庭','glass-lake':'玻璃匠村','lantern-street':'燭匠街',millstone:'石磨鎮',
  'seven-wells':'七井礦場','crossroads-inn':'岔路旅店','parchment-mill':'羊皮紙坊','sealed-library':'封印書庫',
  'book-tower':'書塔','chime-watch':'風鈴哨塔','cloud-pasture':'雲上牧場','thunder-cliff':'雷痕崖',
  'east-post':'東境哨站','old-ferry':'舊渡口','east-bridge':'東橋遺址','three-lamps-harbor':'三燈港',
};
const placeOfTown=new Map(Object.entries(farmPlaces).map(([key,name])=>[name,key]));
export function farmReading(place:string,crop:Crop,term:Term) {
  const [stage,detail]=calendar[crop][term];
  const note=crop==='roots' && term==='winter' && place==='seven-wells'
    ? '這一帶雨量較少。農人把乾草鋪在土堆上，讓水分蒸發得慢一點。' : detail;
  return { id:'field-farm-'+place+'-'+crop+'-'+term, name:farmNames[crop],stage,note };
}
type Farm = { place:string; crop:Crop; x:number; y:number; rx:number; ry:number };
const farms = new WeakMap<Realm,Farm[]>();
export function cultivatedSites(r:Realm): readonly Readonly<Farm>[] {
  const old=farms.get(r);
  if(old)return old;
  const list:Farm[]=paddies.map(p=>({...p,crop:'rice'}));
  for (const p of plan(r)) if(grows(p.work)) list.push({...p,crop:p.work,place:placeOfTown.get(p.town)!});
  for (const p of plotsAt(r,0,0,Math.max(...r.k.size)*SCALE)) if(grows(p.kind)) list.push({...p,crop:p.kind,place:p.place!});
  farms.set(r,list);
  return list;
}

/** 王國座標。站在田埂外約四分之三格內就能觀察，漁網、晒場和岩棚不算農田。 */
export function farmAt(r:Realm,x:number,y:number,term:Term='first') {
  let best:Farm|undefined, distance=Infinity;
  for (const p of cultivatedSites(r)) {
    const dx=x*SCALE-p.x, dy=y*SCALE-p.y;
    if (abs(dx)>p.rx+.75*SCALE || abs(dy)>p.ry+.75*SCALE ||
      (dx/(p.rx+.75*SCALE))**2 + (dy/(p.ry+.75*SCALE))**2 > 1) continue;
    const d=dx*dx+dy*dy;
    if (d<distance) { best=p; distance=d; }
  }
  if (!best) return;
  const {crop}=best, at:[number,number]=[best.x/SCALE,best.y/SCALE];
  return { ...farmReading(best.place,crop,term), at };
}

// 圖幅高度（公尺）、腳點（像素），取和鎮上人物相同的尺。正的橫移指靠路的一側。
const props:Record<Work,readonly [key:string,meters:number,x:number,y:number][]> = {
  grain:[['prop-cart',1.65,82,12],['grain',1.16,-90,26],['grain',.96,-60,40],['grain',1.13,-50,7]],
  wheat:[['prop-cart',1.6,92,39],['grain',1.05,44,58]],
  mine:[['prop-dorn-cart',1.6,74,20],['rock-a',1.1,-65,5],['rock-b',.81,-40,32]],
  empty:[['prop-dorn-cart',1.6,42,21],['snow-rock',.72,-34,21]],
  radish:[],
  tea:[['tea',.94,61,23],['tea',.92,98,53],['logs',.68,100,-12]],
  roots:[['roots',.65,85,33],['roots',.5,61,44],['roots',.57,64,18]],
  pasture:[['prop-sheep-gray',1,53,19],['prop-sheep-gray',.89,-36,-4],['prop-sheep-gray',.76,-66,31]],
  fish:[['prop-fishrack',1.47,-64,-8],['prop-fishrack',1.64,2,-20],['rope',.93,75,19],['rope',.78,97,37]],
  wood:[['logs',.93,-68,0],['logs',1.05,-10,-21],['logs',.8,-30,24],['prop-cart',1.6,67,34]],
};

export function yardArtNear(r:Realm,x:number,y:number):string[] {
  const needed = new Set<string>();
  if (plotsAt(r,(x-50)*SCALE,(y-50)*SCALE,100*SCALE).some(p=>p.kind==='wheat')) {
    needed.add('grain');
    needed.add('wheat-terrace');
  }
  for (const p of plan(r)) if (hypot(p.x/SCALE-x,p.y/SCALE-y)<50)
    for (const [key] of props[p.work]) if (yardArt.includes(key)) needed.add(key);
  return [...needed];
}

export function workYards(yards:Yard[],art:Art):Growth[] {
  const out:Growth[] = [];
  for (const p of yards) for (const [key,meters,a,b] of props[p.work]) {
    // 收穫物跟著地面換季，不重排樹叢、牲畜和車輛。
    if (p.work==='roots' || key==='grain') continue;
    const img = art[key];
    if (!img?.naturalWidth) continue;
    const h = meters * PER_METER;
    out.push({key,w:h*img.width/img.height,h,x:p.x+a*p.side,y:p.y+b,
      flip:key==='prop-cart' ? p.side>0 : sample(a,b,p.seed)<.5});
  }
  return out;
}

// 前景的樹根可能在另一塊地磚。只讓出遮到工作區的樹冠，後排防風林照常保留。
export function clearsYard(yards:Yard[],tree:Growth) {
  return tree.h < 56 || !yards.some(p=>tree.y>p.y && tree.y-tree.h<p.y+60 && abs(tree.x-p.x)<tree.w*.45+106);
}

// 紋路依田的位置取樣，跨磚與折返時，漁網、穀粒和田畦都能接回原位。
function patch(g:Paint,x:number,y:number,w:number,h:number,color:string) {
  g.save();
  g.translate(x,y); g.scale(w,h);
  const wash = g.createRadialGradient(0,0,.28,0,0,1);
  wash.addColorStop(0,color+'ab'); wash.addColorStop(.64,color+'72'); wash.addColorStop(1,color+'00');
  g.fillStyle=wash; g.fillRect(-1,-1,2,2);
  g.restore();
}

function drying(g:Paint,fish:boolean,seed:number,term:Term) {
  if (!fish && term!=='first') {
    // 收起竹蓆，留出一整片空場。
    g.save();
    g.translate(-62,-23);g.rotate(-.13);
    for(let i=0;i<4;i++) {
      g.translate(i%2?4:-3,-4);
      g.fillStyle='#614125';g.fillRect(-23,-4,46,12);
      g.fillStyle='#bb8e52';g.fillRect(-23,-6,46,11);
      g.fillStyle='#e0ba78';
      for(let x=-22;x<23;x+=3)g.fillRect(x,-6,1,10);
    }
    g.restore();return;
  }
  // 斜放的竹蓆與收攏了一角的補網。繩結和穀粒留在地面，魚架、麥捆另外立起來。
  g.save();
  g.translate(fish ? -15 : 4,fish ? 19 : 5);
  g.transform(1,sample(seed,2,4)*.18-.09,-.3,.66,0,0);
  const bed = new Path2D();
  bed.moveTo(-55,-45); bed.quadraticCurveTo(-4,-38,54,-46);
  bed.lineTo(59,40); bed.quadraticCurveTo(14,fish?19:44,-54,44); bed.closePath();
  g.save();g.translate(2,4);g.fillStyle='#35221052';g.fill(bed);g.restore();
  g.fillStyle=fish?'#2c474648':'#b17b39c4';g.fill(bed);
  g.lineWidth=2.5;g.strokeStyle=fish?'#73583d':'#76502f';g.stroke(bed);
  g.clip(bed);
  for (let i=-90;i<=90;i+=fish?7:3) {
    g.beginPath();
    if (fish) {
      g.moveTo(i-35,-46);g.lineTo(i+35,46);
      g.moveTo(i+35,-46);g.lineTo(i-35,46);
    } else {
      g.moveTo(i,-46);g.lineTo(i,46);
    }
    g.lineWidth=.95;g.strokeStyle=i%2?'#463824ab':'#f8d98dae';g.stroke();
  }
  if (!fish) {
    patch(g,0,0,56,43,'#f9cc5e');
    for(let k=0;k<240;k++){
      const a=sample(seed,k,10)*96-48, b=sample(seed,k,11)*70-35;
      if((a/53)**2+(b/40)**2>1) continue;
      g.fillStyle=k%3?'#ffdc85df':'#7c482993';
      g.fillRect(a,b,1.2+sample(seed,k,12)*2.8,1.6);
    }
  }
  g.restore();
}

export function drawHinterland(g:Paint,layer:HTMLCanvasElement,yards:Yard[],art:Art,term:Term='first') {
  for (const p of yards) {
    const {x,y,side,work,seed} = p;
    g.save();
    g.translate(x,y);g.scale(side,1);
    if (work==='tea'||work==='wheat') {
      terraces(g,layer,[{...p,x:-19,y:0,rx:107,ry:64,upland:habitatElevation(x/SCALE,y/SCALE)>=550}],art,term);
    } else {
      const soil=work==='pasture'?{first:'#a8823c',winter:'#937555',second:'#799346',summer:'#537633'}[term]:work==='empty'?'#dddfe0':work==='roots'||work==='radish'?'#8e673a':work==='fish'?'#d1b479':'#b3884a';
      if (work!=='roots'&&work!=='radish') patch(g,0,0,134,78,soil);
      for (let n=0;n<12;n++) {
        const a=sample(seed,n,3)*176-88, b=sample(seed,n,4)*90-45;
        patch(g,a,b,22,11,soil);
      }
      if (work==='fish'||work==='grain') drying(g,work==='fish',seed,term);
      if (work==='roots'||work==='radish') rootsBed(g,seed,term,annualRain(x/SCALE,y/SCALE)<1100,work==='radish');
      if (work==='mine') {
        // 北倉的木炭由七井運來，簍口露出有稜角的炭塊。
        for (const [a,b] of [[0,-26],[19,-10]] as const) {
          patch(g,a,b,22,6,'#301d0b');
          g.fillStyle='#734419';g.fillRect(a-12,b-16,24,16);
          for(let j=0;j<4;j++) {
            g.fillStyle='#c18748';g.fillRect(a-12,b-j*4-2,24,2);
            g.fillStyle='#eac783';g.fillRect(a+j*6-10,b-15,1,15);
          }
          g.fillStyle='#2f221b';g.beginPath();g.ellipse(a,b-16,13,6,0,0,Math.PI*2);g.fill();
          for(let k=0;k<9;k++) {
            const u=a-9+sample(seed,k,b)*14,v=b-22+sample(seed,k,a)*6;
            g.fillStyle='#181618';g.fillRect(u,v,5,5);
            g.fillStyle='#5a5251';g.fillRect(u,v,3,1.5);
          }
        }
      }
      if (work==='pasture') meadow(g,seed,term);
    }
    if (term==='first' && (work==='roots'||work==='grain')) {
      for (const [key,meters,a,b] of props[work]) {
        const img=art[key];
        if (key==='prop-cart'||!img?.naturalWidth) continue;
        const h=meters*PER_METER, w=h*img.width/img.height;
        patch(g,a+2,b-2,w*.68,h*.26,'#301d0b');
        g.save();g.translate(a,b);stampDetail(g,img,key,x+side*a,y+b,w,h);g.restore();
      }
    }
    // 田邊擋土的小石與雜草。貼圖缺張時仍保留地面及可走範圍。
    for (let k=0;k<6+Math.floor(10*sample(seed,0,31));k++) {
      const a=-108+sample(seed,k,32)*216;
      const b=(sample(seed,k,39)>.5?1:-1)*(49+9*sin(seed+a/46)+sample(seed,k,33)*12);
      const img = art[k%3 ? k%2?'rock-a':'rock-b' : 'reed'];
      const w = 7+sample(seed,k,34)*13;
      if (img?.naturalWidth) g.drawImage(img,a-w/2,b-w*.6,w,w*img.height/img.width);
    }
    g.restore();
  }
}
