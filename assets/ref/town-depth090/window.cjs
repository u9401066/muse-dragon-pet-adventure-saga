// 檢查塔前廣場的窗。先讀進場會用的圖，再讓劇情進度決定是否擺上盔甲。
const {chromium}=require('playwright'),{strict:assert}=require('node:assert');
const {mkdirSync}=require('node:fs');
const dest=process.argv[2];
if(!dest)throw Error('請指定截圖目錄');
mkdirSync(dest,{recursive:true});
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--enable-unsafe-swiftshader']});
  try{
    const p=await b.newPage({viewport:{width:390,height:720},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
    await p.goto('http://127.0.0.1:4976');
    await p.waitForFunction(()=>!!window.inspectTown);
    for(const done of [false,true]){
      await p.evaluate(async done=>{
        await window.show('tower-square',null,[600,408],true,done?['q7-bran-armor']:[]);
        await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      },done);
      await p.waitForFunction(done=>{
        const s=world.zoneScene;
        return s.ready&&s.map.id==='tower-square'&&s.d.completed.includes('q7-bran-armor')===done;
      },done);
      await p.waitForTimeout(480);
      const report=await p.evaluate(()=>{
        const s=world.zoneScene, all=s.children.list.filter(o=>o.visible&&o.texture);
        return {missing:all.filter(o=>o.texture.key==='__MISSING').length,
          art:all.filter(o=>o.texture.key.includes('glove-flower')).map(o=>[o.x,o.y,o.displayWidth,o.displayHeight,o.alpha])};
      });
      console.log(done?'讀完':'還沒讀',report);
      await p.screenshot({path:dest+'/flower-'+(done?'on':'off')+'.jpg',quality:92});
      assert.equal(report.missing,0);
      assert.equal(report.art.length,Number(done));
      if(done){
        const [x,y,width,,alpha]=report.art[0];
        assert.equal(x,596); assert(y>160&&y<183); assert(width>=30&&width<=40&&alpha>.9);
      }
    }
  }finally{await b.close()}
})();
