import { HALF, SCALE, sample, type Realm } from '../../../src/engine/realm.ts';
import { habitatElevation, annualRain } from '../../../src/engine/landform/ecology.ts';
import { inCreek } from '../../../src/engine/landform/streams.ts';
import { snowCover } from '../../../src/engine/landform/snow.ts';
import { sun } from '../daylight/sun.ts';
import { lyingOn } from '../daylight/weather.ts';
import { forestBelt } from '../../maps/turns/stand.ts';
import { driftAt, terrainTones } from './transition.ts';
import { sedimentMix } from './mix.ts';
import type { SamplePoint, Verge } from './verge.ts';

type Paint = CanvasRenderingContext2D;
export type Rut = SamplePoint & { wheel: number; wear: number; left: number; right: number };
const { min, max, floor } = Math;
const clamp = (x:number) => min(1,max(0,x));
const half = HALF.road*SCALE;

// 短草和砂土共用一張小畫布。座標的橫軸沿路，縱軸跨路。筆觸只畫一次，
// 不把整條路繪成重複的方磚，也不用增加人物、碰撞和每幀更新的物件。
const width = 72, height = 48, kinds = 6;
let prints: HTMLCanvasElement | undefined;
const beds = new WeakMap<HTMLImageElement, HTMLCanvasElement>();

// 林蔭下的排水溝沿車道延伸。靠路一側露出削過的紅土，溝底混有細礫、濕葉和短短的反光。
// 和砂石共用圖集，增加一列 432 × 48，約 81 KiB。每筆的兩端收尖，接在下一筆泥色裡。
function ditch(g:Paint, j:number) {
  const bend=sample(j,7,751)*3-1.5;
  for (const [y,h,ink] of [[0,8,'#362b1e80'],[-3,4,'#ad774ba6'],[-4,1,'#f6d284cb'],
    [0,4,'#33281fe3'],[1,2,'#394b3ceb'],[3,1,'#8191458c']] as const) {
    g.fillStyle=ink;
    g.beginPath(); g.moveTo(-17,y);
    g.quadraticCurveTo(1,bend+y-h*1.5,17,y);
    g.quadraticCurveTo(2,bend+y+h*1.5,-17,y); g.fill();
  }
  for (let i=0;i<22;i++) {
    const t=(k:number)=>sample(j,i,762+k);
    const x=(t(0)+t(1)-1)*14, y=(t(2)-.46)*12;
    const r=.5+t(3)*1.8;
    g.fillStyle='#291a12c0';
    g.beginPath(); g.ellipse(x+.4,y+.5,r,r*.47,t(4)-.5,0,7); g.fill();
    g.fillStyle=t(5)<.36?'#b1813d':t(6)>.5?'#958775':'#697031';
    g.beginPath(); g.ellipse(x,y,r,r*.47,t(4)-.5,0,7); g.fill();
    g.fillStyle='#f2d196ae'; g.fillRect(x-r*.7,y-r*.38,r,.6);
  }
  g.fillStyle='#b5d6c89b';
  g.fillRect(-8+sample(j,2,752)*10,.7+bend*.5,1+sample(j,3,752)*6,.8);
}

