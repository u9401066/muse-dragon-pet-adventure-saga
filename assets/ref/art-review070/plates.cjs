// 由 plates.ts 提供 Plate 的實際標記。Chromium 只讀本機圖片，不請求站外資源。
const { chromium } = require('playwright');
const { strict: assert } = require('node:assert');
const fs = require('node:fs');
const frames = JSON.parse(fs.readFileSync(0, 'utf8'));
const css = ['src/ui/game.css','assets/ui/kit.css'].map(f=>fs.readFileSync(f,'utf8')).join('\n')
  .replace(/@import.+?;/g,'').replace(/url\([^)]+\)/g,'none');
const article = ({url, html, told}) => {
  const img = html.replace(`src="${url}"`, 'src="data:image/webp;base64,'+fs.readFileSync(url).toString('base64')+'"');
  return '<article class="letter"><div class="scroll">'+(told?'<div class="told">'+img+'</div>':img)+'</div></article>';
};
(async()=>{
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium'});
  try {
    const page = await browser.newPage({isMobile:true,hasTouch:true});
    await page.route('**/*', route=>route.abort());
    for (const width of [320,390]) {
      await page.setViewportSize({width,height:844});
      for (let i=0; i<frames.length; i+=12) {
        const batch=frames.slice(i,i+12);
        await page.setContent(`<meta name="viewport" content="width=device-width,initial-scale=1"><style>${css}
          body{margin:0}.phone{display:block!important;width:100%!important;max-width:none!important;height:auto!important;transform:none!important}
          .phone .letter{width:100%;box-sizing:border-box;padding:18px 24px;border:1px solid}
          .phone .scroll{height:auto!important;overflow:visible!important;display:block!important;padding:0!important}
          </style><div class="phone">${batch.map(article).join('')}</div>`);
        const checks = await page.evaluate(async()=>Promise.all([...document.images].map(async im=>{
          im.loading='eager'; // 整批測到畫面外的圖，不必捲動。
          await Promise.race([im.decode(),new Promise((_,fail)=>setTimeout(()=>fail(Error('解碼逾時')),10000))]);
          const box=im.getBoundingClientRect(), parent=im.closest('.scroll').getBoundingClientRect();
          const svg=im.parentElement.querySelector('svg')?.getBoundingClientRect();
          return { width:im.naturalWidth, height:im.naturalHeight,
            inside:box.width>0 && box.height>0 && box.left>=0 && box.right<=innerWidth &&
              box.left>=parent.left-1 && box.right<=parent.right+1 && Math.abs(parent.width-box.width)<=1,
            overlay:svg && Math.max(...['left','top','width','height'].map(k=>Math.abs(box[k]-svg[k])))<=1,
            paper:getComputedStyle(im).maskImage!=='none' };
        })));
        assert.equal(checks.length,batch.length);
        checks.forEach((c,j)=>{
          const {file,url,ink}=batch[j];
          const hint=width+' '+file+' '+JSON.stringify(c);
          assert(c.inside && (ink ? c.overlay && !c.paper : c.paper),hint);
          if(url.endsWith('/'+file))assert(c.width*2===c.height*3,hint);
        });
      }
      console.log(width+' 像素，圖框、解碼、紙緣及疊字對位通過',frames.length,'次');
    }
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1});
