import type Phaser from 'phaser';
import type { Realm } from '../../engine/realm.ts';
import { riverNear } from '../../engine/landform/channel.ts';
import { habitatElevation } from '../../engine/landform/ecology.ts';
import { vegetation, vegetationAt } from './vegetation.ts';
import muntjac from '../../../assets/map/fauna083/muntjac.webp';
import mikado from '../../../assets/map/fauna083/mikado.webp';
import magpie from '../../../assets/map/fauna083/magpie.webp';
import egret from '../../../assets/map/fauna083/egret.webp';
import dipper from '../../../assets/map/fauna083/dipper.webp';
import kingfisher from '../../../assets/map/fauna083/kingfisher.webp';

export const animalArt: Record<string,string> = {muntjac,mikado,magpie,egret,dipper,kingfisher};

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
  if (key === 'leopard-cat') return t > .91 ? shape(key,25,19.5) : undefined;
  if (key && t < .68) return key === 'night-heron' ? shape(key,15,20) : shape(key,26,30);
}

// 所有小跳都回到自己的落腳點。腳影沿地移動，起跳後仍保留在地上。
export function watchAnimal(img:Phaser.GameObjects.Image, shade:Phaser.GameObjects.Image, key:string) {
  const {x,y,flipX} = img;
  const phase = (x + y*17) % 29;
  const hops = key === 'magpie' || key === 'dipper';
  const dir = flipX ? 1 : -1;
  return (time:number) => {
    const t = time*.001 + phase;
    const lap = t % 8;
    const back = lap >= 4;
    const step = Math.min(1,(lap%4)*4.8);
    const leap = hops ? 4*step*(1-step) : 0;
    if (hops) {
      img.x = shade.x = x + dir*6*(back ? 1-step : step);
      img.y = y - leap*4;
      img.setFlipX(back !== flipX);
      shade.alpha = (.8 - leap*.38)*img.alpha;
    }
    // 河烏頻頻屈膝，其餘鳥獸多半停著，偶爾探身。
    const nod = Math.max(0,Math.cos(t*(key === 'dipper' ? 6 : 1.9)))**8;
    img.rotation = (img.flipX ? 1 : -1)*(.012*Math.sin(t*3) + nod*(hops ? .14 : .046) - leap*.12);
  };
}
