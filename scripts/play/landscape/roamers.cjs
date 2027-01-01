// 在打包版的大地圖裡排演。只換出場名單與位置，沿用遊戲的貼圖、比例、鏡頭、陰影及載入流程。
// GAME=http://localhost:4180 OUT=shots node scripts/play/landscape/roamers.cjs
// 舊版步態對照另指定 EXPECT=steps。MEET=1 會另外走一段路，拍到今天實際出現的一隻。
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {fixture,attach}=require('./capture.cjs');
const {trial,scout}=require('../wild.cjs');
const {roamers}=require('../../../src/content/haunts.json');
const {foes}=require('../../../src/content/foes.json');
const {OUT='field-foes',GAME='http://localhost:4180',MODE='canvas',EXPECT='art',CHROMIUM}=process.env;
const home=process.env.HOME_POSE==='1'; // 復名後在家，另存一冊，擷取人物、腳點和名牌。
const file=n=>path.join(OUT,n);
const sets=new Set(fs.readdirSync(path.join(__dirname,'../../../assets/map/roam')).filter(f=>f.endsWith('.webp')).map(f=>f.slice(0,-5)));
const from=at=>{
  const s=fixture({id:'01',zone:'kingdom',at});
  Object.assign(s.settings,{encounters:true,encounterRate:'often',time:'standard'});
  s.sync.updatedAt=s.dragon.lastTick=new Date().toISOString();
  return s;
};
async function open(p,s,reset=false){
  const init=save=>{
    localStorage.setItem('dragon-book-1',JSON.stringify(save));
    localStorage.setItem('muse-rpg-rich-v1','full');
  };
  const url=trial(GAME)+'&weather=dry';
  if(reset){
    if(p.url()==='about:blank')await p.goto(url);
    await p.evaluate(init,s);
    await p.reload({waitUntil:'domcontentloaded'});
  }else{
    await p.addInitScript(init,s);
    await p.goto(url,{waitUntil:'domcontentloaded'});
  }
  await p.locator('.book .go').first().click();
  const next=p.getByRole('button',{name:'接著走',exact:true});
  await next.or(p.locator('.hud')).first().waitFor();
  if(await next.isVisible())await next.click();
  await p.locator('.hud').first().waitFor();
  await p.waitForFunction(attach);
  await p.waitForFunction(()=>!!window.readHerd() && !!window.wilds?.here[0]);
}
const snap=(p,name)=>p.screenshot({path:file(name+'.jpg'),quality:87});
async function shoot(p,water,rows){
  await open(p,from(water?[232,1038.3]:[598.64,830.43]));
  const click=el=>el.first().evaluate(e=>e.click());
  await click(p.locator('button.cog'));
  await click(p.getByRole('tab',{name:'設定',exact:true}));
  await click(p.getByRole('radio',{name:'白天',exact:true}));
  await click(p.locator('.ribbon .shut'));
  const site=await p.evaluate(wet=>{
    const w=window.wilds,[u,v]=w.here;
    // 固定陸、湖各一個鏡位。遊戲照常跑動畫及載圖，排演不觸發追逐或戰鬥。
    w.step=()=>[];
    w.roam.bodies.clear();
    const pts=[];
    for(let y=-2.5;y<=-.75;y+=.25)for(let x=-2;x<=2;x+=.25){
      const a=u+x,b=v+y,t=w.land.at(a,b);
      if(t.wet===wet&&(wet||t.pace))pts.push({x:a,y:b,score:Math.hypot(x-.75,y+1.85)+(wet||t.road?0:1)});
    }
    return {at:[u,v],spot:pts.sort((a,b)=>a.score-b.score)[0],wet,renderer:window.readLandscape().renderer};
  },water);
  console.log(site);
  assert(site.spot && site.renderer===MODE,'取景位置或引擎不符');
  await p.waitForTimeout(1250);
  for(const r of rows){
    const {id}=r, foe=foes.find(f=>f.id===id);
    const key=home?'map-'+id+'-restored':EXPECT==='steps' && sets.has(id)?'roam-steps-'+id:'map-'+id+'-blank';
    await p.evaluate(({r,site,home})=>{
      const w=window.wilds,{x,y}=site.spot;
      if(home){w.homes=[{id:r.id,at:[x,y],wet:site.wet}];return;}
      w.roam.bodies.set('qa:',{nest:{key:'qa:',home:[x,y],wet:site.wet},kind:r,x,y,dx:0,dy:0,mood:'notice',wary:0,told:false});
    },{r,site,home});
    const info=await p.waitForFunction(({id,key,home})=>{
      const h=window.readHerd(),a=h.actors.get((home?'home:':'qa:')+id),img=a?.img,cam=h.stage.scene.cameras.main;
      if((home&&!a?.tag?.visible)||!img?.visible||img.alpha<.99||img.texture.key!==key||!cam.renderList.includes(img))return;
      const v=cam.worldView;
      const gap=home?img.getBounds().top-a.tag.getBounds().bottom:null;
      return {key:img.texture.key,gap,frame:img.frame.name,width:img.displayWidth,height:img.displayHeight,
        foot:[(img.x-v.x)*390/v.width,(img.y-v.y)*844/v.height],shade:a.shade.visible,slow:h.slow};
    },{id,key,home},{timeout:12000}).then(h=>h.jsonValue()).catch(async e=>{
      console.log(id,await p.evaluate(()=>[...window.readHerd().actors.values()].map(a=>[a.id,a.img.texture.key,a.img.alpha])));
      throw e;
    });
    assert(info.shade&&info.foot[0]>0&&info.foot[0]<390&&info.foot[1]<720&&info.foot[1]>info.height);
    if(home) assert(info.gap>=5,id+' 名牌與角色距離不足 '+info.gap);
    if(home) await p.screenshot({path:file(id+'.jpg'),quality:92,clip:{x:128,y:230,width:206,height:165}});
    else await snap(p,id);
    if(!home && process.env.MOTION==='parts'){
      await require('./roamer-motion.cjs')(p,id,info,file);
    }else if(!home && process.env.MOTION==='1'){
      // 在鏡頭內向右走、再折返。每一步都要保留正確圖名與腳影。
      const steps=await p.evaluate(async id=>{
        const h=window.readHerd(),a=h.actors.get('qa:'+id),body=window.wilds.roam.bodies.get('qa:');
        const initial=body.x;
        body.mood='wander';
        const points=[];
        for(const dist of [.09,.20,.28,.14,0]){
          body.dx=initial+dist-body.x;
          body.x=initial+dist;
          await new Promise(resolve=>h.stage.scene.game.events.once('postrender',resolve));
          points.push({x:a.img.x,mirror:a.img.flipX,shade:a.shade.x,key:a.img.texture.key,
            backup:h.stage.scene.textures.exists('roam-steps-'+id)});
        }
        return points;
      },id);
      assert(steps.every(t=>t.x===t.shade && t.key===key && !t.backup),id+' 走動時換了圖或腳影偏移');
      assert(steps[2].x-steps[4].x>12 && steps[2].mirror!==steps[4].mirror,id+' 沒有轉身');
      info.moved=true;
    }
    console.log(id,key);
    report.shots.push({id,name:foe.friend,gait:r.gait,meters:foe.height,site,...info});
    await p.evaluate(()=>{window.wilds.roam.bodies.clear();window.wilds.homes=[];});
    await p.waitForFunction(()=>![...window.readHerd().actors.keys()].some(k=>k.startsWith('qa:')||k.startsWith('home:')));
  }
}
// 另一路由遊戲排住處和行走。測試網址縮短等待，不代替一般遇敵率量測。
async function encounter(p){
  const k=scout(p);
  await k.settle(from([575,645]),s=>open(p,s,true),[14,60]);
  const meeting=await k.meet(false);
  await k.steer(0,0);
  assert(meeting?.chaser,'未遇見失名者');
  const id=meeting.chaser.id;
  await k.steer(meeting.chaser.x-meeting.me[0],meeting.chaser.y-meeting.me[1]);
  await k.until(2,s=>s?.chaser && Math.hypot(s.me[0]-s.chaser.x,s.me[1]-s.chaser.y)<2.1);
  await k.steer(0,0);
  const shot=await p.waitForFunction(id=>{
    const h=window.readHerd(),a=[...h.actors.values()].find(a=>a.id===id);
    if(!a?.img.visible || a.img.alpha<.95 || !h.stage.scene.cameras.main.renderList.includes(a.img))return;
    return {id,key:a.img.texture.key,at:window.wilds.here};
  },id,{timeout:3500}).then(h=>h.jsonValue());
  assert(['map-'+id+'-blank','map-motion-'+id].includes(shot.key));
  await snap(p,'meeting');
  console.log('實際走近',shot);
  return shot;
}
const report={mode:MODE,home,expected:EXPECT,shots:[],errors:[]};
async function main(ids){
  assert(['art','steps'].includes(EXPECT)&&['webgl','canvas'].includes(MODE));
  assert(!home||EXPECT==='art');
  assert(process.env.MOTION!=='1'||!home&&EXPECT==='art');
  fs.mkdirSync(OUT,{recursive:true});
  const jobs=ids.length?roamers.filter(r=>ids.includes(r.id)):roamers;
  assert.equal(jobs.length,ids.length||roamers.length);
  assert.equal(new Set(jobs.map(r=>r.id)).size,jobs.length);
  const browser=await chromium.launch({executablePath:CHROMIUM,
    ignoreDefaultArgs:process.env.SHARED_MEMORY==='1'?['--disable-dev-shm-usage']:[],
    args:[...(MODE==='canvas'?['--disable-webgl','--disable-gpu']:['--use-angle=swiftshader','--enable-unsafe-swiftshader']),
      '--disk-cache-size=500000','--disable-gpu-shader-disk-cache','--disable-accelerated-2d-canvas','--disable-gpu-rasterization']});
  const make=async()=>{
    const p=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
    p.on('pageerror',e=>report.errors.push(String(e)));
    return p;
  };
  try{
    if(process.env.MEET==='1'){
      const p=await make();
      report.meeting=await encounter(p);
      await p.close();
    }
    for(const wet of [false,true]){
      const group=jobs.filter(r=>(r.gait==='swim')===wet);
      if(!group.length)continue;
      const p=await make();
      await shoot(p,wet,group);
      report.build=await p.evaluate(async()=>(await (await fetch('version.json')).json()).build);
      await p.close();
    }
    assert.equal(report.shots.length,jobs.length);
    assert.deepEqual(report.errors,[]);
  }finally{
    fs.writeFileSync(file('audit.json'),JSON.stringify(report,null,2)+'\n');
    await browser.close();
  }
}
if(require.main===module)main(process.argv.slice(2)).catch(e=>{console.error(e);process.exitCode=1});
