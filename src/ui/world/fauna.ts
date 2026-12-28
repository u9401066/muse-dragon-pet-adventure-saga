import type Phaser from 'phaser';
import { sample, SCALE, type Realm } from '../../engine/realm.ts';
import { riverNear } from '../../engine/landform/channel.ts';
import { inCreek } from '../../engine/landform/streams.ts';
import { habitatElevation } from '../../engine/landform/ecology.ts';
import { vegetation, vegetationAt } from './vegetation.ts';
import { emit, hold } from './link.ts';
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
  muntjac,mikado,magpie,egret,dipper,kingfisher,'leopard-cat':leopardCat,'night-heron':nightHeron,
};

// 圖幅按每公尺 32 像素估算；只在散景候選點查河段，舊有水獺仍由水面繪製。
export function animalAt(r: Realm, x:number, y:number, t:number) {
  const site = vegetationAt(r,x,y);
  const river = riverNear(r,x,y,3.8);
  if (site === vegetation.sea || site === vegetation.frost) return;
  const shape = (key:string,w:number,h:number) => ({key,w,h});
  const z = habitatElevation(x,y);
  if (river && t < .84) {
    if (river.stage === 'source' || river.cascade > .4) return shape('dipper',9,7);
    if (river.stage === 'middle' || t < .17) return shape('kingfisher',8,7);
    return shape('egret',19,23);
  }
  if (site === vegetation.ravine && t < .5) return shape('dipper',9,7);
  if (site === vegetation.cloud || site === vegetation.fir) {
    if (z >= 1600 && t < .36) return shape('mikado',28,19);
    if (t < .53) return shape('muntjac',28,27);
    return;
  }
  if (site === vegetation.grove && t < .24 || site === vegetation.meadow && t < .09)
    return shape('magpie',18,18);
  if (site === vegetation.grove && t < .35) return shape('muntjac',28,27);
  const key = site.wildlife[Math.floor(t*site.wildlife.length)];
  // 黑冠麻鷺也會到林緣草地找蚯蚓。石虎只留在低海拔田野與淺山。
  if (site === vegetation.meadow && t < .18) return shape('night-heron',15,20);
  if (key === 'leopard-cat') return z < 800 && t > .87 ? shape(key,25,19.5) : undefined;
  if (key && t < .68) return key === 'night-heron' ? shape(key,15,20) : shape(key,26,30);
}

type Member = Growth & { flock?: { seed:number; delay:number } };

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
    if (group.some(a=>Math.hypot(x-a.x,y-a.y)<36) || !clear(x,y)) continue;
    const g = r.ground(u,v);
    if ((g !== '.' && g !== 't') || r.verge(u,v,2)<.6 || !r.dryLand(u,v,.6) || inCreek(u,v,.6)) continue;
    if (magpie) {
      const site = vegetationAt(r,u,v);
      if (site !== vegetation.grove && site !== vegetation.meadow) continue;
    } else {
      const bank = riverNear(r,u,v,3.8);
      if (bank?.stage !== 'lower' || bank.cascade>.4) continue;
    }
    const size = .91 + .12*roll(134+i);
    const delay = group.length*(magpie ? .4 : 1.3) + .14*roll(138+i);
    group.push({key:host.key,x,y,w:host.w*size,h:host.h*size,flip:roll(142+i)<.5,flock:{seed,delay}});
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
export function watchAnimal(img:Image, shade:Image, g:Member, still:boolean, load:()=>Promise<boolean>) {
  const {x,y} = img;
  const {key,flip:flipX} = g;
  const seed = g.flock?.seed ?? sample(Math.round(g.x), Math.round(g.y), 41);
  const phase = g.flock ? 8 + seed*24 - g.flock.delay : (x + y*17) % 29;
  const hops = key === 'magpie' || key === 'dipper';
  const dir = flipX ? 1 : -1;
  const speed = key === 'dipper' ? 6 : key === 'leopard-cat' ? .85 : key === 'night-heron' ? .6 : 1.9;
  let ready = false, retry = 0, fade = 0, t = phase, seen = 0, shadow = .8;
  return (time:number, dt:number, fog:number, view:View, party:{x:number;y:number}, clock?:number, rough=false) => {
    // 下雪、大風時鳥都躲起來，和城裡一樣（docs/sky.md「畫面」）。山羌和石虎照常
    const awake = active(key,sun.now,seed) && !(rough && birds.has(key));
    if (!ready) {
      if (awake && time >= retry && x > view.x-96 && x < view.right+96 && y > view.y-96 && y < view.bottom+96) {
        retry = Infinity;
        void load().then(ok => { ready = ok; retry = time + 5000; });
      }
      return;
    }
    fade = still ? Number(awake) : Math.max(0,Math.min(1,fade + (awake ? dt : -dt)/540));
    img.visible = shade.visible = fade > 0;
    img.alpha = fog*smooth(fade);
    shade.alpha = shadow*img.alpha;
    if (seen < sightMs) {
      const visible = awake && !hold.on && img.alpha >= .8 &&
        img.x-g.w/2 >= view.x && img.x+g.w/2 <= view.right && img.y-g.h >= view.y && img.y <= view.bottom &&
        Math.hypot(x-party.x,g.y-party.y) <= 3*SCALE;
      seen = visible ? seen + dt : 0;
      if (seen >= sightMs) emit('sighting',key,x/SCALE,g.y/SCALE);
    }
    if (still || hold.on || !img.alpha) return;
    // 共用扣掉暫停的時間，即使同伴在鄰磚、稍晚才取得圖片，仍依序跟進。
    t = clock === undefined ? t + dt*.001 : phase + clock*.001;
    if (x<view.x-40 || x>view.right+40 || y<view.y-40 || y>view.bottom+40) return;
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
      img.rotation = (img.flipX ? 1 : -1)*(.014*Math.sin(t*3) + .21*smooth(dip));
      return;
    }
    // 河烏頻頻屈膝，黑冠麻鷺靜立，石虎偶爾低頭嗅聞。
    const nod = Math.max(0,Math.cos(t*speed))**8;
    img.rotation = (img.flipX ? 1 : -1)*(.012*Math.sin(t*3) + nod*(hops ? .14 : .046) - leap*.12);
  };
}
