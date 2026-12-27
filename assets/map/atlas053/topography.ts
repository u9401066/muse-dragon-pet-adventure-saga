/// <reference lib="es2023.array" />
/** 離線由 Bun 製圖（色階查找用 findLastIndex）。底色與等高線使用同一個高度場。 */
import { contours, heights } from '../../../src/engine/landform/index.ts';
import { realm } from '../../../src/ui/realm.ts';
import { kingdom } from '../../../src/ui/content.ts';

const colors = [[216,224,178],[164,194,147],[203,197,130],[224,193,126],[194,147,99],[185,151,128],[248,242,218]];
const stops = [0,200,600,1000,1600,2400,3400];
export function topography() {
  const field=heights(), [w,h]=kingdom.size;
  const pixels=new Uint8Array(w*h*3);
  // 西北方斜照，坡向只改明暗，不移動等高線或道路。
  const row=new Float32Array(w);
  let highest=0;
  for(let y=0;y<h;y++) {
    let left=0;
    for(let x=0;x<w;x++) {
      const z=field.elevation(x+.5,y+.5);
      highest=Math.max(highest,z);
      const shade=Math.min(26,Math.max(-36,(z-left+z-row[x]!)*.32));
      row[x]=left=z;
      const k=Math.max(1,stops.findLastIndex(n=>z>=n)+1);
      const a=Math.min(k-1,colors.length-2), b=a+1;
      const u=Math.min(1,(z-stops[a]!)/(stops[b]!-stops[a]!));
      for(let i=0;i<3;i++)pixels[(y*w+x)*3+i]=Math.min(255,Math.round(colors[a]![i]!*(1-u)+colors[b]![i]!*u+shade));
    }
  }
  const png=Bun.spawnSync(['magick','-size',w+'x'+h,'-depth','8','rgb:-','png:-'],{stdin:pixels});
  if(png.exitCode)throw Error(png.stderr.toString());
  const levels=[50,100,150,...Array.from({length:Math.ceil(highest/200)},(_,i)=>(i+1)*200)];
  const paths=contours(field,w,h,2,levels);
  let marks='';
  const labels:[number,number][]=[];
  const occupied=realm().stops.map(s=>s.at);
  for (const {meters,path} of paths.reverse()) {
    if(meters<200){
      // 低地輔助線，讓河階、海岸坡地與平原不會同是一片空白。
      marks+='<path d="'+path+'" fill="none" stroke="#665436" stroke-width=".78" opacity=".55"/>';
      continue;
    }
    const major=meters%1000===0;
    marks+='<path d="'+path+'" fill="none" stroke="#733d23" stroke-width="'+(major?1.6:.85)+'" opacity="'+(major?.86:.6)+'"/>';
    if (!major) continue;
    let distance=0;
    for (const m of path.matchAll(/M([\d.]+) ([\d.]+)L/g)) {
      if (++distance%67)continue;
      const x=Number(m[1]),y=Number(m[2]);
      if (occupied.some(([u,v])=>Math.abs(x-u)<71&&Math.abs(y-v-6)<33) || y<203 || y>1070 || (y>490&&y<530&&x>830) || (x>410 && x<560 && y>350 && y<423) || labels.some(([a,b])=>Math.abs(x-a)<116&&Math.abs(y-b)<60))continue;
      marks+='<text x="'+x+'" y="'+(y+5)+'" font-size="15" text-anchor="middle" stroke="#f6edcd" stroke-width="4" paint-order="stroke" fill="#6e371e">'+meters+'</text>';
      labels.push([x,y]);
    }
  }
  return '<image width="'+w+'" height="'+h+'" href="data:image/png;base64,'+png.stdout.toString('base64')+'"/>'+marks;
}
