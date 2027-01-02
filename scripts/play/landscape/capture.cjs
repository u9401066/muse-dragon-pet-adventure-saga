// 只透過真實按鍵行走。檢查面板只讀取位置、同伴與相機，不更動遊戲內狀態。
// 在已安裝 Playwright 的測試環境執行。從 repo 根目錄指定 GAME 和輸出位置 OUT。
// OUT=/tmp/ten MODE=canvas node scripts/play/landscape/capture.cjs 01 02
// OUT=/tmp/north MODE=webgl NORTH=1 node scripts/play/landscape/capture.cjs 02
// OUT=/tmp/trees MODE=webgl FOREST=1 node scripts/play/landscape/capture.cjs 01
// OUT=/tmp/melt MODE=canvas MELT=1 node scripts/play/landscape/capture.cjs 04
// OUT=/tmp/grove MODE=canvas GROVE=1 node scripts/play/landscape/capture.cjs 01
// OUT=/tmp/trees MODE=canvas CANOPY=1 node scripts/play/landscape/capture.cjs 01 02 09
// OUT=/tmp/laps MODE=canvas DPR=2 LAPS=1 node scripts/play/landscape/capture.cjs 02
// TRACE=1 記錄折返各階段。CLOCK=fixed 只供舊測試對照，會替換計時器與動畫排程。
// 不填編號時跑全部十景。NORTH 與 FOREST 僅替換指定的 QA 取景，不寫回 scenes.json。
// 不同批次請用不同 OUT。HUD=both|game|clean，RICH=full|auto|plain，REDUCED=0|1，
// DPR=1|2，VIDEO=1 加錄過程（需要 Playwright ffmpeg），CHROMIUM 可改用本機瀏覽器。
// 內建 WebGL 走 SwiftShader，幀距只是短程模擬紀錄，不能推算真機電量。
// 腳本驗證遊戲狀態。遮擋、樹梢變形和畫面相似度仍需比對實景與原畫。
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { trial } = require('../pin.cjs');
const { BRIDGES } = require('../wild.cjs');
const scenes = require('./scenes.json');
const root = path.resolve(__dirname, '../../..');
const { MODE = 'canvas', GAME = 'http://localhost:4180/', OUT = 'landscape-shots', HUD = 'both', DPR = '1', RICH = 'full', REDUCED = '0', CHROMIUM, VIDEO } = process.env;
const fixed = '2026-12-31T12:10:00Z';
const skyLabel = {dawn:'清晨',day:'白天',dusk:'黃昏',night:'夜晚'};
const file = name => path.join(OUT, name);

function viewpoint(scene, options = process.env) {
  if (scene.id==='01' && options.GROVE==='1') return {...scene,variant:'grove',
    at:[597.62,841.97],key:'ArrowDown',ms:1500,place:'三燈港大道東側梯田',
    check:'樹蔭不蓋住樹身，走近下一棵榕樹時看樹梢、枝幹與根腳是否接合',
    gap:'以路旁梯田、經緯分及四株榕樹定位。時刻與存檔進度可能不同。'};
  if(options.CANOPY==='1'){
    const site={
      '01':[[525.53,777.05],'林間土路','ArrowUp'],
      '02':[[208,942],'石磨鎮南側林緣','ArrowRight'],
      '09':[[547.53,864.01],'斜坡路旁的樟榕林','ArrowUp'],
    }[scene.id];
    assert(site,'樹高對照請指定 01、02 或 09');
    return {...scene,at:site[0],place:site[1],key:site[2],variant:'canopy',sky:'day',ms:630,
      check:'沿路檢查樹高、腳點、遮擋及樹影的變化',gap:'林緣取景只用來複核樹木比例。'};
  }
  if (scene.id==='04' && options.MELT==='1') return {...scene,variant:'melt',
    at:[620.04,460.13],key:'ArrowRight',ms:580,place:'北倉運糧道融雪帶',
    check:'積雪深淺沿坡面連續變化，兩條車轍和前方植被仍清晰',
    gap:'同條運糧道上另取雪線附近，不能取代北倉雪槽的取景。'};
  if (scene.id==='02' && options.NORTH==='1') return {...scene,variant:'north',
    at:[264,168],key:'ArrowRight',ms:900,place:'石磨鎮北街',
    check:'城北長卷與中景林帶有不同水平位移，坡道出口固定',
    gap:'獨立驗收鏡頭與長卷。這裡看不到南岸磨坊，不列入十景對照。'};
  if (scene.id==='01' && options.FOREST==='1') return {...scene,variant:'forest',
    at:[616.76,798.18],key:'ArrowLeft',ms:760,sky:'day',place:'長明城東側林地',
    check:'確認大地圖樹冠掛載、可見數量和樹幹落點',
    gap:'獨立驗收野地樹木，與原畫中的城南大道不同。'};
  return scene;
}

