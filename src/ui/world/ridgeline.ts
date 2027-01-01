import { giants } from './exploration.ts';
import type Phaser from 'phaser';
import { sun, type Light } from '../../../assets/map/daylight/sun.ts';
import type { Weather } from '../../engine/weather.ts';
import { annualRain, habitatElevation as metres } from '../../engine/landform/ecology.ts';
import { sample, SCALE as S, type Realm } from '../../engine/realm.ts';
import type { Art } from './land.ts';
import { lively } from './fx/level.ts';
import { strata } from './range.ts';

const clamp = (a:number) => Math.min(1, Math.max(0,a));
const cell = 24;

// 視點後退八格，三條稜線距離分別是十二、六又四分之一、二又四分之三公里。
// 寬度、投影位置和橫移用同一個倍率。橫握時整幅等比縮入天際帶。
const ridges = [48,25,11].map(distance=>({distance,scale:8/(8+distance)}));

// 用一張小畫布疊出不規則的霧尾。雲絮有長有短，邊界留白，橫移時不切斷。
function vapour() {
  const sheet=document.createElement('canvas');
  sheet.width=144; sheet.height=40;
  const g=sheet.getContext('2d')!;
  for(let i=0;i<22;i++){
    g.save();
    g.translate(72+(sample(i,1,27)-.5)*84,21+(sample(i,2,27)-.5)*13);
    g.scale(13+sample(i,3,27)*16,4+sample(i,4,27)*8);
    const cloud=g.createRadialGradient(0,0,0,0,0,1);
    cloud.addColorStop(0,'#f5f9ffe0'); cloud.addColorStop(1,'#e0edfa00');
    g.fillStyle=cloud;
    g.fillRect(-1,-1,2,2);
    g.restore();
  }
  return sheet;
}

// 霧林帶以上向北看。三道山脊各取不同距離，留出足夠的雲谷深度。
export function outlook(x:number,y:number) {
  const z = metres(x,y);
  return { z, weight:clamp((z-720)/490), mist:clamp((annualRain(x,y)-770)/650) };
}

// 每半格取一次路肩，額外留投影與相機跟隨的餘裕。聚落、河湖及碼頭也要露出來。
export function opening(r:Realm,x:number,y:number){
  const d = r.verge(x,y,3);
  if (d <= 1.5) return 0;
  for (const {root:[a,b]} of giants) {
    if(Math.abs(a-x)<4 && Math.abs(b-y)<3)
      return clamp((Math.hypot(a-x,(b-y)*1.5)-1.25)/2.75)*clamp((d-1.5)/1.45);
  }
  const g = r.ground(x,y);
  return g==='.' || g==='t' || g==='^' ? clamp((d-1.5)/1.45) : 0;
}

