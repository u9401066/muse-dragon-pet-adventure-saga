// 開發端才讀原畫和實拍。進遊戲不匯入這份清單。
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const scenes = JSON.parse(fs.readFileSync(path.join(__dirname,'scenes.json'),'utf8'));
const root = path.resolve(__dirname, '../../..');
const book = path.join(root,'docs/landscape');
const read = p => fs.readFileSync(p);
const json = p => JSON.parse(read(p));
const digest = contents => createHash('sha256').update(contents).digest('hex');
const hash = file => digest(read(file));
const keys = ['start','end','start-clean','end-clean'];
const filename = (id,key) => id+'-'+key+'.jpg';
const registry = path.join(book,'records.json');
const proof = path.join(book,'depth.json');
const plate = id => path.join(book,'plates',id+'.webp');
const field = path.join(book,'field');
const round = n => Math.round(n*100)/100;

// 只追蹤直接的視差、取景、地圖和原畫依賴。劇本改字不會使整本紀錄失效。
function fingerprint(scene) {
  const files = ['assets/map/horizon/vista.ts','assets/map/horizon/foothills.ts',
    ...['fx/air-depth','fx/clouds','fx/fog','fx/crown','fx/landscape','fx/perspective','fx/level',
      ...(scene.zone==='kingdom' ? ['country','KingdomScene','ridgeline'] : ['ZoneScene'])].map(p=>'src/ui/world/'+p+'.ts')];
  // 連同驗收存檔和地表筆刷。改了季節、遠屋或溪岸也要重新核對相應實景。
  files.push('scripts/play/landscape/capture.cjs','assets/maps/turns/frustum.ts','assets/map/route-depth/shadows.ts',
    'src/ui/world/tree-scale.ts','assets/map/daylight/beams.ts');
  if (scene.zone!=='kingdom') files.push('src/content/maps/'+scene.zone+'.json',
    'src/ui/world/backdrop.ts','assets/map/streets/facades.ts','assets/map/millstone/streets.ts','assets/map/millstone/contact.ts');
  else files.push('src/ui/world/land.ts','assets/map/route-depth/crown-shade.ts',
    'src/ui/world/range.ts','src/ui/world/rain.ts','src/ui/world/bridge-contact.ts',
    'assets/map/road051/shoulder.ts','assets/map/kingdom048/current.ts','assets/maps/grounding/community.ts',
    ...fs.readdirSync(path.join(root,'assets/maps/banyan')).sort().filter(n=>/\.webp$|^sheet\.ts$/.test(n)).map(n=>'assets/maps/banyan/'+n),
    'assets/maps/grounding/forest.ts','assets/maps/grounding/scatter.ts',
    'src/ui/world/banyan.ts','src/ui/world/survey.ts','assets/maps/turns/window.ts',
    'assets/map/daylight/drifts.ts','assets/map/road051/worn-earth.ts','assets/map/road051/meadow.ts');
  if(scene.id==='09')files.push('src/ui/world/school-brook.ts','src/ui/world/riverbed.ts',
    'src/engine/landform/school-wash.ts');
  return digest(JSON.stringify([scene,hash(plate(scene.id)),...files.map(p=>hash(path.join(root,p)))]));
}

