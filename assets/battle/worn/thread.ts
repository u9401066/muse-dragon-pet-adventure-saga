import { gloved, type Wrist } from './grip.ts';
/** 依照行囊實物取色。貼身部件沿用姿勢本身的皺褶、盔甲反光與陰影。 */
import { battleArmor } from './armor/cut.ts';
import type { Armor } from './armor/atlas.ts';
import type { BattleEquipment } from '../../../src/ui/battle-art.ts';

type Brush = CanvasRenderingContext2D;
export const thread: Record<string,string> = {
  'oar-leather-vest':'#8a3617', 'laundry-day-vest':'#ffedd0', 'cliff-fleece-armor':'#684032',
  'snowpass-coat':'#9a4634', 'too-heavy-armor':'#392f32', 'crooked-bark-armor':'#773e25',
  'sack-grip-gloves':'#663912', 'net-menders-mitts':'#495f3a', 'wayfarer-gloves':'#28354e',
  'snowpass-mittens':'#182743', 'bookbinder-gloves':'#ffeac9', 'berry-stain-gloves':'#78498b',
  'mud-scraper-gloves':'#be9969', 'spare-hand-gloves':'#205080', 'keep-the-holes-gloves':'#b16538',
  'loft-key-belt':'#30201a', 'wayfarer-belt':'#862f1e', 'fifth-hole-belt':'#522b18',
  'carter-belt':'#77341b', 'sandglass-belt':'#253151', 'snowpass-belt':'#caad87',
  'turned-pocket-belt':'#294e3b', 'left-leaning-belt':'#714836',
  'quay-rope-boots':'#764521', 'stamping-boots':'#7f1f19', 'wayfarer-boots':'#253958',
  'snowpass-boots':'#4e3923', 'cannot-stop-boots':'#371e16', 'reef-straw-boots':'#d9a84e',
  'half-beat-boots':'#9f271b', 'hatters-felt-boots':'#394e2f',
  'clinging-ring':'#c0cad1', 'grain-share-ring':'#ffb934', 'millstone-ring':'#c58655',
  'mill-watch-ring':'#737d88', 'granary-wheat-signet':'#ecc065', 'page-holder-ring':'#dca25a',
  'tight-knot-ring':'#efdbb5', 'little-dot-ring':'#d9edff', 'too-shiny-ring':'#ffdb4d',
  'too-real-ring':'#afa49c', 'coincidence-ring':'#ec4844',
  'pit-bark-vest':'#765139', 'short-red-smock':'#b8422b', 'timber-shoulder-vest':'#6d412a',
  'carry-back-vest':'#4f3424', 'let-down-gown':'#263659', 'six-sheet-armor':'#e6be7d',
  'granny-soft-shoes':'#635653', 'flat-nail-boots':'#5b361e', 'stream-tall-boots':'#493e2b',
  'cart-walker-boots':'#8b5931', 'rag-top-boots':'#886f6c', 'scholar-soft-shoes':'#1f263b',
  'fifteen-dot-ring':'#c6bcac', 'two-tone-offcut-ring':'#d3a276', 'bell-rope-ring':'#c57939',
  'knife-test-ring':'#948888', 'five-notch-ring':'#dcd29a', 'twelve-step-ring':'#9b8a71',
  'two-buckle-belt':'#864c29', 'masters-old-belt':'#653d28', 'ferry-rope-belt':'#c4a067',
  'hot-stone-belt':'#573a2b', 'cinch-belt':'#824c27', 'one-house-belt':'#394459',
  'clapping-gloves':'#bf8637', 'lamp-shutter-gloves':'#76584a', 'red-palm-gloves':'#b63823',
  'three-finger-mitts':'#283761', 'road-mender-gloves':'#9d582a', 'scallion-gloves':'#889065',
};
type Point = [number,number];
type Fit = { waist: Point; lean: number; hands: Point[]; feet: Point[] };
/** 五姿的腰、手、腳踝。單位為原畫的五分之一。 */
const steel: Record<string, Fit> = {
  idle:{waist:[100,100],lean:0,hands:[[99,96],[110,99]],feet:[[63,184],[125,181]]},
  windup:{waist:[109,120],lean:.45,hands:[[99,29],[111,25]],feet:[[61,183],[135,175]]},
  attack:{waist:[96,117],lean:.56,hands:[[140,121],[134,115]],feet:[[55,171],[144,184]]},
  guard:{waist:[96,112],lean:.27,hands:[[73,86],[149,75]],feet:[[52,183],[137,180]]},
  hurt:{waist:[94,118],lean:.47,hands:[[116,122],[110,116]],feet:[[77,183],[115,174]]},
};
const coat: Record<string, Fit> = {
  idle:{waist:[99,105],lean:0,hands:[[99,101],[110,103]],feet:[[73,185],[125,181]]},
  windup:{waist:[106,109],lean:.38,hands:[[99,31],[111,27]],feet:[[59,182],[137,179]]},
  attack:{waist:[106,112],lean:.5,hands:[[141,122],[135,116]],feet:[[57,174],[149,184]]},
  guard:{waist:[99,108],lean:.16,hands:[[75,86],[151,76]],feet:[[66,185],[139,184]]},
  hurt:{waist:[95,114],lean:.48,hands:[[114,123],[108,117]],feet:[[79,181],[122,178]]},
};