function fixture(scene) {
  const load = name => JSON.parse(fs.readFileSync(path.join(root,name)));
  const save = load('dev-saves/newbie.json'), p = save.progress;
  Object.assign(save.settings,{sound:false,voice:false,encounters:false,time:'off',talk:'off',reducedMotion:REDUCED==='1'});
  const done = {beat:9,at:null,ending:'e1',turns:[]};
  // 已通過序章遇見旅伴的段落，且沒有進入六年級、國一暫時分隊的故事。
  p.story['ch-g0-last-line'] = p.story['ch-g3-millstone-wall'] = done;
  // 天氣只控制降雪，地面積雪依故事季節決定。第四景走到五年級冬季。
  if (scene.id === '04') p.story['ch-g5-cliff-line'] = done;
  p.flags.push('part-two-read-3','tip-walk','tip-learn','tip-dodge',...BRIDGES);
  p.restored = ['stone-ox'];
  if (scene.zone !== 'kingdom') {
    const map = load('src/content/maps/' + scene.zone + '.json');
    p.story[map.story] = {...done,beat:map.beats.length};
    p.explored = {[scene.zone]:[[1,1]]};
  }
  save.player.mapPos = {zone:scene.zone,at:scene.at};
  save.sync.updatedAt = save.dragon.lastTick = fixed;
  return save;
}

// 沿用 pin.cjs 的檢查面板入口。直接讀場景實際位置，避免存檔延遲。
// 角色回報腳底座標與可見旗標。仍要用截圖檢查遮擋及造型。
function attach() {
  const root = document.getElementById('root');
  const stack = [root[Object.keys(root).find(k => k.startsWith('__reactContainer'))]];
  while (stack.length) {
    const node = stack.pop();
    if (!node) continue;
    const read = node.memoizedProps?.read;
    if (typeof read === 'function' && read()?.walk?.world) {
      // 幀距測試途中只取實際位置，避免每次折返都要列舉畫面上的樹和人物。
      window.xHere = () => read().walk.world.zoneScene.party.x;
      window.readHerd = () => read().walk.world.kingdomScene?.herd;
      window.phaserEvents = () => read().walk.world.game.events;
      window.readLandscape = () => {
        const {walk,overlay} = read(), {world} = walk, outside = walk.where === 'kingdom';
        const active = outside ? world.kingdomScene : world.zoneScene;
        if (!active?.scene.isActive() || !active.party) return null;
        const {party} = active, cam = active.cameras.main, view = cam.worldView;
        const pt = o => [o.x,o.y].map(n => Math.round(n * 100) / 100);
        const person = body => ({
          visible:body.visible && body.alpha > 0, at:pt(body), texture:body.texture.key,
          screen:pt({x:(body.x-view.x)*innerWidth/view.width,y:(body.y-view.y)*innerHeight/view.height}),
        });
        // Phaser 的 renderList、worldView 和 customRenderNodes 都是公開欄位。
        // 只在取景時查，避免長幀統計包含逐格巡覽或觸發新 render node 的建構。
        const objects = active.children.getChildren(), drawn = new Set(cam.renderList);
        const layer = key => {
          const o = objects.find(img=>img.texture?.key===key);
          return o ? {x:o.x,screenX:(o.x-cam.scrollX*o.scrollFactorX+cam.scrollX-view.x)*innerWidth/view.width,
            depth:o.depth,visible:o.visible && o.alpha>0 && drawn.has(o)} : null;
        };
        const renderer = world.game.renderer;
        const crown = {supported:!!renderer.renderNodes?.hasNode?.('KingdomCrown'),attached:0,visible:0};
        for (const img of objects) {
          const node = img.customRenderNodes?.Transformer;
          if ((node?.name ?? node) !== 'KingdomCrown') continue;
          crown.attached++;
          if (!img.visible || img.alpha<=0 || !drawn.has(img)) continue;
          const b = img.getBounds();
          if (b.right>view.x && b.x<view.right && b.bottom>view.y && b.y<view.bottom) crown.visible++;
        }
        const layers = {crown,
          shade:[...drawn].filter(img=>img.texture?.key==='dappled-crown' && img.alpha>0 && img.visible)
            .map(img=>({at:pt(img),alpha:img.alpha,width:img.displayWidth})),
          vista:outside ? null : layer('vista-'+walk.zone.id),
          ridge:layer(outside ? 'kingdom-ridges' : 'ridge-'+walk.zone.id),
        };
        // 比對實際進到相機的近樹。以地圖像素比較，不受各地區相機倍率影響。
        const trees=[];
        for (const img of drawn) {
          if (!img.visible || img.alpha<=0 || !(outside ? img.data?.values?.canopy :
              active.canopies?.has(img) && /^town-(camphor|cypress|rain-tree|fern-tree|taiwania|fir|pine)\b/.test(img.texture?.key))) continue;
          const b=img.getBounds();
          if(b.right<=view.x || b.x>=view.right || b.bottom<=view.y || b.y>=view.bottom)continue;
          trees.push({key:img.texture.key,at:pt(img),size:pt({x:img.displayWidth,y:img.displayHeight}),
            alpha:Math.round(img.alpha*100)/100});
        }
        layers.trees=trees;
        // 林地取景故意落在樟樹和主角同一排，檢查串流後的實際出圖順序。
        const tree = outside && objects.find(img=>img.texture?.key==='land-south-camphor' && drawn.has(img));
        if (tree) layers.camphor = {x:tree.x,depth:tree.depth,hero:party.hero.depth,
          behind:cam.renderList.indexOf(tree)<cam.renderList.indexOf(party.hero)};
        return {
          layers, rich:localStorage.getItem('muse-rpg-rich-v1'),
          reducedMotion:matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.hasAttribute('data-still'),
          zone:outside ? 'kingdom' : walk.zone.id, overlay:overlay?.kind ?? null,
          renderer:world.game.renderer.gl ? 'webgl':'canvas',
          at:outside ? pt({x:party.x/48,y:party.y/48}) : pt(party),
          camera:{x:view.x,y:view.y,width:view.width,height:view.height,zoom:cam.zoom},
          party:{hero:person(party.hero),sylvie:person(party.guide),dragon:person(party.dragon)},
          sky:document.querySelector('button.sky')?.getAttribute('aria-label'),
        };
      };
      return true;
    }
    stack.push(node.child,node.sibling);
  }
  return false;
}

