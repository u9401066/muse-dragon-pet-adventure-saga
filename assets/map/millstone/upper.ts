import { rounded } from '../../../src/ui/world/ink.ts';
import type { Zone } from '../../../src/content/schema.ts';
import { TILE } from '../../../src/engine/map.ts';

type Paint = CanvasRenderingContext2D;

// 工寮門前的腳印沿著山腳往中路匯，兩側都在第 23 列，北避礦車、南避井和晒衣架。
function trail(g: Paint, c: number, end: number) {
  const x = c * TILE, y = 23 * TILE;
  const path = new Path2D();
  path.moveTo(x, y);
  path.bezierCurveTo(x, y+48, (c+end)*TILE/2, y+16, end*TILE, y+26);
  g.lineCap = 'round';
  for (const [width, color] of [[40,'#a87c4821'], [33,'#b3815545'], [25,'#cb9b6c69'], [17,'#dfa97744']] as const) {
    g.lineWidth = width; g.strokeStyle = color; g.stroke(path);
  }
  const count = Math.ceil(Math.abs(end-c)*4);
  for (let i=0;i<count;i++) {
    const t = (i+.5)/count, s = 1-t;
    const u = x + (end*TILE-x)*(1.5*t*t*s+t*t*t);
    const v = y + 144*s*s*t+48*s*t*t+26*t*t*t;
    const edge = 13*Math.sin(i*1.8)+4*Math.cos(i*2.7);
    g.fillStyle = i%3 ? '#64483560' : '#ebcb925c';
    g.beginPath(); g.ellipse(u,v+edge,1+i%3,1.15,.2,0,Math.PI*2); g.fill();
  }
}

// 由關樓東角往南的界石留在路肩，止於封路橫柵前；只畫低矮、可跨過的石塊。
function pass(g: Paint) {
  const x = 14*TILE, y = 6*TILE;
  g.fillStyle = '#60513b';
  g.fillRect(x,y,5*TILE,TILE*1.15);
  for(let j=0;j<4;j++)for(let i=0;i<10;i++){
    g.fillStyle = (i+j)%2 ? '#987e5c' : '#a68f70';
    g.fillRect(x+24*i+1,y+14*j+1,23,13);
    g.fillStyle = '#e7cb989e'; g.fillRect(x+24*i+2,y+14*j+1,21,1);
  }
  for (const [c,r] of [[19.1,8.85],[19.65,9.1],[20.06,9.64],[20.3,10.3],[20.45,11.18],[20.57,12.1],[20.62,12.82]] as const){
    const u=c*TILE, v=r*TILE;
    g.fillStyle='#2d1e134d'; g.beginPath();g.ellipse(u+3,v+2,10,4,.2,0,2*Math.PI);g.fill();
    const stone=g.createLinearGradient(u-6,v-6,u+6,v+4);
    stone.addColorStop(0,'#e9d0a3'); stone.addColorStop(.4,'#a5947c'); stone.addColorStop(1,'#554638');
    g.fillStyle=stone;g.beginPath();rounded(g,u-6,v-9,12,11,3);g.fill();
    g.fillStyle='#e4d6b4';g.fillRect(u-5,v-8,9,2);
  }
}

// 城門往東的石板嵌入黃銅箭紋。門樓本身不是出口。
function east(g: Paint) {
  g.translate(34.9*TILE,21.53*TILE);
  const arrow = new Path2D('M-19 -4 H2 V-10 L19 0 L2 10 V4 H-19 Z');
  g.lineWidth=3;g.strokeStyle='#4c321cd6';g.stroke(arrow);
  const brass=g.createLinearGradient(0,-9,0,8);
  brass.addColorStop(0,'#ffe2a0');brass.addColorStop(.6,'#bf9048');brass.addColorStop(1,'#966431');
  g.fillStyle=brass;g.fill(arrow);
}

export function paint(g: Paint, z: Zone) {
  g.save();
  if(z.id==='seven-wells'){trail(g,5.5,15.16);trail(g,25.5,16.84)}
  if(z.id==='pear-pass') pass(g);
  if(z.id==='everlight-eastgate') east(g);
  g.restore();
}
