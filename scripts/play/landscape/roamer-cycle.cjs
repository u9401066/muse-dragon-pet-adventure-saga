// 打包版大地圖的壓力情境。攔下三張真圖，等面板蓋住地圖才同時送達。
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { roamers } = require('../../../src/content/haunts.json');
const url = new URL(process.env.GAME || 'http://localhost:4180/');
url.searchParams.set('assetStats', '1');
process.env.GAME = url.href;
const { open, from } = require('./roamers.cjs');
const kinds = ['straw-guard', 'lost-courier-horse', 'windless-griffin', 'parchment-wyvern']
  .map(id => roamers.find(k => k.id === id));

// 兩隻小妖在前方交錯。驗相機真的有畫名牌，且名牌沒有壓住本體。
async function labels(p) {
  const result = await p.evaluate(async kind => {
    const w = window.wilds, h = window.readHerd(), [u,v] = w.here;
    const scene = h.stage.scene;
    const frame = () => new Promise(ok => scene.game.events.once('postrender', ok));
    const cast = [-1.4,1.4].map((gap,i) => {
      const x = u+gap, y = v-2-i*.3, key = 'qa'+i;
      const b = {kind, nest:{key,home:[x,y],wet:false}, x,y,dx:0,dy:0,mood:'notice',wary:0};
      w.roam.bodies.set(key,b);
      return b;
    });
    const actors = () => cast.map(b => h.actors.get(b.nest.key+kind.id));
    for (let n=0;n<90 && !actors().every(a => a?.shown > .95);n++) await frame();
    const read = async () => {
      await frame();
      return actors().map(a => {
        if (!a.tag || !scene.cameras.main.renderList.includes(a.tag)) return false;
        if (a.tag.getBounds().bottom > a.img.getBounds().top) throw Error('名牌擋住小妖');
        return true;
      });
    };
    const near = await read();
    cast[1].y = v-1.8;
    const passing = await read();
    cast[0].y = v-3.2;
    const crossed = await read();
    cast[1].x = u;
    cast[1].y = v;
    const helmet = await read();
    for (const b of cast) b.y = v-5;
    const far = await read();
    w.roam.bodies.clear();
    await frame();
    return {near,passing,crossed,helmet,far};
  },roamers.find(k => k.id === 'tankard-imp'));
  assert.deepEqual(result,{near:[true,false],passing:[true,false],crossed:[false,true],
    helmet:[false,false],far:[false,false]});
}

async function cycle(p) {
  const deliveries = [];
  await open(p, from([598.64, 830.43]));
  await p.route('**/walk-*.webp', async route => {
    if (deliveries.length >= 3) return route.continue();
    const response = await route.fetch();
    assert(response.ok());
    deliveries.push(() => route.fulfill({response}));
  });
  await p.evaluate(kinds => {
    const w = window.wilds, h = window.readHerd(), [u,v] = w.here;
    w.step = () => [];
    w.roam.bodies.clear();
    window.placeWalker = i => {
      const kind = kinds[i], key = 'qa'+i, x = u+(i-1.5)*1.5, y = v-2;
      w.roam.bodies.set(key, {kind, nest:{key,home:[x,y],wet:false}, x,y,dx:.04,dy:0,mood:'wander',wary:0});
    };
    window.batch = () => ({
      pool:window.museAssetStats().kingdom.steps, pending:h.stage.sheets.pending,
      imgs:[...h.actors].filter(([key]) => key.startsWith('qa')).map(([,a]) => a.img.texture.key),
    });
    window.arrivals = [];
    const {scene} = h.stage;
    scene.textures.on('addtexture', key => {
      if (key.startsWith('map-motion-')) window.arrivals.push({key, frame:scene.game.loop.frame});
    });
    for (let i=0;i<3;i++) window.placeWalker(i);
  },kinds);

  const settings = async () => {
    await p.locator('button.cog').click();
    await p.getByRole('tab',{name:'設定',exact:true}).click();
  };
  const close = async () => {
    await p.locator('.ribbon .shut').click();
    await p.locator('button.cog').waitFor();
    // 關閉鈕和設定鈕在同一個角落，等換頁防連點結束。
    await p.waitForTimeout(900);
  };
  const active = () => p.waitForFunction(() => {
    const {pool,imgs} = window.batch();
    return pool.sheets === 3 && imgs.length === 3 && imgs.every(k => k.startsWith('map-motion-'));
  });
  for (let i=0;i<150 && deliveries.length<3;i++) await p.waitForTimeout(100);
  assert.equal(deliveries.length,3);
  await settings();
  await p.waitForFunction(() => window.readHerd().settle === 0);
  await Promise.all(deliveries.map(send => send()));
  await p.waitForFunction(() => window.batch().pending === 3);
  assert.deepEqual(await p.evaluate(() => window.arrivals),[]);
  await close();
  await active();
  const mounted = await p.evaluate(() => ({...window.batch(), arrivals:window.arrivals}));
  assert.equal(mounted.arrivals.length,3);
  assert.equal(new Set(mounted.arrivals.map(e => e.frame)).size,3);
  assert(mounted.pool.bytes <= 12*1024*1024);
  await p.evaluate(() => window.placeWalker(3));
  await p.waitForFunction(() => window.batch().imgs.includes('map-parchment-wyvern-blank'));
  assert.equal(await p.evaluate(() => window.batch().pool.sheets),3);
  await p.evaluate(() => window.wilds.roam.bodies.delete('qa0'));
  await active();
  await settings();
  await p.getByRole('radio',{name:'省電',exact:true}).check();
  await close();
  await p.waitForFunction(() => window.batch().pool.sheets === 0 && window.batch().imgs.length === 3 &&
    window.batch().imgs.every(k => k.endsWith('-blank')));
  await settings();
  await p.getByRole('radio',{name:'華麗',exact:true}).check();
  await close();
  await active();
  await settings();
  await p.locator('input[name=gentle]').first().check();
  await close();
  await p.waitForFunction(() => window.batch().pool.sheets === 0 && window.batch().imgs.length === 3 &&
    window.batch().imgs.every(k => k.startsWith('map-gentle-')));
  await p.evaluate(() => window.wilds.roam.bodies.clear());
  await p.waitForFunction(() => window.batch().imgs.length === 0);
  await labels(p);
  assert.deepEqual(await p.evaluate(() => window.batch()),{pool:{sheets:0,users:0,bytes:0},pending:0,imgs:[]});
  return mounted;
}

async function main(){
  const {MODE='canvas',CHROMIUM} = process.env;
  const browser = await chromium.launch({executablePath:CHROMIUM,
    ignoreDefaultArgs:process.env.SHARED_MEMORY==='1'?['--disable-dev-shm-usage']:[],
    args:MODE==='canvas'?['--disable-gpu','--disable-webgl']:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try {
    const p = await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
    const errors = [];
    p.on('pageerror',err=>errors.push(String(err)));
    const result = await cycle(p);
    assert.equal(await p.evaluate(()=>window.readLandscape().renderer),MODE);
    assert.deepEqual(errors,[]);
    console.log(MODE,'分幀、候補、省電、安心、名牌、離場通過',result);
  } finally { await browser.close(); }
}
main().catch(e=>{console.error(e);process.exitCode=1});
