// 以手機視窗驗證所有街面風險格。若淡出不足，保留截圖供人工檢查。
const {chromium}=require('playwright'),fs=require('node:fs');
const root=process.argv[2];
if(!root)throw Error('請指定 run.cjs 的輸出路徑');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--enable-unsafe-swiftshader']});
 try{
  const p=await b.newPage({viewport:{width:390,height:760},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  await p.goto('http://127.0.0.1:4976');await p.waitForFunction(()=>!!window.inspectTown);
  for(const f of fs.readdirSync(root).filter(f=>f.endsWith('-after.json')).sort()){
   const {id,rows}=JSON.parse(fs.readFileSync(root+'/'+f));
   for(const row of rows)for(const cell of row.road){
    const at=cell.split(',').map(x=>(Number(x)+.5)*48);
    await p.evaluate(async ([id,at])=>{await window.show(id,null,at,true);await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))},[id,at]);
    await p.waitForFunction(id=>world.zoneScene.ready&&world.zoneScene.map.id===id,id);
    await p.waitForTimeout(520);
    const report=await p.evaluate(([key,at])=>{
      const s=world.zoneScene,o=s.bodies.get(key),pos=[s.party.x,s.party.y];
      return {alpha:o?.alpha,ok:pos.every((v,i)=>Math.abs(v-at[i])<1)&&o?.visible&&o.alpha<=.5};
    },[row.id,at]);
    console.log(id,row.id,cell,JSON.stringify(report));
    if(!report.ok){process.exitCode=1;await p.screenshot({path:root+'/'+id+'-'+cell+'.jpg'})}
   }
  }
 }finally{await b.close()}
})();
