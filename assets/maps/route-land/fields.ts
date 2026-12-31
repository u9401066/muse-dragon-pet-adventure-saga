import { HALF, sample, SCALE, type Realm } from '../../../src/engine/realm.ts';
import type { Term } from '../../map/daylight/calendar.ts';
import { wheatBed } from '../../../src/ui/world/crops.ts';
import { route } from './route.ts';

type Brush = CanvasRenderingContext2D;
interface Plot { x: number; y: number; rx: number; ry: number; seed: number; kind: 'coast' | 'rice' | 'tea' | 'wheat'; upland?: boolean; place?: string }
const { abs, min, max, hypot, floor, sin } = Math;
const plots = new WeakMap<Realm, Plot[]>();

// 順著同一條坡面種兩列矮茶樹。前排遮住後排的根，兩畦之間留一條採茶的土路。
// 採用已載入的茶樹原圖，只有茶園的地磚會畫，田界和其他作物維持原樣。
function teaRow(g:Brush, tea:HTMLImageElement, term:Term, width:number, depth:number,
  edge:(x:number)=>number, t:(k:number,n:number)=>number, row:number, upland:boolean) {
  const fresh=term==='second' && (!upland || t(row,873)>.5);
  const bloom=term==='first';
  for (const side of [0,1]) {
    const offset=depth*(side===0 ? .50 : .11);
    const line=new Path2D();
    for(let x=-width;x<width+7;x+=7)line.lineTo(x,edge(x)-offset);
    g.lineWidth=depth*.30;
    g.strokeStyle='#141e12b5';
    g.stroke(line);
    for(let x=-width,k=0;x<width+8;k++){
      const roll=(n:number)=>t(k,5300+row*31+side*11+n);
      const span=27+roll(0)*17;
      const height=span*(.63+.21*roll(1));
      const a=x+roll(2)*4,b=edge(a)-offset+roll(3)*4;
      const gap=roll(4)<.07;
      x+=gap?span*.92:span*.54;
      g.drawImage(tea,a-span*.5,b-height*.83,span,height);
      // 嫩芽長在葉面受光處，白花只散落在少數枝頭。
      g.fillStyle=fresh?'#d3eb77c9':'#c0c96894';
      for (let j=0;j<3;j++) {
        const u=a+(j-1)*span*.18, v=b-height*(j===1 ? .65 : .52);
        g.beginPath();g.ellipse(u,v,1.9,.72,roll(j+5)-1,0,7);g.fill();
      }
      if (bloom && roll(8)<.37) {
        g.fillStyle='#fff4d6';g.beginPath();g.arc(a,b-height*.38,1.45,0,7);g.fill();
        g.fillStyle='#e9ae2a';g.fillRect(a-.6,b-height*.38-.6,1.2,1.2);
      }
    }
  }
}

