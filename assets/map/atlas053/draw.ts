import { outletPath } from '../../../src/engine/landform/outlet.ts';
import { lakeIsland, islandContours, islandPeak } from '../../../src/engine/landform/island.ts';
import { brooks } from '../../../src/engine/landform/brooks.ts';
import { crater, rimRadius, southRidge, saddle } from '../../../src/engine/landform/south.ts';
import { spurs, benchmarks } from '../../../src/engine/landform/spurs.ts';
import { heights } from '../../../src/engine/landform/index.ts';
import { towerHills, beacon } from '../../../src/engine/landform/towers.ts';
import { topography } from './topography.ts';
const topo=process.argv.includes('--terrain');
import { spans } from '../crossings070/bridges.ts';
import { SCALE } from '../../../src/engine/realm.ts';
/** 離線製圖。以 Realm 走得到的地點與道路為準，不重新產生地形或改動存檔。 */
import {readFileSync} from 'node:fs';
import {realm} from '../../../src/ui/realm.ts';
import type {Pt} from '../../../src/engine/realm.ts';
import layout from '../../maps/depth/layout.ts';
import {landscape} from './landscape.ts';
import {chart} from './chart.ts';

const r = realm(), k = r.k;
const f = (n:number) => n.toFixed(1);
const route = (a:readonly Pt[]) => 'M'+a.map(([x,y])=>f(x)+' '+f(y)).join('L');
const coast = r.coast.lines.map(l=>route(l)+'Z').join('');
const ink='#422712', paper='#f6e7bf', red='#852f1c';
const stroke = (d:string,c:string,w:number,op=1,dash='') => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" opacity="${op}" stroke-dasharray="${dash||'none'}"/>`;
const text = (x:number,y:number,label:string,size:number,color=ink,space=1,rotate=0,weight=700) =>
  `<text transform="translate(${x} ${y}) rotate(${rotate})" text-anchor="middle" fill="${color}" stroke="${paper}" stroke-width="${size*.235}" stroke-opacity=".93" paint-order="stroke" font-size="${size}" font-weight="${weight}" letter-spacing="${space}">${label}</text>`;