function begin(trace) {
  const a = window.landscapeTiming = {t:performance.now(),frames:[],tasks:[]};
  if (trace) {
    a.events = window.phaserEvents();
    a.timeline = [];
    // 只在折返診斷掛接。記錄回呼真正開始時間，與瀏覽器給的畫格時間分開。
    a.mark = event => a.timeline.push([performance.now(),event]);
    a.hooks = ['prestep','poststep','prerender','postrender'].map(name=>[name,()=>a.mark(name)]);
    for (const [name,fn] of a.hooks) a.events.on(name,fn);
    a.key = e=>a.mark(e.type+' '+e.key);
    for (const name of ['keydown','keyup']) window.addEventListener(name,a.key);
    if (PerformanceObserver.supportedEntryTypes.includes('long-animation-frame')) {
      a.slow=[];
      a.loaf = new PerformanceObserver(list=>a.slow.push(...list.getEntries()));
      a.loaf.observe({type:'long-animation-frame'});
    }
  }
  const tick = time => {
    if (trace) a.timeline.push([performance.now(),'raf',time]);
    a.frames.push(time);
    a.handle = requestAnimationFrame(tick);
  };
  a.handle = requestAnimationFrame(tick);
  if (PerformanceObserver.supportedEntryTypes.includes('longtask')) {
    a.observer = new PerformanceObserver(list => a.tasks.push(...list.getEntries().map(e=>e.duration)));
    a.observer.observe({type:'longtask'});
  }
}
function finish() {
  const a = window.landscapeTiming;
  cancelAnimationFrame(a.handle);
  if (a.observer) {
    a.tasks.push(...a.observer.takeRecords().map(e=>e.duration));
    a.observer.disconnect();
  }
  const times = a.frames.slice(1).map((v,i)=>v-a.frames[i]).sort((x,y)=>x-y);
  const round = t => t == null ? null : Math.round(t*10)/10;
  let profile;
  if (a.timeline) {
    for (const [name,fn] of a.hooks) a.events.off(name,fn);
    for (const name of ['keydown','keyup']) window.removeEventListener(name,a.key);
    if (a.loaf) {
      a.slow.push(...a.loaf.takeRecords());
      a.loaf.disconnect();
    }
    profile={timeline:a.timeline,slow:a.slow?.map(e=>({start:round(e.startTime),ms:round(e.duration),
      render:round(e.renderStart),style:round(e.styleAndLayoutStart),
      scripts:e.scripts.map(s=>[s.invoker,round(s.duration),round(s.forcedStyleAndLayoutDuration)])}))};
  }
  delete window.landscapeTiming;
  return {ms:round(performance.now()-a.t),frames:a.frames.length,p95:round(times[Math.ceil(times.length*.95)-1]),
    max:round(times.at(-1)),over50:times.filter(t=>t>50).length,longTasks:a.observer ? a.tasks.length : null,profile};
}