/** 田埂落在大道外的平地，邊界往外多留一圈。只記位置，並不留住圖塊。 */
function farmland(realm: Realm): Plot[] {
  const cached = plots.get(realm);
  if (cached) return cached;
  const all: Plot[] = [];
  const city = realm.k.center.at[1];
  for (const [branch, road] of route(realm).lines.entries()) {
    let previous = 0;
    for (let i = 12; i + 5 < road.length; i++) {
      const [u, v] = road[i]!;
      if (abs(v - previous) < 5.8 || abs(v - city) < 12) continue;
      previous = v;
      const seed = branch * 1024 + i, side = sample(i, branch, 51) > .5 ? 1 : -1;
      for (const s of [side, -side]) {
        const t = (k: number) => sample(seed, s, k);
        if (t(1) < (s === side ? .13 : .7)) continue;
        const rx = 100 + 69 * t(2), ry = 57 + 36 * t(3);
        const a = u + s * (rx / SCALE + 1.95 + 2.55 * t(4)), b = v + t(5) - .5;
        const margin = hypot(rx + 15, ry + 35) / SCALE;
        if (realm.verge(a, b, 6) < margin || !realm.dryLand(a, b, margin) || realm.massif(a, b) > .22) continue;
        if (realm.stops.some(q => hypot(a - q.at[0], b - q.at[1]) < margin + 7)
          || realm.stations.some(q => hypot(a - q.at[0], b - q.at[1]) < margin + 5)
          || realm.spots.some(q => hypot(a - q.at[0], b - q.at[1]) < margin + 3)) continue;
        const kind = b > city + 192 ? 'coast' : b < city - 63 || t(6) < .27 ? 'tea' : 'wheat';
        // 手機在路心時看得見第一排田埂。試著往路肩靠，彎道或支路太近就退回原來的位置。
        let center = a;
        for (let gap = 1.48 + t(8) * .45; gap < abs(a - u) - rx / SCALE; gap += .48) {
          const c = u + s * (rx / SCALE + gap);
          if (!realm.dryLand(c, b, margin) || realm.massif(c, b) > .22 ||
              realm.stops.some(q => hypot(c - q.at[0], b - q.at[1]) < margin + 7) ||
              realm.stations.some(q => hypot(c - q.at[0], b - q.at[1]) < margin + 5) ||
              realm.spots.some(q => hypot(c - q.at[0], b - q.at[1]) < margin + 3)) continue;
          let clear = true;
          for (let dy = -ry - 35; clear && dy < ry + 47; dy += 12)
            if (realm.verge(c, b + dy / SCALE, 6) <= (rx + 20) / SCALE) clear = false;
          if (clear) { center = c; break; }
        }
        all.push({ x: center * SCALE, y: b * SCALE, rx, ry, seed: seed * s, kind, place: branch===0?'castle-north':'castle-south' });
      }
    }
  }
  plots.set(realm, all);
  return all;
}

export function plotsAt(realm: Realm, X: number, Y: number, tile: number) {
  return farmland(realm).filter(p => abs(p.x - X - tile / 2) <= tile / 2 + p.rx + 32
    && abs(p.y - Y - tile / 2) <= tile / 2 + p.ry + 48);
}
export function cultivated(fields: Plot[], x: number, y: number) {
  return fields.some(p => abs(p.x - x) <= p.rx && abs(p.y - y) <= p.ry + 7);
}

// 洛恩以四段故事表現一輪農事。分開水面、稻葉和穗，插秧時看得到田水，割完剩短稈。
const riceColours = {
  second: ['#405f54', '#a1c8be', '#2d682e', '#b8ce52'],
  summer: ['#40532d', '#809b3b', '#315514', '#afc75b'],
  first: ['#88642b', '#d4aa4f', '#936217', '#ffda68'],
  winter: ['#493a29', '#95714e', '#563719', '#d8b37b'],
} as const;
const teaColours = {
  second: ['#3f5724', '#8baf49', '#b3cd54'],
  summer: ['#223719', '#53843c', '#82ae44'],
  first: ['#35481d', '#7e9239', '#adc059'],
  winter: ['#293528', '#626d41', '#799155'],
} as const;

