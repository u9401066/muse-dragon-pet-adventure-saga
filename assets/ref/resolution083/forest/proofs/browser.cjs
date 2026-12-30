// 沿用開發環境已有的 Playwright 與 Chromium。沒有加入遊戲的套件及下載清單。
const {readFileSync,writeFileSync}=require('node:fs');
const {chromium}=require('playwright');
const {script,images}=JSON.parse(readFileSync(0,'utf8'));
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--disable-gpu','--disable-webgl']});
  try{
    const page=await browser.newPage();
    page.on('console',m=>console.log(m.text()));
    await page.addScriptTag({content:script});
    const result=await page.evaluate(input=>window.compare(input),images);
    result.chromium=browser.version();
    writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');
    console.log('像素複驗結果',result);
    if(result.total!==result.seeds||result.report.some(item=>item.max>2))process.exitCode=1;
  }finally{
    await browser.close();
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
