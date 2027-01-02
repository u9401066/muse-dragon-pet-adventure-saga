// 不截圖。固定鏡頭、同一批角色、同一路徑。只在測第一組時延後借用分肢圖。
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const stats=process.env.STATS==='1';
if(stats){
  const url=new URL(process.env.GAME||'http://localhost:4180/');
  for(const key of ['frameStats','assetStats'])url.searchParams.set(key,'1');
  process.env.GAME=url.href;
}
const {open,from}=require('./roamers.cjs');
const {roamers}=require('../../../src/content/haunts.json');
const kinds=['straw-guard','lost-courier-horse','windless-griffin'].map(id=>roamers.find(k=>k.id===id));
async function sample(){
  const {MODE='canvas',CHROMIUM}=process.env;
  const browser=await chromium.launch({executablePath:CHROMIUM,
    ignoreDefaultArgs:process.env.SHARED_MEMORY==='1'?['--disable-dev-shm-usage']:[],
    args:MODE==='canvas'?['--disable-gpu','--disable-webgl']:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try{
    const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
    const errors=[];
    p.on('pageerror',err=>errors.push(String(err)));
    await open(p,from([598.64,830.43]));
    const report=await p.evaluate(async kinds=>{
      const w=window.wilds,[u,v]=w.here,h=window.readHerd(),scene=h.stage.scene;
      const frame=()=>new Promise(ok=>scene.game.events.once('postrender',ok));
      w.step=()=>[];w.roam.bodies.clear();
      h.nextSheet=Infinity;
      const cast=kinds.map((kind,i)=>{
        const key='lap'+i,x=u+(i-1)*1.9,y=v-2;
        const b={kind,nest:{key,home:[x,y],wet:false},mood:'wander',x,y,dx:0,dy:0};
        w.roam.bodies.set(key,b);
        return {b,x,actor:()=>h.actors.get(key+kind.id)};
      });
      function check(prefix){
        return cast.every(({actor})=>{
          const img=actor()?.img;
          return img?.visible && img.alpha>.98 && scene.cameras.main.renderList.includes(img) && img.texture.key.startsWith(prefix);
        });
      }
      async function run(n,mode){
        const ms=[];
        let last=performance.now(),ready=null;
        for(let i=0;i<n;i++){
          for(const {x,b} of cast){
            const to=x+.38*Math.sin((i+1)*Math.PI/30);
            b.dx=to-b.x;b.x=to;
          }
          await frame();
          const now=performance.now();
          ms.push(now-last);last=now;
          if(ready===null&&check('map-motion-'))ready=i+1;
          if(mode&&!check(mode))throw Error('取樣時的貼圖或鏡頭與預期不符 '+mode);
        }
        ms.sort((a,b)=>a-b);
        return {n,ready,p50:ms[Math.floor(n*.5)],p95:ms[Math.floor(n*.95)],max:ms.at(-1),over50:ms.filter(v=>v>50).length};
      }
      await run(120);
      window.museFrameTrail?.(true);
      const before=await run(180,'map-');
      if(before.ready!==null||cast.some(k=>k.actor().motion))throw Error('原畫基準已借圖');
      h.nextSheet=0;
      const start=await run(120);
      const after=await run(180,'map-motion-');
      const trace=window.museFrameTrail?.(),sheets=window.museAssetStats?.().kingdom?.steps;
      w.roam.bodies.clear();
      await frame();
      return {renderer:window.readLandscape().renderer,before,start,after,trace,sheets,exit:window.museAssetStats?.().kingdom?.steps};
    },kinds);
    assert.equal(report.renderer,MODE);
    if(stats){
      assert.equal(report.sheets.sheets,3);
      assert(report.sheets.bytes<=12*1024*1024);
      assert.deepEqual(report.exit,{sheets:0,users:0,bytes:0});
      for(const work of ['fetch','decode','mount'])assert.equal(report.trace.spans.filter(s=>s.work===work).length,3,work);
    }
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify(report));
  }finally{await browser.close()}
}
sample().catch(e=>{console.error(e);process.exitCode=1});