function riceRow(g: Brush, term: Term, w: number, depth: number, edge: (a:number)=>number,
  noise: (n:number)=>number) {
  const [, , dark, light] = riceColours[term];
  const shadow = new Path2D(), stalks = new Path2D(), tips = new Path2D(), glints = new Path2D();
  if (term==='summer' || term==='first') {
    // 稻葉長密後，前後叢交疊。風過的地方幾叢一起傾斜，垂穗頂端只留細碎的反光。
    // 每片田以固定種子取樣，跨磚時同一株的筆觸仍會接上。
    const ripe=term==='first', phase=noise(-1)*6.28, shade=new Path2D();
    const rows=max(3,Math.round(depth/9));
    let n=0;
    const pick=()=>noise(n++);
    for (let row=0;row<rows;row++) {
      for (let x=-w+pick()*6;x<w;x+=3.5+pick()*5.5) {
        const y=edge(x)-(row+pick()*.85)*depth/rows;
        const gust=sin(x/21+phase+row*.43);
        const lean=gust*3.3+pick()*4-1.6, high=7+pick()*6+gust;
        shadow.moveTo(x-2,y);shadow.lineTo(x+3+pick()*2,y-2);
        const count=2+floor(pick()*3);
        for (let j=0;j<count;j++) {
          const sway=lean+pick()*8-4, a=x+sway, b=y-high*(.54+pick()*.65);
          const bend=pick()>.5 ? 1 : -1, base=x+pick()*4-2;
          const leaf=j===0 ? shade : stalks;
          leaf.moveTo(base,y);
          leaf.quadraticCurveTo(base+bend*1.8,(b+y)*.5,a,b);
          if (ripe) {
            const dir=sway>0 ? 1 : -1, length=dir*(1.6+pick()*3.3);
            const droop=1+pick()*3.2;
            const ear=pick()>.22 ? tips : shade;
            ear.moveTo(a,b); ear.quadraticCurveTo(a+length*.76,b-1.5,a+length,b+droop);
            if (pick()>.48) {
              glints.moveTo(a+.35*length,b-.45);
              glints.lineTo(a+.7*length,b+droop*.18);
            }
          } else {
            const blade=pick()>.76 ? glints : tips;
            blade.moveTo(a,b); blade.lineTo(a-sway*.35,b+1.4+pick()*3.4);
          }
        }
      }
    }
    for(const [path,width,ink] of [
      [shadow,3.6,'#37251044'],[shade,1.9,ripe?'#79511d9e':'#29451cb5'],
      [stalks,1.65,ripe?'#c2842aba':'#658b28c7'],[tips,ripe?1.8:1.35,ripe?'#edbe54d9':'#98b43ecf'],
      [glints,1.15,ripe?'#ffe698e6':'#cfdd74db'],
    ] as const) {
      g.lineWidth=width; g.strokeStyle=ink; g.stroke(path);
    }
    return;
  }
  const spring=term==='second', gap=spring ? 12 : 10;
  // 插秧與割後留下的短稈，仍看得出原來的行距。
  for (let row = 0, k = 0; row < 3; row++) {
    for (let a = -w + row * 2; a < w; a += gap, k++) {
      const t = noise(k), x = a + 3*t, y = edge(x) - depth * (.08 + row/3) + 3*t;
      const h = spring ? 4 + t*3 : 2 + t*2;
      shadow.moveTo(x-2,y); shadow.lineTo(x+4,y+2);
      stalks.moveTo(x-3,y-h*.74); stalks.lineTo(x,y); stalks.lineTo(x+2,y-h);
      tips.moveTo(x,y-1); tips.lineTo(x-1,y-h);
      if (spring) {
        glints.moveTo(x-5,y+1); glints.lineTo(x-2,y+1);
      }
    }
  }
  g.lineWidth=2.7; g.strokeStyle='#2617094d'; g.stroke(shadow);
  g.lineWidth=1.4; g.strokeStyle=dark; g.stroke(stalks);
  g.lineWidth=spring ? 1.45 : 1; g.strokeStyle=light; g.stroke(tips);
  if (spring) {
    g.lineWidth=1; g.strokeStyle='#f3fbe2b5'; g.stroke(glints);
  }
}

// 麥田圖的四格依序是收割、出苗、抽穗和翻土，裁掉各格上下留白。
const wheatFrames = { first:[0,72], second:[436,72], summer:[0,490], winter:[436,490] } as const;

