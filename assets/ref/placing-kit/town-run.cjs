// 在專案根目錄執行。預設重走待查點，加 all 重拍所有基本配置的入口。
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const [dir,mode='focus']=process.argv.slice(2);
if(!dir||!['focus','all'].includes(mode))throw Error('請指定截圖目錄與 focus 或 all');
const {work,js}=JSON.parse(require('node:child_process').execFileSync('bun',[path.join(__dirname,'town-pack.ts'),mode],{maxBuffer:128*1024*1024,encoding:'utf8'}));
fs.mkdirSync(dir,{recursive:true});
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'});
  const errors=[],records=[];
  try{
    const p=await browser.newPage({viewport:{width:390,height:760},deviceScaleFactor:1,isMobile:true,hasTouch:true,reducedMotion:'reduce'});
    p.on('pageerror',e=>errors.push(String(e)));
    p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
    await p.route('**/*',route=>{
      const u=new URL(route.request().url()),file=decodeURIComponent(u.pathname);
      if(u.origin!=='http://localhost')return route.abort();
      if(file==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><link rel=icon href=data:,><link rel=stylesheet href=/src/ui/game.css><link rel=stylesheet href=/src/ui/pack.css><link rel=stylesheet href=/src/ui/battle.css><link rel=stylesheet href=/assets/ui/kit.css><body><main class=phone><div class=stage></div><section style="display:contents"></section></main><script type=module src=/test.js></script>'});
      if(file==='/test.js')return route.fulfill({contentType:'text/javascript',body:js});
      if(!/^\/(assets|src\/ui)\/[^\\]*\.(webp|jpg|png|svg|css|woff2|ttf|mp3)$/.test(file)||file.includes('..'))return route.fulfill({status:404});
      return route.fulfill({path:'.'+file});
    });
    await p.goto('http://localhost/');await p.waitForFunction(()=>!!window.show);
    for(const {zone,room,after,target} of work){
      const name=[zone.id,room??'@',after?'after':'before',target].filter(Boolean).join('_');
      await p.evaluate(async args=>{await window.show(...args);await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))},[zone,room,after]);
      await p.waitForFunction(([id,room,after])=>{
        const s=world.zoneScene;
        return s.ready&&!s.passing&&s.map.id===id&&s.indoors===!!room&&s.d.restored===after&&(s.d.room??null)===room;
      },[zone.id,room,after]);
      await p.waitForTimeout(200);
      if(target){
        const result=await p.evaluate(id=>{
          const z=world.zoneScene;
          const named=[];let gate;
          // 先驗未喚名時有停步，再模擬完成喚名，從停下的位置重新帶路。
          window.passage.allow=b=>named.includes(b.name)||((gate=b.name),false);
          z.guideTo(id,true);
          const at=z.walk?.steps.at(-1),length=z.walk?.steps.length;
          if(!at)return {error:'帶路未啟動'};
          // 用遊戲原本的碰撞、行走和互動判定，固定每步 50 毫秒。
          for(let n=0;z.walk&&n<2000;n++){
            z.update(z.time.now+50*n,50);
            if(gate){
              if(z.walk)throw Error("未喚名就過橋");
              named.push(gate);gate=null;z.guideTo(id,true);
            }
          }
          return {at,length,named,obscured:z.obstructed(z.party.x,z.party.y),walking:!!z.walk,actual:[z.party.x,z.party.y],winner:z.closest(z.party.x,z.party.y)?.id};
        },target);
        console.log(name,result);
        assert.equal(result.winner,target,name);
        assert.equal(result.walking,false,name);
        assert.equal(result.obscured,false,name);
        if(target==="mill")assert.ok(result.named.length,name);
        await p.waitForTimeout(350);
        records.push({name,...result});
      }
      const missing=await p.evaluate(()=>world.zoneScene.children.list.filter(img=>img.visible&&img.texture?.key.includes("MISSING")).map(img=>[img.x,img.y]));
      assert.deepEqual(missing,[],name+" 顯示缺圖");
      await p.screenshot({path:path.join(dir,name+'.jpg'),quality:85});
    }
    assert.deepEqual(errors,[]);
    console.log('實景截圖',work.length,'帶路',records.length);
    if(records.length)fs.writeFileSync(path.join(dir,'guide.json'),JSON.stringify(records,null,2)+'\n');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
