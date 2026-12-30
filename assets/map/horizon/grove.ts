import { drawGrowth } from '../../maps/grounding/growth.ts';

// 新城接在末端。每座城保留獨立的一段編號，地面切片、鏡頭和進場次序不參與。
const districts = [
  'book-tower','cloud-pasture','evening-bell','greyford','late-pear','north-store','old-ferry',
  'parchment-mill','pear-pass','road-tower','scale-tower','seven-wells','star-tower','tide-tower',
  'east-bridge','chime-watch','east-post','turnback-reef','millstone','everlight','everlight-tower',
  'tower-square','everlight-market','everlight-eastgate','everlight-oldwall','three-lamps-harbor',
  'lamp-harbor-quay','lamp-harbor-hill','silent-granary','thunder-cliff','sealed-library','crossroads-inn',
];
const bases=new Map(districts.map((id,i)=>[id,0x80000000+i*0x1000000]));
const layers={street:0,edge:1,ridge:2,pass:3,clue:4} as const;
export type TownLayer=keyof typeof layers;
export function townSeed(zone:string,layer:TownLayer,c:number,r:number){
  const base=bases.get(zone);
  if(base===undefined || base>=0xd0000000 || !Number.isInteger(c) || !Number.isInteger(r) ||
    c< -64 || c>=4032 || r< -64 || r>=448)throw Error('請檢查城鎮樹位 '+[zone,layer,c,r].join('/'));
  return base+layers[layer]*0x200000+(c+64)*512+r+64;
}

const names:Readonly<Record<string,string>>={
  camphor:'camphor',cypress:'cypress',taiwania:'taiwania','rain-tree':'rain-tree',
  'fern-tree':'fern-tree','fir-snow':'fir',pine:'juniper','banyan-square':'banyan',
  'dead-tree':'camphor','tree-willow':'rain-tree',
};
export const townSpecies=(id:string)=>names[id] ?? (/^tree-(oak|birch|pine)-[123]$/.test(id) ? (id.includes('pine') ? 'fir' : 'camphor') : undefined);
export const townRoot=(id:string)=>id==='banyan-square' ? .48 : .5;

// 遠山、場外樹帶和樹影直接畫進共用底圖。臨時畫布由 drawGrowth 重用，沒有每棵各存一張。
// 立在街上的同一棵樹會用同一組編號，根心、縮放、積雪和落腳點仍由城鎮管理。
export function stampTree(g:CanvasRenderingContext2D,source:HTMLImageElement|HTMLCanvasElement,
  width:number,height:number,foot:number,id:string,zone:string,layer:TownLayer,c:number,r:number,scale:number){
  const kind=townSpecies(id);
  if(kind){
    const w=Math.min(source.width,Math.ceil(width*scale)),h=Math.min(source.height,Math.ceil(height*scale));
    if(w>1 && h>1){
      g.save();
      g.translate(-width/2,-foot*height);
      g.scale(width/w,height/h);
      const drawn=drawGrowth(g,source,w,h,kind,townSeed(zone,layer,c,r),.5,foot);
      g.restore();
      if(drawn)return;
    }
  }
  g.drawImage(source,-width/2,-foot*height,width,height);
}