/** 參照石砌梯田。田埂上緣朝光，背面有石縫和投影。港外換成迎風的草坡與海蝕岩棚。 */
export function terraces(ground: Brush, layer: HTMLCanvasElement, fields: Plot[], art: Record<string, HTMLImageElement>, term:Term='first') {
  if (!fields.length) return;
  // 沿用原有地貌畫布，將田邊逐漸融入山坡。每片都從相同的世界座標裁切。
  const g = layer.getContext('2d')!;
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, layer.width, layer.height);
  g.lineJoin = g.lineCap = 'round';
  for (const { x, y, rx, ry, seed, kind, upland, place } of fields) {
    if (kind === 'wheat') {
      ground.save();ground.translate(x,y);
      // 大道兩側的麥田讓竹筒朝向路肩，聚落有車的旱田沿用原有田畦。
      const terrace = place ? art['wheat-terrace'] : undefined;
      if (terrace?.naturalWidth) {
        const [u,v] = wheatFrames[term];
        const half = rx + 14;
        if (seed > 0) ground.scale(-1,1);
        ground.drawImage(terrace,u,v,436,316,-half,-ry,2*half,2*ry+32);
      } else wheatBed(ground,seed,rx,ry,term,art.grain);
      ground.restore();continue;
    }
    const tide = kind === 'coast', rice = kind === 'rice';
    const t = (k: number, n = 0) => sample(seed, k, n + 391);
    const rows = tide ? 2 + floor(t(17) * 2) : 3 + floor(t(19) * 2), depth = ry * 1.82 / rows;
    const lean = (t(12) - .5) * .43;
    g.save();
    g.translate(224, 150);
    g.save();
    g.scale(rx + 26, ry + 25);
    const shade = g.createRadialGradient(0, 0, .36, 0, 0, 1);
    shade.addColorStop(0, '#241c0f89'); shade.addColorStop(1, '#31220d00');
    if (!rice) { g.fillStyle = shade; g.fillRect(-1, -1, 2, 2); }
    g.restore();
    for (let i = 0; i < rows; i++) {
      const dx = (t(i, 50) - .5) * rx * .27, dy = depth * (i + 1 - rows / 2);
      const w = rx * ((rice ? .79 : .96) + t(i, 51) * .15);
      const edge = (a: number) => dy + a * lean + 8 * sin(a / 38 + seed + i * .38) - 9 * (a / w) ** 2 + 2 * sin(a / 16 + i + seed);
      const path = new Path2D();
      path.moveTo(-w, edge(-w));
      for (let a = -w + 10; a < w; a += 10) path.lineTo(a, edge(a));
      path.lineTo(w, edge(w));
      path.bezierCurveTo(w + 14, edge(w) - 12, w * .95, edge(w) - depth, w * .47, edge(w * .47) - depth);
      path.bezierCurveTo(-.4 * w, edge(0) - depth - 8, -w - 17, edge(-w) - depth, -w, edge(-w));
      path.closePath();
      g.save(); g.translate(dx, 0);
      const height = tide ? 11 + 6 * t(i, 73) : 7 + 4 * t(i, 22);
      g.save(); g.translate(4, height + 4); g.fillStyle = '#2316095d'; g.fill(path); g.restore();
      g.save(); g.translate(0, height); g.fillStyle = tide ? '#514739c9' : '#453723cd'; g.fill(path); g.restore();
      if (rice) {
        g.lineWidth=8; g.strokeStyle='#544727'; g.stroke(path);
        g.lineWidth=5; g.strokeStyle='#ac9e4a'; g.stroke(path);
      }
      const shelf = g.createLinearGradient(0, dy - depth - 4, 0, dy + 3);
      const colours = rice ? riceColours[term] : teaColours[term];
      shelf.addColorStop(0, tide ? '#80684ee6' : colours[0]+'ef');
      shelf.addColorStop(1, tide ? '#ccb986b3' : colours[1]+'ea');
      const hedge=!rice && !tide && art.tea?.naturalWidth;
      g.fillStyle = hedge ? '#454323' : shelf; g.fill(path);
      g.lineWidth = 1.5; g.strokeStyle = tide ? '#d6be8f65' : '#d4bd6864'; g.stroke(path);
      g.save(); g.clip(path);
      // 青綠的水圳只接到自己這塊田。稻田上有天光，茶樹成畦。
      if (!hedge) for (let k = 0; k < 3; k++) {
        const band = new Path2D(), off = 4 + k * depth / 3;
        for (let a = -w; a < w; a += 8) band.lineTo(a, edge(a) - off);
        g.strokeStyle = tide ? '#57433130' : rice ? '#34403345' : '#22341968';
        g.lineWidth = tide ? 1.7 : rice ? 2.5 : 7;
        g.stroke(band);
        g.save(); g.translate(0, -2.5);
        g.lineWidth = 1.4; g.strokeStyle = tide ? '#ead7a420' : rice ? (term==='second'?'#dfedcf7c':'#f4cf863e') : '#b4bd5b69'; g.stroke(band); g.restore();
      }
      if (rice) riceRow(g,term,w,depth,edge,k=>t(k,1100+i));
      // 用短筆觸打散邊界，保留底圖的紙紋。
      if (!hedge) for (let k = 0; k < (rice ? 38 : 145); k++) {
        const a = (2 * t(k, 100 + i) - 1) * w, b = edge(a) - 2 - depth * t(k, 200 + i);
        const light = t(k, 300 + i) > .46;
        g.strokeStyle = light ? (tide ? '#fff1cb70' : rice ? riceColours[term][3]+'70' : teaColours[term][2]+'ad') : '#292e1575';
        g.lineWidth = tide ? 1.2 : 1.65;
        g.beginPath(); g.moveTo(a, b);
        g.lineTo(a + (tide ? 6 : 4 * t(k, 1011 + i) - 2), b - (tide ? 2 * t(k, 389 + i) : 2 + 4 * t(k, 400 + i))); g.stroke();
        if (tide && k % 4 === 0) {
          const rock = art[t(k,814)>.4?'rock-b':'rock-a'];
          const width = 9 + 9 * t(k,810);
          if (rock?.naturalWidth) g.drawImage(rock,a-width/2,b-width*.51,width,width*.65);
        }
      }
      g.restore();
      // 茶樹冠可以越過後排田埂，根部仍在這一畦。避免逐塊裁掉枝梢。
      if (hedge) teaRow(g,art.tea!,term,w-6,depth,edge,t,i,!!upland);
      for (let a = -w + 1, k = 0; a < w; k++) {
        const span = min(w - a, (4 + 8 * t(k, 500 + i)) * (tide ? 1.9 : 1));
        const b = edge(a), c = edge(a + span), h = height * (.44 + .48 * t(k, 600 + i));
        g.beginPath(); g.moveTo(a, b); g.lineTo(a + span, c);
        g.lineTo(a + span - 1, c + h); g.lineTo(a + 1, b + h + 1); g.closePath();
        g.fillStyle = ['#4a3e2ac4','#8b704fbc','#96866cca','#66563ed9'][floor(4 * t(k, 700 + i))]!;
        g.fill(); g.strokeStyle = '#36241471'; g.lineWidth = 1; g.stroke();
        g.fillStyle = tide ? '#dfcaa3b3' : '#c5ba6aab'; g.fillRect(a + 1, b, span * .61, 1.4);
        if (t(k, 51 + i) < .57) {
          const weed = art[tide ? 'reed' : rice ? 'fern' : 'tea'];
          const size = 7 + t(k, 18 + i) * 16;
          if (weed?.naturalWidth) g.drawImage(weed, a - size / 2, b - size * .55, size, size * .86);
        }
        a += max(2, span);
      }
      g.restore();
    }
    if (rice) {
      // 引水的小圳切過田埂，在每層落差留一點白沫。
      const cut = new Path2D(), offset = (t(606) - .5) * rx;
      const bend = (a: number) => offset + 15 * sin(a / 24 + seed) - a * lean + 2 * sin(a / 6 + seed);
      for (let a = -ry; a < ry; a += 3) cut.lineTo(bend(a), a);
      for (const [dx, width, ink] of [[1, 14, '#3029176d'], [-1, 11, '#ccae7076'], [0, 9, '#323425a1'], [1, 7, '#618d88ce'], [2, 3, '#a5bdaa6e']] as const) {
        g.save(); g.translate(dx, 0); g.lineWidth = width; g.strokeStyle = ink; g.stroke(cut); g.restore();
      }
      for (let j = 0; j < 32; j++) {
        const a = (t(j, 619) - .5) * ry * 2, u = bend(a), side = t(j, 620) < .5 ? -1 : 1;
        const plant = art[t(j, 621) < .5 ? 'rock-b' : 'reed'];
        const size = 7 + 10 * t(j, 622);
        if (plant?.naturalWidth) g.drawImage(plant, u + side * (6 + .21 * size) - size / 2, a - size * .6, size, size * .7);
        g.fillStyle = '#e0e8cc63'; g.fillRect(u - t(j, 623) * 2, a, 1 + 4 * t(j, 624), 1);
      }
      for (let j = 0; j < rows; j++) {
        const a = depth * (j + .88 - rows / 2);
        g.fillStyle = '#eeefd6ba'; g.fillRect(bend(a) - 2, a, 6, 1.6);
        g.fillStyle = '#d5e8daaa'; g.fillRect(bend(a + 2), a + 2, 3.5, 2);
      }
    }
    g.save();
    if (!rice) {
    g.scale(rx, ry + 12);
    g.globalCompositeOperation = 'destination-in';
    const veil = g.createRadialGradient(0, 0, .3, 0, 0, 1);
    veil.addColorStop(0, '#000'); veil.addColorStop(.7, '#000000f5'); veil.addColorStop(1, '#0000');
    g.fillStyle = veil;
    g.fillRect(-2.4, -2.6, 4.8, 5.2);
    }
    g.restore();
    g.restore();
    ground.drawImage(layer, 0, 0, 448, 300, floor(x) - 224, floor(y) - 150, 448, 300);
    g.clearRect(0, 0, 448, 300);
  }
  g.restore();
}

