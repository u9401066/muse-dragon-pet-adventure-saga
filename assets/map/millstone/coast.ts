import { TILE as T } from '../../../src/engine/map.ts';
import type { Zone } from '../../../src/content/schema.ts';
import { surface } from '../terrain048/terrain.ts';

type G = CanvasRenderingContext2D;

// 渡口的階梯只是一段地表。兩端仍是原來的線索，中間可以橫過。
function ferry(g: G) {
  const n = 12;
  for (let i=0; i<n; i++) {
    const t = i/(n-1);
    const x = (24.5 + t*2.5)*T, y = 14.75*T + i*14;
    const w = 54 + t*28 + 2*Math.sin(i*11);
    const pale = 122 + Math.floor(t*t*85);
    const top = g.createLinearGradient(x-w/2, y, x+w/2, y);
    top.addColorStop(0,'#73684c');
    top.addColorStop(.23,`rgb(${pale+30},${pale+19},${pale})`);
    top.addColorStop(.62,`rgb(${pale+52},${pale+42},${pale+29})`);
    top.addColorStop(1,'#a19176');
    g.fillStyle = '#3e382dc9';
    g.fillRect(x-w/2+1,y+3,w,16);
    g.fillStyle = top;
    g.beginPath();
    g.moveTo(x-w/2, y);
    g.lineTo(x+w/2-3, y);
    g.lineTo(x+w/2, y+13);
    g.quadraticCurveTo(x, y+17, x-w/2+1, y+12);
    g.closePath();g.fill();
    g.strokeStyle='#fff8d575';
    g.stroke();
    g.fillStyle='#40352940';
    for (let j=0; j<13; j++) g.fillRect(x-w/2+4+(i*13+j*11)%(w-10),y+2+(i+j*3)%10,1+j%3,1);
  }
}

// 礁面以舊海蝕臺的裂隙走向貫穿方格。潮池沿原來的水格勾蝕痕，最多伸入 9 像素。
function reef(g: G, z: Zone) {
  const wave = (x:number,y:number) => Math.sin(x*.073+y*.035)+Math.cos(x*.039-y*.064);
  const shelf = g.createLinearGradient(0,18*T,0,33*T);
  shelf.addColorStop(0,'#ab926f');shelf.addColorStop(.6,'#9d896d');shelf.addColorStop(1,'#7c7569');
  // 礁上零星的石頭和船骸，底下也是礁面
  const slab = surface(z,z.rows.length).is('flag');
  g.beginPath();
  for (let r=18;r<z.rows.length;r++) {
    const row = z.rows[r]!;
    for (let c=0;c<row.length;c++) if (row[c]===':' || (row[c]==='#' || row[c]==='H') && slab(c,r)) g.rect(c*T,r*T,T,T);
  }
  g.save();
  g.clip();
  g.fillStyle=shelf; g.fillRect(0,18*T,z.rows[0]!.length*T,z.rows.length*T);
  // 礁塊沿同一組節理錯動。共用頂點、斜照和細孔，不將地圖格直接當成岩塊。
  let seed=1727;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const rows=Array.from({length:26},(_,j)=>Array.from({length:23},(_,i)=>[
    67*i+39*rand()+16*Math.sin(j*1.1),
    778+35*j+20*rand()+13*Math.cos(i*.84)+6*Math.sin(j+i),
  ] as const));
  g.lineJoin='round';
  for(let r=1;r<rows.length;r++){
    const a=rows[r-1]!, b=rows[r]!;
    for(let c=1;c<a.length;c++){
      const [x,y]=a[c-1]!;
      const rock=g.createLinearGradient(x,y,x+17,y+39);
      rock.addColorStop(0,'#efd09564');
      rock.addColorStop(.16,'#dbbf8837');
      rock.addColorStop(.62,rand()>.4?'#715d3822':'#50422e36');
      rock.addColorStop(1,'#40321f35');
      g.beginPath();
      g.moveTo(x,y);g.lineTo(...a[c]!);g.lineTo(...b[c]!);g.lineTo(...b[c-1]!);g.closePath();
      g.fillStyle=rock;g.fill();
      g.strokeStyle=rand()<.55?'#503a2455':'#66544024';g.lineWidth=.6+rand();g.stroke();
      for(let k=0;k<15;k++){
        const px=x+rand()*77, py=y+rand()*36;
        const size=rand()**5*2.1+.34;
        g.beginPath();g.ellipse(px,py,size*1.2,size*.77,-.24,0,Math.PI*2);
        g.fillStyle=k%4?'#41362745':'#eaca9c70';g.fill();
        if(size>1.8){
          g.fillStyle='#efd69d7b';
          g.fillRect(px-size,py+size*.7,size*1.7,.9);
        }
      }
    }
  }
  g.restore();
  for (let r=18;r<z.rows.length;r++) {
    const row=z.rows[r]!;
    for(let c=0;c<row.length;c++) {
      if(row[c]!==':')continue;
      for (const [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1]] as const) {
        if (z.rows[r+dy]?.[c+dx]!=='~')continue;
        g.save();
        g.translate((c+.5+dx*.5)*T,(r+.5+dy*.5)*T);
        g.rotate(Math.atan2(-dx,dy));
        g.beginPath();g.moveTo(-24,-10);
        for (let t=-24;t<=24;t+=4) g.lineTo(t,4+2.5*wave(c*41+t*3,r*27+t));
        g.lineTo(24,-10);g.closePath();
        const edge=g.createLinearGradient(0,-10,0,10);
        edge.addColorStop(0,'#8f795e88');edge.addColorStop(.45,'#62573c');
        edge.addColorStop(.7,'#473e33');edge.addColorStop(1,'#405650');
        g.fillStyle=edge;g.fill();
        for(let t=-23;t<=23;t+=3){
          const s=wave(t*4+r,c*4-t);
          g.fillStyle=s>0?'#ded4ac97':'#3e382d9f';
          g.beginPath();g.ellipse(t,s*2-2,1.7+Math.abs(s),1.6,0,0,Math.PI*2);g.fill();
        }
        // 水格凹角以圓弧連接，不改變玩家能通過的寬度。
        const nx=dy, ny=-dx;
        if(z.rows[r+ny]?.[c+nx]===':' && z.rows[r+dy+ny]?.[c+dx+nx]===':'){
          g.beginPath();g.moveTo(2,0);g.quadraticCurveTo(21,6,23,19);g.lineTo(27,-2);g.closePath();
          g.fillStyle='#645a47';g.fill();
          g.beginPath();g.ellipse(18,3,5,3,.55,0,Math.PI*2);
          g.fillStyle='#a2956c';g.fill();
        }
        g.restore();
      }
    }
  }
}

