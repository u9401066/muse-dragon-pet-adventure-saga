import { SCALE, sample, type Realm } from '../../engine/realm.ts';
import { annualRain, habitatElevation } from '../../engine/landform/ecology.ts';
import { inCreek } from '../../engine/landform/streams.ts';
import { plotsAt, terraces } from '../../../assets/maps/route-land/fields.ts';
import { PER_METER } from '../../../assets/map/scale.ts';
import type { Art, Growth } from './land.ts';

export const yardArt = ['grain','prop-cart','logs','roots','prop-fishrack','rope'];
type Work = 'rice'|'tea'|'roots'|'grain'|'fish'|'pasture'|'wood';
type Yard = ReturnType<typeof plotsAt>[number] & { town:string; work:Work; side:number };
type Paint = CanvasRenderingContext2D;
const { abs, hypot, round, sin } = Math;

// 以城門為原點，在實際路肩外量出田界，留給岔口、橋頭、見聞牌和城前廣場。
// 晒場與作坊依聚落指定，其餘農地依高程與年雨量挑選。海上航點不造田。
const sites:Record<string, readonly [east:number,south:number,work?:Work][]> = {
  長明城:[[4,9],[-9,3,'grain'],[-11,-5,'roots'],[17,-1,'wood'],[-4,18]],
  石磨鎮:[[-8,-5,'grain'],[1,-9],[-5,18,'grain'],[-7,-18,'roots'],[11,16]],
  三燈港:[[4,8,'fish'],[-5,10,'wood'],[-3,17,'fish'],[3,-8],[-9,-1,'roots']],
  學徒庭:[[-2,-9],[-9,-2,'roots']], 玻璃匠村:[[-3,9,'wood'],[6,-9]],
  燭匠街:[[2,-10],[9,-4,'wood']], 北倉鎮:[[-1,-9,'grain'],[-9,-3,'wood']],
  七井礦場:[[1,-9,'wood'],[-2,10]], 無聲穀窖:[[2,-9,'grain']],
  岔路旅店:[[-18,1,'roots'],[15,-8]], 羊皮紙坊:[[-8,6,'wood'],[9,12]],
  封印書庫:[[-4,9]], 書塔:[[4,-9]], 風鈴哨塔:[[9,-11],[-15,5]],
  雲上牧場:[[-6,9],[-9,0,'wood'],[8,-5]], 雷痕崖:[[-1,-10]],
  東境哨站:[[9,-1],[-14,-11,'grain']], 舊渡口:[[-1,15],[-9,-6,'wood']],
  東橋遺址:[[1,-17],[10,10]], 路塔:[[-1,-10,'grain']],
};

function crop(r:Realm,u:number,v:number):Work {
  const z = habitatElevation(u,v), rain = annualRain(u,v);
  if (z >= 1600) return 'pasture';
  if (rain < 1100) return 'roots';
  if (z > 520 || r.isWoods(u,v)) return 'tea';
  return 'rice';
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
      kind:work==='tea'?'tea':work==='rice'?'rice':'coast', side:road.at[0] < u ? -1 : 1});
  }
  cache.set(r,all);
  return all;
}

export function hinterland(r:Realm,x:number,y:number,span:number):Yard[] {
  return plan(r).filter(p=>abs(p.x-x-span/2)<=span/2+p.rx+32 && abs(p.y-y-span/2)<=span/2+p.ry+48);
}

// 圖幅高度（公尺）、腳點（像素），取和鎮上人物相同的尺。正的橫移指靠路的一側。
const props:Record<Work,readonly [key:string,meters:number,x:number,y:number][]> = {
  grain:[['prop-cart',1.65,82,12],['grain',1.16,-90,26],['grain',.96,-60,40],['grain',1.13,-50,7]],
  rice:[['prop-cart',1.6,92,39],['grain',1.05,44,58]],
  tea:[['tea',.94,61,23],['tea',.92,98,53],['logs',.68,100,-12]],
  roots:[['roots',.65,85,33],['roots',.5,61,44],['roots',.57,64,18]],
  pasture:[['prop-sheep-gray',1,53,19],['prop-sheep-gray',.89,-36,-4],['prop-sheep-gray',.76,-66,31]],
  fish:[['prop-fishrack',1.47,-64,-8],['prop-fishrack',1.64,2,-20],['rope',.93,75,19],['rope',.78,97,37]],
  wood:[['logs',.93,-68,0],['logs',1.05,-10,-21],['logs',.8,-30,24],['prop-cart',1.6,67,34]],
};

export function yardArtNear(r:Realm,x:number,y:number):string[] {
  const needed = new Set<string>();
  for (const p of plan(r)) if (hypot(p.x/SCALE-x,p.y/SCALE-y)<50)
    for (const [key] of props[p.work]) if (yardArt.includes(key)) needed.add(key);
  return [...needed];
}

export function workYards(yards:Yard[],art:Art):Growth[] {
  const out:Growth[] = [];
  for (const p of yards) for (const [key,meters,a,b] of props[p.work]) {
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

function drying(g:Paint,fish:boolean,seed:number) {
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

export function drawHinterland(g:Paint,layer:HTMLCanvasElement,yards:Yard[],art:Art) {
  for (const p of yards) {
    const {x,y,side,work,seed} = p;
    g.save();
    g.translate(x,y);g.scale(side,1);
    if (work==='tea'||work==='rice') {
      terraces(g,layer,[{...p,x:-19,y:0,rx:107,ry:64}],art);
    } else {
      const soil=work==='pasture'?'#93954d':work==='roots'?'#765234':work==='fish'?'#d1b479':'#b3884a';
      patch(g,0,0,134,78,soil);
      for (let n=0;n<12;n++) {
        const a=sample(seed,n,3)*176-88, b=sample(seed,n,4)*90-45;
        patch(g,a,b,32,20,n%3?soil:'#695636');
      }
      if (work==='fish'||work==='grain') drying(g,work==='fish',seed);
      if (work==='roots') {
        // 番薯種在排水好的高畦。畦溝、土沿與葉片各自順著緩坡起伏。
        for (let row=0;row<5;row++) {
          const path = new Path2D();
          for (let a=-98;a<=48;a+=4) {
            const b=19*row-42+5*sin(seed+a/42+row*.2);
            path.lineTo(a,b);
          }
          g.lineCap='round';
          for(const [dy,width,color] of [[6,14,'#3922138f'],[2,12,'#a77849'],[0,7,'#d29b65']] as const){
            g.save();g.translate(0,dy);g.lineWidth=width;g.strokeStyle=color;g.stroke(path);g.restore();
          }
          const leaf=art.tea;
          if (leaf?.naturalWidth) for(let k=0;k<10;k++){
            const a=-95+15*k+sample(seed,k,row)*6,b=19*row-42+5*sin(seed+a/42+row*.2);
            const w=14+sample(seed,k,row+5)*10;
            g.drawImage(leaf,a-w/2,b-w*.48,w,w*.68);
          }
        }
      }
    }
    // 田邊擋土的小石與雜草。貼圖缺張時仍保留地面及可走範圍。
    for (let k=0;k<21;k++) {
      const a=-108+sample(seed,k,32)*216;
      const b=(k%2?1:-1)*(49+8*sin(seed+a/46)+sample(seed,k,33)*6);
      const img = art[k%3 ? k%2?'rock-a':'rock-b' : 'reed'];
      const w = 7+sample(seed,k,34)*13;
      if (img?.naturalWidth) g.drawImage(img,a-w/2,b-w*.6,w,w*img.height/img.width);
    }
    g.restore();
  }
}
