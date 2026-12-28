import { TILE as T } from '../../../src/engine/map.ts';
import type { Zone } from '../../../src/content/schema.ts';
import type { Tile } from '../../../src/ui/world/ground.ts';
import { texture } from './terrain.ts';

/** 晚鐘號以船艙定原點，繪製範圍已含場外延伸格。兩端跳板獨立收邊。 */
export function vessel(g:CanvasRenderingContext2D,z:Zone,wood:Tile) {
  const cabin=z.objects.find(o=>o.id==='galley-house');
  if(!cabin)return false;
  const dx=cabin.at[0]-7,dy=cabin.at[1]-13;
  const hull=new Path2D();
  hull.moveTo(5*T,11.04*T);
  hull.quadraticCurveTo(4*T,12.5*T,4*T,14*T);
  hull.lineTo(4*T,19*T);
  hull.bezierCurveTo(4*T,21*T,6.1*T,21.45*T,6.8*T,23*T);
  hull.quadraticCurveTo(7.7*T,26.8*T,9*T,27.2*T);
  hull.quadraticCurveTo(10.3*T,26.8*T,11.2*T,23*T);
  hull.bezierCurveTo(11.9*T,21.45*T,14*T,21*T,14*T,19*T);
  hull.lineTo(14*T,14*T);
  hull.quadraticCurveTo(14*T,12.4*T,13*T,11.04*T);
  hull.closePath();
  g.save();g.translate(dx*T,dy*T);
  g.lineJoin='round';
  for(const [y,w,col] of [[27,30,'#12343945'],[22,20,'#11252b95'],[18,13,'#2d1e16'],[14,9,'#593519'],[9,6,'#bc8052'],[5,9,'#362014']] as const){
    g.save();g.translate(0,y);g.lineWidth=w;g.strokeStyle=col;g.stroke(hull);g.fillStyle=col;g.fill(hull);g.restore();
  }
  const boards=texture(g,wood,1.32,.72);
  g.save();g.clip(hull);g.translate(18*T,0);g.rotate(Math.PI/2);
  g.fillStyle=boards;g.fillRect(10*T,3*T,18*T,12*T);
  const shade=g.createLinearGradient(0,4*T,0,14*T);
  for(const [k,v] of [[0,'#24130baa'],[.12,'#33190c41'],[.53,'#f4d7aa33'],[.93,'#41230d44'],[1,'#24130bbe']] as const)shade.addColorStop(k,v);
  g.fillStyle=shade;g.fillRect(10*T,3*T,18*T,12*T);
  for(let n=0;n<52;n++){
    const y=T*4+n*9.5;
    g.fillStyle='#30201996';
    for(let x=11*T+(n*53)%129;x<27*T;x+=138){
      g.fillRect(x,y,1.2,9);g.fillRect(x+3,y+3,1.7,1.7);
    }
  }
  g.restore();
  for(const [w,color] of [[13,'#342013'],[9,'#815035'],[4,'#b88753'],[1,'#f0d295']] as const){
    g.strokeStyle=color;g.lineWidth=w;g.stroke(hull);
  }
  // 兩條通道的淺色橫木壓在舷上，保留兩格通路的所有格心。
  for(const [x,y,width] of [[-dx*T,16*T,(dx+4.35)*T],[13*T,12*T,9*T]] as const) {
    g.fillStyle='#13202199';g.fillRect(x,y+15,width,2*T-3);
    g.fillStyle='#482819';g.fillRect(x,y+4,width,2*T-8);
    const count=Math.ceil(width/17);
    for(let n=0;n<count;n++){
      const u=x+n*width/count;
      g.fillStyle=boards;g.fillRect(u,y+6,width/count-1.5,2*T-14);
      g.fillStyle=n%3===0?'#cdaf835a':'#edcca142';g.fillRect(u,y+6,width/count-1.5,2*T-14);
      for(const v of [12,2*T-15]){g.fillStyle='#45291c';g.fillRect(u+6,y+v,2.5,2.5)}
    }
    for(const v of [3,2*T-8]){
      g.fillStyle='#482a17';g.fillRect(x,y+v,width,6);
      g.fillStyle='#cfaa73';g.fillRect(x,y+v,width,2);
    }
  }
  g.restore();
  return true;
}