export function paint(g: G,z: Zone) {
  if(z.id==='old-ferry' && z.objects.some(o=>o.id==='stone-steps'))ferry(g);
  if(z.id==='turnback-reef' && z.objects.some(o=>o.id==='wreck'))reef(g,z);
  if(z.id==='lamp-harbor-quay' && z.objects.some(o=>o.id==='crane')) {
    g.fillStyle='#53463240';g.fillRect(30*T,18*T,3*T,4*T);
    g.strokeStyle='#fff9ddda';g.lineWidth=3;
    g.strokeRect(30*T+2,18*T+2,3*T-4,4*T-4);
  }
  if(z.id==='three-lamps-harbor' && z.objects.some(o=>o.id==='boat-shed')) {
    // 木料貼著船棚東牆，留出北面整格的取箱位置。
    for(let j=0;j<2;j++) {
      const x=19*T+4, y=(11+j)*T+1;
      g.fillStyle='#32242088';g.fillRect(x,y+3,42,45);
      for(let i=0;i<6;i++){
        const u=x+i*6;
        g.fillStyle=i%2?'#835633':'#975f35';g.fillRect(u,y+i%3,6,42);
        g.fillStyle='#deb375';g.fillRect(u,y+i%3,1,42);
        g.fillStyle='#4e3424';g.fillRect(u+5,y+i%3,1,42);
      }
      for(const h of [8,32]){
        g.fillStyle='#443221';g.fillRect(x-1,y+h,38,4);
        g.fillStyle='#c0a274';g.fillRect(x-1,y+h,38,2);
      }
    }
    const shadow=g.createRadialGradient(17.5*T,13*T,2,17.5*T,13*T,61);
    shadow.addColorStop(0,'#30231997');shadow.addColorStop(1,'#392c2100');
    g.fillStyle=shadow;g.fillRect(16*T,13*T-12,3*T,26);
  }
}
