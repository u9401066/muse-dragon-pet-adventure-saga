import { northLookout, schoolGate } from '../../../src/engine/landform/school.ts';
import { reefs, lookout } from '../../../src/engine/landform/reefs.ts';
import { outletPath } from '../../../src/engine/landform/outlet.ts';
import { lakeIsland, islandContours, islandPeak } from '../../../src/engine/landform/island.ts';
import { tarnBank } from '../../../src/engine/landform/alpine.ts';
import { waterPaths } from '../../../src/engine/landform/hydrograph.ts';
import { ranges, reliefOf } from '../../../src/engine/landform/mountains.ts';
import { crater, rimRadius, southRidge, saddle } from '../../../src/engine/landform/south.ts';
import { spurs, benchmarks } from '../../../src/engine/landform/spurs.ts';
import { heights } from '../../../src/engine/landform/index.ts';
import { towerHills, beacon } from '../../../src/engine/landform/towers.ts';
import { topography } from './topography.ts';
const topo=process.argv.includes('--terrain');
import { spans } from '../../../src/engine/bridges.ts';
import { SCALE } from '../../../src/engine/realm.ts';
/** 離線製圖。以 Realm 走得到的地點與道路為準，不重新產生地形或改動存檔。 */
import {readFileSync} from 'node:fs';
import {openings, realm} from '../../../src/ui/realm.ts';
import type {Pt} from '../../../src/engine/realm.ts';
import layout from '../../maps/depth/layout.ts';
import {landscape} from './landscape.ts';
import {spread,without,type Span} from '../../../src/engine/laid.ts';
import {chart} from './chart.ts';