function tailor(g: Brush, gear: BattleEquipment, fit: Fit, walking = false, back = false, dressed = false) {
  const { waist:[x,y], lean, hands, feet } = fit;
  const patch = (slot: keyof BattleEquipment, w:number, h:number) => {
    const id = gear[slot], ink = id && thread[id];
    if (!ink) return;
    const fill = g.createLinearGradient(0,-h,0,h);
    for (const [stop,alpha] of [[0,'00'],[.25,'aa'],[.78,'aa'],[1,'00']] as const) fill.addColorStop(stop,ink + alpha);
    g.fillStyle = fill; g.beginPath(); g.ellipse(0,0,w,h,0,0,2*Math.PI); g.fill();
  };
  if (!back) {
    g.save(); g.translate(x,y); g.rotate(lean);
    if (!dressed && gear.armor && thread[gear.armor]) {
      g.save(); g.translate(0,-7); patch('armor',walking ? 25 : 18,walking ? 36 : 30);
      if (gear.armor === 'snowpass-coat' || gear.armor === 'crooked-bark-armor') {
        g.fillStyle = gear.armor === 'snowpass-coat' ? '#37567599' : '#46241699';
        for (const dx of [-9,7]) g.fillRect(dx,-17,3,35);
      }
      g.restore();
    }
    if ((!dressed || walking) && gear.belt && thread[gear.belt]) {
      patch('belt',walking ? 20 : 15,7);
      g.strokeStyle = '#e5b265'; g.lineWidth=1.4; g.strokeRect(-3,-2,6,4);
    }
    g.restore();
  }
  for (const [fx,fy] of feet) {
    g.save(); g.translate(fx,fy); patch('boots',walking ? 110 : 15,walking ? 24 : 17); g.restore();
  }
  hands.forEach(([hx,hy],i) => {
    g.save(); g.translate(hx,hy); patch('gloves',walking ? 10 : 7,walking ? 13 : 9);
    if (!i && gear.ring && thread[gear.ring]) {
      g.fillStyle = '#472b19'; g.fillRect(-3,-2,6,4);
      g.fillStyle = thread[gear.ring]!; g.fillRect(-2.5,-1.4,5,2.8);
    }
    g.restore();
  });
}

/** 僅在換姿勢或換裝時重畫同一張小材質，在角色輪廓內保留底圖明暗。 */
export function fitBattle(g:Brush, source:CanvasImageSource, key:string, gear:BattleEquipment, armor?:Armor, wrist?:Wrist) {
  const {width,height} = g.canvas;
  g.clearRect(0,0,width,height);
  const pose = key.slice(key.lastIndexOf('-')+1);
  const fit = (key.startsWith('actor-road-3-helm-') || key.startsWith('actor-sylvie-') ? steel : coat)[pose];
  if (!fit) return;
  g.save(); g.scale(width/240,height/204.8);
  tailor(g,gear,wrist ? {...fit,hands:fit.hands.map(p=>gloved(wrist,p,5))} : fit,false,false,!!armor);
  g.globalCompositeOperation='destination-in'; g.drawImage(source,0,0,240,204.8); g.restore();
  if (armor) battleArmor(g,armor,key,gear.belt ? thread[gear.belt] : undefined);
}

// 側走到第 4、5 格時，握劍手已經擺到身前。旅衣與禮甲的步態不同。
const steelSide: Point[] = [[95,132],[111,135],[128,133],[160,113],[165,110],[153,120],[128,130],[100,131]];
const coatSide: Point[] = [[161,115],[157,125],[151,128],[156,124],[167,115],[166,119],[158,124],[147,127]];
const frontHand: Point[] = [[98,116],[100,125],[111,112],[113,111],[111,111],[100,124],[96,118],[97,114]];

export function fitWalk(g:Brush,gear:BattleEquipment,face:string,frame:number,dressed = false) {
  const back = face === '-back', side = face === '-side';
  const hands: Point[] = side
    ? [(gear.armor ? coatSide : steelSide)[frame] ?? [129,122]]
    : [(!back && frontHand[frame]) || [99,119], [157,119]];
  g.save(); g.globalCompositeOperation='source-atop';
  tailor(g,gear,{
    waist:[side ? 132 : 128,100],lean:0,
    hands,
    feet:[[128,211]],
  },true,back,dressed);
  g.restore();
}
