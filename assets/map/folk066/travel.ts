import { step } from '../../../src/engine/map.ts';
import type { Zone } from '../../../src/content/schema.ts';
import { patrol, resumePatrol, type Stop } from './route.ts';
import { roleOf, tempo } from './routine.ts';
import { advance, footFrame } from './step.ts';
type Path = readonly (readonly [number,number])[];
type Point = {x:number; y:number};
export interface Traffic {
  player: Point;
  guide?: Point;
  pet?: Point;
  dx: number;
  dy: number;
  peers: readonly Resident[];
}
const gap = (a:Point,b:Point) => Math.hypot(a.x-b.x,a.y-b.y);
const margin = 23;

/** 每個人的短期狀態隨街景銷毀。尋路只在進場或街景變動時進行。 */
export class Resident {
  readonly role;
  x: number; y: number;
  dx=0; dy=0; speed=0; phase=0; frame=0; rest: number; duration: number;
  leg=1; stops: Stop[];
  requested=false;
  private side: Point | null=null;
  private returnTo: Point | null=null;
  private wait=0;
  constructor(readonly id:string,readonly body:string,readonly home:Point,zone:Zone,path:Path) {
    this.x=home.x; this.y=home.y; this.role=roleOf(id);
    this.duration=this.rest=900+home.x%1500;
    this.stops=patrol(zone,home,path);
    if (this.stops.length<2) this.leg=0;
  }
  refresh(zone:Zone,path:Path) {
    const route=patrol(zone,this.home,path);
    if (route.length===this.stops.length && route.every((s,i)=>{
      const old=this.stops[i]!;
      return s.x===old.x && s.y===old.y && s.bend===old.bend;
    })) return;
    this.stops=route;
    this.side=this.returnTo=null;
    this.leg=resumePatrol(zone,this,route);
    this.stop();
  }
  stop() { this.dx=this.dy=this.speed=0; }
  /** 避開人行方向。確認左右兩側有完整腳位，保留回程點，不跳到空格。 */
  private stepAside(zone:Zone,dx:number,dy:number,flow:Traffic) {
    const length=Math.hypot(dx,dy);
    if (!length || this.side || this.returnTo) return;
    for (const sign of [1,-1]) {
      const sx=-dy/length*sign*28, sy=dx/length*sign*28;
      const half=step(zone,this.x,this.y,sx/2,sy/2);
      const end=step(zone,half.x,half.y,sx/2,sy/2);
      if (Math.hypot(end.x-this.x-sx,end.y-this.y-sy)>.01) continue;
      if (flow.peers.some(p=>p!==this && gap(end,p)<margin)) continue;
      if (gap(end,flow.player)<margin) continue;
      this.returnTo={x:this.x,y:this.y}; this.side=end;
      return;
    }
  }
  private approach(zone:Zone,to:Point,dt:number,limit:number,scale:number) {
    const d=gap(this,to);
    if (d<.01) { this.stop(); return false; }
    const seconds=dt*.001;
    const speed=Math.min(limit,this.speed+seconds*235,Math.sqrt(2*290*d));
    const v=Math.min(d,speed*seconds);
    if (!v) return false;
    const p=step(zone,this.x,this.y,(to.x-this.x)*v/d,(to.y-this.y)*v/d);
    this.dx=p.x-this.x; this.dy=p.y-this.y;
    const moved=Math.hypot(this.dx,this.dy);
    if (moved<v*.2) { this.stop();return false; }
    this.speed=speed;this.x=p.x;this.y=p.y;
    this.phase=advance(this.phase,moved,this.body,scale,this.dx,this.dy);
    this.frame=footFrame(this.body,this.phase);
    return true;
  }
  tick(zone:Zone,ms:number,hour:number,scale:number,flow:Traffic,near:boolean,locked:boolean) {
    const dt=Math.min(50,ms);
    this.dx=this.dy=0;
    if (locked || dt<=0) {this.stop();return;}
    const player=flow.player, range=gap(this,player);
    if (near && range<64 && !this.side && !this.returnTo) {
      const {dx,dy}=flow;
      const ahead=(this.x-player.x)*dx+(this.y-player.y)*dy;
      const offset=Math.abs((this.x-player.x)*dy-(this.y-player.y)*dx);
      if (ahead>0 && offset<margin*Math.hypot(dx,dy)) this.stepAside(zone,dx,dy,flow);
    }
    if (this.side) {
      if (!this.approach(zone,this.side,dt,54,scale)) {this.side=null; this.wait=900;}
      return;
    }
    if (near) {this.stop();return;}
    if (this.returnTo) {
      this.wait-=dt;
      if (this.wait>0 || flow.peers.some(p=>p!==this && gap(p,this.returnTo!)<margin+6)) {this.stop();return;}
      if (!this.approach(zone,this.returnTo,dt,35,scale)) this.returnTo=null;
      return;
    }
    if (this.rest>0) {this.rest-=dt;this.stop();return;}
    const count=this.stops.length;
    if (count<2) {this.stop();return;}
    let to=this.stops[this.leg]!;
    if (gap(this,to)<.01) {
      this.leg=(this.leg+1)%count;
      if (!to.bend) {
        this.duration=this.rest=(this.role.pause+(this.leg*431+this.home.x)%660)/tempo(hour);
        this.stop();return;
      }
      to=this.stops[this.leg]!;
    }
    const dx=to.x-this.x,dy=to.y-this.y;
    const approaching=(p:Point)=>gap(this,p)<margin+8 && (p.x-this.x)*dx+(p.y-this.y)*dy>0;
    for (const other of flow.peers) {
      if (other===this || !approaching(other)) continue;
      // 先讓一人走。對方已經在讓路時，留在原線等他站好。
      if (other.returnTo) {
        if (gap(this,other)<margin+3) { this.stop(); return; }
        continue;
      }
      if (this.id>other.id || other.rest>0 || other.stops.length<2) this.stepAside(zone,dx,dy,flow);
      if (this.side || gap(this,other)<margin+3) {this.stop();return;}
    }
    if ((flow.guide && approaching(flow.guide)) || (flow.pet && approaching(flow.pet))) {
      this.stepAside(zone,dx,dy,flow);this.stop();return;
    }
    if (!this.approach(zone,to,dt,this.role.speed*tempo(hour),scale)) this.leg=(this.leg+1)%count;
  }
}
