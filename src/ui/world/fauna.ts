import type Phaser from 'phaser';
import { sample, SCALE, type Realm } from '../../engine/realm.ts';
import { riverNear } from '../../engine/landform/channel.ts';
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

type Image = Pick<Phaser.GameObjects.Image,'x'|'y'|'alpha'|'visible'|'rotation'|'flipX'>;
type View = Pick<Phaser.Geom.Rectangle,'x'|'y'|'right'|'bottom'>;
const sightMs = 280;

/** 不可見的候選點先不取圖。手札只記下近處、已顯影的動物。 */
export function watchAnimal(img:Image, shade:Image, g:Growth, still:boolean, load:()=>Promise<boolean>) {
  const {x,y} = img;
  const {key,flip:flipX} = g;
  const seed = sample(Math.round(g.x), Math.round(g.y), 41);
  const phase = (x + y*17) % 29;
  const hops = key === 'magpie' || key === 'dipper';
  const dir = flipX ? 1 : -1;
  const speed = key === 'dipper' ? 6 : key === 'leopard-cat' ? .85 : key === 'night-heron' ? .6 : 1.9;
  let ready = false, retry = 0, fade = 0, t = phase, seen = 0;
  return (time:number, dt:number, fog:number, view:View, party:{x:number;y:number}) => {
    const awake = active(key,sun.now,seed);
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
    shade.alpha = .8*img.alpha;
    if (seen < sightMs) {
      const visible = awake && !hold.on && img.alpha >= .8 &&
        img.x-g.w/2 >= view.x && img.x+g.w/2 <= view.right && img.y-g.h >= view.y && img.y <= view.bottom &&
        Math.hypot(x-party.x,g.y-party.y) <= 3*SCALE;
      seen = visible ? seen + dt : 0;
      if (seen >= sightMs) emit('sighting',key,x/SCALE,g.y/SCALE);
    }
    if (still || hold.on || !img.alpha) return;
    t += dt*.001;
    // 所有小跳都回到自己的落腳點。腳影沿地移動，起跳後仍留在地上。
    let leap = 0;
    if (hops) {
      const back = t%8 >= 4;
      const step = Math.min(1,(t%4)*4.8);
      leap = 4*step*(1-step);
      img.x = shade.x = x + dir*6*(back ? 1-step : step);
      img.y = y - leap*4;
      img.flipX = back !== flipX;
      shade.alpha = (.8 - leap*.38)*img.alpha;
    }
    // 河烏頻頻屈膝，黑冠麻鷺靜立，石虎偶爾低頭嗅聞。
    const nod = Math.max(0,Math.cos(t*speed))**8;
    img.rotation = (img.flipX ? 1 : -1)*(.012*Math.sin(t*3) + nod*(hops ? .14 : .046) - leap*.12);
  };
}