function checkWalk(scene,data) {
  const id = scene.id;
  assert(data.ok && !data.errors.length, id+' 實拍錯誤 '+data.errors.join('、'));
  assert.deepEqual(data.scene,scene,id+' 取景資料不同');
  assert.equal(data.variant,scene.variant??'plate',id+' 專項測試不得代替原景');
  assert(data.renderer==='webgl' || data.renderer==='canvas');
  assert(data.metrics.frames>=2 && Number.isFinite(data.metrics.p95),id+' 幀距樣本不足');
  const [a,b] = [data.start,data.end];
  for (const s of [a,b]) {
    if(id==='04') assert(s.sky?.includes('冬天') && s.sky.includes('下雪'),'北倉須在冬季進度取景並核對降雪');
    assert.equal(s.zone,scene.zone);
    assert.equal(s.overlay,null);
    assert.equal(s.renderer,data.renderer);
    assert.equal(s.reducedMotion,false);
    assert.equal(s.rich,'full');
    if(scene.variant==='grove') {
      assert(s.layers.trees.some(t=>t.key.startsWith('land-banyan-233-')), '未拍到梯田邊的纏幹榕樹');
      assert(s.layers.shade.length && s.layers.shade.every(t=>t.alpha<=.39 && t.width<=400),'缺少樹蔭或陰影過重');
    }
    if(scene.variant==='canopy') {
      assert(s.layers?.trees?.some(t=>/^(land|town)-/.test(t.key) && t.alpha>0 &&
        t.size?.length===2 && t.size.every(n=>Number.isFinite(n) && n>0)),
        id+' 樹木取景缺少可見的近樹');
    }
    for (const who of ['hero','sylvie','dragon']) {
      const person = s.party[who], [x,y] = person.screen;
      assert(person.visible && person.texture && !person.texture.startsWith('__') &&
        x>=0 && x<390 && y>=0 && y<844, id+' '+who+' 不在取景內或缺圖');
    }
    assert(s.party.sylvie.texture.includes('sylvie'), id+' 需核對希爾薇的外觀');
  }
  const move = Math.hypot(b.camera.x-a.camera.x,b.camera.y-a.camera.y);
  const [dx,dy]=b.party.hero.at.map((v,i)=>v-a.party.hero.at[i]);
  assert(({ArrowLeft:-dx,ArrowRight:dx,ArrowDown:dy,ArrowUp:-dy})[scene.key]>1,id+' 行走方向或距離異常');
  assert(Number.isFinite(move) && move>1, id+' 鏡頭未跟隨');
  return {renderer:data.renderer,build:data.build,clock:data.clock,dpr:data.dpr,from:a.at,to:b.at,movement:round(move),
    party:[a,b].map(s=>['hero','sylvie','dragon'].map(who=>s.party[who].texture)),timing:data.metrics};
}

function checkDepth(north,forest,calm) {
  for (const data of [north,forest,calm]) {
    assert(data.ok && !data.errors.length);
    assert(data.start.zone===data.scene.zone && data.end.zone===data.scene.zone);
  }
  assert(north.variant==='north' && !north.reducedMotion && north.rich==='full');
  assert(calm.variant==='north' && calm.reducedMotion);
  assert(forest.variant==='forest' && forest.renderer==='webgl' && !forest.reducedMotion);
  assert(forest.start.layers.camphor?.behind,'樟樹應先於同排主角繪製');
  const distance = d => {
    const [a,b] = [d.start,d.end];
    const layer = k => {
      assert(a.layers[k]?.visible && b.layers[k]?.visible, k+' 沒有進入實際繪製清單');
      return round(a.layers[k].screenX-b.layers[k].screenX);
    };
    const ground=round((b.camera.x-a.camera.x)*390/a.camera.width);
    assert(ground>1,'北街相機沒有移動');
    return {ground, ridge:layer('ridge'),vista:layer('vista')};
  };
  const n = distance(north), c = distance(calm);
  assert(n.ground>n.ridge && n.ridge>n.vista && n.vista>0,'遠近順序錯誤');
  assert(Math.abs(c.vista)<.05 && Math.abs(c.ridge-c.ground)<.1,'減少動態仍有額外位移');
  assert([calm.start,calm.end].every(s=>s.layers.crown.attached===0));
  const trees=[forest.start,forest.end].map(s=>s.layers.crown.visible);
  assert(Math.max(...trees)>0,'林地畫面沒有掛上樹冠的可見樹木');
  return {north:n,reduced:c,webglTrees:trees};
}

