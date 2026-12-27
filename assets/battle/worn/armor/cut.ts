import { fitting } from '../templates.ts';
import { armors, type Armor } from './atlas.ts';
import saved from './fittings.ts';
import { neutral, type Fittings } from './fitting.ts';
type Brush = CanvasRenderingContext2D;
type Cut = readonly number[];
/** 領口、下襬中心，基本寬度，肩線坡度。繪製前把前臂、劍和下巴留在前景。 */
type Seam = readonly [number,number,number,number,number,number];
type Pattern = { seam: Seam; arm: Cut; keep?: Cut[] };
const bare: Record<string,Pattern> = {
  idle: { seam:[104,48,105,245,132,.03],
    arm:[38,66,78,66,79,96,68,138,118,154,139,173,134,199,96,184,34,160],
    keep:[[155,145,194,161,168,206,132,211,130,178],[78,0,159,0,130,49,112,46,100,57,89,60]] },
  windup: { seam:[161,81,129,267,138,.08],
    arm:[91,125,93,69,122,4,157,3,147,70,120,115],
    keep:[[124,5,210,62,196,100,155,90,145,76]] },
  attack: { seam:[192,112,119,276,127,.26],
    arm:[146,108,173,107,193,137,228,169,253,204,221,223,172,180,138,148],
    keep:[[185,54,249,80,231,116,214,122,191,106],[159,226,219,263,168,294,152,276]] },
  guard: { seam:[123,91,123,270,142,.02],
    arm:[0,111,78,90,97,110,83,145,35,160,0,146],
    keep:[[52,133,272,48,277,55,74,139],[83,92,99,95,93,150,84,148],[110,34,168,46,149,93,126,88]] },
  hurt: { seam:[148,104,96,244,125,.33],
    arm:[98,107,135,105,127,176,152,217,139,245,99,211,93,178],
    keep:[[166,157,213,133,200,242,163,243],[80,238,108,237,160,259,165,298,48,300],[119,75,183,90,162,115,146,111]] },
};
const helm: Record<string,Pattern> = {
  idle:{seam:[100,62,104,251,129,.05],arm:[31,79,75,70,66,147,119,163,140,185,136,208,85,189,33,169],
    keep:[[153,158,192,163,171,206,126,216,130,185],[80,19,151,37,114,63,91,63]]},
  windup:{seam:[157,88,126,273,132,.1],arm:[82,124,98,53,123,1,146,4,141,50,116,112],
    keep:[[131,34,205,37,182,96,153,88]]},
  attack:{seam:[189,127,113,288,131,.28],arm:[139,123,171,122,195,156,239,211,211,238,146,183,131,156],
    keep:[[176,69,252,75,233,136,212,130],[154,236,244,278,148,304]]},
  guard:{seam:[116,99,116,274,140,.04],arm:[1,119,71,99,92,118,82,147,33,162,1,148],
    keep:[[43,135,275,50,275,57,53,144],[73,104,85,104,86,155,75,155],[94,50,170,62,142,98,119,94]]},
  hurt:{seam:[139,113,92,259,126,.32],arm:[90,118,131,119,121,188,146,224,128,250,91,215,84,174],
    keep:[[159,149,206,151,193,242,152,242],[74,252,130,264,153,300,37,320],[114,83,178,91,157,124,139,117]]},
};

function exclude(g:Brush, outline:Cut) {
  g.beginPath(); g.rect(-500,-500,1500,1500);
  g.moveTo(outline[0]!,outline[1]!);
  for (let i=2;i<outline.length;i+=2) g.lineTo(outline[i]!,outline[i+1]!);
  g.closePath(); g.clip('evenodd');
}

/** 編輯器的拖曳點和遊戲採同一組位置。遮罩固定在身體上，只有衣料跟著修正。 */
export function layout(a: Armor, view:number, fit:Pattern, part:string) {
  const {width,hem,shoulder} = armors[a.id]!;
  const [left,top,end,bottom,span,angle] = fit.seam;
  const tune = a.adjustment ?? fitting(saved as Fittings, a.id, part) ?? neutral;
  const rear = view===3, height=bottom-top;
  const w = span * (rear ? 1 : width) * (tune.width/100);
  const length = height*(rear ? 1 : hem)*(tune.length/100);
  return { x:left+tune.x, y:top+tune.y, w, length, shoulder, height,
    slope:angle+tune.slope/100, lean:(end-left)/height+tune.drift/length };
}

