// 製圖環境提供 Playwright，遊戲本身不載入。
const { chromium } = await import('playwright' as string);
import { readFileSync } from 'node:fs';
const svg=readFileSync(process.argv[2]??'dist/atlas.svg','utf8');
const font=readFileSync('src/ui/fonts/kai-game.woff2').toString('base64');
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN??'/usr/bin/chromium',args:['--disable-gpu']});
try {
  const p=await browser.newPage({viewport:{width:2700,height:3780}});
  p.on('console',(msg: { type(): string; text(): string })=>{if(msg.type()==='error')console.error(msg.text().slice(0,180))});
  await p.setContent('<!DOCTYPE html><meta charset=utf-8><style>body{margin:0}@font-face{font-family:Kai;src:url(data:font/woff2;base64,'+font+')}</style>'+svg,{timeout:90000});
  await p.evaluate(async()=>{await document.fonts.ready;});
  await p.screenshot({path:process.argv[3]??'dist/atlas.png'});
} finally {await browser.close()}