export function ridgeline(scene:Phaser.Scene, r:Realm, art:Art, still:boolean) {
  const cam=scene.cameras.main, key='kingdom-ridges';
  let tex:Phaser.Textures.CanvasTexture, view:Phaser.GameObjects.Image;
  let lastX=-1, lastY=-1, lastWidth=0, lastHeight=0, tick=0, wind=0;
  let clouds:HTMLCanvasElement|undefined, lastHaze=-1, lastGlow=-1;
  let term=sun.term, story=sun.story;
  const mask=document.createElement('canvas'), pen=mask.getContext('2d')!;
  scene.events.once('shutdown',()=>{ if(tex) scene.textures.remove(key); });

  return (dt:number,held:boolean,weather:Weather,light:Light) => {
    const { centerX:X, centerY:Y, width:w, height:H }=cam.worldView;
    if (!w || !H) return;
    const h=Math.min(H*.365,310), x=X/S, y=Y/S;
    const {z,weight,mist}=outlook(x,y);
    if (!weight) { view?.setVisible(false); return; }
    const quiet=still || !lively();
    const {fog,cloud,snow}=weather;
    const haze=clamp(.18+.4*mist+.52*fog+.2*snow+.14*cloud);
    const glow=(light.dawn-light.dusk)*(1-.8*cloud);
    const airChanged=Math.abs(lastHaze-haze)>.05 || Math.abs(lastGlow-glow)>.05 || term!==sun.term || story!==sun.story;
    const breeze=!held && !quiet && !weather.still && weather.wind.force>0 && weather.wind.dx!==0;
    if (breeze) wind+=weather.wind.dx*weather.wind.force*dt*.026;
    tick+=dt;
    const moved=Math.abs(lastX-X)+Math.abs(lastY-Y)>3 || lastWidth!==w || lastHeight!==H;
    if (view?.visible && (moved ? tick<(quiet?130:66) : (!breeze && !airChanged) || tick<250)) return;
    tick=0;
    lastHaze=haze; lastGlow=glow; term=sun.term; story=sun.story;
    if(!tex){
      tex=scene.textures.createCanvas(key,512,192)!;
      // 讓遠方碎石與芒草隱入霧裡，人物、樹、路標、建物與晝夜色層永遠在前。
      view=scene.add.image(0,0,key).setOrigin(0).setScrollFactor(0).setDepth(-5.5);
    }
    const left=X-w/2, top=Y-H/2;
    view.setVisible(true).setPosition((cam.width-w)/2,(cam.height-H)/2).setDisplaySize(w,h).setAlpha(weight*.94);
    const g=tex.context;
    g.save();
    g.scale(tex.width/w,tex.height/h);
    const sky=g.createLinearGradient(0,0,0,h);
    sky.addColorStop(0,'#6493b0'); sky.addColorStop(.27,'#e1eced'); sky.addColorStop(1,'#8396a1');
    g.fillStyle=sky; g.fillRect(0,0,w,h);

    clouds??=vapour();
    for(let layer=0;layer<ridges.length;layer++){
      const {scale,distance}=ridges[layer]!, north=y-distance;
      const k=scale*h/310, shift=still?0:X*k;
      const step=S*22*k, width=S*49*k, base=h*(.056+1.84*scale);
      const b=Math.floor(north/16)*16, mix=(north-b)/16;
      for(let i=Math.floor((shift-w/2)/step)-1;i<=Math.ceil((shift+w/2)/step)+1;i++){
        const u=i*step+(sample(i,layer,401)-.5)*step*.48;
        const left=u-shift+(w-width)/2;
        if(left+width<=0 || left>=w)continue;
        const a=still?x+u/S/k:u/S/k;
        // 同一張圖在三層都依原比例縮放。高差只讓整片山脈升降，保留雪槽寬度。
        const rise=Math.tanh((metres(a,north)-z)/930);
        const foot=base+width*(.024*(sample(i,layer,412)-.5)-.035*rise);
        const draw=(img:HTMLImageElement|undefined,alpha:number)=>{
          if (!img?.naturalWidth) return;
          const size=width*img.naturalHeight/img.naturalWidth;
          g.globalAlpha=alpha;
          g.drawImage(img,left,foot-size,width,size);
        };
        const first=art[strata(a,b)], second=art[strata(a,b+16)];
        draw(first,1);
        if(first!==second)draw(second,first?.naturalWidth?mix:1);
      }
      g.globalAlpha=1;
      // 遠山偏藍，霧聚在山腰下緣。晨光從東面照進山隙，黃昏改從西面入射。
      if(layer<2){
        g.globalAlpha=(layer?.13:.33)+.23*haze;
        g.fillStyle=layer?'#9eb9cb':'#b1cddb';
        g.fillRect(0,0,w,h);
        if(glow){
          const rim=g.createLinearGradient(glow>0?w:0,0,glow>0?0:w,h*.4);
          rim.addColorStop(0,glow>0?'#fff4cc':'#ffae77'); rim.addColorStop(1,'#ffd39a00');
          g.globalAlpha=Math.abs(glow)*.38;
          g.fillStyle=rim; g.fillRect(0,0,w,h);
        }
      }
      const drift=wind*k-shift+w/2, spacing=76+layer*32;
      for(let i=Math.floor(-drift/spacing)-1;i<=(w-drift)/spacing+2;i++){
        const wide=spacing*(2.4+sample(i,layer,26)*1.4);
        const tall=h*(.08+.042*layer+.12*sample(i,layer,25));
        g.globalAlpha=(.3+.56*haze)*(.65+.35*sample(i,layer,21));
        g.drawImage(clouds,i*spacing+drift-wide/2,base-h*(.03+.078*sample(i,layer,28))-tall/2,wide,tall);
      }
      g.globalAlpha=1;
    }

    // 低解析度遮罩固定在地圖格心，底部順著谷地起伏淡出。原地看雲不用重算路口。
    const ox=Math.floor(left/cell), oy=Math.floor(top/cell);
    if(moved || Math.floor((lastX-w/2)/cell)!==ox || Math.floor((lastY-H/2)/cell)!==oy){
      lastX=X; lastY=Y; lastWidth=w; lastHeight=H;
      const cols=mask.width=Math.ceil(w/cell)+3, rows=mask.height=Math.ceil(h/cell)+3;
      const image=pen.createImageData(cols,rows);
      for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
        const a=(ox+i)*cell,b=(oy+j)*cell;
        const fade=clamp((.815+.067*Math.sin(a/52)+.037*Math.sin(a/21)-(b-top)/h)/.30);
        image.data[(j*cols+i)*4+3]=255*fade*opening(r,a/S,b/S);
      }
      pen.putImageData(image,0,0);
    }
    g.globalCompositeOperation='destination-in';
    g.drawImage(mask,(ox-.5)*cell-left,(oy-.5)*cell-top,mask.width*cell,mask.height*cell);
    g.restore();
    tex.refresh();
  };
}