function brushes() {
  if (prints) return prints;
  const page = document.createElement('canvas');
  page.width = width*kinds;
  page.height = height*4;
  const g = page.getContext('2d')!;
  for (let row=0;row<4;row++) for (let j=0;j<kinds;j++) {
    const sod = row===1, rut = row===2;
    g.save();
    g.translate((j+.5)*width,(row+.5)*height);
    g.scale(2,2);
    if (row===3) { ditch(g,j); g.restore(); continue; }
    // 壓實的細泥、落葉下的腐植土和草根下的陰影。
    g.save();
    g.scale(17,rut?9:11);
    const ink=g.createRadialGradient(0,0,0,0,0,1);
    const color = sod?'#35381a':rut?'#442d23':'#392b1c';
    ink.addColorStop(0,color+(rut?'a4':'d8'));
    ink.addColorStop(.45,color+(rut?'60':'a0'));
    ink.addColorStop(1,color+'00');
    g.fillStyle=ink;
    g.fillRect(-1,-1,2,2);
    g.restore();
    for(let i=0;i<(sod?70:42);i++){
      const t=(k:number)=>sample(j+row*kinds,i,k+6311);
      const x=(t(1)+t(2)-1)*14,y=(t(3)+t(4)-1)*(rut?5:7);
      const r=.4+t(5)**2*(sod ? 2.6 : rut ? .8 : 1.8);
      g.save();
      g.translate(x,y);
      g.rotate(t(6)*Math.PI);
      if (sod) {
        // 短葉兩面明暗不同。讓枯葉穿插在新芽之間。
        g.fillStyle='#221c0caf';
        g.fillRect(-r,.1,2*r,.94);
        g.fillStyle=t(7)<.22?'#b39954':t(8)<.6?'#72812f':'#485325';
        g.beginPath();g.moveTo(-r,0);g.quadraticCurveTo(0,-r*.65,r,-.6);
        g.quadraticCurveTo(0,r*.32,-r,0);g.fill();
        g.fillStyle=t(9)<.6?'#d3cf75cb':'#9fb44ba6';
        g.fillRect(-r*.54,-.75,r,.48);
      } else {
        g.fillStyle='#28180eba';
        g.beginPath();g.ellipse(0,.34,r*1.12,r*.58,0,0,7);g.fill();
        g.fillStyle=t(8)>.6?'#99826a':t(9)<.4?'#b2743b':'#796140';
        g.beginPath();g.ellipse(0,0,r,r*.53,0,0,7);g.fill();
        g.fillStyle='#f8da9dc2';
        g.fillRect(-r*.73,-r*.5,r*1.2,.57);
      }
      g.restore();
    }
    g.restore();
  }
  return prints=page;
}

// 車輪把薄雪推向兩旁。壓雪透出土色，邊緣混入砂礫和斷掉的枯莖。
// 雪線以上才做這張 81 KiB 的筆刷，各磚共用，不另掛繪圖物件。
let crust: HTMLCanvasElement | undefined;
function snowBrushes() {
  if (crust) return crust;
  const page=document.createElement('canvas');
  page.width=width*kinds; page.height=height;
  const g=page.getContext('2d')!;
  for (let j=0;j<kinds;j++) {
    g.save();
    g.translate((j+.5)*width,height/2);
    g.scale(2,2);
    g.save(); g.scale(17,11);
    const ice=g.createRadialGradient(0,0,.08,0,0,1);
    ice.addColorStop(0,'#f6f6f1fa'); ice.addColorStop(.52,'#e3e4e3df');
    ice.addColorStop(.78,'#ced1d452'); ice.addColorStop(1,'#c9ccd000');
    g.fillStyle=ice; g.fillRect(-1,-1,2,2);
    g.restore();
    for (let i=0;i<51;i++) {
      const t=(k:number)=>sample(j,i,7360+k);
      const x=(t(0)+t(1)-1)*14, y=(t(2)+t(3)-1)*9;
      const size=.4+2.3*t(4)**3;
      const chip=i>43;
      g.fillStyle=chip?'#59473a87':'#706e724f';
      g.beginPath(); g.ellipse(x,y+.76,size,size*.5,.19*(t(5)-.5),0,7); g.fill();
      g.fillStyle=chip?'#c7af92b0':t(6)<.4?'#dbdedfd0':'#fffef6e8';
      g.beginPath(); g.ellipse(x-.1,y,size,size*.4,.19*(t(5)-.5),0,7); g.fill();
    }
    g.restore();
  }
  return crust=page;
}

// 兩道車轍之間只剩斷續薄雪。路肩各依所在地的雪深和草坡風痕堆積，
// 不把路心的雪量套到兩側，讓背陽坡先白。整筆含磚邊留白不超過 60 像素。
function packedSnow(g:Paint, p:Rut, clear:number, snow:number, view:Verge) {
  const {x,y,n,nx,ny,wheel}=p;
  const sheet=snowBrushes();
  g.save();
  g.transform(ny,-nx,nx,ny,x,y);
  const print=(side:number,offset:number,w:number,h:number,amount:number)=>{
    g.globalAlpha=clear*amount;
    g.drawImage(sheet,floor(sample(n,side,7450)*kinds)*width,0,width,height,-w/2,offset-h/2,w,h);
  };
  if (sample(n,0,7452)<.65) print(0,wheel,26,9+7*sample(n,0,7451),snow*snow*(.06+.18*driftAt(x,y)));
  for (let side=-1;side<=1;side+=2) {
    const offset=side*(half-3+6*sample(n,side,7453));
    const a=x+nx*offset,b=y+ny*offset;
    if (view.use.byDitch(a,b)) continue;
    const u=a/SCALE,v=b/SCALE;
    const depth=snowCover(u,v,habitatElevation(u,v),view.white,lyingOn(sun,u,v));
    if (!depth) continue;
    const lee=driftAt(a,b);
    const amount=depth*(.08+.7*lee)*(.35+.85*sample(n,side,7455));
    if (amount>.09) print(side,offset,24+9*sample(n,side,7454),12+14*lee,amount);
  }
  g.restore();
}