// 獨立的移動取景。十景中的水車和城南大道仍保留原本的位置。
const example = (id,when) => 'depth-'+id+'-'+when+'.jpg';
function checkMelt(data,build) {
  const scene=require('./capture.cjs').viewpoint(scenes.find(s=>s.id==='04'),{MELT:'1'});
  assert(data.variant==='melt' && data.build===build && data.clock==='native' && data.renderer==='canvas',
    '融雪帶須與十景同版，使用原生動畫排程及 Canvas');
  return checkWalk(scene,data);
}
function saveDepth(files,meltFile) {
  const [north,forest,calm]=files.map(json);
  assert([north,forest,calm].every(data=>data.clock==='native'),'請用原生動畫排程重拍視差');
  const values=checkDepth(north,forest,calm);
  assert(north.renderer==='webgl' && north.build && north.build===forest.build && north.build===calm.build,
    '北街與林地請用同一版 WebGL，減少動態另拍同版');
  assert(meltFile,'請用 --melt 指定同版融雪帶 04.json');
  const melt=checkMelt(json(meltFile),north.build);
  const shots={}, sources=[];
  for(const when of ['start','end']) {
    const name=example('04',when),source=path.join(path.dirname(meltFile),filename('04',when+'-clean'));
    shots[name]=hash(source);
    sources.push([name,source]);
  }
  for(const [index,id] of ['02','01'].entries()) for(const when of ['start','end']) {
    const name=example(id,when),source=path.join(path.dirname(files[index]),filename(id,when));
    shots[name]=hash(source);
    sources.push([name,source]);
  }
  assert.equal(new Set(Object.values(shots)).size,6,'補充取景有重複照片');
  for(const [name,source] of sources) fs.copyFileSync(source,path.join(field,name));
  fs.writeFileSync(proof,JSON.stringify({build:north.build,...values,melt,shots},null,2)+'\n');
}

function inspect(dir,scene) {
  const shots = Object.fromEntries(keys.map(k=>[k,hash(path.join(dir,filename(scene.id,k)))]));
  assert(new Set(Object.values(shots)).size===4,scene.id+' 介面或前後照片重複');
  assert(fs.statSync(plate(scene.id)).size<=500000,scene.id+' 原畫超過 500 KB');
  return shots;
}

function compile(dir) {
  const rows = scenes.map(scene=>{
    const shots=inspect(dir,scene);
    const data=json(path.join(dir,scene.id+'.json'));
    return {id:scene.id,source:fingerprint(scene),shots,...checkWalk(scene,data)};
  });
  assert.equal(new Set(rows.map(row=>row.build)).size,1,'十景來自不同版本');
  assert(rows.every(row=>row.clock==='native'),'請用原生動畫排程重拍十景');
  assert(rows.every(row=>row.build),'缺少遊戲建置編號');
  assert.equal(new Set(rows.map(row=>hash(plate(row.id)))).size,10,'十張原畫不可共用');
  return rows;
}

function compare(records) {
  assert.deepEqual(records.map(row=>row.id),scenes.map(row=>row.id));
  return records.map((row,i)=>{
    const scene=scenes[i];
    assert.equal(fingerprint(scene),row.source,scene.id+' 畫面依據變更，請重拍');
    assert.deepEqual(inspect(field,scene),row.shots,scene.id+' 實拍已變更，請重新核對');
    return {...scene,...row};
  });
}

// 只把落在最長兩個畫格時間戳之間的重疊時段算進各階段。回呼會晚到，
// 單純相減兩次回呼的進入時間，可能把下一幀一起算進去。
function traceLaps(data) {
  assert(data.variant==='laps' && data.ok && data.metrics.profile,'折返請指定 TRACE=1');
  const {timeline,slow}=data.metrics.profile;
  const frames=timeline.filter(row=>row[1]==='raf');
  let from=0,to=0;
  for(let i=1;i<frames.length;i++){
    const a=frames[i-1][2],b=frames[i][2];
    if(b-a>to-from){from=a;to=b;}
  }
  assert(to>from && Math.abs(to-from-data.metrics.max)<.1,'畫格時間與最長幀不符');
  const overlap=(a,b)=>Math.max(0,Math.min(b,to)-Math.max(a,from));
  let phase,begin,update=0,draw=0,key=null;
  for(const [t,kind] of timeline){
    if (t>to && !phase) break;
    if(t<=to && kind.startsWith('key')) key=kind;
    if(kind==='prestep'||kind==='prerender'){phase=kind;begin=t;}
    if(kind==='poststep'&&phase==='prestep'){update+=overlap(begin,t);phase=null;}
    if(kind==='postrender'&&phase==='prerender'){draw+=overlap(begin,t);phase=null;}
  }
  // 其餘時間也含等候排程或合成，不能一概歸給 GPU。長動畫幀僅供交叉比對。
  return {max:data.metrics.max,step:round(update),draw:round(draw),other:round(to-from-update-draw),key,
    longAnimationFrames:slow?.filter(e=>overlap(e.start,e.start+e.ms)>0).length??null};
}

