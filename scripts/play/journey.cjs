// 整趟連續試玩：node journey.cjs <年級> ；從新存檔開始，只靠上方文字與「帶路」走。PART=1/2/3 走到第幾部，VOLUME=4 從第四卷開始
const {chromium}=require('playwright');const {inspect}=require('./layout.cjs');const fs=require('fs');const R=require('path').resolve(__dirname,'../..')+'/';
const grade=+process.argv[2],pick=+(process.argv[3]||0),id='full'+grade,W=390,H=844;const J=f=>JSON.parse(fs.readFileSync(f));
// 新書一律從三年級讀起，要走後面的卷就把前面當作讀完
if(grade>3)process.env.VOLUME??=String(grade);
const dir=d=>fs.readdirSync(R+d).filter(f=>f.endsWith('.json')).map(f=>J(R+d+'/'+f));
const zones=dir('src/content/maps').filter(z=>z.rows&&z.story),quests=dir('src/content/quests'),stories=dir('src/content/story'),king=J(R+'src/content/maps/kingdom.json');
const bank={};for(const f of dir('data/questions'))for(const q of f.questions)if(q.choices)(bank[q.prompt]??=[]).push(q.choices[q.answer]);
const nodes={};let k0=0;for(const s of[...quests,...stories])for(const n of Object.values(s.nodes))nodes[k0++]=n;
const qs={};for(const n of Object.values(nodes))for(const q of n.questions??[])qs[q.prompt]=q.choices[q.answer];
/** 現場出的題不在題庫裡：從畫面元件讀這一題的答案，只給試玩用 */
const solve=p=>p.evaluate(()=>{const el=document.querySelector('.choice');if(!el)return[];const all=[...document.querySelectorAll('.choice')].map(x=>x.textContent);const good=x=>x&&typeof x==='object'&&Array.isArray(x.choices)&&typeof x.answer==='number'&&x.choices.some(c=>all.includes(c));
 for(let f=el[Object.keys(el).find(k=>k.startsWith('__reactFiber'))];f;f=f.return){for(const v of Object.values(f.memoizedProps??{}))if(good(v))return[v.choices[v.answer]];for(let h=f.memoizedState,i=0;h&&typeof h==='object'&&i<60;h=h.next,i++){const s=h.memoizedState;for(const v of[s,s?.current,...(Array.isArray(s)?s:[]),...(s&&typeof s==='object'?Object.values(s):[])])if(good(v))return[v.choices[v.answer]]}}
 return[]});
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});const c=await b.newContext({viewport:{width:W,height:H},hasTouch:true,isMobile:true});const p=await c.newPage();p.setDefaultTimeout(8000);
// 這一趟總共下載多少：同一個檔只算一次（瀏覽器會留著），結束時印出來
const got=new Map();p.on('response',r=>{const u=r.url().split('?')[0];if(u.startsWith('http')&&!got.has(u))got.set(u,Number(r.headers()['content-length']??0))});process.on('exit',()=>console.log(`下載 ${got.size} 個檔，${(([...got.values()].reduce((a,b)=>a+b,0))/1e6).toFixed(1)} MB`));
p.on('console',m=>{if(['error','warning'].includes(m.type())&&!/GPU stall/.test(m.text()))console.log(m.type(),m.text().slice(0,300))});p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,600)));
let n=0;const s=async()=>p.screenshot({path:`${id}-${String(++n).padStart(3,'0')}.png`});const T=x=>p.evaluate(x=>document.querySelector(x)?.innerText??'',x);
const save=async()=>{await p.evaluate(()=>{Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'))});await p.waitForTimeout(300);const d=await p.evaluate(()=>JSON.parse(localStorage.getItem('dragon-book-1')));await p.evaluate(()=>Object.defineProperty(document,'hidden',{value:false,configurable:true}));return d};
const reopen=async(pos)=>{const d=await save();if(pos)d.player.mapPos=pos;await p.goto('about:blank');await p.goto(process.env.GAME);await p.evaluate(d=>localStorage.setItem('dragon-book-1',JSON.stringify(d)),d);await p.reload();await p.locator('.book .go').first().click();await p.waitForTimeout(2500);await p.locator('.act:not(.up)').first().waitFor({timeout:4000}).catch(()=>{})};
const talk=async()=>{let seen={};let last='',same=0;
 for(let k=0;k<400;k++){
  await inspect(p,id);
  const st=await p.evaluate(()=>{const q=x=>document.querySelector(x),T=x=>q(x)?.textContent??'';return{bubble:T('.bubble')||(q('.novel .foot')?'':T('.novel .scroll')+T('.novel .go')+(q('.novel .scroll')?.scrollTop??'')),letter:!!q('.letter:not(.novel *)'),count:T('.count'),ask:T('.ask'),go:T('.sheet .go:not([disabled])'),end:!!q('.ending'),mend:!!q('.mend'),battle:T('.prompt'),act:!!q('.act'),hud:!!q('.hud'),h2:T('.sheet h2'),skills:!!q('.skills .go'),any:[...document.querySelectorAll('button')].map(b=>b.textContent).join('|').slice(0,200)}});
  const key=JSON.stringify(st);same=key===last?same+1:0;last=key;if(same>12){console.log('卡住',key.slice(0,400));await s();return false}
  if(st.hud||/^(第[一二三]部|全書)完/.test(st.h2))return true
  const kind=st.mend?'mend':st.end?'end':st.battle?'battle':st.letter?'letter':st.bubble?'bubble':/說的話/.test(st.count)&&!/第 ?\d+ ?題/.test(st.count)?'testify':(await p.locator('.ranked').count())?'order':st.count?'quiz':'choice';
  if(st.h2==='回程的路上'){await p.getByRole('button',{name:'下次再說'}).click();await p.waitForTimeout(300);continue}
  if(kind==='end'){seen[kind]=1;await p.waitForTimeout(150);await s()}
  if(st.end){console.log('結局',st.h2);await p.locator('.sheet .go').first().click()}
  else if(st.go==='開始'){await p.locator('.sheet .go').click()}
  else if(st.h2==='營火夜談'&&st.go){await p.locator('.sheet .go:not([disabled])').last().click({timeout:2500}).catch(()=>{});await p.waitForTimeout(500)}
  else if(st.battle){if(await p.locator('.hand-duel').count()){const wrote=p.getByRole('button',{name:'寫好了'});if(await wrote.count()){const cell=p.locator('.hand-duel .hand-cell');if(await cell.count()>1)for(const[c,k]of[[-2,'1'],[-1,'2']]){await cell.nth(await cell.count()+c).click();await p.keyboard.press(k)}for(let z=0;z<9&&await wrote.isDisabled();z++){const o=p.locator('.hand-duel button:enabled:not(.undo):not(.hand-built *)');const m=await o.count();if(m)await o.nth(Math.min(z,m-1)).click({timeout:1500}).catch(()=>{});else await p.locator('.hand-line').click({timeout:1500}).catch(()=>{});await p.waitForTimeout(120)}if(!await wrote.isDisabled())await wrote.click();console.log('  動手題',st.battle.slice(0,40));await p.waitForTimeout(1200);}}const bt=p.locator('.choice:enabled');const w=[].concat(bank[st.battle]??[],await solve(p));const all=await bt.allTextContents();let ix=all.findIndex(x=>w.includes(x));if(ix<0&&all.length)ix=0;if(ix>=0)await bt.nth(ix).click({timeout:2500}).catch(()=>{});await p.waitForTimeout(1100);const on=p.locator('.battle .skills .go:enabled, .battle .partner-row .go:enabled');if(await on.count())await on.first().click({timeout:2500}).catch(()=>{})}
  else if(st.bubble)await p.locator('.bubble,.novel .go').first().click({timeout:3000}).catch(()=>{});
  else if(st.letter)await p.locator('.sheet .go').click();
  else if(kind==='testify'){const ts=Object.values(nodes).filter(x=>x.type==='testify');const cl=ts.flatMap(x=>x.claims.map(c=>({...c,of:x}))).filter(x=>x.evidence);
   const o=p.locator('.claims .choice:enabled');const bare=x=>x.replace(/[「」]/g,''),all=(await o.allTextContents()).map(bare);const hit=cl.find(q=>all.includes(bare(q.text)));
   if(hit){await o.nth(all.indexOf(bare(hit.text))).click();await p.waitForTimeout(900);/* 等捲動停下來，太快會被防連點擋住 */const e=hit.of.evidence.find(x=>x.id===hit.evidence);await p.locator('.record',{hasText:e.quote}).filter({hasText:e.title}).first().click();await p.waitForTimeout(150);await s()}
   else await p.locator('.sheet .go').click()}
  // 望海鏡：先按「喚名」才填字（src/ui/LookoutCall.tsx）
  else if(await p.locator('.sheet .lookout:not(.first)').count()&&await p.getByRole('button',{name:'喚名',exact:true}).count())await p.getByRole('button',{name:'喚名',exact:true}).click();
  else if(await p.locator('.recall').count()){if(st.go==='繼續')await p.locator('.sheet .go').click();else{const o=Object.values(nodes).find(x=>x.type==='recall'&&x.prompt===st.ask);const used=[];await p.waitForTimeout(500);/* 剛換上來的按鈕，0.4 秒內按到不算（防連點） */for(const c of o.answer){const i=o.tiles.findIndex((t,j)=>t===c&&!used.includes(j));used.push(i);await p.locator('.recall .tiles button').nth(i).click()}await p.locator('.sheet .go').click()}}
  else if(await p.locator('.write').count()){await p.locator('.write input,.write textarea').fill('小小');await p.locator('.sheet .go').click()}
  else if(kind==='mend'){if(st.go==='拼好了'){await s();await p.locator('.sheet .go').click()}else{const o=Object.values(nodes).find(x=>x.type==='mend'&&x.prompt===st.ask);const n0=o.pieces.length;await p.waitForTimeout(500);/* 剛換上來的按鈕，0.4 秒內按到不算（防連點） */const put=async(i,j)=>{await p.locator('.loose').getByRole('button',{name:o.pieces[i],exact:true}).first().click();await p.locator('.slot').nth(j).scrollIntoViewIfNeeded();await p.waitForTimeout(450);await p.locator('.slot').nth(j).click();await p.waitForTimeout(450)/* 碎紙會往前補位，等它站穩 */};if(!globalThis.wrong){globalThis.wrong=1;for(let i=0;i<n0;i++)await put(i,i<2?1-i:i);await s();await p.locator('.sheet .go').click();await p.waitForTimeout(500);await s();for(let i=0;i<2;i++)await put(i,i);await p.locator('.sheet .go').click()}else{for(let i=0;i<n0;i++)await put(i,i);await p.locator('.sheet .go').click()}}}
  else if(kind==='order'){if(st.go==='就是這樣'){await s();await p.locator('.sheet .go').click()}else{const o=Object.values(nodes).find(x=>x.type==='order'&&x.prompt===st.ask);await p.waitForTimeout(500);/* 剛換上來的按鈕，0.4 秒內按到不算（防連點） */for(const x of o.items)await p.locator('.ranked',{hasText:x}).first().click();await p.locator('.sheet .go').click()}}
  else if(kind==='quiz'){const w=qs[st.ask];if(!w){console.log('題目對不到',st.ask);return false}if(!st.go)await p.locator('.choice').nth((await p.locator('.choice').evaluateAll(e=>e.map(x=>x.childNodes[0].textContent))).indexOf(w)).click();else await p.locator('.sheet .go').click()}
  else if(await p.locator('.choice:enabled').count()){const o=p.locator('.choice:enabled');if(await p.locator('.choice',{hasText:'短的那張'}).count()){await s();await p.locator('.choice',{hasText:grade<5?'短的那張':'長的那張'}).click();await p.waitForTimeout(200);continue}// 國一那張桌子有三個結局，拿寬邊的紙故事才會往下走
   if(await p.locator('.choice',{hasText:'留了寬邊的紙'}).count()){await p.locator('.choice',{hasText:'留了寬邊的紙'}).click();await p.waitForTimeout(200);continue}const w=st.any.slice(0,120),g=(globalThis.turn??={}),m=await o.count();g[w]=(g[w]??-1)+1;await p.waitForTimeout(500);/* 剛換上來的選項，0.4 秒內按到不算（防連點） */await o.nth((Math.min(pick,m-1)+g[w])%m).click({timeout:3000}).catch(()=>{})}
  else if(await p.locator('.go:enabled').count())await p.locator('.go:enabled').first().click({timeout:2500}).catch(()=>{});
  await p.waitForTimeout(90);
 }
return false};
await p.goto(process.env.GAME);await p.evaluate(()=>localStorage.clear());await p.reload();await p.waitForTimeout(1500);

await p.getByRole('button',{name:'新遊戲'}).click();
await p.waitForTimeout(300);await s();await p.getByRole('button',{name:'翻開第一頁'}).click();await p.getByRole('button',{name:'略過'}).click();await p.waitForFunction(()=>localStorage.getItem('dragon-book-1'),null,{timeout:60000});await p.waitForTimeout(3000);
// VOLUME=4：前面幾卷當作讀完，從這一卷開始（四、六年級與國一不能直接從新存檔開始）
if(process.env.VOLUME){const v=+process.env.VOLUME,d=await save();for(const s of[...stories,...quests.filter(q=>q.thread==='main')]){const id=s.chapterId??s.questId,z=zones.find(z=>z.id===s.zone||z.story===id);if(!z||(z.home?/^m[4-7]-/.test(id)&&+id[1]>=v:z.grade>=v))continue;const e=Object.entries(s.nodes).find(([,n])=>n.type==='ending');if(e)d.progress.story[id]={beat:(s.beats??z.beats).length,at:null,ending:e[0],turns:[]}}
 // AFTER=m6-three-keys：這一卷裡，這一幕以前的主線也當作讀完；可以用逗號寫好幾幕
 const main=[...stories,...quests.filter(q=>q.thread==='main')],idOf=s=>s.chapterId??s.questId;for(let at=(process.env.AFTER??'').split(',').filter(Boolean);at.length;){const id=at.pop(),s=main.find(s=>idOf(s)===id);if(!s||d.progress.story[id]?.ending)continue;const z=zones.find(z=>z.id===s.zone||z.story===id),e=Object.entries(s.nodes).find(([,n])=>n.type==='ending');d.progress.story[id]={beat:(s.beats??z.beats).length,at:null,ending:e[0],turns:[]};for(const n of s.needs??[])if(n.startsWith('done:'))at.push(n.split(':')[1]);if(s.chapterId&&z.after)at.push(z.after)}
 for(const m of(process.env.PASSED??'').split(',').filter(Boolean))d.progress.flags.push(`part-${m}-read-${v}`);
 d.player.grade=v;for(let g=3;g<v;g++)for(const m of['one','two','three'])d.progress.flags.push(`part-${m}-read-${g}`);d.progress.flags.push('volume-'+v);await p.goto('about:blank');await p.goto(process.env.GAME);await p.evaluate(d=>localStorage.setItem('dragon-book-1',JSON.stringify(d)),d);await p.reload();await p.waitForTimeout(1500);await s()}
const UNTIL='第'+['一','二','三'][+(process.env.PART||2)-1]+'部';
// 六年級走到「第三部完」，書還沒讀完：長明城還有最後一幕，讀完才算走完
const CODA='m6-beside-the-gate';let coda=false;
const rounds={};let steps=0,follow=0,stuck=0,prev='',t0=Date.now();
for(;steps<1200;steps++){
 // 「翻到下一頁……」還蓋著，讀到的是上一個地方的按鈕
 for(const w0=Date.now();/翻到下一頁/.test(await p.evaluate(()=>document.body.innerText))&&Date.now()-w0<45000;)await p.waitForTimeout(150);
 if(coda&&await p.locator('.hud').count()&&(await save()).progress.story[CODA]?.ending){await s();console.log(id,'✓ 走完，含',CODA,steps,'步',Math.round((Date.now()-t0)/1000),'秒');await b.close();return}
 if(await p.locator('.sheet.part').count()){await s();const d=await save();console.log('結尾 ✓',await T('.sheet.part .powers'));console.log('小龍經驗',d.dragon.xp,d.dragon.stage,'希爾薇',d.sylvie.level,'銅幣',d.player.coins,'錯題',d.progress.wrongBook.length,'輸過',JSON.stringify(d.progress.losses));
  const title=await T('.sheet.part h2');console.log('結尾頁',title,'｜',(await T('.sheet.part .soft')));await p.locator('.sheet.part .scroll').evaluate(e=>e.scrollTop=9999);await s();await p.locator('.sheet.part .go').click();await p.waitForTimeout(600);await s();if(!title.startsWith(UNTIL)&&title!=='全書完')continue;if(process.env.VOLUME==='6'&&UNTIL==='第三部'){coda=true;console.log('  第三部完，接著走',CODA);continue}
  console.log(id,'✓ 走完',steps,'步',Math.round((Date.now()-t0)/1000),'秒');await b.close();return}
 if(!(await p.locator('.hud').count())){if(!(await talk())){console.log('✗ 對話卡住');break}await p.waitForTimeout(500);continue}
 const hud=(await T('.hud')).replace(/\n/g,' ');const goal=hud.replace(/ ?約?.{0,8}公里.*| \d\d:\d\d.*/,'');rounds[goal]=(rounds[goal]??0)+1;if(rounds[goal]>60){console.log('✗ 一直回到同一步',goal);await s();break}if(hud!==prev){console.log(`[${steps}]`,hud);stuck=0;prev=hud}else if(++stuck>9){console.log('✗ 一直停在同一步');await s();break}
 const act=await T('.act:not(.up)');
 // 大地圖（沒有小地圖）：走到旁邊（直接移位），再按「走進」
 if(/公里/.test(hud)||!(await p.locator('.mini').count())){const name=/回長明城，/.test(hud)?'長明城':/找到(.+?)(?: 約|沿路走|停下|$)/.exec(hud)?.[1];if(!name){console.log('✗ 大地圖沒有說去哪裡');await s();break}
  const st=[king.center,...king.regions.flatMap(r=>r.stops),...king.villages,...king.later.map(x=>x.within?king.center:x),king.finale].find(x=>x.name===name);await s();await reopen({zone:'kingdom',at:st.at});const a=await T('.act:not(.up)');if(a!=='走進'+name){console.log('✗ 走不進',name,a);break}const t0=Date.now();await p.locator('.act:not(.up)').click();if(!/* 讀取畫面也是一張 .sheet，要等它收起來、指引也換掉，才算走進去 */await p.waitForFunction(()=>!/翻到下一頁…/.test(document.body.innerText)&&!/公里/.test(document.querySelector('.hud')?.innerText??'')&&!!document.querySelector('.mini, .bubble, .novel, .sheet'),null,{timeout:45000}).then(()=>1,()=>0)){console.log('✗ 走進'+name+'以後一直沒有打開');await s();break}console.log('  走進',name,Date.now()-t0,'毫秒');await p.waitForTimeout(1500);continue}
 if(/按「離開」/.test(hud)){await s();
  // 一章走完：照顧一下小龍再上路
  await p.locator('.pals').click();await p.waitForTimeout(300);await p.getByRole('tab',{name:'龍巢'}).click();await p.waitForTimeout(400);const f=p.locator('.feed:enabled');if(await f.count())await f.first().click();await p.waitForTimeout(300);await s();await p.getByRole('button',{name:'闔上',exact:true}).click().catch(()=>{});await p.waitForTimeout(300);
  await p.getByRole('button',{name:/手札/}).click();await p.waitForTimeout(400);const rr=p.getByRole('button',{name:'從頭重讀'}),many=await rr.count();let sum=0;for(let i=0;i<many;i++){await rr.nth(i).click();await p.waitForTimeout(150);sum+=(await T('.retell')).length;await p.locator('.retell .go').click();await p.waitForTimeout(100)}await s();console.log('  手札可重讀',many,'篇，共',sum,'字');await p.getByRole('button',{name:'闔上',exact:true}).click();await p.waitForTimeout(300);
  await p.getByRole('button',{name:'離開'}).click();await p.waitForTimeout(2500);continue}
 const g=p.getByRole('button',{name:'帶路'});
 if(await g.count()){if(!await g.click({timeout:4000}).then(()=>1,()=>0)){console.log('  帶路按不到，再試一次');await s();continue}
  // 按下去到「停下」出現要一點時間；沒等到就看，會把走到一半當成走完
  await p.getByRole('button',{name:'停下'}).waitFor({timeout:2500}).catch(()=>{});for(let w=0;w<90;w++){await p.waitForTimeout(250);if(!(await p.getByRole('button',{name:'停下'}).count()))break}await p.waitForTimeout(250);
  const a=await T('.act:not(.up)');if(!a){console.log('帶路後沒有按鈕');await s();continue}
  await p.locator('.act:not(.up)').click();await p.waitForTimeout(/說話|查看|打開|靠近/.test(a)?350:1500);follow++;
  if(await p.locator('.sheet.low, .bubble.compact').count()&&!(await p.locator('.hud').count())&&/靠近/.test(a)){console.log('帶路帶到失名者',a)}
  continue}
 // 已經站在目標旁邊，或正在循線索
 const d=await save(),zone=zones.find(z=>z.id===d.player.mapPos.zone),st=d.progress.story[zone.story]??{beat:0};let beat=zone.beats[st.beat],q=null;
 if(!beat){q=quests.filter(q=>q.thread==='main'&&q.zone===zone.id&&!d.progress.story[q.questId]?.ending).sort((a,b)=>a.act-b.act)[0];beat=q?.beats[d.progress.story[q.questId]?.beat??0]}
 if(!beat){console.log('✗ 沒有下一步，也沒有指引',hud);await s();break}
 const all=[...zone.objects,...quests.filter(x=>x.zone===zone.id).flatMap(x=>x.adds??[])],o=all.find(x=>x.id===beat.object);
 if(!beat.trail&&act&&!(o&&act.includes('挖'))){await p.locator('.act:not(.up)').click();await p.waitForTimeout(400);continue}
 let ok=false;for(const[dx,dy]of[[0,1],[0,-1],[-1,0],[1,0],[1,1],[-1,1]]){await reopen({zone:zone.id,at:[(o.at[0]+(dx>0?(o.size?.[0]??1)-1:0)+dx)*48+24,(o.at[1]+dy)*48+24]});let a='';for(let w=0;w<16;w++){a=await T('.act:not(.up)');if(a)break;await p.waitForTimeout(250)}if(a.includes(o.name)||/挖|打開箱子/.test(a)){ok=true;break}}
 console.log('  循線索',o.name,ok?'找到':'✗ 找不到');if(!ok){await s();break}await p.locator('.act:not(.up)').click();await p.waitForTimeout(400)}
console.log(id,'✗ 停在',prev);await s();await b.close();process.exit(1)})().catch(e=>{console.log(id,'✗',String(e.stack).slice(0,900));process.exit(1)})