// 取同一張林下腐植土的不同角落，淡去四邊，輸出只佔 162 KiB。
function soilChips(image:HTMLImageElement) {
  let page=beds.get(image);
  if (page) return page;
  page=document.createElement('canvas');
  page.width=96*kinds; page.height=72;
  const g=page.getContext('2d')!;
  for(let i=0;i<kinds;i++) {
    g.save();
    g.translate(i*96+48,36);
    g.scale(48,36);
    const ink=g.createRadialGradient(0,0,.15,0,0,1);
    ink.addColorStop(0,'#000');ink.addColorStop(.66,'#0009');ink.addColorStop(1,'#0000');
    g.fillStyle=ink;g.fillRect(-1,-1,2,2);
    g.globalCompositeOperation='source-in';
    // 只在這一格內合成，避免清掉前一格的遮罩。
    g.beginPath();g.rect(-1,-1,2,2);g.clip();
    g.drawImage(image,i%3*172,Math.floor(i/3)*270,93,65,-1,-1,2,2);
    g.restore();
  }
  beds.set(image,page);
  return page;
}

// 車轍間較少踩踏，路肩則由林下往內長。用相同里程取樣，轉彎、出入城後不換位置。
// 陡坡、沙灘與人常整理的街口僅保留泥砂磨痕。厚雪蓋住草，仍留兩條輪印。
export function wornEarth(g:Paint, r:Realm, view:Verge, rows:readonly Rut[]) {
  const humus=view.art['ground-humus'];
  // 換圖包、尚未取得腐植土時維持原路面，避免先把半套材質烘進地磚。
  if (!rows.length || !humus?.naturalWidth) return;
  const litter=view.art['ground-litter'];
  // 從深雪區讀檔時，等路面露土才做泥砂和草葉圖集。
  let chips:HTMLCanvasElement|undefined;
  const site={fern:0,reed:0,tea:0,lily:0,bank:0,sea:0};
  const stamp=(row:number,index:number,x:number,y:number,w:number,h:number,a:number)=>{
    if (a<.035) return;
    g.globalAlpha=clamp(a);
    g.drawImage(brushes(),index*width,row*height,width,height,x-w/2,y-h/2,w,h);
  };
  for (const p of rows) {
    const {x,y,n,nx,ny,wheel}=p;
    if (!p.wear || !view.use.near(x,y,60)) continue;
    const u=x/SCALE,v=y/SCALE;
    // 小徑接上大道時，岔口的車輪會輾散草帶。路心兩邊都要退，不能把支路塗斷。
    const fork=view.trail.near(u,v,2.1);
    const clear=p.wear*(fork?clamp((fork.d-HALF.trail)/(2.1-HALF.trail)):1);
    if (!clear || view.use.byDitch(x,y) || r.fade(u,v)>=.02) continue;
    // 先問一次整個路幅，大多數內陸地磚不必分開重查路心和兩邊的水線。
    const inland=r.dryGround(u,v,1.64) && !inCreek(u,v,1.64);
    if (!inland && (!r.dryGround(u,v,.74) || inCreek(u,v,.74))) continue;
    const t=(key:number)=>sample(n,0,7000+key);
    const z=habitatElevation(u,v), snow=snowCover(u,v,z,view.white,lyingOn(sun,u,v));
    if (snow>=1) {
      if (inland) packedSnow(g,p,clear,snow,view);
      continue;
    }
    const hues=terrainTones(r,u,v,site), wet=clamp((annualRain(u,v)-660)/680+site.bank*.48);
    const bare=sedimentMix(r,u,v);
    const green=(1-snow)*clamp((2750-z)/550)*clamp(1-max(site.sea,hues[4]!,bare.dune,bare.badland,bare.mudflat));
    const belt = forestBelt(x,y), patch = driftAt(x,y);
    const shade=clamp(hues[1]!*.9+.44*belt+.54*site.bank);
    const idle=view.use.wild(x,y);
    const cover=green*(.25+.75*wet)*(.34+.66*shade);
    const tuft=clamp((patch*.70+idle*.17+belt*.24+t(8)*.24-.48)*3.7)*cover;
    const pick=(i:number)=>floor(t(i)*kinds);
    g.save();
    g.transform(ny,-nx,nx,ny,x,y);
    const center=wheel+(t(7)-.5)*5;
    const mix=clamp(.36*cover+.72*patch+.18*belt);
    const turf=clear*tuft;
    // 從兩側地形差估排水方向。近乎平坦時讓水順著路旁原有的低窪處流。
    const slope=inland ? (habitatElevation(u+nx,v+ny)-habitatElevation(u-nx,v-ny))/16 : 0;
    // 不規則泥斑橫過整條路，再用車輪壓出的淺色邊緣把轍痕接回來。
    chips??=soilChips(humus);
    g.globalAlpha=clear*(.018+.085*mix)*(1-snow);
    if (inland) g.drawImage(chips,pick(63)*96,0,96,72,-32,-half-4,64,half*2+8);
    g.globalAlpha=clear*green*(.034+.30*tuft);
    g.drawImage(chips,pick(61)*96,0,96,72,-23,center-11,46,22);
    stamp(0,pick(4),0,center,31,11+13*t(5),clear*(.044+.16*tuft)*(1-snow));
    stamp(1,pick(3),0,center,25,8+16*t(2),turf*1.27);
    for (let side=-1;side<=1;side+=2) {
      const j=side<0?10:20;
      const track=side<0?p.left:p.right;
      stamp(2,pick(j+1),0,track,26,12+t(j+2)*9,clear*(.055+.18*wet)*(.32+t(j))*(1-snow));
      const edge=side*(half-4+t(j+3)*10);
      // 貼岸時兩側分別量水線。筆刷外接半徑不超過 32 像素，乾的一岸仍照常生長。
      if (!inland) {
        const a=u+nx*edge/SCALE,b=v+ny*edge/SCALE;
        if (!r.dryGround(a,b,.67) || inCreek(a,b,.67) || view.use.byDitch(a*SCALE,b*SCALE)) continue;
      }
      const h=19+22*t(j+8);
      g.globalAlpha=clear*green*(.08+.32*mix)*(.45+t(j+1));
      g.drawImage(chips,pick(j)*96,0,96,72,-24,edge-h/2,48,h);
      stamp(0,pick(j+4),0,edge,34,24+t(j+5)*16,clear*(.18+.19*cover)*(.46+t(j+1))*(1-snow));
      if (inland && green>.1) {
        const hollow=driftAt(x+nx*side*half,y+ny*side*half);
        const runoff=clamp(.18+.58*wet+.38*shade+hollow-.8-side*slope);
        const rim=half+2+4*hollow;
        const a=x+nx*side*rim,b=y+ny*side*rim;
        if (runoff>.08 && !view.use.byDitch(a,b) && r.verge(a/SCALE,b/SCALE,1)>.02) {
          g.save(); g.scale(1,side);
          stamp(3,pick(j+30),0,rim,26+5*t(j+5),15+7*runoff,clear*green*runoff*(.62+.34*t(j)));
          g.restore();
        }
      }
      if (cover>.12 && t(j+6)<cover+.23) {
        stamp(1,pick(j+7),0,edge+side*4,29,11+t(j+8)*16,clear*cover);
        if (litter?.naturalWidth && t(j+9)<.60) {
          g.save();
          g.translate(0,edge-side*3);
          // 腐葉沿地面，從腐葉冒出的細蕨仍朝上，不跟車輪轉。
          g.transform(ny,nx,-nx,ny,0,0);
          g.globalAlpha=clear*cover;
          const row=z>1900?2:site.bank>.42?3:shade>.52?0:1;
          const w=33+14*shade;
          g.drawImage(litter,floor(t(j)*3)*256,row*128,256,128,-w/2,-w*.35,w,w/2);
          g.restore();
        }
      }
    }
    g.restore();
    if (inland && snow>0) packedSnow(g,p,clear,snow,view);
  }
}
