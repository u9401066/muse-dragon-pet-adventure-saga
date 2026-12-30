// 每一種劇情題：走到那一頁 → 先離開 → 找同一個人接著讀，要回到同一頁。GAME=<網址> node leave.cjs [節點類型…]
const {chromium}=require('playwright');const fs=require('fs');const R=require('path').resolve(__dirname,'../..')+'/';
const J=f=>JSON.parse(fs.readFileSync(f)),dir=d=>fs.readdirSync(R+d).filter(f=>f.endsWith('.json')).map(f=>J(R+d+'/'+f));
const zones=dir('src/content/maps').filter(z=>z.rows&&z.story),quests=dir('src/content/quests').filter(q=>q.beats);
const want=process.argv.slice(2).length?process.argv.slice(2):['line','passage','choice','testify','order','mend','recall','tale'];
/** 找一個這種節點，而且觸發的人站在戶外、一開始就在 */
const pickOf=type=>{for(const q of quests){const z=zones.find(z=>z.id===q.zone);if(!z||(q.adds??[]).length||(q.needs??[]).some(n=>!n.startsWith('done:')))continue;
 for(const[i,b]of q.beats.entries()){const o=z.objects.find(o=>o.id===b.object&&!o.when&&!o.until&&!o.buried&&o.kind!=='chest');if(!o)continue;
  const seen=new Set(),line=[b.at];while(line.length){const id=line.shift();if(id===b.until||seen.has(id)||!q.nodes[id])continue;seen.add(id);const n=q.nodes[id];if(n.type===type)return{q,z,i,o,id};line.push(...[n.next,...(n.options??[]).map(x=>x.next)].filter(Boolean))}}}};
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});let bad=0;
const run=async type=>{const f=pickOf(type);if(!f)return console.log(type,'沒有合適的例子');const{q,z,i,o,id}=f;
 const d=J(R+'dev-saves/newbie.json');d.player.grade=z.grade;d.progress.flags.push('tip-walk');d.progress.tracked=q.questId;d.dragon.lastTick=d.sync.updatedAt=new Date().toISOString();
 const done=(n,k=0)=>{if(k>40)return;const[,sid,e]=n.split(':');const s=quests.find(x=>x.questId===sid);if(d.progress.story[sid]?.ending)return;for(const m of s?.needs??[])if(m.startsWith('done:'))done(m,k+1);const st=s??J(R+`src/content/story/${sid}.json`);d.progress.story[sid]={beat:0,at:null,ending:e??Object.values(st.nodes).find(x=>x.type==='ending').endingId,turns:[]}};
 done('done:ch-g0-last-line');for(const n of q.needs??[])done(n);d.progress.story[q.questId]={beat:i,at:id,ending:null,turns:[]};
 const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true}),p=await c.newPage();p.setDefaultTimeout(9000);p.on('pageerror',e=>{bad++;console.log(type,'ERR',e.message.slice(0,200))});
 try{await p.goto(process.env.GAME);let near=false;
 for(const[dx,dy]of[[0,1],[1,0],[-1,0],[0,-1],[1,1],[0,2]]){d.player.mapPos={zone:z.id,at:[(o.at[0]+(dx>0?(o.size?.[0]??1)-1:0)+dx)*48+24,(o.at[1]+dy)*48+24]};
  await p.goto('about:blank');await p.goto(process.env.GAME);await p.evaluate(d=>localStorage.setItem('dragon-book-1',JSON.stringify(d)),d);await p.reload();await p.waitForFunction(()=>{const g=document.querySelector('.book .go');return g&&!g.disabled});await p.locator('.book .go').first().tap();
  await p.locator('.cog').waitFor({state:'attached',timeout:15000}).catch(()=>{});const recap=p.getByRole('button',{name:'接著走'});if(await recap.count())await recap.tap();await p.waitForTimeout(700);
  if((await p.locator('.act:not(.up)').allTextContents()).some(t=>t.includes(o.name))){near=true;break}}
 if(!near){bad++;return console.log(type,'✗ 走不到',q.questId,o.name)}
 const touch=()=>p.locator('.act:not(.up)',{hasText:o.name}).tap(),look=()=>p.evaluate(()=>[...document.querySelectorAll('.phone .sheet:not(.low) h2, .phone .sheet .ask, .novel .told:last-child')].map(x=>x.textContent).join('｜').slice(0,90));
 await touch();await p.locator('.leave').waitFor();const one=await look();await p.screenshot({path:`leave-${type}-1.png`});
 const box=await p.evaluate(()=>{const l=document.querySelector('.leave').getBoundingClientRect(),s=(document.querySelector('.novel')??document.querySelector('.sheet')).getBoundingClientRect(),h=document.elementFromPoint(l.x+l.width/2,l.y+l.height/2);return{clear:s.top>=l.bottom,top:h?.className}});
 await p.locator('.leave').tap();await p.screenshot({path:`leave-${type}-2.png`});const says=await p.locator('.leave-ask p').first().innerText();await p.getByRole('button',{name:'先離開'}).last().tap();await p.waitForTimeout(500);
 const free=await p.locator('.cog').count()===1&&await p.locator('.sheet').count()===0;
 const kept=await p.evaluate(id=>JSON.parse(localStorage.getItem('dragon-book-1')).progress.story[id],q.questId);await touch();await p.locator('.leave').waitFor();const two=await look();
 const ok=box.clear&&box.top==='leave'&&free&&one===two;if(!ok)bad++;console.log(ok?'✓':'✗',type,q.questId,says,ok?'':JSON.stringify({box,free,one,two,kept}));
 }catch(e){bad++;console.log('✗',type,q.questId,e.message.slice(0,220));await p.screenshot({path:`leave-${type}-x.png`}).catch(()=>{})}await c.close()};
const todo=[...want];await Promise.all([0,1,2].map(async()=>{for(let t=todo.shift();t;t=todo.shift())await run(t)}));
console.log(bad?`✗ ${bad} 個問題`:'✓ 全部離得開、回得來');await b.close();process.exit(bad?1:0)})();
