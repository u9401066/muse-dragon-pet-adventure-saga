import type { Resident } from './neighbours.ts';
import { guests, isGuest, visiting, stir } from './guests.ts';
import { edgeAnimal, foodAt, forage } from '../../../assets/map/road051/visitors.ts';
import { habitatMix } from '../../../assets/map/road051/mix.ts';
import { lyingOn, skyAt, whiteOn } from '../../../assets/map/daylight/weather.ts';
import type Phaser from 'phaser';
import { roadPages, roadTraces } from '../realm.ts';
import { Lines, sample, SCALE, type Realm } from '../../engine/realm.ts';
import { riverNear } from '../../engine/landform/channel.ts';
import { inCreek } from '../../engine/landform/streams.ts';
import { habitatElevation } from '../../engine/landform/ecology.ts';
import { vegetation, vegetationAt } from './vegetation.ts';
import { emit, hold, visibleWildlife } from './link.ts';
import type { Growth } from './land.ts';
import { smooth } from '../../../assets/maps/turns/window.ts';
import { sun } from '../../../assets/map/daylight/sun.ts';
import leopardCat from '../../../assets/map/millstone/leopard-cat.webp';
import nightHeron from '../../../assets/map/millstone/night-heron.webp';
import muntjac from '../../../assets/map/fauna083/muntjac.webp';
import mikado from '../../../assets/map/fauna083/mikado.webp';
import magpie from '../../../assets/map/fauna083/magpie.webp';
import egret from '../../../assets/map/fauna083/egret.webp';
import dipper from '../../../assets/map/fauna083/dipper.webp';
import kingfisher from '../../../assets/map/fauna083/kingfisher.webp';

export const animalArt: Record<string,string> = {
  ...Object.fromEntries(Object.entries(guests).map(([key,g])=>[key,g.art])),
  muntjac,mikado,magpie,egret,dipper,kingfisher,'leopard-cat':leopardCat,'night-heron':nightHeron,
};

// 短小的溪鳥要能在手機上認出輪廓。站石另繪，不改腳底落點。
const size = {
  dipper:[18,14],kingfisher:[16,14],egret:[19,23],mikado:[28,19],muntjac:[28,27],
} as const;
function animal(key:keyof typeof size) {
  const [w,h]=size[key];
  return {key,w,h};
}

// 走在大道中心就能遇到。八座橋只有灰河上游同時具備急流和五百公尺高度，
// 河烏沿那座橋兩岸分布，另兩種水鳥分散到中下游。高原在有林蔭處選帝雉。
export const lookouts = {
  dipper:[[797.56,667.58],[801.83,669.96],[801.02,665.14]],
  kingfisher:[[343.11,694.51],[576.95,686.32],[538.2,877.58]],
  egret:[[185.77,851.65],[690.53,813.69],[671.41,860.82]],
  mikado:[[564.43,308.5],[871.08,608.27],[977,601.24]],
  muntjac:[[486.42,551.53],[505.65,502.99],[822.34,655.99]],
} as const;

const sites = (Object.keys(lookouts) as (keyof typeof lookouts)[]).flatMap(key=>
  lookouts[key].map(([u,v])=>({...animal(key),x:u*SCALE,y:v*SCALE,flip:sample(Math.round(u),Math.round(v),117)>.5})));
export function roadsideAnimals(x:number,y:number,tile:number) {
  return sites.filter(g=>g.x>x-350 && g.x<x+tile+350 && g.y>y-350 && g.y<y+tile+350);
}


function resident(r: Realm, x:number, y:number, t:number) {
  const site = vegetationAt(r,x,y);
  const river = riverNear(r,x,y,3.8);
  if (site === vegetation.sea || site === vegetation.frost) return;
  const shape = (key:string,w:number,h:number) => ({key,w,h});
  const z = habitatElevation(x,y);
  if (river && t < .84) {
    if (river.stage === 'source' || river.cascade > .4) return animal(z>=500?'dipper':'kingfisher');
    if (river.stage === 'middle' || t < .17) return animal('kingfisher');
    return animal('egret');
  }
  if (site === vegetation.ravine && t < .5) return animal(z>=500?'dipper':'kingfisher');
  if (site === vegetation.cloud || site === vegetation.fir) {
    if (z >= 1800 && t < .36) return animal('mikado');
    if (t < .53) return animal('muntjac');
    return;
  }
  if (z >= 150 && (site === vegetation.grove && t < .24 || site === vegetation.meadow && t < .09))
    return shape('magpie',18,18);
  if (site === vegetation.grove && t < .35) return animal('muntjac');
  const key = site.wildlife[Math.floor(t*site.wildlife.length)];
  // 黑冠麻鷺也會到林緣草地找蚯蚓。石虎只留在低海拔田野與淺山。
  if (site === vegetation.meadow && t < .18) return shape('night-heron',15,20);
  if (key === 'leopard-cat') return z < 800 && t > .87 ? shape(key,25,19.5) : undefined;
  if (key && t < .68) return key === 'night-heron' ? shape(key,15,20) : shape(key,26,30);
}

