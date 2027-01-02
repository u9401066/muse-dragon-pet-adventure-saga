import { rooms } from '../rooms069/rooms.ts';
import { indoorOffsets, indoorProps } from '../interior/sheet.ts';
import { paintDistrict } from './district.ts';
import { dryBed } from '../paths049/dry-bed.ts';
import { paintContact } from '../../maps/grounding/contact.ts';
import { fixedFoot, scaledTree, streetRoot, townFeet } from './contact.ts';
import { drawCourts } from './footings.ts';
import { craft } from '../town-life/craft.ts';
import { layout } from '../town-life/layout.ts';
import { sheet } from '../town-life/atlas.ts';
import { vergeOf } from '../../maps/turns/shoulder.ts';
import { pieces } from '../route-depth/banks.ts';
import { stampTree } from '../horizon/grove.ts';
import { canopyShade } from '../horizon/foothills.ts';
/** 城鎮地貌沿用原始格子。只在建立場景時繪一次，所有道路、門口及任務範圍仍由地圖決定。 */
import type Phaser from 'phaser';
import type { Zone } from '../../../src/content/schema.ts';
import type { Sheetlike } from '../../../src/ui/world/board.ts';
import { kindOf } from '../../../src/engine/streets.ts';
import { streetOf } from '../streets/index.ts';
import { TILE as T } from '../../../src/engine/map.ts';
import { edgesOf, townKey, towns } from './scenery.ts';
import { masonry } from '../verge/masonry.ts';
import { buildingShade } from '../verge/shade.ts';
import { fringe } from '../verge/fringe.ts';
import { frosted, frosty } from '../verge/frost.ts';
import { softenJoins } from '../sightline/paving.ts';
import { paintWaterBed } from '../motion/water.ts';
import { surface } from '../terrain048/terrain.ts';

type Mark = [key: string, col: number, row: number, width: number];
// 座標是物件底邊中央，用小數落在路肩或牆腳。野生動物只作遠景。
const marks: Record<string, Mark[]> = {
  millstone: [
    ['leopard-cat', 10.04, 21.96, 43], ['night-heron', 3.4, 16.92, 26],
    ['logs', 1.48, 10.05, 33], ['lily', 9.64, 18.32, 27], ['reed', 12.18, 16.52, 28],
  ],
  everlight: [['pots', 22.96, 28.16, 28], ['tea', 23.23, 27.94, 26]],
  'three-lamps-harbor': [['rope', 13.2, 7.3, 29], ['rope', 16.94, 17.87, 29], ['otter', 13.55, 19.53, 43]],
  'thunder-cliff': [['logs', 7.37, 12.08, 38], ['logs', 4.9, 4.12, 31]],
  'silent-granary': [['roots', 6.59, 17.49, 41], ['logs', 10.68, 19.65, 48]],
  'crossroads-inn': [['logs', 6.29, 6.19, 43], ['logs', 17.12, 7.12, 34]],
  'sealed-library': [['pots', 5.28, 10.22, 36], ['pots', 14.73, 10.23, 36]],
};

