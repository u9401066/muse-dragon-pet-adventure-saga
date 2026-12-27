// 離線重繪地形。出處及取樣範圍見 assets/map/height074/atlas/ranges.md。
// bun scripts/maps/survey-taiwan.ts <下載暫存目錄>，另需 curl 與 ImageMagick 7。
import { mkdirSync,existsSync,writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const folder=process.argv[2];
if(!folder)throw Error('請指定圖磚暫存目錄');
mkdirSync(folder,{recursive:true});
const cache=new Map<string,Buffer>();
function height(x:number,y:number,zoom:number){
  const key=zoom+'/'+Math.floor(x/256)+'/'+Math.floor(y/256);
  let data=cache.get(key);
  if(!data){
    const path=folder+'/'+key.replaceAll('/','-')+'.png';
    if(!existsSync(path))writeFileSync(path,execFileSync('curl',['-fsSL','--retry','2','https://s3.amazonaws.com/elevation-tiles-prod/terrarium/'+key+'.png']));
    data=execFileSync('magick',[path,'-depth','8','RGB:-']);
    if(data.length!==256*256*3)throw Error('圖磚尺寸不符 '+key);
    cache.set(key,data);
  }
  const k=((y%256)*256+x%256)*3;
  return data[k]!*256+data[k+1]!+data[k+2]!/256-32768;
}
function collect(lon:number,lat:number,km=8,zoom=12){
  const n=256*2**zoom,phi=lat*Math.PI/180;
  const cx=(lon+180)*n/360-.5,cy=(1-Math.asinh(Math.tan(phi))/Math.PI)*n/2-.5;
  const scale=(km*1000/128)*n/(2*Math.PI*6378137*Math.cos(phi));
  // 各列起點另存絕對高度，其餘以一個位元組保存高度差。大落差回到絕對高度。
  const bytes:number[]=[];
  let last=0;
  for(let j=-64;j<=64;j++)for(let i=-64;i<=64;i++){
    const x=cx+i*scale,y=cy+j*scale,a=Math.floor(x),b=Math.floor(y);
    const row=(t:number)=>height(a,t,zoom)*(1-x+a)+height(a+1,t,zoom)*(x-a);
    const h=Math.round(row(b)*(1-y+b)+row(b+1)*(y-b));
    if(h< -30||h>4000)throw Error('山區高程超出預期 '+h);
    if(i===-64||Math.abs(h-last)>127)bytes.push(255,h>>8,h&255);
    else bytes.push(h-last+127);
    last=h;
  }
  return Buffer.from(bytes).toString('base64');
}
const grids=[[121.307,24.35],[121.122,22.915],[120.87,24.445]].map(([lon,lat])=>collect(lon!,lat!));
grids.push(collect(121.494,25.066,20,11));
writeFileSync('assets/map/height074/atlas/sheet.ts','// Mapzen Terrain Tiles via AWS。重製方法及授權見 ranges.md。\nexport const taiwan='+JSON.stringify(grids,null,2)+';\n');
