// 只在審查電腦把室內地圖縮到同一畫布，保留遊戲本身的圖層和遮蔽。
const {chromium}=require('playwright'),fs=require('node:fs');
const [out,...filter]=process.argv.slice(2);
const endings=process.env.ROOM_ENDINGS?JSON.parse(process.env.ROOM_ENDINGS):null;
if(!out)throw Error('請給輸出目錄');
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--enable-unsafe-swiftshader']});
 try{
 const p=await browser.newPage({viewport:{width:760,height:720},reducedMotion:'reduce'});
 p.on('pageerror',e=>{console.error(e);process.exitCode=1});
 await p.goto('http://127.0.0.1:4976');
 await p.waitForFunction(()=>!!window.inspectTown);
 await p.addStyleTag({content:'.phone,.stage{width:100vw!important;height:100vh!important;max-width:none!important;max-height:none!important}'});
 await p.setViewportSize({width:752,height:704});
 for(const [id,rooms] of await p.evaluate(()=>zones)) for(const room of rooms??[]){
   if(filter.length&&!filter.includes(id)&&!filter.includes(id+'--'+room))continue;
   await p.evaluate(async ([id,room,endings])=>{await show(id,room,null,true,endings?Object.keys(endings):null,endings??{});await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))},[id,room,endings]);
   await p.waitForFunction(room=>world.zoneScene.ready&&world.zoneScene.d.room===room,room);
   const stats=await p.evaluate(async room=>{
    const z=world.zoneScene,cam=z.cameras.main,w=z.map.rows[0].length*48,h=z.map.rows.length*48;
    cam.stopFollow();cam.removeBounds();cam.setZoom(Math.min(cam.width/w,cam.height/h));cam.centerOn(w/2,h/2);
    z.blank?.image.setAlpha(0);
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    const state=z.d.completed.length ? {
      actors:z.actors.map(a=>a.o.id),
      bodies:Object.fromEntries([...z.bodies].map(([id,b])=>[id,b.texture.key])),
    } : {};
    return {room,name:z.map.name,...state,missing:z.children.list.filter(o=>o.visible&&o.texture?.key==='__MISSING').length};
   },room);
   if(stats.missing)process.exitCode=1;
   await p.screenshot({path:out+'/'+id+'--'+room+'.jpg',quality:88});
   console.log(JSON.stringify({id,...stats}));
 }
 }finally{await browser.close()}
})();
