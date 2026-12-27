import type { Zone } from '../../../src/content/schema.ts';
import { TILE } from '../../../src/engine/map.ts';
import { rooms } from './rooms.ts';

const dyes = {
  indigo: ['#293959','#7e89a1','#e5bd79'], wine: ['#772d23','#bf6b42','#ecc879'],
  ocean: ['#184451','#4f8787','#dfb675'], moss: ['#354a35','#788159','#dcb775'],
  reed: ['#866135','#c99a5c','#402015'],
} as const;

/** 室內原地板只在第一次進房建立。在同一張圖上織毯、留稻殼及搬運磨痕。 */
export function finishRoom(el: HTMLCanvasElement, map: Zone, room: string, scale: number) {
  const design = rooms[map.id + '/' + room];
  if (!design || room === 'throne-hall') return;
  const g = el.getContext('2d')!, { floor } = design;
  const [sx,sy] = map.spawn, x = (sx+.5)*TILE, y = (sy+1)*TILE;
  let seed = 1066;
  for (const s of map.id + room) seed = Math.imul(seed, 31) + s.charCodeAt(0);
  const rand = () => (seed = Math.imul(seed,16807) >>> 0) / 4294967296;
  g.save();
  g.setTransform(scale,0,0,scale,0,0);
  // 木梯伸進挑高倉房的閣樓。北牆已有的木樑就是洞口下緣。
  if (room === 'granary-hall' && map.id === 'millstone') {
    const ladder = map.objects.find(o => o.id === 'hall-ladder');
    if (ladder) {
      g.save();
      g.translate((ladder.at[0]+.5)*TILE,10);
      const oak = g.createLinearGradient(0,0,0,48);
      oak.addColorStop(0,'#100c07'); oak.addColorStop(.75,'#342314'); oak.addColorStop(1,'#593a21');
      g.fillStyle=oak; g.fillRect(-31,1,62,44);
      for (const x of [-37,30]) {
        g.fillStyle='#3e2618';g.fillRect(x,0,7,46);
        g.fillStyle='#a8754880';g.fillRect(x+1,0,1,46);
      }
      for (const y of [0,42]) {
        g.fillStyle='#301c10'; g.fillRect(-40,y,80,7);
        g.fillStyle='#815935'; g.fillRect(-40,y,80,2);
        g.fillStyle='#170e08'; g.fillRect(-40,y+6,80,1);
        for (const x of [-34,34]) {
          g.beginPath();g.arc(x,y+3,1.5,0,Math.PI*2);g.fill();
        }
      }
      g.restore();
    }
  }
  const path = new Path2D();
  for (const [r,row] of map.rows.entries()) for (const [c,t] of [...row].entries())
    if (t === '_' || t === ':') path.rect(c*TILE,r*TILE,TILE,TILE);
  g.clip(path);
  if (floor === 'dust' || floor === 'straw' || floor === 'slate') {
    // 搬運時磨過的痕跡順著門向內，留出地面原有石紋。
    g.translate(x,y);
    for (let i=0;i<90;i++) {
      g.fillStyle = i%3 ? '#eebf7521' : '#2f1d1060';
      g.fillRect((i%2?-1:1)*(21+rand()*10),-rand()*TILE*(sy-1),.5+rand(),-rand()*29);
    }
    if (floor === 'straw') {
      for (const o of map.objects) if (/sacks|straw|measure-box|stone/.test(o.sprite)) {
        const cx = (o.at[0]+(o.size?.[0]??1)/2)*TILE-x, cy=(o.at[1]+1)*TILE-y;
        for (let i=0;i<72;i++) {
          const dx = (rand()-.5)*106, dy = rand()*rand()*57;
          g.save(); g.translate(cx+dx,cy+dy); g.rotate(rand()*Math.PI);
          const length = rand()*4+1;
          g.fillStyle='#25150671'; g.fillRect(.5,.5,length,1.5);
          g.fillStyle= i%2 ? '#f5d692a0' : '#d19138cb'; g.fillRect(0,0,length,.9);
          g.restore();
        }
      }
    }
  } else {
    const [base, trim, light] = dyes[floor];
    const w = floor === 'reed' ? 84 : 96, h = Math.min(floor === 'reed' ? 146 : 196, (sy-2)*TILE);
    g.translate(x-w/2, y-h);
    g.fillStyle='#24120691'; g.fillRect(2,3,w,h);
    g.fillStyle=base; g.fillRect(0,0,w,h);
    for(let i=0;i<h;i+=1.5) {
      g.fillStyle=i%3 ? '#fce0a722' : '#291c163a'; g.fillRect(0,i,w,.8);
    }
    for (let i=0;i<w;i+=2) {
      g.fillStyle = rand()>.5 ? '#ffe69d14' : '#170e091c';
      g.fillRect(i,0,1,h);
      g.fillStyle=trim; g.fillRect(i,-2-rand()*3,1,5);
    }
    const lozenge = (a:number,b:number,d:number,color:string) => {
      g.save(); g.translate(a,b); g.scale(1,.73); g.rotate(Math.PI/4);
      g.fillStyle=color; g.fillRect(-d,-d,2*d,2*d); g.restore();
    };
    for (const margin of [2,5,12,14]) {
      g.lineWidth=margin===5?2:1; g.strokeStyle=margin===5?light:trim;
      g.strokeRect(margin,margin,w-2*margin,h-2*margin);
    }
    for (let i=9;i<h-7;i+=9) for (const a of [9,w-9]) lozenge(a,i,1.6,trim);
    for(let row=h/2;row<h-18;row+=32) for (const mid of row===h/2?[row]:[row,h-row]) {
      const d = row===h/2 ? 15 : 9;
      lozenge(w/2,mid,d,trim); lozenge(w/2,mid,d-2,base); lozenge(w/2,mid,d/3,light);
    }
    const shade=g.createLinearGradient(0,0,w,h);
    shade.addColorStop(0,'#efbf7e0a');shade.addColorStop(1,'#160f0a72');
    g.fillStyle=shade; g.fillRect(0,0,w,h);
  }
  g.restore();
}
