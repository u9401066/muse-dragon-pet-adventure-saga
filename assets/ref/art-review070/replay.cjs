// 逐格重播審查頁。先用 review.ts --motion-board 產生 motion.html。這支工具不會寫入簽核。
const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs');
const {strict:assert}=require('node:assert');
const dir=process.argv[2];
if(!dir)throw Error('請指定有 motion.html 的資料夾');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'});
  try{
    const p=await browser.newPage();
    // 由測試手動推進每一格，避免慢速電腦誤跳格。
    await p.addInitScript(()=>{window.requestAnimationFrame=()=>0});
    await p.route('**/*',route=>route.request().url()==='http://localhost/'
      ?route.fulfill({contentType:'text/html; charset=utf-8',path:path.join(dir,'motion.html')})
      :route.abort());
    await p.goto('http://localhost/');
    const count=await p.locator('#which option').count();
    assert.ok(count>0,'審查頁沒有動作');
    const report=[];
    for(let i=0;i<count;i++){
      const result=await p.evaluate(async index=>{
        const pick=document.getElementById('which');
        pick.selectedIndex=index;
        pick.dispatchEvent(new Event('change'));
        play(false);
        await Promise.all(images.map(im=>im.decode()));
        const sheet=document.createElement('canvas');
        sheet.width=e.frames*120;sheet.height=3*122;
        const ctx=sheet.getContext('2d');
        ctx.fillStyle='#ddd0b4';ctx.fillRect(0,0,sheet.width,sheet.height);
        const rows=[[],[],[]];
        for(let n=0;n<e.frames*2;n++){
          draw(n);
          for(let k=0;k<3;k++){
            const x=k*260+10;
            const pixels=g.getImageData(x,38,240,226).data;
            // 保存兩輪的同格像素供完整比對，輸出的圖版只需一輪。
            if(n<e.frames){
              rows[k].push(pixels);
              ctx.drawImage(g.canvas,x,38,240,226,n*120,k*122,120,113);
            }else if(!pixels.every((v,j)=>v===rows[k][n-e.frames][j]))throw Error(e.file+' 兩輪未重現');
          }
          document.getElementById('step').click();
        }
        const unique=rows.map(row=>row.filter((a,j)=>row.slice(0,j).every(b=>b.some((v,t)=>v!==a[t]))).length);
        return {file:e.file,sha:e.sha,context:e.context,frames:e.frames,unique,board:sheet.toDataURL('image/jpeg',.92)};
      },i);
      const {board,...info}=result;
      fs.writeFileSync(path.join(dir,'frames-'+i+'.jpg'),Buffer.from(board.split(',')[1],'base64'));
      report.push(info);
    }
    fs.writeFileSync(path.join(dir,'playback.json'),JSON.stringify(report,null,2)+'\n');
    for(const r of report)assert.ok(r.unique.every(n=>n===r.frames),r.file+' 有重複影格，請檢查圖版');
    console.log('三向各重播兩輪',count,'組，單輪合計',report.reduce((n,r)=>n+r.frames*3,0),'格');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
