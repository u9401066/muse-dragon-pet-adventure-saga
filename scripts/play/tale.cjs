// 路邊故事自動試玩：node tale.cjs <故事id>…；從長路走進小路，讀到結局
const {chromium}=require('playwright');const {inspect}=require('./layout.cjs');const fs=require('fs');const R=require('path').resolve(__dirname,'../..')+'/';const U=process.env.GAME||'http://localhost:4180/';const pick=0;
const SPOTS=JSON.parse(require('child_process').execFileSync('bun',['-e',"const {realm}=await import('./src/ui/realm.ts');console.log(JSON.stringify(realm().spots))"],{cwd:R,encoding:'utf8'}));
const J=f=>JSON.parse(fs.readFileSync(f)),K=J(R+'src/content/maps/kingdom.json');const bank={};
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
for(const id of process.argv.slice(2)){const T=J(R+`src/content/roads/${id}.json`),nodes=T.nodes,qs={};for(const n of Object.values(nodes))for(const q of n.questions??[])qs[q.prompt]=q.choices[q.answer];
const region=K.regions.findIndex(r=>r.id===T.region);globalThis.wrong=0;globalThis.turn={};
const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});const p=await c.newPage();p.setDefaultTimeout(12000);let n=0,bad=0;const s=()=>p.screenshot({path:`${id}-${String(++n).padStart(2,'0')}.png`});
p.on('pageerror',e=>{bad++;console.log('ERR',e.stack.slice(0,400))});p.on('console',m=>{if(m.type()==='error'){bad++;console.log('console',m.text().slice(0,300))}});
const spot=T.station?null:SPOTS.find(s=>s.region===region&&s.fork===T.stop-1).at;
await p.goto(U);await p.waitForTimeout(800);
const d=J(R+'dev-saves/newbie.json');d.player.grade=T.grade;d.settings.pace=process.env.PACE||'line';d.settings.encounters=false;d.progress.story['ch-g0-last-line']={beat:9,at:null,turns:[],ending:'first-page'};for(const f of T.needs??[]){const before=f.split(':')[1];d.progress.story[before]={beat:0,at:null,turns:[],ending:Object.values(J(R+`src/content/roads/${before}.json`).nodes).find(n=>n.type==='ending').endingId}}const camp=T.station&&J(R+'src/content/maps/kingdom-stations.json').stations.find(s=>s.id===T.station);d.player.mapPos={zone:'kingdom',at:camp?camp.at:spot};d.dragon.lastTick=d.sync.updatedAt=new Date().toISOString();
await p.goto('about:blank');await p.goto(U);await p.evaluate(d=>localStorage.setItem('dragon-book-1',JSON.stringify(d)),d);await p.reload();await p.locator('.book .go').first().click();await p.waitForTimeout(3500);
const on=p.getByRole('button',{name:'接著走'});if(await on.count())await on.click();await p.locator('.act').waitFor({timeout:40000});await p.waitForTimeout(600);await s();await p.locator('.act').click();await p.waitForTimeout(500);
let last='',same=0,seen={},end='';
for(let k=0;k<400;k++){
  await inspect(p,id);
  const st=await p.evaluate(()=>{const q=x=>document.querySelector(x),T=x=>q(x)?.textContent??'';return{bubble:T('.bubble')||(q('.novel .foot')?'':T('.novel .scroll')+T('.novel .go')+(q('.novel .scroll')?.scrollTop??'')),letter:!!q('.letter:not(.novel *)'),count:T('.count'),ask:T('.ask'),go:T('.sheet .go:not([disabled])'),end:!!q('.ending'),mend:!!q('.mend'),battle:T('.prompt'),act:!!q('.act'),hud:!!q('.hud'),h2:T('.sheet h2'),skills:!!q('.skills .go'),any:[...document.querySelectorAll('button')].map(b=>b.textContent).join('|').slice(0,200)}});
  const key=JSON.stringify(st);same=key===last?same+1:0;last=key;if(same>12){console.log('卡住',key.slice(0,400));await s();bad++;break}
  if(st.hud&&!st.bubble&&!st.h2&&!st.count){if(end||same>6)break;await p.waitForTimeout(200);continue}
  const kind=st.mend?'mend':st.end?'end':st.battle?'battle':st.letter?'letter':st.bubble?'bubble':/說的話/.test(st.count)&&!/第 ?\d+ ?題/.test(st.count)?'testify':(await p.locator('.ranked').count())?'order':st.count?'quiz':'choice';
  if(!seen[kind]||['end','letter'].includes(kind)){seen[kind]=1;await p.waitForTimeout(150);await s()}
  if(st.end){end=st.h2;console.log('結局',st.h2);await p.locator('.sheet .go').first().click()}
  else if(st.go==='開始'){await p.locator('.sheet .go').click()}
  else if(st.h2==='營火夜談'&&st.go){await p.locator('.sheet .go:not([disabled])').last().click({timeout:2500}).catch(()=>{});await p.waitForTimeout(500)}
  else if(st.battle){if(await p.locator('.hand-duel').count()){const wrote=p.getByRole('button',{name:'寫好了'});if(await wrote.count()){const cell=p.locator('.hand-duel .hand-cell');if(await cell.count()>1)for(const[c,k]of[[-2,'1'],[-1,'2']]){await cell.nth(await cell.count()+c).click();await p.keyboard.press(k)}for(let z=0;z<9&&await wrote.isDisabled();z++){const o=p.locator('.hand-duel button:enabled:not(.undo):not(.hand-built *)');const m=await o.count();if(m)await o.nth(Math.min(z,m-1)).click({timeout:1500}).catch(()=>{});else await p.locator('.hand-line').click({timeout:1500}).catch(()=>{});await p.waitForTimeout(120)}if(!await wrote.isDisabled())await wrote.click();console.log('  動手題',st.battle.slice(0,40));await p.waitForTimeout(1200);}}const bt=p.locator('.choice:enabled');const w=[].concat(bank[st.battle]??[]);const all=await bt.allTextContents();let ix=all.findIndex(x=>w.includes(x));if(ix<0&&all.length)ix=0;if(ix>=0)await bt.nth(ix).click({timeout:2500}).catch(()=>{});await p.waitForTimeout(1100);const on=p.locator('.battle .skills .go:enabled, .battle .partner-row .go:enabled');if(await on.count())await on.first().click({timeout:2500}).catch(()=>{})}
  else if(st.bubble)await p.locator('.bubble,.novel .go').first().click({timeout:3000}).catch(()=>{});
  else if(st.letter)await p.locator('.sheet .go').click();
  else if(kind==='testify'){const ts=Object.values(nodes).filter(x=>x.type==='testify');const cl=ts.flatMap(x=>x.claims.map(c=>({...c,of:x}))).filter(x=>x.evidence);
   const o=p.locator('.claims .choice:enabled');const bare=x=>x.replace(/[「」]/g,''),all=(await o.allTextContents()).map(bare);const hit=cl.find(q=>all.includes(bare(q.text)));
   if(hit){await o.nth(all.indexOf(bare(hit.text))).click();await p.waitForTimeout(900);/* 等捲動停下來，太快會被防連點擋住 */const e=hit.of.evidence.find(x=>x.id===hit.evidence);await p.locator('.record',{hasText:e.quote}).filter({hasText:e.title}).first().click();await p.waitForTimeout(150);await s()}
   else await p.locator('.sheet .go').click()}
  // 望海鏡：先按「喚名」才填字（src/ui/LookoutCall.tsx）
  else if(await p.locator('.sheet .lookout:not(.first)').count()&&await p.getByRole('button',{name:'喚名',exact:true}).count())await p.getByRole('button',{name:'喚名',exact:true}).click();
  else if(await p.locator('.recall').count()){if(st.go==='繼續')await p.locator('.sheet .go').click();else{const o=Object.values(nodes).find(x=>x.type==='recall'&&x.prompt===st.ask);const used=[];for(const c of o.answer){const i=o.tiles.findIndex((t,j)=>t===c&&!used.includes(j));used.push(i);await p.locator('.recall .tiles button').nth(i).click()}await p.locator('.sheet .go').click()}}
  else if(await p.locator('.write').count()){await p.locator('.write input,.write textarea').fill('小小');await p.locator('.sheet .go').click()}
  else if(kind==='mend'){if(st.go==='拼好了'){await s();await p.locator('.sheet .go').click()}else{const o=Object.values(nodes).find(x=>x.type==='mend'&&x.prompt===st.ask);const n0=o.pieces.length;const put=async(i,j)=>{await p.locator('.loose').getByRole('button',{name:o.pieces[i],exact:true}).first().click();await p.locator('.slot').nth(j).click()};if(!globalThis.wrong){globalThis.wrong=1;for(let i=0;i<n0;i++)await put(i,i<2?1-i:i);await s();await p.locator('.sheet .go').click();await p.waitForTimeout(100);await s();for(let i=0;i<2;i++)await put(i,i);await p.locator('.sheet .go').click()}else{for(let i=0;i<n0;i++)await put(i,i);await p.locator('.sheet .go').click()}}}
  else if(kind==='order'){if(st.go==='就是這樣'){await s();await p.locator('.sheet .go').click()}else{const o=Object.values(nodes).find(x=>x.type==='order'&&x.prompt===st.ask);for(const x of o.items)await p.locator('.ranked',{hasText:x}).first().click();await p.locator('.sheet .go').click()}}
  else if(kind==='quiz'){const w=qs[st.ask];if(!w){console.log('題目對不到',st.ask);bad++;break}if(!st.go)await p.locator('.choice').nth((await p.locator('.choice').evaluateAll(e=>e.map(x=>x.childNodes[0].textContent))).indexOf(w)).click();else await p.locator('.sheet .go').click()}
  else if(await p.locator('.choice:enabled').count()){const o=p.locator('.choice:enabled');const w=st.any.slice(0,120),g=(globalThis.turn??={}),m=await o.count();g[w]=(g[w]??-1)+1;await p.waitForTimeout(500);/* 剛換上來的選項，0.4 秒內按到不算（防連點） */await o.nth((Math.min(pick,m-1)+g[w])%m).click({timeout:3000}).catch(()=>{})}
  else if(await p.locator('.go:enabled').count())await p.locator('.go:enabled').first().click({timeout:2500}).catch(()=>{});
  await p.waitForTimeout(90);
}
await p.waitForTimeout(600);await s();const e=await p.evaluate(()=>{Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'));return new Promise(r=>setTimeout(()=>r(JSON.parse(localStorage.getItem('dragon-book-1'))),600))});
const st=e.progress.story[id];console.log(id,!bad&&st?.ending?'✓ 走完':'✗ 有問題',JSON.stringify(st),'銅幣',d.wallet?.coins??'',e.wallet?.coins??'',n,'張');await c.close()}
await b.close()})().catch(e=>{console.log('✗',String(e.stack).slice(0,700));process.exit(1)})
