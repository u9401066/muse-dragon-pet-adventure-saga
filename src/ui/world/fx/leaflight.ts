import type Phaser from 'phaser';
import type { Light } from '../../../../assets/map/daylight/sun.ts';
import type { Weather } from '../../../engine/weather.ts';

// 從畫面上真的有樹冠的地方落葉，跟著林隙漏光。只在原有的水波更新時重畫，不為每棵樹開粒子系統。
type Bough = Pick<Phaser.GameObjects.Image,'x'|'y'|'alpha'|'displayHeight'|'displayWidth'|'visible'|'active'|'getData'|'texture'>;
type Brush = Pick<Phaser.GameObjects.Graphics,'fillStyle'|'fillEllipse'|'fillTriangle'>;
type Sky = Pick<Weather,'wind'|'rain'|'snow'|'fog'|'cloud'>;
export class Leaflight {
  private trees: Bough[] = [];
  private sampled = -Infinity;

  draw(g: Brush, seconds:number, light: Light, sky: Sky, autumn:boolean, feet:()=>Bough[], shafts = false) {
    if(sky.rain>.01 || sky.snow>.01 || light.night>=.98){this.trees.length=0;this.sampled=-Infinity;return;}
    // 地磚換頁後最多保留 1/5 秒的參照，已卸載或正在遮擋玩家的樹不畫。
    if(seconds<this.sampled || seconds-this.sampled>=.2){
      this.sampled=seconds;
      this.trees=feet().filter(img=>img.active && img.displayHeight>72 && typeof img.getData('sway')==='number').slice(0,10);
    }
    const sun=(1-light.night)*(1-sky.cloud)*(1-sky.fog);
    const breeze=sky.wind.dx*sky.wind.force;
    for(const img of this.trees){
      if(!img.active || !img.visible || img.alpha<.6) continue;
      const seed=img.getData('sway') as number, span=Math.min(145,img.displayWidth), h=img.displayHeight;
      const sway=Math.sin(seconds*.84+seed), edge=span*(.13+.08*Math.cos(seed*4));
      const x=img.x+(seed>3?-edge:edge), y=img.y-h*.46;
      const tip=x+span*(light.side*-.24+sway*.027);
      const foot=img.y+3+seed;
      const strength=sun*img.alpha*(.8+.2*sway);
      if(!shafts && strength>.04){
        g.fillStyle(0xffefa8,.059*strength);
        g.fillTriangle(x,y,tip-9,foot,tip+8,foot);
        g.fillTriangle(x+6,y+3,tip+11,foot-3,tip+19,foot-4);
        g.fillStyle(0xffeeab,.16*strength);
        g.fillEllipse(tip,foot,15+3*sway,4,8);
        g.fillEllipse(tip+11,foot-4,6,3,7);
        g.fillEllipse(tip-7,foot+4,5,2,6);
      }
      // 常綠針葉林有光斑，沒有成片的大葉。冬天的落葉樹已經光禿。
      if(!/banyan|camphor|rain-tree/.test(img.texture.key) || img.texture.key.includes('winter'))continue;
      const t=(seconds*(autumn ? .22 : .105)+seed)%1;
      if(t>.68)continue;
      const p=t/.68, u=x+span*(.26*p*breeze+.058*Math.sin(9*p+seed)), v=y+(foot-y)*p;
      const w=2.6*Math.sin(15*p+seed);
      g.fillStyle(autumn?0xc9822e:0x9d9c42,.86*sun*img.alpha*Math.sin(p*Math.PI));
      g.fillTriangle(u-w,v-1,u+w,v+1,u+.5,v+2.6);
    }
  }
}
