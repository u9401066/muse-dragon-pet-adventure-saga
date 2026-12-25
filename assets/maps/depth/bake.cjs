/** 在專案根目錄以 Node 及 Playwright 離線製圖。只輸出到 dist，不在遊戲內執行。 */
const fs = require('node:fs');
const { chromium } = require('playwright');
const layout = require('./layout.ts').default;
const kingdom = require('../../../src/content/maps/kingdom.json');
const at = [kingdom.center, kingdom.practice, ...kingdom.villages, ...kingdom.regions.flatMap(r => r.stops)];
const places = at.map(p => {
  const [id, width] = layout.places[p.name];
  return [id, ...p.at, width];
});
const tiles = JSON.parse(fs.readFileSync('dist/features.json', 'utf8'));
const data = (path) => 'data:image/webp;base64,' + fs.readFileSync(path).toString('base64');
const pics = Object.fromEntries(fs.readdirSync(__dirname).filter(f => f.endsWith('.webp')).map(f => [f.slice(0,-5), data(__dirname + '/' + f)]));
for (const mat of ['grass', 'dirt', 'snow']) pics[mat] = data('assets/map/ground-' + mat + '.webp');
const font = fs.readFileSync('src/ui/fonts/kai-game.woff2').toString('base64');

async function paint({tiles, layout, pics, places, font}) {
  const {land, isles, lake, cliffs, rivers, oldRiver, roads, lanes, glyphs, forest, overlay} = tiles;
  const img = {};
  await Promise.all(Object.entries(pics).map(async ([key, src]) => {
    const i = img[key] = new Image(); i.src = src; await i.decode();
  }));
  const surface = (w,h) => Object.assign(document.createElement('canvas'), {width:w,height:h});
  const canvas = surface(4800,6720), g = canvas.getContext('2d', {alpha:false});
  window.canvas = canvas;
  g.scale(4,4);
  let seed = 428;
  const random = () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296;
  const path = (points, close = false) => {
    const p = new Path2D(); p.moveTo(...points[0]);
    for(const pt of points.slice(1)) p.lineTo(...pt);
    if(close) p.closePath();
    return p;
  };
  const stroke = (p, color, size, dash=[]) => {
    g.setLineDash(dash);g.strokeStyle=color;g.lineWidth=size;g.stroke(p);g.setLineDash([]);
  };
  const field = (x,y,rx,ry,color) => {
    g.save();g.translate(x,y);g.scale(rx,ry);
    const grad=g.createRadialGradient(0,0,0,0,0,1);
    grad.addColorStop(0,color);grad.addColorStop(1,color.slice(0,7)+'00');
    g.fillStyle=grad;g.fillRect(-1,-1,2,2);g.restore();
  };
  const draw = (key,x,y,w,flip=false,shadow=true) => {
    const i=img[key], h=w*i.height/i.width;
    if(shadow) field(x+w*.065,y-h*.05,w*.64,w*.135,'#301c0ccd');
    g.save();g.translate(x,y);if(flip)g.scale(-1,1);g.drawImage(i,-w/2,-h*.97,w,h);g.restore();
  };
  // 海岸與水深。使用全圖坐標繪完再切片，避免分塊時接縫。
  const ground = path(land,true);
  for(const island of isles)ground.addPath(path(island,true));
  const sea=g.createLinearGradient(30,500,900,1550);
  sea.addColorStop(0,'#7ea79c');sea.addColorStop(.64,'#527f83');sea.addColorStop(1,'#345d6e');
  g.fillStyle=sea;g.fillRect(0,0,1200,1680);
  for(let i=0;i<900;i++)field(random()*1200,random()*1680,60+random()*140,10+random()*80,i%2?'#b8dcb21b':'#1e42491a');
  for(let i=0;i<13000;i++){
    const x=random()*1200,y=random()*1680;
    stroke(path([[x,y],[x+2,y-.5],[x+5+random()*8,y+.3]]),'#c5e4d760',.2+random()*.55);
  }
  g.lineJoin=g.lineCap='round';
  for(let i=16;i>0;i--)stroke(ground,'#ace0c715',i*3.5);
  stroke(ground,'#faeed4a0',8);stroke(ground,'#594b33',4);
  g.save();g.clip(ground);
  g.fillStyle='#a2a059';g.fillRect(0,0,1200,1680);
  const pattern=(key,size,alpha) => {
    const fill=g.createPattern(img[key],'repeat');
    fill.setTransform(new DOMMatrix().scale(size/img[key].width));
    g.save();g.globalAlpha=alpha;g.fillStyle=fill;g.fillRect(0,0,1200,1680);g.restore();
  };
  pattern('grass',173,.72);
  field(615,843,380,385,'#d5af60be');field(391,962,284,319,'#6d924892');
  field(530,325,440,360,'#867456fa');field(959,1040,305,360,'#cc8d4dfc');
  field(1010,480,314,323,'#d8e4e8ff');field(1030,597,229,186,'#d5dee9e0');
  field(222,768,254,300,'#2c5127d9');
  // 森林邊緣逐漸疏開，避免把地形區塊的界線畫成直線。
  const grove=path(forest,true);
  for(let i=1;i<=9;i++){
    g.fillStyle='#395b3006'; g.fill(grove);
    stroke(grove,'#395b3006',i*6);
  }
  for(let i=0;i<4000;i++){
    const x=random()*1200,y=random()*1450;
    field(x,y,random()*48+11,random()*35+8,['#4c65212f','#fff7ac2b','#462f2126','#dbbe882b'][i%4]);
  }
  pattern('dirt',100,.11);
  stroke(ground,'#82613b9f',8);stroke(ground,'#fbce8cba',4);
  const water=(p,w)=>{
    stroke(p,'#52412880',w+6);stroke(p,'#8e744b',w+3);
    stroke(p,'#c2ddbf',w+1.6);stroke(p,'#48868a',w);
    stroke(p,'#8fbdb0',w*.58);stroke(p,'#e5f6dd98',.7,[4,12,2,3]);
  };
  stroke(path(oldRiver),'#90744a82',11);stroke(path(oldRiver),'#cda675',8);
  rivers.forEach((r,i)=>water(path(r),[9,8,8,5][i]));
  const pond=path(lake,true);water(pond,5);g.fillStyle='#559797';g.fill(pond);
  for(const r of cliffs) {
    stroke(path(r),'#493e3380',15);stroke(path(r),'#a38259',10);stroke(path(r),'#ddc09a',4);
  }
  function road(r,w) {
    const p=path(r);
    stroke(p,'#49301447',w+5);stroke(p,'#93663a9d',w+2);
    stroke(p,'#dbc08b',w);stroke(p,'#f0daa8',w*.66);
    stroke(p,'#b685474f',w*.11,[3,4,8,3]);
    const grit=g.createPattern(img.dirt,'repeat');
    grit.setTransform(new DOMMatrix().scale(70/img.dirt.width));
    g.save(); g.globalAlpha=.28; stroke(p,grit,w*.96); g.restore();
    for(let j=1;j<r.length;j++){
      const [x,y]=r[j-1],dx=r[j][0]-x,dy=r[j][1]-y,d=Math.hypot(dx,dy);
      for(let n=0;n<d*2.4;n++){
        const t=random(),l=(random()-.5)*w*1.3;
        g.fillStyle=n%2?'#fff8c84f':'#60380f45';
        g.fillRect(x+dx*t+dy*l/d,y+dy*t-dx*l/d,.3+random()*1.4,.26+random()*.55);
      }
    }
  }
  for(const r of lanes)road(r,7);
  for(const {pts} of roads)road(pts,11);
  for(const [id,x,y,w] of places)field(x,y,w*.68,13,'#e2c892ec');
  g.restore();
  g.save();const seaOnly = new Path2D();seaOnly.rect(0,0,1200,1680);seaOnly.addPath(ground);
  g.clip(seaOnly,'evenodd');stroke(path(roads.at(-1).pts),'#fcf5ceb7',2.4,[3,6]);g.restore();
  // 地貌沿用原來程式撒點的位置，城鎮和路牌留給 Phaser 做遮擋。
  for(const item of glyphs){
    const match=/#stamp-(\w+)-\d+" transform="translate\(([\d.]+) ([\d.]+)\) scale\(([\d.]+)/.exec(item.s);
    if(!match)continue;
    const [,kind]=match,x=+match[2],y=+match[3],scale=+match[4];
    const [id,w]=({oak:['cypress',32],pine:['fir',30],mountain:['summit',83],hill:['basalt',25],grass:['fir',12],ruin:['basalt',30]})[kind]??[];
    if(!id)continue;
    if(kind==='mountain')field(x,y-13,55,26,'#786341a8');
    const tree=kind==='oak'||kind==='pine';
    const art=tree && random()<.28 ? (id==='fir'?'cypress':'fir'):id;
    draw(art,x,y,w*scale*(tree ? .68+.49*random():.83+.24*random()),random()>.5);
  }
  for(const [id,x,y,w,rot] of layout.crossings){
    const i=img[id],h=w*i.height/i.width;
    g.save();g.translate(x,y);g.rotate(rot*Math.PI/180);
    field(0,2,w*.61,h*.54,'#1f1a17c8');g.drawImage(i,-w*.5,-h*.48,w,h);g.restore();
  }
  // 白蝕仍是不可通行的留白，略圖不透露灰渡。
  field(1000,1010,163,124,'#fbf4dfff');
  for(let i=0;i<640;i++){
    const a=random()*Math.PI*2,k=Math.sqrt(random());
    field(1000+Math.sin(a)*k*118,1010+Math.cos(a)*k*96,14,14,'#fcf5dfda');
  }
  window.finish = async () => {
    for(const [id,x,y,w] of [...layout.roads,...places].sort((a,b)=>a[2]-b[2]))draw(id,x,y,w);
    const out=surface(1800,2520),c=out.getContext('2d'); c.imageSmoothingQuality='high';c.drawImage(canvas,0,0,out.width,out.height);
    const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 1680" width="1800" height="2520" font-family="Kai,serif"><style>@font-face{font-family:Kai;src:url(data:font/woff2;base64,'+font+') format("woff2")}</style>'+overlay+'</svg>';
    const i=new Image();i.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);await i.decode();c.drawImage(i,0,0);
    return out.toDataURL('image/webp',.73);
  };
}

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined});
 try{
  const page=await browser.newPage();
  await page.evaluate(paint,{tiles,layout,pics,places,font});
  const dir='dist/kingdom';fs.mkdirSync(dir,{recursive:true});
  const save=(name,data)=>fs.writeFileSync(name,Buffer.from(data.split(',')[1],'base64'));
  for(let r=0;r<4;r++)for(let c=0;c<4;c++){
    save(dir+'/'+r+c+'.webp', await page.evaluate(([r,c])=>{
      const tile=Object.assign(document.createElement('canvas'),{width:1200,height:1680});
      tile.getContext('2d').drawImage(window.canvas,-1200*c,-1680*r);
      return tile.toDataURL('image/webp',.72);
    },[r,c]));
  }
  save('dist/kingdom.webp',await page.evaluate(()=>window.finish()));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