export function animalAt(r: Realm, x:number, y:number, t:number) {
  const first=resident(r,x,y,t);
  const visitor=first?undefined:edgeAnimal(r,x,y,t);
  const a=first??(visitor?animal(visitor):undefined);
  if(!a || !animalArt[a.key])return a;
  // 路邊的固定觀察點仍按原作息出現，只讓林野訪客隨附近的食物移動。
  return {...a,food:foodAt(habitatMix(r,x,y,whiteOn(sun),lyingOn(sun,x,y)))};
}

// 以見聞原圖和痕跡實際位置留白。只在配地磚時查附近格子，包含後來才揭露的痕跡。
let markers: Lines | undefined;
export function nearMarker(x:number,y:number) {
  markers??=new Lines([...roadPages.map(p=>p.art),...roadTraces.map(t=>t.at)].map(p=>[p,p]));
  return !!markers.near(x,y,1.2);
}

type Member = Growth & { flock?: { seed:number; delay:number }; food?: ReturnType<typeof foodAt> };

// 藍鵲在林緣結伴，小白鷺沿下游岸線分開覓食。以原落點取樣，讓隔磚也能排出同一群。
// 偏移最多 64 像素；空間不足就少一隻，不往路上、農地或水裡擠。
export function animalBand(r:Realm, host:Growth, clear:(x:number,y:number)=>boolean):Member[] {
  const magpie = host.key === 'magpie';
  if (!magpie && host.key !== 'egret') return [host];
  const roll = (salt:number) => sample(Math.round(host.x),Math.round(host.y),salt);
  const chance = roll(122);
  if (chance >= (magpie ? .82 : .5)) return [host];
  const total = magpie && chance < .52 ? 3 : 2;
  const axis = magpie ? roll(123)*Math.PI*2 : r.rivers.near(host.x/SCALE,host.y/SCALE,3.8)?.angle;
  if (axis === undefined) return [host];
  const seed = roll(41);
  const group:Member[] = [{...host,flock:{seed,delay:0}}];
  for (let i=0; i<4 && group.length<total; i++) {
    const angle = axis + (magpie ? i*2.4 : i*Math.PI) + (roll(126+i)-.5)*.6;
    const d = (magpie ? 40 : 52) + roll(130+i)*(magpie ? 24 : 12);
    const x = host.x + Math.cos(angle)*d, y = host.y + Math.sin(angle)*d;
    const u = x/SCALE, v = y/SCALE;
    if (group.some(a=>Math.hypot(x-a.x,y-a.y)<36) || !clear(x,y) || nearMarker(u,v)) continue;
    const g = r.ground(u,v);
    if ((g !== '.' && g !== 't') || r.verge(u,v,2)<1.1 || !r.dryLand(u,v,.6) || inCreek(u,v,.6)) continue;
    if (magpie) {
      const site = vegetationAt(r,u,v);
      if (habitatElevation(u,v)<150 || site !== vegetation.grove && site !== vegetation.meadow) continue;
    } else {
      const bank = riverNear(r,u,v,3.8);
      if (bank?.stage !== 'lower' || bank.cascade>.4) continue;
    }
    const size = .91 + .12*roll(134+i);
    const delay = group.length*(magpie ? .4 : 1.3) + .14*roll(138+i);
    group.push({...host,x,y,w:host.w*size,h:host.h*size,flip:roll(142+i)<.5,flock:{seed,delay}});
  }
  return group.length>1 ? group : [host];
}

