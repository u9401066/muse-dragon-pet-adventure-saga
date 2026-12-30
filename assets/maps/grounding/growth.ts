// 只在地磚備圖時使用。每種樹承受的側風、枝層開展與偏冠程度不同。
// 表內依序是梢頭偏移、腰部偏移、冠寬變化、上下層枝長、下枝收斂的上限。
const habit:Readonly<Record<string,readonly [number,number,number,number,number]>>={
  banyan:[.19,.13,.18,.21,.30],
  camphor:[.24,.14,.24,.20,.30],
  'rain-tree':[.23,.16,.23,.21,.25],
  'fern-tree':[.17,.13,.23,.19,.21],
  cypress:[.20,.13,.29,.18,.36],
  'red-cypress':[.19,.16,.25,.19,.29],
  taiwania:[.16,.10,.25,.13,.28],
  fir:[.20,.12,.28,.17,.32],
  juniper:[.29,.23,.18,.28,.25],
};

// 連號的樹位也要有不同的枝層。奇數乘數和右移混合都可逆，每四位控制一項。
export function growthProfile(key:string, seed:number){
  let n=seed>>>0;
  n=Math.imul(n^(n>>>16),0x7feb352d);
  n=Math.imul(n^(n>>>15),0x846ca68b);
  n^=n>>>16;
  const unit=(i:number)=>((n>>>(i*4))&15)/15;
  const arc=(i:number)=>unit(i)*2-1;
  const [tip,stem,spread,shoulder,low]=habit[key]??habit.camphor!;
  return [arc(0)*tip,arc(1)*stem,unit(2)*spread,unit(3)*low,
    arc(4)*shoulder*.32,arc(5)*shoulder*.32,unit(6)*shoulder*.33,arc(7)*stem*.29] as const;
}
const smooth=(t:number)=>t<=0?0:t>=1?1:t*t*(3-2*t);
let sheet:HTMLCanvasElement|undefined;
type Source=HTMLImageElement|HTMLCanvasElement;

/** 從主幹到梢頭連續生長。先決定冠頂和偏心量，再分配上下兩層枝條的伸長與轉折。
 * 每條取樣帶的上下緣共用座標。根盤與地面接觸線沿用原圖，樹冠不越出勘地淨空。
 * 已經平移縮放過的畫布先在暫存區拼好，再交給原來的鏡頭，避免分層接縫。 */
export function drawGrowth(ctx:CanvasRenderingContext2D,image:Source,outW:number,outH:number,
  key:string,seed:number,rootX=.5,foot=.95){
  const width=Math.round(outW),height=Math.round(outH);
  if(width<2||height<2||!image.width||!image.height)return false;
  const direct=outW===width&&outH===height&&ctx.getTransform().isIdentity&&ctx.canvas!==image;
  let target=ctx;
  if(!direct){
    const p=sheet??=document.createElement('canvas');
    if(p.width<width)p.width=width;
    if(p.height<height)p.height=height;
    const brush=p.getContext('2d');
    if(!brush)return false;
    target=brush;
    target.clearRect(0,0,width,height);
  }
  const [tip,stem,spread,low,upper,lower,top,bend]=growthProfile(key,seed);
  const iw='naturalWidth' in image ? image.naturalWidth : image.width;
  const ih='naturalHeight' in image ? image.naturalHeight : image.height;
  if(!iw||!ih)return false;
  const joint=Math.round(height*foot*.84),origin=Math.floor(height*top);
  const fine=(height*top-origin)/joint;
  const middle=Math.min(.60,Math.max(.40,rootX));
  const sourceY=(t:number)=>joint*ih/height*(t+(upper+fine)*smooth(t/.32)*(1-smooth((t-.32)/.37))
    +lower*smooth((t-.32)/.37)*(1-smooth((t-.69)/.31)));
  const sy=Math.max(1,Math.ceil(joint/128));
  let first=0;
  for(let y=origin;y<joint;y+=sy){
    const n=Math.min(sy,joint-y),end=sourceY((y+n-origin)/(joint-origin));
    const h=1-(y+n*.5-origin)/(joint-origin);
    const sway=stem*smooth(h/.54)*(1-smooth((h-.34)/.66))+tip*smooth((h-.35)/.65)+bend*Math.sin(h*6.283)*Math.sin(h*3.142);
    const waist=smooth(h/.45)*(1-smooth((h-.45)/.45));
    const pinch=Math.min(.45,Math.abs(sway)*.7+low*waist*.8+spread*smooth((h-.47)/.5));
    const offset=pinch*middle+sway*.7*(sway>0?1-middle:middle);
    target.drawImage(image,0,first,iw,end-first,width*offset,y,width*(1-pinch),n);
    first=end;
  }
  target.drawImage(image,0,first,iw,ih-first,0,joint,width,height-joint);
  if(!direct)ctx.drawImage(target.canvas,0,0,width,height,0,0,outW,outH);
  return true;
}
export function growTree(image:Source,width:number,height:number,key:string,seed:number,rootX=.5,foot=.95){
  const canvas=document.createElement('canvas');
  canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext('2d');
  if(!ctx||!drawGrowth(ctx,image,width,height,key,seed,rootX,foot))return null;
  return canvas;
}
