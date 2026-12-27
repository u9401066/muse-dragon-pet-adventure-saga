import type Phaser from 'phaser';
import { sceneryOf, type Term } from './calendar.ts';

// 以格為單位，港與崖放在水面，梨花果沿茶叢，不改動劇情裡的老梨樹。
export const sites: Record<string, readonly [number,number][]> = {
  millstone: [[5.6,22.84],[6.4,22.7],[9.6,22.7],[10.45,22.5],[8.7,20.82],[4.4,19.9],[4.35,18.8],[9,17.74],[10.4,16.9]],
  'late-pear': [[174/48,668/48],[122/48,620/48],[122/48,1004/48],[506/48,620/48],[126/48,1388/48],[1172/48,1004/48]],
  'north-store': [[7.4,20.7],[10.6,20.8],[11.45,19.72],[5.44,19.56],[4.45,17.75],[8.6,17.84],[9.55,16.74],[12.5,15.56],[3.5,13.6]],
  'three-lamps-harbor': [[3,18.6],[6.2,19.4],[7.8,18.6],[12,18.7],[14.8,19.4],[12.2,21.45],[7.6,22.5],[5.5,23.8],[14.4,24.9],[10.2,26.6]],
  'thunder-cliff': [[21,2.5],[21.5,6.5],[21.4,10.2],[21.3,14.8],[21.4,17.8],[20.6,21.2],[20.1,24.4],[19.8,26.3]],
};

// 每地只烘一張 2 倍小圖。底圖用當地已載入的原畫。
export function bake(scene: Phaser.Scene, zone: string, hint: string) {
  const c = document.createElement('canvas');
  c.width = zone === 'thunder-cliff' ? 280 : zone === 'three-lamps-harbor' ? 132 : 96;
  c.height = 80;
  const g = c.getContext('2d')!;
  g.scale(2,2);
  function art(key: string,x: number,y: number,w: number,h: number) {
    if (scene.textures.exists(key)) g.drawImage(scene.textures.get(key).getSourceImage() as HTMLImageElement,x,y,w,h);
  }
  function oval(x: number,y: number,w: number,h: number,color: string,soft=false) {
    g.save(); g.translate(x,y); g.scale(w,h);
    if (soft) {
      const light = g.createRadialGradient(0,0,0,0,0,1);
      light.addColorStop(0,color); light.addColorStop(1,color.slice(0,7)+'00'); g.fillStyle = light;
    } else g.fillStyle = color;
    g.beginPath(); g.arc(0,0,1,0,Math.PI*2); g.fill(); g.restore();
  }
  if (zone === 'thunder-cliff') {
    const summer = hint === '積雲';
    for (let i=0;i<11;i++) {
      const x = 36+i*6, y = 23+Math.sin(i*4)*5;
      oval(x,y,summer?19:35,summer?14:7,hint==='雪霧'?'#ecfaff5c':'#e5effc44',true);
      if (summer) oval(x,y-5,13,10,'#ffffed55',true);
    }
  } else if (zone === 'three-lamps-harbor') {
    const wind = hint === '季風';
    // 只移動浪花，潮間帶的礁石留在原地。
    if (wind) {
      for (let i=0;i<34;i++) {
        const y = 20+Math.sin(i*.32)*2.6;
        oval(9+1.4*i,y,4,1.7,'#ebfff7b0',true);
        oval(9+1.4*i,y+3,3,1.7,'#a2d4ca99',true);
      }
    }
    for(let i=0;i<26;i++) {
      const x=7+i*2, y=23+Math.sin(i*5)*4;
      oval(x,y,wind?5:3,.86,wind?'#d8faffab':'#fff3c7ff',true);
      if (wind) oval(x+3,y-2,.6,.5,'#d6f5ff88');
    }
  } else if (zone === 'north-store') {
    const thaw = hint === '融雪';
    oval(24,34,23,6,thaw?'#47727aba':'#485876aa',true);
    if (hint === '初霜') art('town-reed',8,11,30,24);
    else if (thaw) {
      art('town-snow-rock',14,21,14,12);
      art('town-snow-rock',26,27,7,6);
    } else art('town-snow-rock',10,12,26,23);
    if (!thaw) for(let i=0;i<22;i++) oval(9+i*1.3,32+Math.sin(i)*2,2,1.1,'#fffef0dd',true);
    else oval(25,36,9,.4,'#fbffffac');
  } else if (zone === 'late-pear') {
    art('town-tea',7,7,34,30);
    for (let i=0;i<7;i++) {
      const x=12+i*4, y=19+Math.sin(i*4)*5;
      if (hint === '梨花') {
        for(let j=0;j<5;j++) oval(x+1.4*Math.cos(j*1.26),y+1.4*Math.sin(j*1.26),1.1,1.1,'#fffef4ef');
        oval(x,y,.72,.72,'#b16939');
      } else {
        oval(x,y,2.1,2.2,'#985726'); oval(x-.3,y-.5,1.8,1.8,'#d6a341'); oval(x-.7,y-1,.6,.5,'#fff7b1');
      }
    }
  } else {
    oval(24,34,23,5,'#292711ac',true);
    if(hint==='穀穗') art('town-grain',6,4,31,31);
    else {
      const young = hint==='新秧';
      const tones = ['#42491f','#7c8825','#989c37','#bac85a'];
      for(let i=0;i<(young?40:90);i++) {
        const x = 10+(i%5)*7+Math.sin(i)*(young?1:2), y=34-i%4;
        const h = (young?10:22)*(.72+.27*Math.cos(i));
        const dx = 8*Math.sin(i*1.8);
        g.fillStyle = tones[i%4]!;
        g.beginPath(); g.moveTo(x-1,y);
        g.quadraticCurveTo(x,y-h*1.2,x+dx,y-h);
        g.quadraticCurveTo(x+1,y-h*.94,x+.55,y);
        g.fill();
      }
    }
  }
  return c;
}