const defs = new Map<string,string>();
const image = (file:string,x:number,y:number,w:number,h:number,rot=0) => {
  const id='art-'+file.replaceAll('/','-');
  if(!defs.has(id)) defs.set(id,`<image id="${id}" width="100" height="100" preserveAspectRatio="none" href="data:image/webp;base64,${readFileSync('assets/'+file+'.webp').toString('base64')}"/>`);
  return `<use href="#${id}" transform="translate(${f(x)} ${f(y)}) rotate(${rot}) scale(${(w/100).toFixed(3)} ${(h/100).toFixed(3)}) translate(-50 -100)"/>`;
};
const shade=(x:number,y:number,w:number,h:number,fill='shade')=>`<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(w)}" ry="${f(h)}" fill="url(#${fill})"/>`;
let state=428;
const rnd=()=> (state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296;
const assets:{y:number,draw:string}[]=[];
let sea='',shore='',water='',roads='',labels='',towns='',mesh='',frame='',ridges='';
for(let i=0;i<2200;i++){
  const x=rnd()*1200,y=rnd()*1680;
  if(r.isLand(x,y))continue;
  sea+=stroke(`M${f(x)} ${f(y)}q4 -1.6 9 0t9 0`,i%4?'#e1f0dc':'#193f4b',.7,.13+rnd()*.21);
}
for (let i=20;i>=1;i--) {
  shore+=stroke(coast,'#b9e0c4',i*2.7,.037);
  if(i%5===0)shore+=stroke(coast,'#f7f1cb',i*2.7,.17,'1.2 5');
}
shore+=stroke(coast,'#40605a',9,.65)+stroke(coast,'#f3df9a',6)+stroke(coast,'#76582e',2);
const dry=route(r.dry.lines[0]!);
water+=stroke(dry,'#855431',6,.43)+stroke(dry,'#d6b481',4)+stroke(dry,'#795737',1,.9,'1 5');
for(const b of brooks) {
  const d=route(b.path);
  water+=stroke(d,'#ffe9bb',3.7,.85)+stroke(d,'#256973',1.85);
}
for(const [i,p] of r.rivers.lines.entries()){
  const d=route(p),w=[6,6,5,3,2][i]!;
  water+=stroke(d,'#795936',w+4,.8)+stroke(d,'#f0d794',w+2)+stroke(d,'#357077',w)+stroke(d,'#93cace',w*.48,.75);
  if(i===4) water+=`<path d="${d}Z" fill="#559998"/>`;
}
// 以西岸水口銜接原湖岸，避免岸線把分流與出湖口封死。
const west=route(outletPath);
water+=stroke(west,'#efd89e',6)+stroke(west,'#256973',4)+stroke(west,'#a4d5cb',1.6);
for(const [x,y] of [outletPath[0]!,r.rivers.lines[3]!.at(-1)!])
  water+='<circle cx="'+x+'" cy="'+y+'" r="2.4" fill="#559998"/>';
water+='<path d="'+route(lakeIsland)+'Z" fill="#8b994f" stroke="#f1dc98" stroke-width=".9"/>';
if(topo) {
  for(const {points} of islandContours) water+=stroke(route(points)+'Z','#714221',.24);
  labels+=text(islandPeak[0]+11,islandPeak[1]-3,'68',8);
}
for(const l of r.cliffs.lines){
  ridges+=stroke(route(l),'#7d4e2c',1.4);
  for(const [i,[x,y]] of l.entries())if(i%3===0){
    const h=4+12*rnd();ridges+=stroke(`M${f(x)} ${f(y)}l-3 ${f(h)}`,'#623d22',1,.67);
  }
}
// 只列入王國公開道路。霧內三地保留事件解鎖，圖中不預印地名與支路。
for(const [i,l] of r.roads.lines.slice(0,r.shore+1).entries()){
  const d=route(l),w=i<5?5.5:3.6;
  roads+=`<g clip-path="url(#land)">`+stroke(d,'#563313',w+4,.38)+stroke(d,'#744625',w+1.9)+stroke(d,'#eed69b',w)+stroke(d,'#fff4ca',w/2,.84)+'</g>';
  if(i===4)roads+=`<g clip-path="url(#water)">`+stroke(d,'#284451',4.7,.46)+stroke(d,'#fff2c6',2.6,1,'5 6')+'</g>';
}
for (const {pts} of r.crossroads) {
  const d=route(pts);
  roads+=stroke(d,'#f4e7b8',6.3,.9)+stroke(d,'#874127',3.2);
}
for(const {x:px,y:py,angle} of spans(r)){
  const x=px/SCALE,y=py/SCALE;
  const a=(angle*180/Math.PI+270)%180-90;
  roads+=`<g transform="translate(${f(x)} ${f(y)}) rotate(${f(a)})"><rect x="-9" y="-4.7" width="18" height="9.4" rx="2" fill="#80542c" stroke="#4e331c"/><path d="M-8 -3h16M-8 3h16" stroke="#ffdb93" stroke-width="1.2"/><path d="M-7 0H8" stroke="#f3d7a3" stroke-width="4" stroke-dasharray="1.2 .8"/></g>`;
}
const clear=(x:number,y:number,d:number)=>r.stops.every(s=>Math.hypot(s.at[0]-x,s.at[1]-y)>d);
const free=(x:number,y:number,w:number)=>r.dryLand(x,y,2)&&r.verge(x,y,w+6)>w*.44 && clear(x,y,w*.5+22);
// 稜脊外圍漸低，林相按地勢混種，另留出地名與道路廊帶。
for (let i=0;i<2240;i++){
  const x=120+rnd()*930,y=220+rnd()*1040;
  if(!free(x,y,18))continue;
  const peak=Math.hypot((x-536)/296,(y-378)/173);
  const woods=Math.hypot((x-288)/198,(y-792)/211);
  let key='',w=0,h=0;
  if (peak<1&&i<590){
    const n=1+Math.floor(rnd()*6);
    key='maps/depth/summit';w=(.9+rnd()*.38)*(93-peak*43);h=w*(n<3?1.12:.94);
  }else if(woods<1 || (peak<1.2&&y>430)|| (y>1010&&x<545&&i%2===0)){
    const conifer=peak<1.23||rnd()<.3;
    key=conifer?'maps/depth/fir':'maps/depth/cypress';
    w=12+rnd()*17;h=w*(conifer?1.15:1.01);
  }else if(x>836&&y>967&&i<520){key='maps/stamps/ruin-'+(1+i%2);w=13+rnd()*16;h=w*.9;}
  else if(i<200){key='maps/depth/basalt';w=15+rnd()*15;h=w*.72;}
  else continue;
  if(!free(x,y-h*.4,w)||!clear(x,y-h*.8,32))continue;
  assets.push({y,draw:shade(x+1,y-2,w*.61,w*.16)+image(key,x,y,w,h)});
}
for(let n=-3;n<=3;n++){
  const x=k.center.at[0]+n*k.geo.lonHalf,y=k.center.at[1]-n*k.geo.latHalf;
  mesh+=stroke('M'+x+' 40V1640','#432d1d',n?.7:1.2,.32,n?'2 3':'13 4 2 4')+stroke('M40 '+y+'H1160','#432d1d',.75,.32,'2 3');
  frame+=text(x,1631,n?(n<0?'西':'東')+'經 '+Math.floor(Math.abs(n)/2)+'°'+(n%2?'30′':''):'0°',15,ink,0);
  if(n<3)frame+=text(84,y-7,'北緯 '+Math.floor(42+n/2)+'°'+(n%2?'30′':''),14,ink,0);
}
// 每座小站保留實際行走時看到的輪廓，印記與站名由手札進度決定。
for (const station of r.stations) {
  const [x,y]=station.isle??station.at;
  const width = station.isle ? 18 : 21;
  const file='maps/stations/'+station.id;
  const dims=String(Bun.spawnSync(['magick','identify','-format','%w %h','assets/'+file+'.webp']).stdout).split(' ').map(Number);
  const h=Math.min(23,width*dims[1]!/dims[0]!);
  const dy=station.isle?0:-4;
  const dx=station.isle?0:r.verge(x-12,y-7,17)>r.verge(x+12,y-7,17)?-12:12;
  if(!topo && clear(x+dx,y+dy,30)) towns+=shade(x+dx,y+dy,width*.8,5,'glow')+shade(x+dx,y+dy,width*.6,3)+image(file,x+dx,y+dy,width,h);
}
// 一座塔的相對高度由周圍地形決定。普通圖以山腳記號表示，等高線圖保留數字。
for(const {at:[x,y],width:rx,front:ry} of towerHills){
  if(topo)continue;
  ridges+=shade(x+3,y+1,rx,ry*.64);
  for(const sign of [-1,1]){
    const w=Math.min(rx,33);
    ridges+=image('maps/stamps/mountain-6',x+sign*rx*.54,y+w*.16,w,w*.5);
  }
}
const symbols=layout.places as Record<string,(number|string)[]>;
const places=r.stops.map(({name,at:[x,y]})=>{
  const [id,wide]=symbols[name]??['stores',51];
  const file=id==='stores'?'map/millstone/stores':'maps/depth/'+id;
  const size=String(Bun.spawnSync(['magick','identify','-format','%w %h','assets/'+file+'.webp']).stdout).split(' ').map(Number);
  const w=Number(wide)*.88,h=w*size[1]!/size[0]!;
  if(!h)throw new Error(name);
  return {name,x,y,file,w,h};
});
for(const {name,x,y,file,w,h} of places){
  if(!topo) towns+=shade(x+1,y-2,w*.76,13,'glow')+shade(x+3,y-2,w*.63,10)+image(file,x,y,w,h);
  towns+=`<circle cx="${x}" cy="${y}" r="3.6" fill="#fdf0be" stroke="#582a1c" stroke-width="1.8"/>`;
  if(name==='長明城')labels+=text(600,850,name,34,red,6);
  else if(name==='北倉鎮')labels+=text(638,345,name,18);
  else if(topo && name==='舊渡口')labels+=text(816,971,name,21);
  else if(topo && name==='東橋遺址')labels+=text(820,1068,name,21);
  else if(name==='衡塔')labels+=text(521,320,name,21);
  else labels+=text(x,y+26,name,22);
}
if(!topo) for(const [d,t,id,size,sp] of [
  ['M284 421Q516 349 848 411','銀脊山脈','north',46,42],['M105 625Q210 575 338 612','低語林','wood',44,21],
  ['M824 514Q964 486 1104 522','風切高原','wind',36,10],['M806 1168Q955 1200 1095 1146','舊河原','east',40,21],
  ['M675 1302Q798 1342 930 1306','三燈灣','bay',43,17]
] as const){
  labels+=`<path id="${id}" d="${d}" fill="none"/><text font-size="${size}" font-weight="700" letter-spacing="${sp}" text-anchor="middle" stroke="${paper}" stroke-width="9" paint-order="stroke" fill="${red}"><textPath href="#${id}" startOffset="50%">${t}</textPath></text>`;
}
labels+=text(393,620,'墨水河',19,ink,3,-67)+text(topo?792:824,762,'灰河',20,ink,5,72)+text(860,1132,'故道',19,ink,3,83)+text(278,1065,'鏡湖',17)+text(235,1510,'長風海',25,ink,19,-4)+text(1060,792,'東海',22,ink,9,74);
frame+=image('maps/stamps/title',330,182,560,120)+`<text x="334" y="125" font-size="51" font-weight="700" fill="${ink}" letter-spacing="12" text-anchor="middle">${topo?'洛恩等高線圖':k.title}</text><text x="337" y="151" font-size="16" text-anchor="middle" fill="${ink}" letter-spacing="4">${topo?'低地每五十公尺　二百公尺起每二百公尺':'長明曆四百二十八年　王室繪圖師重繪'}</text>`;
for(const [edge,size,color] of [[11,19,'#452e1b'],[18,3,'#d1a65a'],[28,14,'#dbc58e'],[39,2,ink]] as const){
  frame+=`<rect x="${edge}" y="${edge}" width="${1200-2*edge}" height="${1680-2*edge}" fill="none" stroke="${color}" stroke-width="${size}"/>`;
}
frame+=stroke('M28 28H1172V1652H28Z',ink,9,1,'39 41');
let haze='';
for(let j=0;j<250;j++){
  const theta=rnd()*Math.PI*2, m=Math.sqrt(rnd());
  haze+=shade(1000+Math.sin(theta)*m*98,1010+Math.cos(theta)*m*73,11+14*rnd(),10+13*rnd(),'mist');
}
const fog=shade(1000,1010,131,101,'mist')+'<g opacity=".46">'+haze+'</g>'+text(1000,1018,'此處無圖',20,'#897960',4,0,400);
const chartArt=chart();
// 地圖上以山形圖記表現中低山；山口及環形谷南緣刻意斷開。
function ridge(points:Pt[], width:number) {
  const path=route(points);
  ridges+=stroke(path,'#61592c',width*.84,.19);
  for(let j=1;j<points.length;j++){
    const [x,y]=points[j-1]!,[u,v]=points[j]!, d=Math.hypot(u-x,v-y);
    const count=Math.max(1,Math.ceil(d/(width*.64)));
    for(let i=0;i<count;i++){
      if(width<15 && j%2)continue;
      const a=x+(u-x)*(i+.45)/count,b=y+(v-y)*(i+.45)/count;
      const variant=[6,5,3,6][(j+i)%4]!;
      const w=(1.31+rnd()*.51)*width,h=w*(variant===3?.79:.54);
      assets.push({y:b+h*.35,draw:shade(a,b+h*.2,w*.7,h*.32)+image('maps/stamps/mountain-'+variant,a,b+h*.35,w,h)});
    }
  }
}
for(const chain of spurs) ridge(chain.slice(1,-1).map(([x,y])=>[x,y]),30);
ridge(southRidge.slice(0,3),26);
ridge(southRidge.slice(3),26);
ridge(Array.from({length:49},(_,i)=>{
  const a=1.88+i*5.65/48,r=rimRadius(a);
  return [crater.center[0]+r*Math.cos(a),crater.center[1]+r*Math.sin(a)];
}),12);
labels+=text(178,530,'西支稜',17)+text(351,904,'湖東山地',17,ink,2,-66)+text(978,819,'東支稜',17,ink,2,48)
  +text(437,1060,'湖東盆地',16)+text(819,1200,'環形谷',17)+text(366,1151,'南嶺',21,red,4,-29);
const [sx,sy]=saddle;
labels+=stroke(`M${sx-6} ${sy-7}l12 14`,paper,6)+stroke(`M${sx-6} ${sy-7}l12 14`,ink,2.2,1,'2 3');
if(topo){
  const field=heights();
  for(const {at:[x,y]} of towerHills) {
    labels+=text(x+24,y-9,String(Math.round(field.elevation(x,y))),15,ink,0);
  }
  const [ix,iy]=beacon;
  labels+=`<circle cx="${ix}" cy="${iy}" r="3.1" fill="${ink}" stroke="${paper}"/>`+text(ix+17,iy-3,'84',14);

  for(const [x,y] of benchmarks) {
    labels+=`<path d="M${x} ${y-6}l-6 11h12Z" fill="${ink}" stroke="${paper}" stroke-width="1.4"/>`
      +text(x+28,y+5,String(Math.round(field.elevation(x,y))),16,ink,0);
  }
  labels+=text(512,405,'銀脊山脈',22,red,5)+text(937,513,'風切高原',22,red,4);
}
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 1680" width="2700" height="3780" font-family="Kai, Noto Serif CJK TC, serif" stroke-linejoin="round" stroke-linecap="round">
<defs>
<clipPath id="land"><path d="${coast}"/></clipPath>
<clipPath id="water"><path clip-rule="evenodd" d="M0 0H1200V1680H0Z${coast}"/></clipPath>
<radialGradient id="sea"><stop stop-color="#85ad9d"/><stop offset=".74" stop-color="#46777a"/><stop offset="1" stop-color="#284955"/></radialGradient>
<radialGradient id="shade"><stop stop-color="#362711" stop-opacity=".7"/><stop offset="1" stop-color="#35220d" stop-opacity="0"/></radialGradient>
<radialGradient id="glow"><stop stop-color="#fff1ba"/><stop offset="1" stop-color="#fbe1a1" stop-opacity="0"/></radialGradient>
<radialGradient id="mist"><stop stop-color="#faf2d9"/><stop offset=".68" stop-color="#fcf3dc"/><stop offset="1" stop-color="#f8eed8" stop-opacity="0"/></radialGradient>
${[...defs.values()].join('')}
</defs>
<rect width="1200" height="1680" fill="url(#sea)"/>${sea}${shore}
<path d="${coast}" fill="#d3be81"/>
<g clip-path="url(#land)">${topo?topography():landscape()}${topo?'':ridges}${topo?'':assets.sort((a,b)=>a.y-b.y).map(o=>o.draw).join('')}</g>
${stroke(coast,'#5d421e',1.65)}${water}${roads}${mesh}${towns}${fog}${labels}${chartArt}${frame}</svg>`;
await Bun.write(process.argv[2]??'dist/atlas.svg',svg);
