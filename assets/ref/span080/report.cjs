// 以逐點 CSV 和開發環境的地磚截圖產生可攜式檔案。只讀既有複驗結果，不改美術清冊。
const fs = require('node:fs');
const path = require('node:path');
const { createInterface } = require('node:readline');
const { createHash } = require('node:crypto');
const { strict: assert } = require('node:assert');
const [samples, photos, out] = process.argv.slice(2);
if (!out) throw Error('請指定 --samples 的輸出檔、截圖資料夾與報告檔名');
const local = name => path.join(__dirname, name);
const rows = name => fs.readFileSync(local(name), 'utf8').trimEnd().split(/\r?\n/).slice(1).map(line => line.split(','));
const routeList = rows('paths/ecology.csv');
const scenes = rows('scenes.csv');
const waters = new Map(rows('survey.csv').map(row => [row[0], row]));
const { forks, stations } = require('../../../docs/roads080/crossings.json');
const { bridges, culverts } = require('../../../docs/roads080/bridges.json');
const sites = new Map([...bridges,...forks,...stations].map(site => [site.id, site]));
culverts.forEach((site,i) => sites.set('drain-' + String(i+1).padStart(2,'0'), site));
const strips = ['路心','左側','右側'];
const habitats = '森林 霧林 冷杉林 河岸 溪谷 湖泊 溼地 河口 海岸 沙丘 草原 山地 岩坡 乾坡 雪地 外海'.split(' ');
const surfaces = 'grass soil sand gravel mud snow'.split(' ');
const species = 'banyan camphor rain-tree fern-tree cypress red-cypress taiwania fir fir-snow juniper reed fern tea lily rock-a rock-b snow-rock'.split(' ');
const stride = habitats.length + surfaces.length + species.length + 2;

function percent(value) {
  assert(Number.isFinite(+value) && +value>=0 && +value<=1, '適性超出範圍');
  return Math.round(value*100);
}
function append(parts, list, values) {
  const words = parts.split(' ');
  assert.equal(words.length,list.length);
  for (let k=0;k<list.length;k++) {
    const [label,value] = words[k].split('=');
    assert.equal(label,list[k]);
    values.push(percent(value));
  }
}
async function survey() {
  const map = new Map(routeList.map(([id,name,a,b,,km,n]) =>
    [id,{id,name,a,b,km:+km,n:+n,pts:[],data:[[],[],[]]}]));
  // 一邊讀一邊壓成整數百分比，不把整份 CSV 解成常駐字串。
  for await (const line of createInterface({input:fs.createReadStream(samples), crlfDelay:Infinity})) {
    const row=line.split(',');
    if (row[0].replace(/^\uFEFF/,'')==='段號') continue;
    const route=map.get(row[0]), strip=strips.indexOf(row[2]);
    assert(route && strip>=0, '樣點的路段或帶別不在這一版');
    const values=route.data[strip], i=values.length/stride;
    if(strip===0) {
      assert(!i || +row[1]>=route.pts[i-1][0]);
      route.pts.push([+row[1], Math.round(row[5]), +row[3], +row[4], Math.round(row[8])]);
    }
    assert.equal(route.pts[i][0],+row[1], '兩側里程與路心不同');
    append(row[14],habitats,values);
    append(row[15],surfaces,values);
    append(row[16],species,values);
    values.push(percent(row[17]),percent(row[18]));
  }
  for(const route of map.values()){
    assert.equal(route.pts.length,route.n);
    assert(Math.abs(route.pts.at(-1)[0]-route.km)<.00002);
    route.data=route.data.map(v=>{
      assert.equal(v.length,route.n*stride);
      return Buffer.from(v).toString('base64');
    });
  }
  for (const route of map.values()) route.wild=[];
  for (const [id,km,key,name,side,gap,area] of rows('paths/visitors.csv')) {
    const r=map.get(id);
    assert(r && +km>=0 && +km<=r.km+.0001 && +gap<=176, id+' 動物落點超出範圍');
    r.wild.push({km:+km,key,name,side,area});
  }
  return map;
}

function readImage(id, sha) {
  assert(/^[\w-]+$/.test(id));
  const bytes = fs.readFileSync(path.join(photos,id+'.jpg'));
  return {src:bytes.toString('base64'), changed:createHash('sha256').update(bytes).digest('hex')!==sha};
}
function scene([id,type,title,road,,,mainHash,bareHash],map) {
  const site=sites.get(id), stream=waters.get(id);
  assert(site && (!stream || stream[1]===road), id+' 與水路清冊不符');
  const group=['橋渡','涵洞','路口','小站'].indexOf(type);
  assert(group>=0);
  const r=map.get(road), at=site.mouth||site.at;
  // 以最近的路心樣點看附近生態，保留位在支路、岸邊或路口外的互動位置。
  let best=Infinity, index;
  r?.pts.forEach((p,i)=>{
    const d=(p[2]-at[0])**2+(p[3]-at[1])**2;
    if(d<best){best=d;index=i;}
  });
  const hero=readImage(id,mainHash), bare=group===1?readImage('empty-'+id,bareHash):null;
  const note=stream?[stream[2],stream[5],stream[13]].filter(Boolean).join('　'):site.need;
  return {id,title,road,group,index,note,changed:hero.changed||bare?.changed,
    roadName:r?r.name+' · '+r.a+'—'+r.b:road, src:hero.src,empty:bare?.src};
}
const scenesById=new Map(scenes.map(row=>[row[0],row]));
async function build(){
  const map=await survey();
  assert.equal(scenesById.size,sites.size);
  assert.equal(scenes.length,sites.size);
  const pics=scenes.map(row=>scene(row,map));
  const data={routes:[...map.values()],pics,keys:habitats,stride};
  const template=fs.readFileSync(local('report.html'),'utf8');
  const payload=JSON.stringify(data).replaceAll('<','\\u003c');
  fs.writeFileSync(out,template.replace('/*PAYLOAD*/',()=>payload));
  console.log('路段',map.size,'地點',pics.length,'截圖與複驗版本不同',pics.filter(p=>p.changed).length);
}
build().catch(e=>{ console.error(e);process.exitCode=1; });
