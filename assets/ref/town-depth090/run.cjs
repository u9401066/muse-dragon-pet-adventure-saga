// 在專案根目錄執行。可只指定部分地圖，輸出不進玩家包。
const {chromium}=require('playwright'),fs=require('node:fs');
const [out,...filter]=process.argv.slice(2);
if(!out)throw Error('請給輸出目錄');
fs.mkdirSync(out,{recursive:true});
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--enable-unsafe-swiftshader']});
  try {
    const p=await browser.newPage({viewport:{width:390,height:760},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
    p.on('pageerror',e=>console.error(e));
    await p.goto('http://127.0.0.1:4976');
    await p.waitForFunction(()=>!!window.inspectTown);
    const ids=await p.evaluate(()=>zones.map(t=>t[0]).sort());
    for (const id of ids.filter(id=>!filter.length||filter.includes(id))) {
      for(const after of [false,true]){
        const key=id+(after?'-after':'-before');
        await p.evaluate(async ([id,after])=>{
          await window.show(id,null,null,after);
          await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
        },[id,after]);
        await p.waitForFunction(([id,after])=>world.zoneScene.ready&&world.zoneScene.map.id===id&&world.zoneScene.d.restored===after,[id,after]);
        const info=await p.evaluate(()=>window.inspectTown());
        fs.writeFileSync(out+'/'+key+'.json',JSON.stringify(info));
        console.log(key,info.rows.length,info.missing);
        if(process.env.SHOTS)await p.screenshot({path:out+'/'+key+'.jpg',quality:88});
      }
    }
  }finally{await browser.close()}
})();