export class Seasonal {
  private images: Phaser.GameObjects.Image[] = [];
  private elapsed = 0;
  private pending = 0;
  private fade = 1;
  private hint: string | undefined;
  private key: string;
  constructor(private scene: Phaser.Scene, private zone: string, private still: boolean, term?: Term, private paint = bake) {
    this.key = 'season-'+zone;
    this.replace(term && sceneryOf(zone,term));
    if (!this.hint && !still) this.fade = 0;
    scene.events.once('shutdown', () => this.replace(undefined));
  }
  private replace(hint: string | undefined) {
    const {scene,zone,key} = this;
    for (const image of this.images) if (image.scene) image.destroy();
    this.images.length = 0;
    if (this.hint) scene.textures.remove(key);
    this.hint = hint;
    if (!hint) return;
    const c = this.paint(scene,zone,hint);
    scene.textures.create(key,c)?.add('__BASE',0,0,0,c.width,c.height);
    const floating = zone==='thunder-cliff' || zone==='three-lamps-harbor';
    for (const [x,y] of sites[zone]!) {
      const i=this.images.length;
      this.images.push(scene.add.image(x*48,y*48,key).setOrigin(.5,floating ? .5 : .9)
        .setDepth(zone==='late-pear'?y*48-5:-6).setScale(.5-.04*(i%4)).setFlipX(i%2===1).setAlpha(this.fade));
    }
  }
  update(term: Term | undefined, dt: number, held: boolean) {
    if (held) return;
    const hint = term && sceneryOf(this.zone,term);
    const changing = this.hint !== hint;
    if (this.still) {
      if (changing) this.replace(hint);
      return;
    }
    const drift = this.zone==='thunder-cliff'?8:this.zone==='three-lamps-harbor'?2:0;
    if (!changing && (!hint || (this.fade===1 && !drift && this.zone!=='millstone'))) return;
    this.pending += Math.min(dt,80);
    if (this.pending < 50) return;
    this.elapsed += this.pending;
    const was = this.fade;
    this.fade = Math.max(0,Math.min(1,this.fade+(changing?-1:1)*this.pending/400));
    this.pending = 0;
    if (!this.fade && changing) this.replace(hint);
    for(let i=0;i<this.images.length;i++) {
      const img=this.images[i]!;
      if (this.fade !== was) img.setAlpha(this.fade);
      // 從原座標起步，錯開週期，第一拍也不會瞬移。
      const sway = Math.sin(this.elapsed / ((drift === 8 ? 3100 : 870) + i*61));
      if (drift) img.x=sites[this.zone]![i]![0]*48+drift*sway;
      else if (this.zone==='millstone') img.rotation=.03*sway;
    }
  }
}