function dress(g: Brush, a: Armor, view:number, fit:Pattern, part:string, belt?:string) {
  const {x,y,w,length,shoulder,height,slope,lean} = layout(a,view,fit,part);
  g.save();
  for (const edge of fit.keep ?? []) exclude(g, edge);
  const draw = () => {
    g.save();
    g.transform(1,slope,lean,1,x,y);
    g.drawImage(a.image,view*192+2,2,188,240,-w/2,0,w,length);
    // 腰帶跟著軀幹轉動，前臂及劍仍在腰帶前面。
    if (belt) {
      g.translate(0,height*.68);
      g.fillStyle = belt;
      g.fillRect(-w*.36,-6,w*.71,12);
      g.strokeStyle = '#e5b265';
      g.lineWidth = 2;
      g.strokeRect(w*.08,-6,16,12);
    }
    g.restore();
  };
  g.save();
  if (fit.arm.length) exclude(g,fit.arm);
  draw(); g.restore();
  // 立領、毛皮與金屬護肩包在袖子外。舉劍時上臂必須在最前面。
  if (shoulder && fit.arm.length && fit.arm[1]! >= fit.seam[1]-10 && fit.arm[0]! > 5) {
    g.beginPath(); g.rect(x-w/2,y-20,w*.43,20+length*shoulder); g.clip(); draw();
  }
  g.restore();
}

/** 座標依 720 × 614.4 參考圖左 180、上 120 的裁片量測。 */
export function battlePattern(key:string) {
  const found = /^actor-road-3(-coat)?-(idle|windup|guard|attack|hurt)$/.exec(key);
  if (!found) return;
  const fit=(found[1] ? bare : helm)[found[2]!]!;
  return {fit, part:(found[1] ? '' : 'helm-')+found[2], view:1};
}
export function battleArmor(g:Brush, a:Armor, key:string, belt?:string) {
  const pattern = battlePattern(key);
  if (!pattern) return;
  g.save(); g.scale(g.canvas.width/720,g.canvas.height/614.4); g.translate(180,120);
  dress(g,a,pattern.view,pattern.fit,pattern.part,belt); g.restore();
}

// 原畫正面、側面、背面的八格肩線與下襬各自量測，最後一格接回第一格。
const front = [132,133,130,128,128,128,128,130];
const side = [139,137,136,136,138,139,138,137];
const sway = [0,2,0,-2,-1,2,0,-2];
const tail = [1,-1,-6,-5,-1,3,5,4];
const wrist = [[161,115],[157,125],[151,128],[156,124],[167,115],[166,119],[158,124],[147,127]];
function walkFit(face:string, frame:number):Pattern {
  const still = frame < 0, rise = still ? 0 : sway[frame]!;
  if (face === '-back') {
    const x = still ? 127 : 126 + [0,0,-2,-1,1,2,0,0][frame]!;
    const floor = still ? 183 : 180+rise;
    return {seam:[x,83+rise,x+(still ? 0 : tail[frame]!),floor,86,0],arm:[],
      keep:[[x-28,62,x+28,62,x+21,90+rise,x+1,113+rise,x-14,103+rise,x-25,93+rise]]};
  } else if (face === '-side') {
    const x=still ? 137 : side[frame]!, [wx,wy]=still ? [151,128] : wrist[frame]!;
    return {seam:[x,56+rise,x-6,130+rise,36,.14],
      arm:[x-13,62+rise,x+1,64+rise,x+1,89+rise,wx!+3,wy!-9,wx!-6,wy!+4,x-12,101+rise],
      keep:[[x-24,30,x-4,30,x-12,74,x-34,104]]};
  } else {
    const x=still ? 133 : front[frame]!;
    const near=still ? 96 : [117,115,107,112,96,94,94,93][frame]!;
    const far=still ? 166 : [165,165,162,164,148,146,145,148][frame]!;
    return {seam:[x,56+rise,x,121+rise,51,0],
      arm:[x-28,64+rise,x-17,67+rise,x-17,90+rise,near+7,117,near+2,131,near-7,131,x-31,88],
      keep:[[x+16,75,x+26,70,x+32,93,far+9,132,far-7,132,far-7,112,x+15,89]]};
  }
}

export function walkingPattern(face:string, frame:number) {
  const [view,part] = face === '-back' ? [3,'back'] as const : face === '-side' ? [2,'side'] as const : [0,'front'] as const;
  return {view,part,fit:walkFit(face,frame)};
}
export function walkingArmor(g:Brush, a:Armor, face:string, frame:number) {
  const {view,part,fit} = walkingPattern(face,frame);
  dress(g,a,view,fit,part);
}
