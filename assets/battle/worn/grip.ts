import type { Mount } from './placement.ts';
import { inherits } from './templates.ts';

// 腕角相對於各姿勢原畫，正值順時針。走路角度從垂直往外算，轉身時左右相反。
// handle 是地圖上從拳心沿武器軸到護手的距離，負值代表握在桿身、杖鉤朝上。
// 格擋沿胸甲原有的斜線接招，避免新舊刃交叉。變化限於手腕，腳步與出招時間不變。
type Hold = readonly [length:number, carry:number, handle:number, idle:number, windup:number, attack:number, hurt:number];
export const grips: Readonly<Record<string, Hold>> = {
  'mill-blade':          [1,    0,  8,   0,  0,   0,  0],
  'ridge-sword':         [1.04, 5,  9,  -6,  6,  -4,  4],
  'debt-sword':          [.94, 12,  9, -10, -6,   4,  6],
  'breakwater-blade':    [1.02,-6, 10,  12, -9,   5, 10],
  'ember-poker-blade':   [.71, 18,  7, -13, 10, -16, -3],
  'mill-watch-blade':    [.76,  9,  7,  -7,  8, -10, -4],
  'ice-tapping-blade':   [.68,-12,  6,  13,-11,  12, 15],
  'crook-staff':         [1.06, 10,-42, -28,-14, -25,-18],
  'left-aboard-blade':   [.73, 13,  7, -16,  6, -13, -6],
  'granary-watch-blade': [.96, -4,  9,   8, -4,   3,  7],
  'quiet-watch-blade':   [.91,  8,  8,  -9,  4,  -9, -5],
  'ship-nail-sword':     [.99, -8, 10,  15, -8,   7,  9],
  'only-forward-sword':  [1.03,16,  8, -19, 12, -23, -9],
  'melon-vine-blade':    [.66,-10,  6,  10,-12,  14, 13],
  'hollow-bamboo-sword': [.97, 14,  9, -14,  9, -12, -7],
  'green-pencil-sword':  [.70, 20,  6, -18, 14, -19, -8],
};
const rad = Math.PI / 180;
const hold = (id:string) => grips[id] ?? grips[inherits(id) ?? ''] ?? grips['mill-blade']!;

export function carry(id:string, face:string, arm:Mount) {
  const [length, outward, handle] = hold(id);
  const sign = face === '' ? 1 : -1;
  // 牧羊杖靠手腕直提，減少擺幅。短劍朝外時仍留在同一格步態內。
  const tilt = (arm.angle - Math.PI/2) * sign;
  if (handle < 0) {
    // 杖握在桿身中段。鉤端朝外、朝上，轉腕不用跟著貼圖翻轉半圈。
    const lean = outward * rad + tilt * .14;
    return { angle:-Math.PI/2-sign*lean, handle, width:112, turn:-sign*Math.min(.48,lean+tilt) };
  }
  const target = Math.max(.06, tilt + outward * rad);
  const angle = Math.PI/2 + sign * target;
  return { angle, handle, width: (arm.width - 8) * length, turn:angle-arm.angle };
}

export type Wrist = { x:number; y:number; turn:number; axis?:number };
export function wield(id:string, key:string, blade:Mount) {
  const [length,,,idle,windup,attack,hurt] = hold(id);
  const pose = key.slice(key.lastIndexOf('-') + 1);
  const turn = (pose==='idle'?idle:pose==='windup'?windup:pose==='attack'?attack:pose==='hurt'?hurt:0)*rad;
  // 握心在護手後，手、握柄與護手繞同一點轉。橫在胸前的格擋至少蓋到肩甲。
  const distance = pose==='guard'?44:50;
  const x = Math.round(blade.x-distance*Math.cos(blade.angle));
  const y = Math.round(blade.y-distance*Math.sin(blade.angle));
  const angle = blade.angle+turn;
  const dx=blade.x-x, dy=blade.y-y;
  return {
    wrist: {x,y,turn,axis:blade.angle},
    blade: { ...blade, angle, width:blade.width*(pose==='guard'?Math.max(.83,length):length),
      x:x+dx*Math.cos(turn)-dy*Math.sin(turn), y:y+dx*Math.sin(turn)+dy*Math.cos(turn) },
  };
}

/** 手套、戒指也繞同一握心轉。兩個畫布的座標比例不同。 */
export function gloved(w:Wrist|undefined, point:readonly [number,number], scale=1):[number,number] {
  if (!w) return [...point];
  const x=w.x/scale,y=w.y/scale,dx=point[0]-x,dy=point[1]-y;
  const a=w.turn*Math.min(1, Math.max(0,(radius-Math.hypot(dx,dy)*scale)/54));
  return [x+dx*Math.cos(a)-dy*Math.sin(a),y+dx*Math.sin(a)+dy*Math.cos(a)];
}

/** 從袖口向掌心逐漸加大旋轉量。只在換姿或換裝時合成，不讀回畫布像素。 */
export const radius = 112;
export function turnWrist(g:CanvasRenderingContext2D, source:CanvasImageSource,
  outline:readonly [number,number][], wrist:Wrist) {
  const {x,y,turn} = wrist;
  const tile = document.createElement('canvas');
  tile.width = tile.height = 2*radius;
  const t = tile.getContext('2d')!;
  t.translate(radius-x,radius-y);
  t.beginPath();
  for (const [u,v] of outline) t.lineTo(u,v);
  t.closePath(); t.clip();
  t.drawImage(source,0,0);
  // 轉動前先把原劍在護手外的尾段清掉，否則短劍旁會多出一截銀刃。
  t.translate(x,y);
  t.rotate(wrist.axis ?? 0);
  t.clearRect(55,-26,128,52);

  g.save();
  g.translate(radius,radius);
  g.clearRect(-radius,-radius,2*radius,2*radius);
  g.drawImage(tile,-radius,-radius);
  for (let i=1;i<=36;i++) {
    g.save();
    g.beginPath(); g.arc(0,0,radius-i*1.5,0,2*Math.PI); g.clip();
    g.clearRect(-radius,-radius,radius*2,radius*2);
    g.rotate(turn*i/36);
    g.drawImage(tile,-radius,-radius);
    g.restore();
  }
  g.restore();
}
