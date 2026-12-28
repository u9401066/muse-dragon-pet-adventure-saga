import type { Zone } from '../../../src/content/schema.ts';
import { TILE as T } from '../../../src/engine/map.ts';

type Canvas = CanvasRenderingContext2D;

// 兩條輪溝共用車道的線形。兩端淡入棚柱前的泥地與石板。
function ruts(g: Canvas, track: Path2D, width: number) {
  g.lineCap = 'round';
  for (const d of [-width, width]) {
    g.save();
    g.translate(0, d);
    for (const [ink, w] of [['#88613220', 13], ['#70492b2e', 7], ['#46321f4c', 2]] as const) {
      g.strokeStyle = ink; g.lineWidth = w; g.stroke(track);
    }
    g.translate(0, 1.5);
    g.strokeStyle = '#eed89d64'; g.lineWidth = 1; g.stroke(track);
    g.restore();
  }
}

// 塔東到帳房是貼地的木廊，北側設矮檻，前緣開放，原本的兩格通道都能走。
function gallery(g: Canvas, z: Zone) {
  const tower = z.objects.find(o => o.id === 'tower-door');
  const office = z.objects.find(o => o.id === 'side-stair');
  if (!tower?.size || !office) return;
  const x = (tower.at[0] + tower.size[0])*T - 36;
  const y = (office.at[1] + 1)*T;
  const span = office.at[0]*T - x + 12;
  g.save();
  g.translate(x, y);
  g.fillStyle = '#27191055'; g.fillRect(1,-6,span,47);
  const wood = g.createLinearGradient(0,-7,0,35);
  for (const [offset, color] of [[0,'#4b3829'],[.3,'#936e50'],[.86,'#b18b62'],[1,'#81593b']] as const) wood.addColorStop(offset,color);
  g.fillStyle = wood; g.fillRect(0,-7,span,42);
  for (let n=0;n<span;n+=9) {
    g.fillStyle = '#41281996'; g.fillRect(n,-7,1.25,42);
    g.fillStyle = '#f8d2947d'; g.fillRect(n+1.25,-7,.8,42);
    g.fillStyle = '#4c311f77'; g.fillRect(n+4,26,1.8,1.8);
    g.fillRect(n+3,-3,.55,14+n%9);
  }
  for (const k of [-9,32]) {
    g.fillStyle = '#4c3426'; g.fillRect(0,k,span,6);
    g.fillStyle = '#d4ae79'; g.fillRect(0,k,span,1.6);
  }
  g.restore();
  const track = new Path2D();
  for (const [id, direction] of [['weigh-shed',1],['soup-shed',-1]] as const) {
    const room = z.objects.find(o => o.id === id);
    if (!room?.size) continue;
    const a = (room.at[0]+room.size[0]/2)*T, b = (room.at[1]+room.size[1])*T+15;
    track.moveTo(a,b);
    track.bezierCurveTo(a+direction*45,b+7,a+direction*77,b+42,a+direction*196,b+54);
  }
  ruts(g,track,12);
}

// 東面石地的界繩貼齊地圖邊緣，遠離末格中心和南邊的出生點。
function boundary(g: Canvas, z: Zone) {
  const x = z.rows[0]!.length*T-7;
  const y = 14*T;
  g.save();
  g.translate(x,y);
  const post = g.createLinearGradient(-6,0,6,0);
  post.addColorStop(0,'#432919'); post.addColorStop(.3,'#af8760'); post.addColorStop(1,'#54301d');
  for (const end of [-1,1]) {
    const base = end*43;
    g.fillStyle = '#38221151'; g.beginPath(); g.ellipse(-5,base+1,10,4,0,0,Math.PI*2); g.fill();
    g.fillStyle = post; g.fillRect(-6,base-30,12,30);
    g.fillStyle = '#ddba84'; g.beginPath(); g.ellipse(0,base-30,6,2.7,0,0,Math.PI*2); g.fill();
    for (let n=0;n<3;n++) {
      g.fillStyle = n===1?'#aa281b':'#702115';
      g.fillRect(-6,base-22+2*n,12,2);
    }
  }
  g.lineCap='round';
  for (const [width, ink] of [[5,'#551d14'],[3.5,'#c72b1b'],[1.2,'#ee7c57']] as const) {
    g.beginPath(); g.moveTo(-1,-62); g.quadraticCurveTo(-17,-16,-2,24);
    g.lineWidth=width; g.strokeStyle=ink; g.stroke();
  }
  g.fillStyle='#432719'; g.fillRect(-43,-35,43,25);
  g.fillStyle='#bb8352'; g.fillRect(-41,-33,39,20);
  g.fillStyle='#7a5337'; g.fillRect(-40,-27,38,1);
  g.strokeStyle='#8f1c10'; g.lineWidth=3;
  g.beginPath(); g.moveTo(-31,-30);g.lineTo(-13,-16); g.moveTo(-13,-30);g.lineTo(-31,-16);g.stroke();
  g.restore();
}

// 門邊原有三雙大靴、一雙小靴，兩雙小的另放在右側低矮踏板，避開正前方小路。
function littleBoots(g: Canvas, z: Zone) {
  const home = z.objects.find(o => o.id === 'house-kids');
  if (!home?.size) return;
  g.translate((home.at[0]+home.size[0]-1)*T+5, (home.at[1]+home.size[1])*T+17);
  g.fillStyle='#2b1c1588';g.fillRect(-2,0,42,5);
  g.fillStyle='#69452f';g.fillRect(-2,-4,42,6);
  g.fillStyle='#b4895b';g.fillRect(-2,-4,42,3);
  for(const [x,h] of [[3,14],[12,14],[24,12],[32,12]] as const) {
    const leather = g.createLinearGradient(x-4,0,x+4,0);
    leather.addColorStop(0,'#3f2719'); leather.addColorStop(.4,h===14?'#b66b39':'#944023'); leather.addColorStop(1,'#402017');
    g.fillStyle=leather;
    g.beginPath(); g.moveTo(x-3.5,-h);g.lineTo(x+3,-h);
    g.lineTo(x+3,-4);g.quadraticCurveTo(x+4,0,x,-1);
    g.lineTo(x-4,-1);g.quadraticCurveTo(x-5,-4,x-2,-6);g.closePath();g.fill();
    g.fillStyle='#26160e'; g.beginPath();g.ellipse(x,-h,3.5,1.5,0,0,Math.PI*2);g.fill();
    g.fillRect(x-4,-1,7,1.5);
    g.fillStyle='#d4a16b';g.fillRect(x-2,-h+2,3,.9); g.fillRect(x-2,-h+4,3,.9);
  }
}

/** 烘焙進地表，沒有逐幀重畫。 */
export function paint(g: Canvas, z: Zone) {
  if (z.id !== 'road-tower' && z.id !== 'scale-tower' && z.id !== 'cloud-pasture') return;
  g.save();
  if (z.id === 'scale-tower') gallery(g,z);
  else if (z.id === 'cloud-pasture') littleBoots(g,z);
  else boundary(g,z);
  g.restore();
}
