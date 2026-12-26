/** 工坊收工後留在腳邊的東西。左邊迎光，溼痕、碎屑都留在立牌的占地之內。 */
const pigments: Record<string, readonly [string, string, string]> = {
  tea:    ['#354124', '#637635', '#a7ac58'],
  pear:   ['#625026', '#a27633', '#d8ad54'],
  herb:   ['#29452d', '#47804a', '#a9b970'],
  dye:    ['#242635', '#354565', '#708594'],
  wool:   ['#81735f', '#bca888', '#f1e5c8'],
  grain:  ['#89531d', '#d29138', '#ffda82'],
  fish:   ['#26484a', '#63898a', '#d1ece3'],
  paper:  ['#84633f', '#cca971', '#f3dfab'],
  clay:   ['#6a3021', '#a34c30', '#eea26f'],
  smith:  ['#1a1e1f', '#424344', '#919798'],
  timber: ['#794521', '#c28648', '#f4cb8a'],
  salt:   ['#859288', '#bac6b5', '#fff9da'],
  lamp:   ['#a37439', '#cb9943', '#f7d185'],
  barrel: ['#473421', '#916238', '#c29959'],
  stone:  ['#46413c', '#787774', '#bfb3a0'],
  bread:  ['#a05b21', '#c7924f', '#ffe3a6'],
};

/** 由城鎮地板一次烘焙，不需要額外貼圖。座標是腳底中心，寬度以世界像素計。 */
export function craft(g: CanvasRenderingContext2D, kind: string, x: number, y: number, width: number, seed: number): void {
  if (!(width > 0) || !Number.isFinite(width) || !Object.hasOwn(pigments, kind)) return;
  const [dark, mid, light] = pigments[kind]!;
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const side = rand() < .5 ? -1 : 1;
  const leaves = kind === 'tea' || kind === 'pear' || kind === 'herb';
  const chips = kind === 'clay' || kind === 'stone' || kind === 'smith';
  const wet = kind === 'fish' || kind === 'dye' || kind === 'barrel';
  // 每筆用自己的路徑，避免清掉呼叫方尚未填色的輪廓。
  const line = (path: Path2D, color: string, weight: number) => {
    g.strokeStyle = color; g.lineWidth = weight; g.stroke(path);
  };
  const dot = (a: number, b: number, w: number, h: number, color: string) => {
    const p = new Path2D();
    p.ellipse(a,b,w,h,0,0,Math.PI*2);
    g.fillStyle = color; g.fill(p);
  };
  const wash = (a: number, b: number, w: number, h: number, color: string) => {
    g.save();
    g.translate(a,b); g.scale(w,h);
    const grad = g.createRadialGradient(0,0,0,0,0,1);
    grad.addColorStop(0,color); grad.addColorStop(1,color.slice(0,7)+'00');
    g.fillStyle = grad; g.fillRect(-1,-1,2,2);
    g.restore();
  };

  g.save();
  g.translate(x,y); g.scale(width/50, Math.min(1, .62+width/125));
  const bounds = new Path2D();
  bounds.rect(-26,-4.9,52,9.8); g.clip(bounds);
  g.lineCap = 'round'; g.lineJoin = 'round'; g.shadowColor = 'transparent';
  // 接地最深的一筆貼住物件，向背光處多拖出一截。
  wash(2,.25,24,4.6,'#281d167e');
  wash(.6,-.5,19,2.5,'#1b151299');
  wash(side*14,.85,11,3.4,dark+(wet ? 'c9' : '63'));
  if (wet) {
    for (let i=0;i<6;i++) {
      const a=side*(9+rand()*11), b=rand()*2.4;
      dot(a,b,1.2+rand()*4,.35+rand()*.8,dark+'64');
      dot(a-1,b-.3,.5+rand()*1.6,.22,kind==='dye' ? '#9cb2bd75' : '#d4eadba8');
    }
  }
  // 茶葉、梨葉和藥草帶著各自的葉形，穿在一小段折枝上。
  if (leaves) {
    const twig = new Path2D();
    twig.moveTo(side*8,2.9); twig.quadraticCurveTo(side*15,2,side*21,-.55);
    line(twig,dark,.73);
    for (let i=0;i<5;i++) {
      g.save();
      g.translate(side*(9+i*2.8),2.55-i*.62);
      g.scale(side,i%2 ? 1 : -1);
      g.rotate(.14+rand()*.5);
      const w = 2.6 + rand()*2.2, h = kind==='herb' ? .54 : kind==='pear' ? 1.47 : .98;
      const leaf = new Path2D();
      leaf.moveTo(0,0); leaf.quadraticCurveTo(w*.36,-2*h,w,-.15);
      leaf.quadraticCurveTo(w*.57,2*h,0,0);
      g.fillStyle = i%2 ? dark : mid; g.fill(leaf);
      const vein = new Path2D();
      vein.moveTo(.25,0); vein.quadraticCurveTo(.42*w,-.51*h,.8*w,-.23);
      line(vein,light+'cf',.45);
      g.restore();
    }
  }
  // 草紙毛邊、捻線、刨花與舊桶的麻繩各有鬆緊，羊毛短而蓬鬆。
  if (['dye','paper','timber','barrel','wool'].includes(kind)) {
    const curl = kind==='wool' || kind==='timber';
    const weight = kind==='paper' ? 1.05 : kind==='timber' ? .87 : .48;
    for (let i=0;i<(kind==='wool' ? 9 : 4);i++) {
      const a = side*(7+rand()*10), b = .4+rand()*2.6, w = side*(3+rand()*5);
      const p = new Path2D();
      p.moveTo(a,b); p.bezierCurveTo(a+w*.3,b-1.5-rand(),a+w*.6,b+rand()*1.9,a+w,b-1);
      if (curl) p.bezierCurveTo(a+w,b-2.6,a+w*.64,b-2,a+w*.8,b-.3);
      line(p,dark+'90',weight+.42);
      line(p,i%3 ? mid : light,weight);
    }
  }
  // 稻殼背面偏褐，魚鱗透銀，陶片與石屑露出斷面。鹽田、麵包坊留下一小撮細粉。
  const flecks = kind==='salt' || kind==='bread' || kind==='grain';
  for (let i=0;i<(flecks ? 20 : chips ? 7 : 5);i++) {
    const a = side*(i%4===0 ? -9-rand()*12 : 6+rand()*16);
    const b = .25+rand()*3.55*(1-(a/27)**2);
    const r = .48+rand()*.95;
    g.save(); g.translate(a,b); g.rotate(rand()-.5);
    if (chips) {
      const w = (kind==='clay' ? 2.4 : 1.7)*r;
      const p = new Path2D();
      p.moveTo(-w,.4); p.lineTo(-w*.35,-r); p.lineTo(w*.93,-r*.81);
      p.lineTo(w*.58,r*.65); p.closePath();
      line(p,dark+'a4',.57);
      g.fillStyle = mid; g.fill(p);
      const edge = new Path2D();
      edge.moveTo(-w,.4); edge.lineTo(-w*.35,-r); edge.lineTo(w*.58,-r*.85);
      line(edge,light,.48);
    } else if (kind==='lamp') {
      dot(.2,.4,r*1.3,r*.68,dark+'cb');
      dot(0,0,r*1.25,r*.63,mid);
      dot(-r*.43,-.18,r*.53,.28,light);
    } else {
      const w = kind==='grain' ? 1.18*r : kind==='fish' ? r : .57*r;
      dot(.2,.25,w,.5*r,dark+'95');
      dot(0,0,w,.39*r,i%3 ? light : mid);
    }
    g.restore();
  }
  g.restore();
}