function main(action,to) {
  if(action==='canopy') {
    assert(to,'請指定樹木實拍資料夾');
    const {viewpoint}=require('./capture.cjs');
    const photos=new Set();
    const rows=scenes.filter(s=>['01','02','09'].includes(s.id)).map(s=>{
      const scene=viewpoint(s,{CANOPY:'1'});
      const data=json(path.join(to,s.id+'.json'));
      const walk=checkWalk(scene,data);
      assert(walk.clock==='native' && walk.build,s.id+' 請使用原生時鐘和網站建置');
      const heights=['start','end'].map(key=>{
        photos.add(hash(path.join(to,filename(s.id,key+'-clean'))));
        const heights=data[key].layers.trees.filter(t=>t.alpha>0).map(t=>t.size[1]);
        return {count:heights.length,tallest:Math.max(...heights)};
      });
      return {id:s.id,build:walk.build,renderer:walk.renderer,movement:walk.movement,heights};
    });
    assert(photos.size===6,'三處林緣的前後照片不可重複');
    assert(new Set(rows.map(r=>r.build)).size===1,'三處林緣必須使用同一建置');
    console.log(JSON.stringify(rows,null,2));
    return;
  }
  if(action==='trace') {
    for(const file of process.argv.slice(3)) console.log(file,traceLaps(json(file)));
    return;
  }
  if (action==='record') {
    assert(to,'請指定十景原始取景資料夾');
    const rows=compile(to);
    fs.mkdirSync(field,{recursive:true});
    for (const row of rows) for(const k of keys) {
      const name=filename(row.id,k);
      fs.copyFileSync(path.join(to,name),path.join(field,name));
    }
    fs.writeFileSync(registry,JSON.stringify(rows,null,2)+'\n');
    console.log('已記錄技術檢查。構圖、遮擋與美術差距請另行目視。');
  }
  if (action==='depth') {
    const [north,forest,calm]=process.argv.slice(3);
    const files=[north,forest,calm];
    console.log(checkDepth(...files.map(json)));
    const m=process.argv.indexOf('--melt');
    if(m>=0) console.log('融雪帶移動',checkMelt(json(process.argv[m+1]),json(north).build).movement);
    if (process.argv.includes('--save')) saveDepth(files,m>=0 ? process.argv[m+1] : null);
    return;
  }
  assert(['record','check','html'].includes(action),'用法為 record 資料夾、check、canopy 資料夾、depth 北街.json 樹林.json 減少動態.json 或 html 輸出檔');
  const rows=compare(json(registry));
  console.log('已核對 '+rows.length+' 張原畫和 '+rows.length*4+' 張實拍。');
  if(action==='record')return;
  const depth=json(proof);
  assert(rows.every(row=>row.build===depth.build),'視差實拍版本不同，請重新執行 depth');
  assert(depth.melt?.build===depth.build && depth.melt.movement>1,'請重新核對融雪帶');
  for(const id of ['01','02','04']) for (const when of ['start','end']) {
    const name=example(id,when);
    assert.equal(hash(path.join(field,name)),depth.shots[name],name+' 請重新核對視差實拍');
  }
  console.log('已核對北街、林地及融雪帶共 6 張補充實拍。');
  if(action!=='html')return;
  assert(to,'請指定輸出檔');
  const url=(file,ext)=>'data:image/'+ext+';base64,'+read(file).toString('base64');
  const notes=json(path.join(book,'notes.json'));
  const data=rows.map(r=>({...r,note:notes[r.id],art:url(plate(r.id),'webp'),
    extra:['01','02','04'].includes(r.id) ? {values:depth,frames:['start','end'].map(k=>url(path.join(field,example(r.id,k)),'jpeg'))} : null,
    field:Object.fromEntries(keys.map(k=>[k,url(path.join(field,filename(r.id,k)),'jpeg')]))}));
  const template=read(path.join(__dirname,'compare.html')).toString();
  fs.writeFileSync(to,template.replace('/*PLATES*/',()=>JSON.stringify(data).replaceAll('<','\\u003c')));
}
if(require.main===module)main(process.argv[2]||'check',process.argv[3]);
module.exports={checkWalk,checkDepth,checkMelt,traceLaps};