export function finishFloor<S extends Sheetlike>(el: S, zone: Zone, room: string | null,
  north: number, textures: Phaser.Textures.TextureManager, side=0, scale=2): S {
  const art = towns[zone.id];
  if (!art) return el;
  // 雪地上的影子是淡藍色，黑影會像髒掉的一塊
  const snow = zone.ground==='snow';
  const g = el.getContext('2d')!, h = zone.rows.length, w = zone.rows[0]!.length;
  g.save();
  g.setTransform(scale, 0, 0, scale, side * T * scale, north * T * scale);
  let seed = 1729;
  const rand = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296;
  const at = (x: number, y: number) => zone.rows[y]?.[x] ?? '';
  // 整片地面分幾塊畫時，落在別塊的筆畫不必送出去。亂數照抽，位置才不會變。
  const here = (x: number, y: number, a: number, b: number) =>
    !el.holds || el.holds((x+side*T)*scale, (y+north*T)*scale, a*scale, b*scale);
  // 漸層都是單位圓，形狀交給縮放，同一種顏色只要做一次。
  const inks = new Map<string, CanvasGradient>();
  const dab = (x: number, y: number, a: number, b: number, color: string) => {
    let grad = inks.get(color);
    if (!grad) {
      grad = g.createRadialGradient(0,0,0,0,0,1);
      grad.addColorStop(0,color); grad.addColorStop(1,color.slice(0,7)+'00');
      inks.set(color, grad);
    }
    g.save(); g.translate(x,y); g.scale(a,b);
    g.fillStyle = grad; g.fillRect(-1,-1,2,2); g.restore();
  };
  const wash = (x: number, y: number, a: number, b: number, color: string) => {
    if (here(x-a, y-b, a*2, b*2)) dab(x,y,a,b,color);
  };
  const stamp = (key: string, x: number, y: number, width: number, foot=.95, flip=false, col?:number, row?:number) => {
    const id = townKey('town-' + key, snow);
    if (!textures.exists(id)) return;
    const plain = textures.get(id).getSourceImage() as HTMLImageElement, img = !snow ? plain : frosty(zone.id, key) ? frosted(plain) : key.startsWith('bank-') ? frosted(plain, 'plot') : plain;
    if (col !== undefined && row !== undefined && foot === .96) {
      const tree = scaledTree(zone, {id:key,x,y,width,flip}, img, 'outskirts');
      x = tree.x; y = tree.y; width = tree.width;
    }
    const height = width * img.height / img.width;
    if (!here(x-width, y-foot*height-width, width*2, height+width*2)) return;
    g.save(); g.translate(x,y); if (flip) g.scale(-1,1);
    if (foot > .8) {
      const c = Math.floor(x/T), r = Math.floor(y/T);
      const [kind, span, center, bottom] = streetRoot(key);
      if (!wet(c,r)) paintContact(g, { x: (center - .5) * width, y: (bottom - foot) * height, width: width * span, kind,
        surface: paved(c,r) ? 'stone' : snow ? 'snow' : 'grass', seed: Math.round(x+y), strength: .75 });
    }
    if(col!==undefined && row!==undefined)stampTree(g,img,width,height,foot,key,zone.id,'edge',col,row,scale);
    else g.drawImage(img,-width/2,-foot*height,width,height);
    g.restore();
  };

  // 門內保留家具與通行空間。在入口放一條窄織毯，石窖沿用石階。
  if (room) {
    if (room === 'throne-hall' && zone.id === 'everlight' && textures.exists('town-hall')) {
      g.drawImage(textures.get('town-hall').getSourceImage() as HTMLImageElement, 0, 0, w*T, h*T);
      wash(6.5*T, 3*T-4, 37, 10, '#22130ece');
      g.restore();
      return el;
    }
    const ship = rooms[zone.id+'/'+room]?.heel !== undefined;
    masonry(g, zone, textures, ship);
    const [sx,sy] = zone.spawn, x = (sx + .5)*T;
    const dye = ({millstone:'#8c4224', everlight:'#813022', 'three-lamps-harbor':'#245666',
      'thunder-cliff':'#904433', 'sealed-library':'#3e5147'} as Record<string,string>)[zone.id] ?? '#74512c';
    for (let r=sy; !ship && r>=Math.max(0,sy-2) && at(sx,r)==='_'; r--) {
      const y = r*T;
      g.fillStyle=dye+'c9'; g.fillRect(x-22,y,44,T);
      for (const d of [-19,-16,15,18]) { g.fillStyle='#efc680a4'; g.fillRect(x+d,y,1,T); }
      for (let k=0;k<3;k++) {
        g.save(); g.translate(x,y+8+k*16); g.rotate(Math.PI/4); g.strokeStyle='#eac58581';
        g.strokeRect(-4,-4,8,8); g.restore();
      }
    }
    for (const o of zone.objects) {
      if (indoorOffsets[o.id]?.[1]) continue;
      const prop = indoorProps['detail-'+o.id];
      const cx=(o.at[0]+(prop ? o.size?.[0]??1 : 1)/2)*T, cy=(o.at[1]+1)*T;
      if (!fixedFoot(zone,o,true) && o.kind !== 'npc' && !o.buried) wash(cx+3,cy-4,29,9,'#22130ec7');
      if (o.sprite==='candles' || (o.sprite==='hearth' && !prop)) wash(cx,cy,79,35,'#ffba5266');
    }
    g.restore(); return el;
  }

  // 廣場的石板比街上的大一號。紋理沿用城內座標，跨格保持接縫連續。
  // 路通到地圖邊緣時，外框照最邊上那一格接著鋪，出口才不會有一條直縫。
  if (art.extras?.includes('paving') && textures.exists('town-paving')) {
    const paving = textures.get('town-paving').getSourceImage() as HTMLImageElement;
    const low = Math.round(el.height / (scale*T)) - north, boundary = zone.id === 'everlight' ? 16 : low;
    const rim = (c: number, r: number) => at(Math.max(0, Math.min(w-1, c)), Math.min(h-1, r));
    for (const [from, to, span] of [[0,boundary,5*T],[boundary,low,3*T]] as const) {
      if (from >= to) continue;
      g.save();
      g.beginPath();
      for (let r=from;r<to;r++) for (let c=-side;c<w+side;c++) {
        if (rim(c,r) === ':') g.rect(c*T, r*T, T, T);
      }
      g.clip();
      g.globalAlpha = .68;
      for (let y=from*T; y<to*T; y+=span) for (let x=-Math.ceil(side*T/span)*span; x<(w+side)*T; x+=span) {
        g.drawImage(paving, x, y, span, span);
      }
      g.restore();
    }
  }
  // 外緣也會蓋上灌木，先備好每格的材質。
  const land = surface(zone,h), wet = land.is('water'), paved = land.is('flag','cobble');
  fringe(g, zone, north, Math.round(el.height / (scale*T)) - north - h, wash, stamp, side);

  // 巷道底色隨地景變化。碎石與淺溝已沿泥路外緣繪製。
  const sea=zone.water==='sea', low=edgesOf(zone);
  const limit = vergeOf(zone);
  // 站在水裡的石頭，底下也是同一片水
  const blocked = new Set(zone.objects.map(o=>o.at.join(',')));
  for (let r=0;r<h;r++) for(let c=0;c<w;c++) {
    const tile=at(c,r), x=c*T, y=r*T;
    if (tile==='=') {
      wash(x+22,y+24,61,39,snow?'#6153474a':sea?'#e0b06248':'#a36c333d');
    }
    if (tile===':' && (c*17+r*19)%4===1) wash(x+21,y+21,32,20,'#62503c2e');
    if (tile==='.' && !blocked.has(c+','+r)) {
      const rim=[at(c-1,r),at(c+1,r),at(c,r-1),at(c,r+1)].some(t=>['T','H','#','=','~',':'].includes(t));
      if (rand() < (snow ? .065 : rim ? .32 : .08)) {
        const id = low[Math.floor(rand()*low.length)]!;
        const px=x+14+rand()*20, py=y+22+rand()*23;
        const size=Math.min(limit(c,r),(snow?12:18)+rand()*(rim?19:10)), flip=rand()<.5;
        if (size) stamp(id,px,py,size,.94,flip);
      }
    }
    if (tile==='#' && zone.water!=='mist' && wet(c,r)) wash(x+26,y+24,52,42,sea?'#15516a9e':'#2066658f');
    if (tile==='~' && zone.water!=='mist') {
      wash(x+26,y+24,52,42,sea?'#15516a9e':'#2066658f');
      for (let i=0;i<10;i++) {
        g.fillStyle=i%3?'#bcf3e347':'#1d514838';
        g.fillRect(x+rand()*39,y+8+rand()*37,2+rand()*9,.3+rand());
      }
      for (const d of [-1,1]) {
        if (!at(c,r+d)||['~','B'].includes(at(c,r+d))) continue;
        const deep=d===1;
        const id=sea?'tideline':['bank-a','bank-b','bank-c'][(c+r+(deep?1:0))%3]!;
        stamp(id,x+24,y+(deep?53:8),sea?84:108,.56,rand()<.5);
      }
    }
  }
  paintWaterBed(g, zone, side, Math.round(el.height / (scale*T)) - north);
  dryBed(g,zone);
  softenJoins(g, zone);
  // 屋基和泥路的交界是直的。草地上看不出來，雪地上會露出直線和直角，堆一點雪蓋過去。門開在南面，南面不堆
  // 四周整片石板的房子，石板一直鋪到屋底下，沒有交界，堆了雪反而多一圈白邊
  if (snow) for (let r=0;r<h;r++) for (let c=0;c<w;c++) {
    if (at(c,r)!=='H' || paved(c,r)) continue;
    for (const [dx,dy] of [[1,0],[-1,0],[0,-1]] as const) {
      if (!'=:'.includes(at(c+dx,r+dy)||' ')) continue;
      for (let i=0;i<4;i++) {
        const along=(i+.5)*T/4+rand()*8-4, off=rand()*7-3;
        wash((c+.5)*T+dx*(T/2+off)+(dy?along-T/2:0),(r+.5)*T+dy*(T/2+off)+(dx?along-T/2:0),15+rand()*13,12+rand()*9,'#dfe5ecd8');
      }
    }
  }
  // 塔院的矮牆、水槽和木廊壓在雪堆上面，雪只留在牆外
  drawCourts(g, zone, textures);
  paintDistrict(g,zone);
  buildingShade(g, zone, textures);
  canopyShade(g, zone, textures);
  const press = townFeet(g, zone, here, wet, paved, textures);
  for (const o of zone.objects) {
    if (o.kind!=='building'||!o.size) continue;
    const [a,b]=o.size, x=(o.at[0]+a*.5)*T, y=(o.at[1]+b)*T;
    if (art.houses[o.id] === 'great-gate') {
      // 南門中間兩格可通行。石塔各自接地，門洞深處側牆較暗，兩端接回街面。
      const shade = snow ? '#38435c8c' : '#231d27a6';
      for (const side of [-1,1]) {
        wash(x + side * 2.52*T, y, 1.7*T, 19, shade);
        wash(x + side * 1.07*T, y - 1.38*T, .79*T, 1.87*T, shade);
      }
      wash(x, y - 1.46*T, 1.9*T, 2.12*T, snow ? '#33416061' : '#261e3152');
    } else if (!fixedFoot(zone,o,false)) wash(x+9,y,a*T*.63,19,snow?'#38435c8c':'#30221bc9');
    if (!snow) for (const edge of [-1,1]) stamp(art.edges[0]!,x+edge*(a*T*.48),y+5,22,.95,edge===1);
  }
  // 背景房屋的地基：屋前踩實的泥土，牆腳壓一道短影，牆角長草。
  const yard = low.find(id => id !== 'lily');
  for (const { art: code, at: [c,r], flip } of streetOf(zone.id).houses) {
    const { size: [a,b], tall } = kindOf(code), x=(c+a/2)*T, y=(r+b)*T;
    if (!tall) continue;
    const edge = (dx: number, dy: number, width: number, strength = 1) =>
      press({x:x+dx, y:y+dy, width, strength, kind:'house', surface:paved(c,r+b-1)?'stone':snow?'snow':'grass', seed:c*31+r+dx},r+b-1);
    if (tall > 2) wash(x,y+10,a*T*.52,24,snow?'#63759842':'#6b4c2c66');
    // 三戶連棟各壓一小段陰影。轉角那一面牆往後收，屋腳與牆角的草跟著翻面。
    const corner = /^(city|ridge)\/side-[ab]$/.test(code), side = flip ? -1 : 1;
    if (corner) {
      edge(-side*17, 0, 60);
      edge(side*27, -5, 39, .88);
    } else if (code.includes('/row-')) {
      for (const i of [-1,0,1]) edge(i*a*T/3, 0, a*T*.31);
    } else edge(0, 0, a*T*.84);
    if (!snow && yard) for (const dir of [-1,1]) stamp(yard,x+dir*a*T*.47,y+(corner&&dir===side?-4:4),20+(c*5+r*3&7),.95,dir===1);
  }
  if (zone.id === 'millstone' || zone.id === 'everlight') {
    // 在峭壁底下留下陰溼的土坡。幾叢臺灣百合和林下灌木順著坡腳長。
    for (let c=0; c<w; c++) {
      if (at(c,1)!=='#' || at(c,2)!=='.') continue;
      const x=(c+.5)*T;
      wash(x,2*T-5,66,27,snow?'#8496b48c':'#26321cea');
      stamp('tea',x+11,2*T+8,24+(c*11)%19,.94,c%2===0);
      if (c%3===2 && !snow) stamp('lily',x-9,2*T+4,19,.94,true);
    }
  }
  if(zone.id==='millstone') {
    // 延伸屋後坡地到林下，遮住糧倉後方露出的矩形地基。只處理不可走的格子。
    for (let r=0;r<4;r++) for (let c=0;c<w;c++) {
      if (at(c,r)!=='#') continue;
      const x=(c+.5)*T, y=(r+1)*T;
      wash(x,y-14,64,45,snow?'#c3cfdfe0':'#364726ee');
      if (at(c,r+1)==='#') continue;
      wash(x,y+5,60,31,snow?'#d9e1ebe0':'#58602eed');
      stamp(c%3===0?'tea':'fern', x-9, y+7, 32+(c*7)%21,.94,c%2===0);
      stamp('fern',x+14,y+9,26+(c*13)%19,.96,c%3===0);
    }
    wash(389,731,89,62,'#0e322ee0');
    stamp('bridge',8*T,15*T,138,.5);
  }
  if (zone.id === 'three-lamps-harbor') {
    // 棧橋有岔路。每一格都沿用原有 B 格，外圍才繪繫纜樁。
    for(let r=0;r<h;r++) for(let c=0;c<w;c++) if(at(c,r)==='B'){
      const x=c*T,y=r*T;
      stamp('jetty-planks',x+24,y+12,49,.5);
      stamp('jetty-planks',x+24,y+36,49,.5,true);
      for (const dir of [-1,1]) if(at(c+dir,r)==='~') {
        const u=x+24+dir*22;
        g.fillStyle='#473124';g.fillRect(u-3,y,6,48);
        g.fillStyle='#b0834d';g.fillRect(u-2,y,2,48);
        g.fillStyle='#432b1c';g.fillRect(u-5,y+9,10,14);
        g.fillStyle='#d8ae76';g.fillRect(u-4,y+9,8,6);
      }
    }
    stamp('jetty',10*T,19.48*T,120,.5);
    // 西側淺灘，石滬在兩段棧橋之間。每塊石頭下方的水紋朝同一側。
    for(let i=0;i<=34;i++) {
      const a=1.86+i*.145, x=280+Math.cos(a)*79, y=932+Math.sin(a)*36;
      wash(x+2,y+4,14,8,'#203935c9');
      for(let j=0;j<2;j++) {
        const u=x+rand()*4-2, v=y+rand()*3-2-j*5, d=4+rand()*4;
        g.fillStyle=j?'#4b4540':'#303638';g.beginPath();g.ellipse(u,v,d,d*.64,-.13,0,Math.PI*2);g.fill();
        g.fillStyle=j?'#938674':'#716e65';g.beginPath();g.ellipse(u-.5,v-1.8,d*.91,d*.44,-.13,0,Math.PI*2);g.fill();
        g.fillStyle='#ded3b6b3';g.fillRect(u-d*.55,v-d*.54,d*.9,.9);
      }
      if(i%2) { g.fillStyle='#b2e3db99';g.fillRect(x-4,y+6,11,.9); }
    }
  }
  // 物件底下烘一層短影，夜裡收起長影時仍與地面接實。
  for (const [kind, col, row, width] of pieces[zone.id] ?? []) {
    const x = col * T, y = row * T;
    press({x,y,width:width*.78,kind:kind==='fern'?'grass':kind==='stone'?'stone':'prop',
      surface:snow?'snow':'grass',seed:x+17*y},Math.floor(y/T));
    if (kind === 'sheaf') {
      for (let i = 0; i < 9; i++) {
        g.save();
        g.translate(x + (rand() - .5) * width, y + rand() * 5);
        g.rotate((rand() - .5) * 1.3);
        g.fillStyle = i % 3 ? '#c69b4dc2' : '#674424a0';
        g.fillRect(-2, 0, 2 + rand() * 4, .8);
        g.restore();
      }
    }
  }
  for (const [key,col,row,width] of marks[zone.id]??[]) stamp(key,col*T,row*T,width);
  if (textures.exists(sheet)) for (const [kind,x,y,width] of layout[zone.id] ?? [])
    craft(g,kind,x,y,width,x*83+y*239);
  if (zone.id==='everlight'||zone.id==='sealed-library') {
    const x=(zone.id==='everlight'?16.5:10)*T, y=(zone.id==='everlight'?24:13)*T;
    g.save();g.translate(x,y);g.scale(1,.69);g.strokeStyle='#78542d90';g.lineWidth=2;
    for(const r of [59,54,43]) {g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.stroke();}
    for(let j=0;j<8;j++) {
      g.rotate(Math.PI/4);g.fillStyle=j%2?'#6751356e':'#7749269c';
      g.beginPath();g.moveTo(-7,-12);g.lineTo(0,j%2?-35:-50);g.lineTo(7,-12);g.lineTo(0,-3);g.fill();
    }
    g.restore();
  }
  g.restore(); return el;
}
