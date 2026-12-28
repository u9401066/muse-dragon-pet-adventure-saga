// 製圖環境提供 Playwright，遊戲本身不載入。
const { chromium } = await import('playwright' as string);
import { readFileSync } from 'node:fs';
const svg=readFileSync(process.argv[2]??'dist/atlas.svg','utf8');
const font=readFileSync('src/ui/fonts/kai-game.woff2').toString('base64');
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN??'/usr/bin/chromium',args:['--disable-gpu']});
try {
  const p=await browser.newPage({viewport:{width:2700,height:3780}});
  p.on('console',(msg: { type(): string; text(): string })=>{if(msg.type()==='error')console.error(msg.text().slice(0,180))});
  // 內嵌字型後整幅轉點陣圖，避免截圖分塊反覆描繪全境的等高線與圖章。
  const png=await p.evaluate(async (code:string)=>{
    const img=new Image();
    img.src=URL.createObjectURL(new Blob([code],{type:'image/svg+xml'}));
    await img.decode();
    const canvas=document.createElement('canvas');
    canvas.width=img.width;canvas.height=img.height;
    canvas.getContext('2d',{willReadFrequently:true})!.drawImage(img,0,0);
    return canvas.toDataURL().slice('data:image/png;base64,'.length);
  },svg.replace('<defs>','<defs><style>@font-face{font-family:Kai;src:url(data:font/woff2;base64,'+font+')}</style>'));
  await Bun.write(process.argv[3]??'dist/atlas.png',Buffer.from(png,'base64'));
} finally {await browser.close()}
