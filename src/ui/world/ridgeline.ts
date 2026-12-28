import { giants } from './exploration.ts';
import type Phaser from 'phaser';
import { annualRain, habitatElevation as metres } from '../../engine/landform/ecology.ts';
import { sample, SCALE as S, type Realm } from '../../engine/realm.ts';
import type { Art } from './land.ts';
import { lively } from './fx/level.ts';
import { strata } from './range.ts';

const clamp = (a:number) => Math.min(1, Math.max(0,a));
const cell = 24;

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
  let lastX=-1, lastY=-1, lastWidth=0, lastHeight=0, tick=0, clock=0;
  const mask=document.createElement('canvas'), pen=mask.getContext('2d')!;
  scene.events.once('shutdown',()=>{ if(tex) scene.textures.remove(key); });

  return (dt:number,held:boolean) => {
    const { centerX:X, centerY:Y, width:w, height:H }=cam.worldView;
    if (!w || !H) return;
    const h=Math.min(H*.365,310), x=X/S, y=Y/S;
    const {z,weight,mist}=outlook(x,y);
    if (!weight) { view?.setVisible(false); return; }
    const quiet=still || !lively();
    if (!held && !quiet) clock+=dt/1000;
    tick+=dt;
    const moved=Math.abs(lastX-X)+Math.abs(lastY-Y)>3 || lastWidth!==w || lastHeight!==H;
    if (view?.visible && (moved ? tick<(quiet?130:66) : held || quiet || tick<250)) return;
    tick=0;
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
    sky.addColorStop(0,'#719bad'); sky.addColorStop(.49,'#e7e8d8'); sky.addColorStop(1,'#879f99');
    g.fillStyle=sky; g.fillRect(0,0,w,h);

    // 越遠的稜線，同一段路在畫面上移動得越短。兩個相鄰緯帶交疊，換岩色時不跳格。
    for(let layer=0;layer<3;layer++){
      const scale=[.13,.29,.54][layer]!, shift=still?0:X*scale;
      const step=145+layer*56, north=y-[48,25,11][layer]!;
      for(let i=Math.floor((shift-w/2)/step)-1;i<=Math.ceil((shift+w/2)/step)+1;i++){
        const u=(i*step+(sample(i,layer,401)-.5)*step*.55);
        const a=still?x+u/S/scale:u/S/scale;
        const rise=Math.tanh((metres(a,north)-z)/930);
        const size=h*(.34+.067*layer+.15*rise+.14*sample(i,layer,411));
        const foot=h*(.58+.22*layer+.055*sample(i,layer,412));
        const b=Math.floor(north/16)*16, mix=(north-b)/16;
        const draw=(v:number,alpha:number)=>{
          const img=art[strata(a,v)];
          if (!img?.naturalWidth) return;
          g.globalAlpha=alpha;
          g.drawImage(img,u-shift+w/2-step*1.18,foot-size,step*2.36,size);
        };
        draw(b,1);
        draw(b+16,mix);
      }
      g.globalAlpha=1;
      // 逆光使遠排泛青，雲帶貼著山腰，迎風坡聚起較厚的水氣。
      if(layer<2){
        g.fillStyle=layer?'#91b4be50':'#acc8d699';
        g.fillRect(0,0,w,h);
      }
      const drift=clock*(5+layer*2)-shift;
      for(let i=Math.floor(-drift/67)-3;i<(w-drift)/67+3;i++){
        g.save();
        g.translate(i*67+drift,h*(.49+layer*.18+.1*sample(i,layer,28)));
        g.scale(107+sample(i,layer,26)*83,h*(.075+.112*sample(i,layer,25)));
        const cloud=g.createRadialGradient(0,0,0,0,0,1);
        cloud.addColorStop(0,'#f6faf5'); cloud.addColorStop(1,'#edf4f700');
        g.fillStyle=cloud; g.globalAlpha=.18+.42*mist;
        g.fillRect(-1,-1,2,2);
        g.restore();
      }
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
