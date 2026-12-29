// GAME=<網址> [SLOW=4] [DPR=2] [MOST=毫秒] [ROOM=MB] [DARK=毫秒] node jank.cjs　量換地圖時主執行緒卡多久：CPU 放慢 4 倍，錄 profile，列出每一段超過 50 毫秒的卡頓、裡面最花時間的函式、全黑多久，還有貼圖佔多少。最後一段是「讀檔在城裡，第一次離開」。超過上限就印 ✗，結束代碼 1
const {chromium}=require('playwright'),fs=require('fs');const R=require('path').resolve(__dirname,'../..')+'/';const J=f=>JSON.parse(fs.readFileSync(R+f));
if(process.env.OUT)fs.mkdirSync(process.env.OUT,{recursive:true});
const profileCPU=process.env.PROFILE!=='0';
const readyLimit=Number(process.env.READY||0);
if(!Number.isFinite(readyLimit)||readyLimit<0)throw Error('READY 要填毫秒');
const stats=process.env.REPORT?require('./measure.cjs').report(process.env.REPORT,{profileCPU,readyLimit,slow:+(process.env.SLOW||4),dpr:+(process.env.DPR||2)}):null;
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:+(process.env.DPR||2)}),p=await c.newPage();p.setDefaultTimeout(Number(process.env.PLAY_WAIT||30000));let bad=0;p.on('pageerror',e=>{bad++;console.log('ERR',e.message.slice(0,150))});
stats?.attach(p);
// 記下每張貼圖多大。只數 texImage2D 給的尺寸，一個點四位元組
await p.addInitScript(()=>{const live=new Map();let sum=0;window.tex={peak:0,get now(){return sum}};const put=(t,n)=>{sum+=n-(live.get(t)||0);if(n)live.set(t,n);else live.delete(t);if(sum>tex.peak)tex.peak=sum};
 for(const P of [window.WebGLRenderingContext,window.WebGL2RenderingContext].filter(Boolean).map(x=>x.prototype)){const{bindTexture,texImage2D,deleteTexture}=P;
  P.bindTexture=function(k,t){this.held=t;return bindTexture.call(this,k,t)};P.deleteTexture=function(t){put(t,0);return deleteTexture.call(this,t)};
  P.texImage2D=function(...a){const s=a[a.length-1],own=s&&s.width&&!ArrayBuffer.isView(s);if(this.held)put(this.held,(own?s.width*s.height:a[3]*a[4])*4);return texImage2D.apply(this,a)}}});
const d=J('dev-saves/newbie.json'),g0=J('src/content/story/ch-g0-last-line.json');d.player.mapPos={zone:'kingdom',at:[590,1106.6]};d.settings.encounters=false;d.progress.explored={everlight:[[1,1]],'three-lamps-harbor':[[1,1]]};
d.dragon.lastTick=d.sync.updatedAt=new Date().toISOString();d.progress.flags.push('tip-walk');d.progress.story['ch-g0-last-line']={beat:0,at:null,ending:Object.values(g0.nodes).find(n=>n.type==='ending').endingId,turns:[]};
await p.goto(process.env.GAME);await p.evaluate(s=>localStorage.setItem('dragon-book-1',JSON.stringify(s)),d);await p.reload();
const watch=()=>p.evaluate(()=>{window.dark=[];const v=document.querySelector('[data-shade]');if(v){let on=v.style.opacity==='1',at=0;
 // 淡入 140 毫秒以後才算全黑
 new MutationObserver(()=>{const o=v.style.opacity==='1';if(o===on)return;on=o;if(o)at=performance.now();else dark.push(Math.max(0,Math.round(performance.now()-at-140)))}).observe(v,{attributes:true,attributeFilter:['style']})}window.framesOver50 = PerformanceObserver.supportedEntryTypes.includes('long-animation-frame') ? [] : null;
 if (window.framesOver50) new PerformanceObserver(l=>{for(const e of l.getEntries())framesOver50.push(Math.round(e.duration))}).observe({type:'long-animation-frame'});
 window.lt=[];new PerformanceObserver(l=>{for(const e of l.getEntries())lt.push([Math.round(e.startTime),Math.round(e.duration)])}).observe({entryTypes:['longtask']})});
