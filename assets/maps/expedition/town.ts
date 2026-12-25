/** 六座沿線城鎮的唯讀街景。入口與物件使用正式格座標，回傳的畫布為兩倍取樣。 */
import type { Zone } from '../../../src/content/schema.ts';
import { TILE as T } from '../../../src/engine/map.ts';
import { drawGround, drawMaterial } from '../../../src/ui/world/ground.ts';
import { PERSON_FOOT, SHEET_SCALE } from '../../map/scale.ts';
import { objectScale } from './scale.ts';
import type { townData } from './town-build.ts';

declare const __TOWN_DATA__: typeof townData;
const maps = __TOWN_DATA__;
const focus: Record<string,[number,number]> = {
  millstone:[5.4,11.6], 'three-lamps-harbor':[5.4,15.6], 'crossroads-inn':[5.9,7.65],
  'silent-granary':[6.8,13.45], 'thunder-cliff':[6.5,13.25], 'sealed-library':[6.6,10.9],
};
export const entrances:Record<string,{name:string,x:number,y:number}> = Object.fromEntries(
  Object.entries(focus).map(([id,[col,row]]) => [id,{name:maps[id]!.name,x:col*T,y:row*T}])
);

type Detail = [key:string, col:number, row:number, width:number];
const details: Record<string, Detail[]> = {
  millstone: [['grain',5.3,10.5,40],['prop-barrel',4.55,10.6,30],['grain',12.7,5.4,36],['logs',1.5,10.3,36],
    ['night-heron',3.4,16.9,28],['leopard-cat',10,22,43],['pots',11.7,10.45,41]],
  'three-lamps-harbor': [['rope',3.3,16.1,38],['otter',13.55,19.53,43],['rope',16.15,17.81,43],
    ['prop-boat-hull',8.2,20.2,95],['prop-barrel',4.3,14.6,34],['prop-crate',5.15,14.6,32]],
  'crossroads-inn': [['logs',6.3,6.2,43],['pots',3.65,6.6,42],['prop-haystack',17,7.5,50],
    ['prop-cart',4.75,8.95,82],['prop-barrel',6.6,6.9,34],['prop-crate',6.15,7.3,32]],
  'silent-granary': [['roots',6.6,17.5,41],['logs',10.65,19.65,48],['prop-crate',10,13.65,39],
    ['prop-cart',5,14.3,86],['prop-barrel',10.6,13.9,31],['logs',9.7,8,43]],
  'thunder-cliff': [['logs',6.75,12.1,45],['prop-haystack',4.1,12.5,43],['logs',4.9,4.1,31],
    ['prop-sheep-gray',4.8,13.55,44],['prop-sheep-gray',5.5,13.9,40]],
  'sealed-library': [['pots',5.1,10.3,38],['prop-letter-bag',7.8,10.2,28],['pots',14.7,10.2,38],['tea',5.7,9.8,48],
    ['tea',13.75,10.1,53],['prop-crate',14.6,9.8,36],['prop-letter-bag',14.25,10,29]],
};