// 在石磨鎮南岸的同一段路量來回，避免主機較忙時按相同秒數卻只走了一半。
async function laps(page,data) {
  data.variant='laps';
  data.start=await page.evaluate(()=>window.readLandscape());
  data.renderer=data.start.renderer;
  const step=async right=>{
    const key=right?'ArrowRight':'ArrowLeft';
    await page.keyboard.down(key);
    try {
      await page.waitForFunction(positive=>positive?window.xHere()>=185:window.xHere()<=130,right,{timeout:6000});
    } finally { await page.keyboard.up(key); }
    await page.waitForTimeout(80);
  };
  for(let n=0;n<4;n++)await step(n%2===0);
  await page.evaluate(begin,process.env.TRACE==='1');
  for(let n=0;n<12;n++)await step(n%2===0);
  data.metrics=await page.evaluate(finish);
  data.end=await page.evaluate(()=>window.readLandscape());
  assert.equal(data.renderer,MODE);
  assert(data.end?.zone==='millstone' && !data.end.overlay && data.metrics.frames>1,'沒有完成南岸折返');
}

async function walk(page, scene, data) {
  // 固定時鐘也會接管 requestAnimationFrame 和 performance.now，無法反映原生幀距。
  // 取景沿用相同的故事、天氣與指定天色。只有重現舊測試才替換瀏覽器時鐘。
  data.clock = process.env.CLOCK ?? 'native';
  const save = fixture(scene);
  if (data.clock==='fixed') await page.clock.setFixedTime(new Date(fixed));
  else save.sync.updatedAt = save.dragon.lastTick = new Date().toISOString();
  await page.addInitScript(({save,rich,reduced}) => {
    localStorage.setItem('dragon-book-1',JSON.stringify(save));
    localStorage.setItem('muse-rpg-rich-v1',rich);
    localStorage.setItem('muse-rpg-still-v1',reduced);
  },{save,rich:RICH,reduced:REDUCED});
  const url = new URL(trial(GAME));
  url.searchParams.set('weather',scene.weather);
  await page.goto(url.href,{waitUntil:'domcontentloaded'});
  data.build = await page.evaluate(async () => (await (await fetch('version.json')).json()).build);
  await page.locator('.book .go').first().click();
  const next = page.getByRole('button',{name:'接著走',exact:true});
  await next.or(page.locator('.hud')).first().waitFor();
  if (await next.isVisible()) await next.click();
  await page.locator('.hud').first().waitFor();
  await page.waitForFunction(attach);
  await page.waitForFunction(()=>!!window.readLandscape());
  const press = locator => locator.first().evaluate(el=>el.click());
  await press(page.locator('button.cog'));
  await press(page.getByRole('tab',{name:'設定',exact:true}));
  const field = page.getByRole('radio',{name:skyLabel[scene.sky],exact:true});
  await press(field);
  assert(await field.isChecked(), '未切換天色');
  await press(page.locator('.ribbon .shut'));
  await page.locator('button.cog').first().waitFor();
  await page.waitForTimeout(1100);
  if(process.env.LAPS==='1')return laps(page,data);
  const shot = async label => {
    data[label] = await page.evaluate(()=>window.readLandscape());
    // 軟體 WebGL 忙碌時，瀏覽器匯出照片比走動本身慢很多。等照片完成再按方向鍵，
    // 拍照時間不算入行走幀距，逾時仍記為失敗。
    const snap = (suffix,style) => page.screenshot({path:file(scene.id+'-'+label+suffix+'.jpg'),quality:93,style,
      timeout:MODE==='webgl' ? 180000 : 45000});
    if (HUD !== 'clean') await snap('', '');
    if (HUD !== 'game') await snap('-clean', '#root *{visibility:hidden!important} #root .stage canvas{visibility:visible!important}');
  };
  await shot('start');
  data.renderer = data.start.renderer;
  data.reducedMotion = data.start.reducedMotion;
  await page.evaluate(begin);
  await page.keyboard.down(scene.key);
  try { await page.waitForTimeout(scene.ms); }
  finally { await page.keyboard.up(scene.key); }
  data.metrics = await page.evaluate(finish);
  await page.waitForTimeout(380);
  await shot('end');
  assert.equal(data.renderer,MODE,'實際繪圖模式不符');
  if (scene.variant==='forest') {
    const t=data.start.layers.camphor;
    assert(t && Math.abs(t.hero-t.depth)<.05 && t.behind,'同排樟樹蓋住孩子，請檢查畫面與繪製順序');
  }
  for (const row of [data.start,data.end]) {
    assert.equal(row.zone,scene.zone,'地點不符');
    assert.equal(row.reducedMotion,REDUCED==='1','減少動態不符');
    assert.equal(row.rich,RICH,'畫面效果不符');
    assert.equal(row.overlay,null,'面板遮住地景');
    for (const [name,body] of Object.entries(row.party)) assert(body.visible && body.texture !== '__MISSING',name+' 未顯示');
  }
  const [x,y] = data.start.at;
  assert(Math.hypot(data.end.at[0]-x,data.end.at[1]-y) > 0,'沒有實際移動');
}