// 要等故事打開的路不印在底圖上，開了以後由全圖另外描（RealmMap.tsx）
const r = realm().without(new Set(Object.keys(openings))), k = r.k;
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
// 礁石是海面符號。和行走畫面採用同一份位置，兩種底圖都畫在岸線外。
for(const row of reefs)for(const [x,y,size] of row){
  shore+=`<g transform="translate(${x} ${y}) scale(${size*1.45})">
    <ellipse rx="2.8" ry="1.8" fill="#85ddc9" opacity=".72"/>
    <path d="M-2.5 .45Q-.1 2.7 2.3 .4" fill="none" stroke="#fffbdc" stroke-width=".65"/>
    <path d="M-1.6 .4L-.6 -1.3 .5 -1.1 1.4 .5 .5 .85Z" fill="#292720" stroke="#332a1c" stroke-width=".45"/>
    <path d="M-1.4 .2L-.55 -1.1 .4 -.97 .2 -.2Z" fill="#bda985"/></g>`;
}
const dry=route(r.dry.lines[0]!);
water+=stroke(dry,'#855431',6,.43)+stroke(dry,'#d6b481',4)+stroke(dry,'#795737',1,.9,'1 5');
// 與水文圖共用可見河段，地形測線用較淡的筆色。推估溪流在切到水文圖時才疊上。
for(const {d,minor,survey} of waterPaths(r)) {
  if(!minor||!d)continue;
  if(!survey)water+=stroke(d,'#ffe9bb',3.7,.85)+stroke(d,'#256973',1.85);
  else water+=stroke(d,'#fff4cc',3.1,.72)+stroke(d,'#317793',1.65,.93);
}
water+='<path d="'+route(tarnBank)+'Z" fill="#3887a2" stroke="#edfffb" stroke-width=".9"/>';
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
for(const trail of r.trails.lines){
  if(!trail.length)continue;
  const d=route(trail);
  roads+=stroke(d,'#593415',3,.75)+stroke(d,'#fde5ab',1.65);
}
for(const [i,l] of r.laid?[]:r.roads.lines.slice(0,r.shore+1).entries()){
  if(!l.length)continue;
  const d=route(l),w=i<5?5.5:3.6;
  roads+=`<g clip-path="url(#land)">`+stroke(d,'#563313',w+4,.38)+stroke(d,'#744625',w+1.9)+stroke(d,'#eed69b',w)+stroke(d,'#fff4ca',w/2,.84)+'</g>';
  if(i===4)roads+=`<g clip-path="url(#water)">`+stroke(d,'#284451',4.7,.46)+stroke(d,'#fff2c6',2.6,1,'5 6')+'</g>';
}
// 照資料鋪的路網：大道粗，人少的幾截細，小徑斷斷續續。灰渡那條和等故事的由 RealmMap 描
if(r.laid){
  const {thin,trail,bare}=spread(r.laid), drawn=r.roads.lines.flatMap((l,i)=>!l.length||r.roadIds[i]==='mist-road'?[]:[{l,i}]);
  const cut=(l:readonly Pt[],all:readonly Span[])=>all.map(([a,b])=>l.slice(a,b+1));
  const solid=(l:readonly Pt[],w:number)=>{const d=route(l);return `<g clip-path="url(#land)">`+stroke(d,'#563313',w+4,.38)+stroke(d,'#744625',w+1.9)+stroke(d,'#eed69b',w)+stroke(d,'#fff4ca',w/2,.84)+'</g>';};
  for(const {l,i} of drawn)for(const q of cut(l,trail[i]!)){const d=route(q);roads+=stroke(d,'#f4e7b8',4.6,.8)+stroke(d,'#874127',2.3,1,'6 5');}
  for(const {l,i} of drawn.slice().reverse()){
    const rest=without(l,[...thin[i]!,...trail[i]!,...(bare[i]??[])].sort((a,b)=>a[0]-b[0]));
    if(i<5)for(const p of cut(l,thin[i]!))roads+=solid(p,3.4);
    for(const p of rest)roads+=solid(p,i<5?5.5:3.2);
    if(i===4)roads+=`<g clip-path="url(#water)">`+stroke(route(l),'#284451',4.7,.46)+stroke(route(l),'#fff2c6',2.6,1,'5 6')+'</g>';
  }
}
for (const {pts} of r.laid?[]:r.crossroads) {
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
// 銀脊高峰圖記按地理誌的峰位與海拔配置，留出城鎮、道路的標示空間。
if(!topo)for(const group of ranges)if(group.range==='銀脊山脈')for(const peak of group.peaks){
  const [x,y]=peak.at, z=reliefOf(peak).altitude;
  if(z<2200||!clear(x,y,34))continue;
  const w=Math.min(36+z/105,r.verge(x,y,52)*2+19), h=w*.94;
  const foot=y+h*.48;
  assets.push({y:foot,draw:shade(x+1,foot-2,w*.61,w*.16)+image('maps/depth/summit',x,foot,w,h)});
}
// 稜脊外圍漸低，林相按地勢混種，另留出地名與道路廊帶。
for (let i=0;i<2240;i++){
  const x=120+rnd()*930,y=220+rnd()*1040;
  if(!free(x,y,18))continue;
  const peak=Math.hypot((x-536)/296,(y-378)/173);
  const woods=Math.hypot((x-288)/198,(y-792)/211);
  let key='',w=0,h=0;
  if(peak<1.2&&heights().elevation(x,y)>3200)continue;
  if(woods<1 || (peak<1.2&&y>430)|| (y>1010&&x<545&&i%2===0)){
    const conifer=peak<1.23||rnd()<.3;
    key=conifer?'maps/depth/fir':'maps/depth/cypress';
    w=12+rnd()*17;h=w*(conifer?1.15:1.01);
  }else if(x>836&&y>967&&i<520){key='maps/stamps/ruin-'+(1+i%2);w=13+rnd()*16;h=w*.9;}
  else if(i<200){key='maps/depth/basalt';w=15+rnd()*15;h=w*.72;}
  else continue;
  if(Math.hypot(x-crater.center[0],y-h*.5-crater.center[1])<50+w*.6)continue;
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
// 近礁旗臺的圖例不套用城鎮圓點，也不列入碼頭與航線。
if(!topo)towns+=image('map/roads074/posts/flag',...lookout,23,22);
else towns+='<path d="M1049.3 1297.6v-13l9 3-9 3" stroke="#562a16" fill="#b34221" stroke-width="1.4"/>';
labels+=text(1032,1324,'旗臺',15);
// 北哨是內坡上的瞭望塔。圖記向西退，南門的警鐘靠東，留出西岸的進場路。
for(const [u,v,id,side,label] of [[...northLookout,'north-watch',-1,'北哨'],[...schoolGate,'south-watch',1,'南門']] as const){
  labels+=text(u+(side<0?20:26),v+side,label,11,ink,0);
  if(!topo) towns+=image('map/roads074/posts/'+id,u+side*7,v+3,14,14);
  else towns+='<path d="M'+u+' '+v+'v-8l6 2-6 2" stroke="#522812" fill="#96341a" stroke-width="1.2"/>';
}
const symbols=layout.places as Record<string,(number|string)[]>;
const places=r.stops.map(({name,at:[x,y]})=>{
  const [id,wide]=symbols[name]??['stores',51];
  const file=id==='stores'?'map/millstone/stores':'maps/depth/'+id;
  const size=String(Bun.spawnSync(['magick','identify','-format','%w %h','assets/'+file+'.webp']).stdout).split(' ').map(Number);
  const w=name==='騎士校場'?34:Number(wide)*.88,h=w*size[1]!/size[0]!;
  if(!h)throw new Error(name);
  return {name,x,y,file,w,h};
});
for(const {name,x,y,file,w,h} of places){
  if(!topo && name==='騎士校場') towns+=image(file,x,y+h/2,w,h);
  else if(!topo) towns+=shade(x+1,y-2,w*.76,13,'glow')+shade(x+3,y-2,w*.63,10)+image(file,x,y,w,h);
  // 星塔周圍的 2,400 公尺閉合線很小，入口圓點縮在圈內。
  const small=topo&&name==='星塔';
  towns+=`<circle cx="${x}" cy="${y}" r="${small?1.6:3.6}" fill="#fdf0be" stroke="#582a1c" stroke-width="${small?1:1.8}"/>`;
  // 地名搬家時，src/ui/map-names.ts 也要跟著改，大頭針和問號才讓得開
  if(name==='長明城')labels+=text(600,850,name,34,red,6);
  else if(name==='北倉鎮')labels+=text(638,345,name,18);
  else if(name==='騎士校場')labels+=text(681,1106,name,18);
  else if(name==='路塔')labels+=text(x-21,y+31,name,21);
  else if(name==='星塔')labels+=text(topo?973:950,437,name,20);
  else if(topo && name==='舊渡口')labels+=text(816,971,name,21);
  else if(name==='東橋遺址')labels+=topo?text(820,1068,name,21):text(953,1102,name,20);
  else if(name==='衡塔')labels+=text(521,320,name,21);
  else labels+=text(x,y+26,name,22);
}
if(!topo) for(const [d,t,id,size,sp] of [
  ['M284 421Q516 349 848 411','銀脊山脈','north',46,42],['M105 625Q210 575 338 612','低語林','wood',44,21],
  ['M795 510Q917 482 1039 510','風切高原','wind',34,8],['M901 1148Q1006 1186 1111 1138','舊河原','east',36,14],
  ['M675 1302Q798 1342 930 1306','三燈灣','bay',43,17]
] as const){
  labels+=`<path id="${id}" d="${d}" fill="none"/><text font-size="${size}" font-weight="700" letter-spacing="${sp}" text-anchor="middle" stroke="${paper}" stroke-width="9" paint-order="stroke" fill="${red}"><textPath href="#${id}" startOffset="50%">${t}</textPath></text>`;
}
labels+=text(393,620,'墨水河',19,ink,3,-67)+text(topo?792:824,762,'灰河',20,ink,5,72)+text(895,1154,'故道',15,ink,3,81)+text(278,1065,'鏡湖',17)+text(235,1510,'長風海',25,ink,19,-4)+text(1060,792,'東海',22,ink,9,74);
frame+=image('maps/stamps/title',330,182,560,120)+`<text x="334" y="125" font-size="51" font-weight="700" fill="${ink}" letter-spacing="12" text-anchor="middle">${topo?'洛恩等高線圖':k.title}</text><text x="337" y="151" font-size="16" text-anchor="middle" fill="${ink}" letter-spacing="4">${topo?'低地每五十公尺　二百公尺起每二百公尺':'長明曆四百二十八年　王室繪圖師重繪'}</text>`;
for(const [edge,size,color] of [[11,19,'#452e1b'],[18,3,'#d1a65a'],[28,14,'#dbc58e'],[39,2,ink]] as const){
  frame+=`<rect x="${edge}" y="${edge}" width="${1200-2*edge}" height="${1680-2*edge}" fill="none" stroke="${color}" stroke-width="${size}"/>`;
}
frame+=stroke('M28 28H1172V1652H28Z',ink,9,1,'39 41');
// 白霧與「此處無圖」由 RealmMap 依存檔進度疊上，退霧後才能看見下面的地形。
const chartArt=chart();
// 地圖上以山形圖記表現中低山；山口及環形谷南緣刻意斷開。
function ridge(points:Pt[], width:number) {
  const path=route(points);
  ridges+=stroke(path,'#61592c',width*.84,.19);
  for(let j=1;j<points.length;j++){
    const [x,y]=points[j-1]!,[u,v]=points[j]!, d=Math.hypot(u-x,v-y);
    const count=Math.max(1,Math.ceil(d/(width*.64)));
    for(let i=0;i<count;i++){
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
// 環形谷依實測稜頂兩側的落差下筆。只在南側缺口斷開，北壁與西北瘦羊縫上方的岩牆連在一起。
if(!topo){
  const [cx,cy]=crater.center, field=heights();
  const polar=(a:number,d:number):Pt=>[cx+d*Math.cos(a),cy+d*Math.sin(a)];
  for(let a=1.94;a<7.5;){
    const arc=.025+rnd()*.058, b=a+arc;
    const radius=rimRadius(a), top=polar(a,radius), z=field.elevation(...top);
    const notch=Math.min(1,(a-1.9)*4,(7.6-a)*4);
    const sun=Math.cos(a-Math.PI*.25);
    for(const side of [-1,1]){
      const drop=z-field.elevation(...polar(a,radius+side*13));
      const depth=notch*Math.max(0,drop/610);
      if(depth<.18||rnd()<.13)continue;
      const light=sun*side<0, length=(6+rnd()*7)*depth;
      const edge=radius+side*rnd()*2, lean=.09*Math.sin(7*a);
      const toe=polar(a+lean,radius+side*length);
      const face=route([polar(a,edge),polar(b,edge),polar(b+lean*.5,edge+side*length*.5),toe]);
      ridges+='<path d="'+face+'Z" fill="'+(light?'#ffe4a1':'#58341f')+'" opacity="'+(.13+rnd()*.17)+'"/>';
      if(!light||rnd()<.5) ridges+=stroke(route([polar(a,edge),polar(a+lean*.5,edge+side*length*.38),toe]),light?'#fff1be':'#4a311d',.7,.28);
    }
    if(z>250 && rnd()>.19) ridges+=stroke(route([top,polar(b,rimRadius(b))]),sun>0?'#ffe3a7':'#795435',1.1,.46);
    a=b;
  }
}
labels+=text(178,530,'西支稜',17)+text(351,904,'湖東山地',17,ink,2,-66)+text(978,819,'東支稜',17,ink,2,48)
  +text(437,1060,'湖東盆地',16)+text(765,1170,'環形谷',17)+text(366,1151,'南嶺',21,red,4,-29);
const [sx,sy]=saddle;
labels+=stroke(`M${sx-6} ${sy-7}l12 14`,paper,6)+stroke(`M${sx-6} ${sy-7}l12 14`,ink,2.2,1,'2 3');
if(topo){
  const field=heights();
  for(const {name,at:[x,y]} of towerHills) {
    const height=String(Math.round(field.elevation(x,y)));
    labels+=name==='路塔'?text(x+28,y-22,height,15,ink,0):name==='星塔'?text(x+29,y+12,height,16,ink,0):text(x+24,y-9,height,15,ink,0);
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
${[...defs.values()].join('')}
</defs>
<rect width="1200" height="1680" fill="url(#sea)"/>${sea}${shore}
<path d="${coast}" fill="#d3be81"/>
<g clip-path="url(#land)">${topo?topography():landscape()}${topo?'':ridges}${topo?'':assets.sort((a,b)=>a.y-b.y).map(o=>o.draw).join('')}</g>
${stroke(coast,'#5d421e',1.65)}${water}${roads}${mesh}${towns}${labels}${chartArt}${frame}</svg>`;
await Bun.write(process.argv[2]??'dist/atlas.svg',svg);
