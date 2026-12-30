// 將 ImageGen 的透明原稿依本次核對過的構圖縮編。新畫稿要重新確認各分格的內容與邊界。
import {execFileSync} from 'node:child_process';
import {mkdirSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
const [inn, towers, ridge, out] = process.argv.slice(2);
if(!out) throw Error('參數依序為兩座旅店、店面與兩塔、舊街景 ridge-aux 的 PNG 原稿、輸出暫存目錄');
mkdirSync(out,{recursive:true});
function plate(id, png, size, region, pixels, frame, offset, saturation=100) {
  const call = (...args)=>execFileSync('magick',['-limit','thread','1',png,...args]);
  if(call('-format','%wx%h','info:').toString() !== size) throw Error('請重新核對原稿 '+id);
  const [u,v] = region.split('+')[0].split('x').map(Number);
  const [w,h] = pixels.split('x').map(Number);
  if(w>u || h>v) throw Error('不可放大 '+id);
  const data=call('-crop',region,'+repage','-channel','A','-level','6%,98%','+channel',
    '-modulate','100,'+saturation+',100','-resize',pixels+'!','-background','none','-gravity','NorthWest',
    '-extent',frame+offset,'-quality','86','-define','webp:method=6','webp:-');
  writeFileSync(join(out,id+'.webp'), data);
  console.log(id,region,'→',frame,data.length);
}
// 左上角的位移取舊圖透明邊的等比例值，門檻和佔地皆不隨新原稿尺寸移動。
plate('quayinn',inn,'1024x1536','938x757+43+0','752x614','758x618','-4-1');
plate('ivyinn',inn,'1024x1536','816x759+84+758','670x636','676x642','-2-3');
plate('binder',towers,'1659x948','577x722+40+195','558x672','566x676','-5-1');
plate('tower-road',towers,'1659x948','538x920+620+0','464x768','486x780','-9-1');
plate('tower-tide',towers,'1659x948','490x920+1163+0','426x767','444x783','-9-1');
// 舊分格沿用銀脊山脈原稿的飽和度，從 632×467 的原畫再次製版。
plate('shed',ridge,'1312x1199','632x467+10+689','384x332','384x332','+0+0',87);
