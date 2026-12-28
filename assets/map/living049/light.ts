import type Phaser from 'phaser';
import type { Zone } from '../../../src/content/schema.ts';
import { TILE as T } from '../../../src/engine/map.ts';
import type { Lights } from '../../../src/ui/world/air.ts';
import { daylight, sun } from '../daylight/sun.ts';
import { daylight as panes } from '../terrain048/wood.ts';

type Image = Phaser.GameObjects.Image;

/** 開窗和投光共用位置，地窖和高櫃後不透日光。 */
export function windowWall(zone: Zone) {
  const rows = zone.rows;
  let l = rows[0]!.length, right = 0, top = rows.length;
  for (const [r,row] of rows.entries()) for(let c=0;c<row.length;c++){
    if (!'_:'.includes(row[c]!)) continue;
    l=Math.min(l,c); right=Math.max(right,c+1); top=Math.min(top,r);
  }
  const dug=rows.every(row=>!row.includes('_'));
  const windows:number[]=[];
  if(!dug) for(let c=l+1,last=-9;c<right;c+=2){
    if(c-last<3 || zone.objects.some(o=>o.at[1]===top && c*T>o.at[0]*T-26 && c*T<(o.at[0]+(o.size?.[0]??1))*T+26)) continue;
    windows.push(c*T); last=c;
  }
  return {l,right,top,dug,windows};
}

export function beam(hour:number) {
  const sky=daylight(hour);
  return { lean: Math.round(sky.side*12)/24, strength:1-.84*sky.night, cool:sky.night>.5 };
}

/** 僅重繪靠窗的一小條，光柵被牆面截斷。使用室外時鐘，進屋不改變旅程經過時間。 */
function shaft(scene:Phaser.Scene,map:Zone,round:boolean) {
  const {top,windows}=windowWall(map);
  if(!windows.length) return;
  const key='town-window-shaft', width=map.rows[0]!.length*T;
  const ink=scene.textures.createCanvas(key,width,200)!;
  const g=ink.context, floor=new Path2D();
  g.translate(0,92);
  for(let r=top;r<top+3;r++){
    const row=map.rows[r]??'';
    for(let c=0;c<row.length;c++) if('_:D'.includes(row[c]!)) floor.rect(c*T,(r-top)*T,T,T);
  }
  const image=scene.add.image(0,top*T-92,key).setOrigin(0).setDepth(-9);
  scene.events.once('shutdown',()=>scene.textures.remove(key));
  let last=NaN, dim=-1;
  return (hour:number)=>{
    const {lean,strength,cool}=beam(hour);
    const shade=Math.round((1-strength)*24);
    if(last===lean && dim===shade) return;
    last=lean; dim=shade;
    g.clearRect(0,-92,width,200);
    for (const x of windows) {
      // 夜間連窗外的天空也轉暗，只覆到鉛條內緣，框上的石材留原色。
      g.save();
      g.translate(x,-46);
      g.globalAlpha=1-strength;
      g.fillStyle='#0e2146';
      g.beginPath();
      if (round) g.arc(0,-12,14,0,Math.PI*2);
      else {
        g.moveTo(-12,-2);g.lineTo(-12,-19);
        g.quadraticCurveTo(-12,-31,0,-37);g.quadraticCurveTo(12,-31,12,-19);
        g.lineTo(12,-2);g.closePath();
      }
      g.fill();g.restore();
      g.save();g.globalAlpha=strength;
      // 上下界已有漸層，左右用半影軟化；只在時辰改變時刷新這條小圖。
      for (const offset of [-4,0,4]) {
        g.globalAlpha=strength * (offset === 0 ? .48 : .26);
        panes(g,floor,x+offset,0,cool || map.ground==='snow',lean);
      }
      g.restore();
    }
    ink.refresh();
  };
}

type Pool={x:number;y:number;r:number};
export function falloff(dx:number,dy:number,r:number) {
  const u=Math.max(0,1-(dx*dx+dy*dy)/(r*r));
  return u*u;
}

/** 只取隊伍附近的光源與樹蔭。顏色從失名事件當前底色算起，停在樹下不會越染越暗。 */
export class StreetLight {
  private fire:Pool[]=[];
  private leaves:Pool[]=[];
  private rays?: ReturnType<typeof shaft>;
  private elapsed=0;
  private base=0xffffff;
  private reflections:Image[];
  private wait=0;
  constructor(scene:Phaser.Scene, map:Zone, private inside:boolean, private still:boolean, private party:Image[], lights:Lights, panes?: 'shut' | 'round') {
    if(inside) {
      if (panes !== 'shut') this.rays=shaft(scene,map,panes === 'round');
    }
    else for (const [r,row] of map.rows.entries()) for(let c=0;c<row.length;c++) {
      if(row[c]==='T') this.leaves.push({x:(c+.5)*T,y:(r+1)*T,r:78});
    }
    this.reflections=party.map(()=>scene.add.image(0,0,'air','glow').setBlendMode('ADD').setVisible(false));
    this.relight(lights);
    this.update(0,true);
  }
  tone(rgb:number) { this.base=rgb; this.wait=0; }
  ignite(x:number,y:number,r:number) { this.fire.push({x,y,r:Math.min(158,Math.max(82,r*1.2))}); }
  relight(lights:Lights) {
    this.fire=[];
    for(const [x,y,r] of lights.fires) this.ignite(x,y,r);
    this.wait=0;
  }
  update(dt:number,held:boolean) {
    if(!held && !this.still) this.elapsed+=dt;
    // 暖光位置貼著當下步格，只有亮度和樹蔭取樣降頻。
    for(let i=0;i<this.party.length;i++){
      const p=this.party[i]!, reflection=this.reflections[i]!;
      if(reflection.visible) reflection.setPosition(p.x,p.y-Math.min(27,p.displayHeight*.32))
        .setDepth(p.depth+.05).setVisible(p.visible && p.alpha>0);
    }
    if((this.wait-=dt)>0) return;
    this.wait=60;
    const hour=this.inside?sun.step(0,this.still,true):sun.now;
    this.rays?.(hour);
    if(!this.fire.length && !this.leaves.length) return;
    const sky=daylight(hour);
    for(let i=0;i<this.party.length;i++){
      const p=this.party[i]!, reflection=this.reflections[i]!;
      if(!p.visible || !p.alpha){reflection.setVisible(false);continue;}
      const x=p.x,y=p.y, height=Math.min(27,p.displayHeight*.32);
      let shade=0,warm=0;
      for(const t of this.leaves){
        if(Math.abs(t.y-y)>115 || Math.abs(t.x-x)>140) continue;
        shade=Math.max(shade,falloff(x-t.x-54*sky.side,(y-t.y-24)*1.34,t.r));
      }
      shade *= (1-sky.night)*.34;
      for(const f of this.fire){
        const glow=this.still?1:.95+.05*Math.sin(this.elapsed*.005+f.x);
        warm=Math.max(warm,falloff(x-f.x,y-height-f.y,f.r)*glow);
      }
      const rgb=this.base;
      const channel=(v:number,k:number)=>Math.min(255,Math.round((v&255)*(1-shade*k)));
      const tint=(channel(rgb>>16,1)<<16)|(channel(rgb>>8,.85)<<8)|channel(rgb,.5);
      p.setTint(tint);
      reflection.setVisible(warm>.01).setPosition(x,y-height).setDepth(p.depth+.05)
        .setDisplaySize(48,62).setAlpha(warm*.32*p.alpha);
    }
  }
}