/** 把路肩墊高，朝光處露出乾泥，背面貼一層窄影。比原路寬，稍後由路面、水面覆蓋。 */
export function embankment(g: Brush, realm: Realm, X: number, Y: number, tile: number) {
  const road = new Path2D();
  let touched = false;
  for (const line of route(realm).lines) {
    let first = true;
    for (const [u, v] of line) {
      const x = u * SCALE, y = v * SCALE;
      if (abs(x - X - tile / 2) > tile / 2 + 136 || abs(y - Y - tile / 2) > tile / 2 + 136) { first = true; continue; }
      if (first) road.moveTo(x, y); else road.lineTo(x, y);
      first = false; touched = true;
    }
  }
  if (!touched) return;
  for (const [dx, dy, width, ink] of [[6, 8, 18, '#3123141c'], [4, 5, 10, '#3527132f'], [2, 3, 4, '#37220e48'], [-3, -2, 3, '#f2dca044']] as const) {
    g.save(); g.translate(dx, dy); g.lineWidth = HALF.road * SCALE * 2 + width;
    g.strokeStyle = ink; g.stroke(road); g.restore();
  }
}

// 晃動的亮點貼在竹筒落水處。四格各自量到石溝，以免冬耕時水光落在田埂上。
const drops = { first:[182,165-36], second:[180,165-36], summer:[182,372-245], winter:[180,371-245] } as const;
const channels = new WeakMap<Realm, Plot[]>();
export function waterAtTerraces(r: Realm, view: {x:number;y:number;right:number;bottom:number},
  term: Term, seconds: number, lift: (x:number,y:number)=>number, sparkle:(x:number,y:number,phase:number)=>void) {
  let plots=channels.get(r);
  if(!plots) {
    plots=farmland(r).filter(p=>p.kind==='wheat'&&!!p.place);
    channels.set(r,plots);
  }
  const [u,v]=drops[term];
  for(const p of plots) {
    const x=p.x+(p.seed>0?-1:1)*(u/109-1)*(p.rx+14);
    if(x<view.x-12||x>view.right+12)continue;
    const y=p.y-p.ry+v/158*(2*p.ry+32);
    if(y<view.y-12||y>view.bottom+100)continue;
    sparkle(x,y-lift(x,y),(seconds*1.62+abs(p.seed)*.37)%1);
  }
}