const cdp=await c.newCDPSession(p);await p.waitForTimeout(3000);await cdp.send('Emulation.setCPUThrottlingRate',{rate:+(process.env.SLOW||4)});await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:500});
const mb=n=>Math.round(n/1048576);
const step=async(name,act,done,most,room,black)=>{stats?.begin(name);await p.evaluate(()=>{lt.length=0;dark.length=0;if(window.framesOver50)framesOver50.length=0;tex.peak=tex.now});if(profileCPU)await cdp.send('Profiler.start');const t=Date.now();await act();await done();const ms=Date.now()-t;await p.waitForTimeout(1500);const{profile}=profileCPU?await cdp.send('Profiler.stop'):{profile:{nodes:[],samples:[]}};
 const{l,dk,now,peak,frames}=await p.evaluate(()=>({l:lt.slice(),frames:window.framesOver50,dk:Math.max(0,...dark),now:tex.now,peak:tex.peak}));const self=new Map(),N=new Map(profile.nodes.map(n=>[n.id,n]));profile.samples.forEach((id,i)=>{const n=N.get(id),f=n.callFrame;const k=f.functionName+' '+f.url.split('/').pop().slice(0,16)+':'+f.lineNumber+':'+f.columnNumber;self.set(k,(self.get(k)||0)+(profile.timeDeltas[i]||0)/1000)});
 const long=l.map(x=>x[1]).sort((a,b)=>b-a);
 console.log(`== ${name} 共 ${ms}ms；長工作 ${l.length} 段，合計 ${l.reduce((a,x)=>a+x[1],0)}，最長 ${long.slice(0,8)}；全黑 ${dk}ms；貼圖 ${mb(now)} MB，最高 ${mb(peak)} MB`);
 most=+(process.env.MOST||most);room=+(process.env.ROOM||room);black=+(process.env.DARK||black);const ok=(long[0]||0)<=most&&mb(peak)<=room&&dk<=black;if(!ok)bad++;
 if(readyLimit && ms>readyLimit){bad++;console.log('✗ 等到能操作超過 '+readyLimit+' ms');}
 stats?.end({readyMs:ms,longFrames:frames?.length??null,worstFrameMs:frames?Math.max(0,...frames):null,longestTaskMs:long[0]||0,blackMs:dk,peakMiB:mb(peak),ok});console.log(`${ok?'✓':'✗'} 最長一段上限 ${most}ms、全黑 ${black}ms、貼圖 ${room} MB`);
 for(const[k,v]of[...self].filter(([k])=>!/^\((idle|program)/.test(k)).sort((a,b)=>b[1]-a[1]).slice(0,14))console.log('  ',v.toFixed(0).padStart(6),k);if(profileCPU&&process.env.OUT)fs.writeFileSync(`${process.env.OUT}/${name}.cpuprofile`,JSON.stringify(profile))};
const btn=t=>p.locator('button').filter({hasText:t}).first();
await watch();
const load=(name,ready,...top)=>step(name,()=>p.locator('.book .go').first().click(),async()=>{const g=p.getByRole('button',{name:'接著走'}),m=btn(ready);await g.or(m).first().waitFor();if(await g.count())await g.first().tap();await m.waitFor()},...top);
await load('開存檔進大地圖',/^地圖$/,1600,90,900);
await p.waitForTimeout(800);
const go=()=>btn(/^走進/).tap(),leave=()=>btn(/^離開$/).tap(),out=()=>btn(/^走進/).waitFor(),inside=()=>btn(/^離開$/).waitFor();
await step('走進三燈港',go,inside,1000,230,600);
await step('離開三燈港',leave,out,600,215,600);
await step('再走進三燈港',go,inside,1000,230,600);
await step('再離開三燈港',leave,out,600,215,600);
// 讀檔時人就在城裡：大地圖的圖還沒有拿過，第一次離開要邊下載邊畫
const port=J('src/content/maps/three-lamps-harbor.json');d.player.mapPos={zone:'three-lamps-harbor',at:port.spawn.map(n=>n*48+24)};await cdp.send('Emulation.setCPUThrottlingRate',{rate:1});
stats?.begin('換存檔並重開網頁');await p.goto('about:blank');await p.goto(process.env.GAME);await p.evaluate(s=>localStorage.setItem('dragon-book-1',JSON.stringify(s)),d);await p.reload();await p.waitForTimeout(3000);await watch();await cdp.send('Emulation.setCPUThrottlingRate',{rate:+(process.env.SLOW||4)});
await load('開存檔就在三燈港',/^離開$/,1600,230,900);
await step('讀檔後第一次離開',leave,out,600,225,600);
if(stats?.close(true))bad++;await b.close();if(bad)process.exit(1)})().catch(e=>{stats?.close();console.log('壞',e.message.slice(0,300));process.exit(1)});