export function townPreview(id:string, art:Record<string,HTMLImageElement>):HTMLCanvasElement {
  const map = maps[id]!, {x:cx,y:cy} = entrances[id]!;
  const el = drawGround(map as unknown as Zone, map.rows.length, 2, kind => {
    const img = art['ground-'+(kind==='flag'?'stone':kind)];
    return img ? { img, unit:4 } : { img:drawMaterial(kind), unit:2 };
  });
  const g = el.getContext('2d')!;
  g.setTransform(2,0,0,2,0,0);
  g.imageSmoothingQuality='high';
  const sea=map.water==='sea', snow=map.ground==='snow';
  const wash=(x:number,y:number,w:number,h:number,color:string)=>{
    g.save();g.translate(x,y);g.scale(w,h);
    const fill=g.createRadialGradient(0,0,0,0,0,1);
    fill.addColorStop(0,color);fill.addColorStop(1,color.slice(0,7)+'00');
    g.fillStyle=fill;g.fillRect(-1,-1,2,2);g.restore();
  };
  // 物件按落腳處排序。自然物沿用同一組地貌，但每格的尺寸、方向與錯位固定。
  const queue: {depth:number;draw:()=>void}[] = [];
  const stamp=(key:string,x:number,y:number,width:number,foot=.96,flip=false,person=false,depth=y)=>{
    const img=art[key];if(!img)return;
    const h=width*img.height/img.width;
    queue.push({depth,draw(){
      if(foot>.8) {
        const radius=person?15:width*.56;
        wash(x+radius*.19,y-2,radius*1.23,Math.min(23,radius*.39),snow?'#2e344899':'#1d1b0abe');
        wash(x,y-1,radius,Math.min(8,radius*.21),'#1d150fbb');
      }
      g.save();g.translate(x,y);if(flip)g.scale(-1,1);
      g.drawImage(img,-width/2,-h*foot,width,h);g.restore();
    }});
  };
  const tile=(x:number,y:number)=>map.rows[y]?.[x];
  const occupied=new Set(map.objects.map(o=>o.at.join(',')));
  for(const [r,row] of map.rows.entries())for(let c=0;c<row.length;c++){
    const ch=row[c], x=(c+.5)*T,y=(r+1)*T;
    const n=((c+1)*73856093^(r+1)*19349663)>>>0;
    if(ch==='T'||ch==='#'){
      const key=ch==='#'&&(!snow||n%3!==1)?map.style.rock??'crag':map.style.trees[n%map.style.trees.length]!;
      const w=(ch==='#'?84:key==='fern-tree'?82:99)+n%37;
      stamp(key,x+n%13-6,y-3,w,.96,n%3===1,false,y-11);
    }else if(ch==='.'&&!occupied.has([c,r].join(','))&&n%(snow?10:4)===0){
      stamp(map.style.edges[n%map.style.edges.length]!,x+n%17-8,y-n%16,15+n%24,.95,n%5===1);
    }else if(ch==='~'&&map.water!=='mist'){
      wash(x,y-22,55,49,sea?'#15516a9e':'#2066658f');
      for(const d of [-1,1]){
        const adj=tile(c,r+d);if(!adj||adj==='~'||adj==='B')continue;
        stamp(sea?'tideline':['bank-a','bank-b','bank-c'][n%3]!,x,y+(d>0?4:-41),sea?84:106,.57,n%2===1,false,-1);
      }
    }else if(ch==='B'&&sea){
      for(const dy of [12,36])stamp('jetty-planks',x,y-dy,49,.5,dy===12,false,0);
    }
  }
  if(id==='millstone')stamp('bridge',8*T,15*T+2,112,.5,false,false,0);
  for(const [key,col,row,width] of details[id]??[])stamp(key,col*T,row*T,width);
  for(const o of map.objects){
    const [w,h]=o.size??[1,1],x=(o.at[0]+w*.5)*T,y=(o.at[1]+h)*T;
    const img=art[o.art];if(!img)continue;
    const house=o.kind==='building',npc=o.kind==='npc';
    const calibrated=objectScale(o.art,img.height);
    // 大門有校準值時使用全境同一把尺；密排的房屋保留相鄰巷道。
    const width=Number.isFinite(calibrated)?Math.min(calibrated*img.width,(w+(house?1.15:.75))*T):img.width*o.scale;
    stamp(o.art,x,y+(house?2:-4),width,o.foot,false,npc,y-(house?8:4));
  }
  if(map.lamp)stamp('prop-lamp-lit',(map.lamp[0]+.5)*T,(map.lamp[1]+1)*T-4,36);
  // 導覽視角的隊伍只作比例參照，不回寫遊戲座標或讀取存檔。
  for(const [key,x,y] of [['dragon',cx-27,cy-3],['sylvie',cx,cy]] as const){
    stamp(key,x,y,art[key]!.width*SHEET_SCALE,PERSON_FOOT,false,true,Infinity);
  }
  queue.sort((a,b)=>a.depth-b.depth).forEach(o=>o.draw());
  const light=g.createLinearGradient(0,0,el.width/2,el.height/2);
  light.addColorStop(0,snow?'#fff5d51a':'#ffdd9825');
  light.addColorStop(.45,'#fff2c500');light.addColorStop(1,snow?'#304e7326':'#14382726');
  g.fillStyle=light;g.fillRect(0,0,el.width/2,el.height/2);
  return el;
}