async function capture(browser,scene) {
  const {id} = scene, errors = [];
  const data = {id,variant:scene.variant ?? 'plate',mode:MODE,rich:RICH,dpr:Number(DPR),scene,errors,ok:false};
  const log = reason => { if (errors.length<12) errors.push(String(reason).slice(0,400)); };
  const viewport = {width:390,height:844};
  const page = await browser.newPage({viewport,deviceScaleFactor:Number(DPR),isMobile:true,hasTouch:true,
    reducedMotion:REDUCED==='1' ? 'reduce' : 'no-preference',
    recordVideo:VIDEO==='1' ? {dir:OUT,size:viewport} : undefined});
  page.setDefaultTimeout(MODE==='webgl' ? 90000 : 45000);
  page.on('pageerror',e=>log(e.message));
  page.on('response',r=>{ if(r.status()>=400 && !r.url().endsWith('/favicon.ico')) log(r.status()+' '+r.url()); });
  page.on('console',m=>{ if(m.type()==='error' && !m.location().url.endsWith('/favicon.ico')) log(m.text()); });
  const timer = setTimeout(()=>{log('單景逾時'); void page.close().catch(()=>{});},MODE==='webgl' ? 360000 : 120000);
  try {
    await walk(page,scene,data);
  } catch (err) { log(err); }
  finally {
    clearTimeout(timer);
    const video = page.video();
    await page.close().catch(log);
    if (video) await video.path().then(src=>fs.renameSync(src,file(id+'.webm'))).catch(log);
    data.ok = !errors.length;
    fs.writeFileSync(file(id+'.json'),JSON.stringify(data,null,2)+'\n');
    const {profile,...metrics}=data.metrics ?? {};
    console.log(id,scene.place,data.ok?'✓':'✗',data.start?.at,data.end?.at,metrics,errors);
    if (!data.ok) process.exitCode = 1;
  }
}

async function main(ids) {
  assert(['native','fixed'].includes(process.env.CLOCK ?? 'native'),'CLOCK 只接受 native 或 fixed');
  assert(['canvas','webgl'].includes(MODE) && ['clean','game','both'].includes(HUD) && ['1','2'].includes(DPR),'MODE、HUD 或 DPR 無效');
  assert(['full','auto','plain'].includes(RICH) && ['0','1'].includes(REDUCED),'RICH 或 REDUCED 無效');
  const jobs = ids.length ? [...new Set(ids)].map(id=>scenes.find(s=>s.id===id)) : scenes;
  assert(jobs.every(Boolean),'景點請填 01 到 10');
  if(process.env.LAPS==='1') assert(jobs.length===1 && jobs[0].id==='02' && process.env.NORTH!=='1','折返請單獨指定 02 南岸');
  fs.mkdirSync(OUT,{recursive:true});
  const browser = await require('playwright').chromium.launch({executablePath:CHROMIUM,
    ignoreDefaultArgs:process.env.SHARED_MEMORY==='1' ? ['--disable-dev-shm-usage'] : [],
    args:[...(MODE==='canvas' ? ['--disable-webgl','--disable-gpu'] : ['--use-angle=swiftshader','--enable-unsafe-swiftshader']),
      '--disk-cache-size=500000','--disable-gpu-shader-disk-cache','--disable-accelerated-2d-canvas','--disable-gpu-rasterization']});
  try { for (const scene of jobs) await capture(browser,viewpoint(scene)); }
  finally { await browser.close(); }
}
if (require.main === module) main(process.argv.slice(2)).catch(e=>{console.error(e);process.exitCode=1;});
module.exports = {fixture,attach,viewpoint};