// 日照時鐘已把四季日出、日落對到 6、18 點。每個落腳點的作息略有差別，
// 不因時段重排整塊林地，也不讓同一山坡的鳥一起出現。
function active(key:string, hour:number, seed:number) {
  const fromNoon = Math.abs(hour-12);
  if (key === 'leopard-cat') return fromNoon > 5.6 + seed;
  if (key === 'muntjac') {
    // 山羌晨昏常出來，部分白天、部分入夜仍在活動。
    if (seed < .3) return fromNoon < 7.5;
    return fromNoon > 3.5 && (seed > .65 || fromNoon < 8.5);
  }
  return fromNoon < 5.5 + seed;
}

const birds = new Set(['magpie','mikado','egret','dipper','kingfisher','night-heron']);
type Image = Pick<Phaser.GameObjects.Image,'x'|'y'|'alpha'|'visible'|'rotation'|'flipX'>;
type View = Pick<Phaser.Geom.Rectangle,'x'|'y'|'right'|'bottom'>;
const sightMs = 280;

/** 不可見的候選點先不取圖。手札只記下近處、已顯影的動物。 */
export function watchAnimal(img:Image, shade:Image, g:Member, still:boolean, load:()=>Promise<boolean>, highlight?:()=>void, local?:Resident, trace?:(x:number,y:number,force:number)=>void) {
  const {x,y} = img;
  const {key,flip:flipX} = g;
  const seed = g.flock?.seed ?? sample(Math.round(g.x), Math.round(g.y), 41);
  const appetite = sample(Math.round(g.x),Math.round(g.y),256);
  const phase = g.flock ? 8 + seed*24 - g.flock.delay : (x + y*17) % 29;
  const guest=isGuest(key)?key:undefined;
  const hops = key === 'magpie' || key === 'dipper';
  const dir = flipX ? 1 : -1;
  const speed = key === 'dipper' ? 6 : key === 'leopard-cat' ? .85 : key === 'night-heron' ? .6 : 1.9;
  let ready = false, observed=false, retry = 0, fade = 0, t = phase, seen = 0, shadow = .8;
  let offset=0, pace=1, fed=1, check=0, alert=0, awayX=0, awayY=0, lastTrace=-Infinity, hopping=1;
  return (time:number, dt:number, fog:number, view:View, party:{x:number;y:number}, clock?:number, rough=false) => {
    // 下雪、大風時鳥都躲起來，和城裡一樣（docs/sky.md「畫面」）。山羌和石虎照常
    const near=x > view.x-96 && x < view.right+96 && y > view.y-96 && y < view.bottom+96;
    const up=guest ? near && visiting(guest,sun.now,sun.term??'first',rough,seed)
      : active(key,sun.now,seed) && !(rough && birds.has(key));
    // 不在鏡頭附近不問天氣，不合適時照原來的淡出方式躲回林裡，也不先載動物圖。
    if(up && near && g.food && time>=check){
      fed=forage(key,g.food,sun.term??'first',skyAt(sun,g.x/SCALE,g.y/SCALE));
      check=time+600;
    }
    const awake = up && appetite<fed;
    if(local)local.awake=awake && near;
    if (!ready) {
      if (awake && time >= retry && near) {
        retry = Infinity;
        void load().then(ok => { ready = ok; retry = time + 5000; });
      }
      return;
    }
    fade = still ? Number(awake) : Math.max(0,Math.min(1,fade + (awake ? dt : -dt)/540));
    img.visible = shade.visible = fade > 0;
    img.alpha = fog*smooth(fade);
    shade.alpha = shadow*img.alpha;
    // 背景事件會被手札忽略，不可在切到別頁的最後一幀用掉這次初見。
    const hidden=typeof document!=='undefined' && document.hidden;
    const visible = awake && !hold.on && !hidden && img.alpha >= .8 &&
        img.x-g.w/2 >= view.x && img.x+g.w/2 <= view.right && img.y-g.h >= view.y && img.y <= view.bottom &&
        Math.hypot(x-party.x,g.y-party.y) <= 3*SCALE;
    if (highlight && visible!==observed) {
      observed=visible;
      if (visible) visibleWildlife.set(img,key);
      else visibleWildlife.delete(img);
    }
    if (seen < sightMs) {
      seen = visible ? seen + dt : 0;
      if (seen >= sightMs) emit('sighting',key,x/SCALE,g.y/SCALE,highlight);
    }
    if (still || hold.on || hidden || !img.alpha) return;
    // 共用扣掉暫停的時間，即使同伴在鄰磚、稍晚才取得圖片，仍依序跟進。
    if (x<view.x-40 || x>view.right+40 || y<view.y-40 || y>view.bottom+40) return;
    // 將快慢差逐步積進相位。突然下雨、換潮或停步時，腳不會跳回上一拍。
    const now=clock??time;
    if(local){
      const cautious=local.way==='crab'||local.way==='leaf';
      const target=local.pace*(cautious?(local.quietUntil>now?0:1-local.alarm):1);
      pace+=(target-pace)*(1-Math.exp(-dt/280));
      offset+=(pace-1)*dt*.001;
    }
    t = clock === undefined ? t + dt*.001*pace : phase + clock*.001 + offset;
    const here=Math.max(0,Math.min(1,2.3-Math.hypot(x-party.x,g.y-party.y)/SCALE));
    const watch=Math.max(local?.alarm??0,guest||key==='muntjac'||key==='mikado'?here:0);
    alert+=(watch-alert)*Math.min(1,Math.max(0,dt)/(watch>alert ? 135 : 820));
    if(guest){
      // 固著生物不挪位置。露潮時水膜的明暗隨著潮水變化。
      if(local?.way==='fixed'){
        img.alpha*=.965+.035*Math.cos(t*2);
        return;
      }
      const calling=guest==='farmland-frog' && local?.calls(now);
      stir(guest,img,shade,x,y,t,flipX,guest==='milkfish' && local?alert*(1-Math.min(1,Math.hypot(awayX,awayY)/12)):alert);
      if(guest==='milkfish' && local){
        const ease=1-Math.exp(-dt/180);
        awayX+=(local.dx-awayX)*ease;
        awayY+=(local.dy-awayY)*ease;
        img.x=shade.x=img.x+awayX;
        img.y+=awayY;
        shade.y=y+awayY;
      }
      if(guest==='farmland-frog' && local){
        hopping+=((calling||now<local.quietUntil?0:1)-hopping)*(1-Math.exp(-dt/130));
        img.x=shade.x=x+(img.x-x)*hopping;
        img.y=y+(img.y-y)*hopping;
        img.rotation=calling ? .13*Math.sin(t*26) : 0;
      }
      if(trace && visible && (calling || local?.startled) && now-lastTrace>1050){
        lastTrace=now;
        trace(img.x,img.y,calling?local!.water:1);
      }
      return;
    }
    // 所有小跳都回到自己的落腳點。腳影沿地移動，起跳後仍留在地上。
    let leap = 0;
    if (hops) {
      const back = t%8 >= 4;
      const step = Math.min(1,(t%4)*4.8);
      leap = 4*step*(1-step);
      img.x = shade.x = x + dir*6*(back ? 1-step : step);
      img.y = y - leap*4;
      img.flipX = back !== flipX;
      shadow = .8 - leap*.38;
      shade.alpha = shadow*img.alpha;
    } else if (key === 'egret') {
      // 先慢步、停看，再低頭探食，回身時仍沿乾岸原路走。
      const back = t%10 >= 5, beat = t%5;
      const step = smooth(Math.min(1,beat/1.1));
      img.x = shade.x = x + dir*6*(back ? 1-step : step);
      img.flipX = back !== flipX;
      const dip = Math.max(0,1-Math.abs(beat-2.7)*2.4);
      img.rotation = (img.flipX ? 1 : -1)*(.014*Math.sin(t*3) + .21*smooth(dip)*(1-alert));
      return;
    }
    // 河烏頻頻屈膝，黑冠麻鷺靜立，石虎偶爾低頭嗅聞。
    // 林間山羌、帝雉聽到近處的腳步會停下來張望。人退開後慢慢回去覓食，腳不離地。
    const nod = Math.max(0,Math.cos(t*speed))**8;
    const graze=g.food && (key==='muntjac'||key==='mikado'||key==='night-heron') ? fed*.09 : 0;
    img.rotation = (img.flipX ? 1 : -1)*(.012*Math.sin(t*3) + nod*(hops ? .14 : .046+graze)*(1-alert)-alert*.062 - leap*.12);
  };
}
