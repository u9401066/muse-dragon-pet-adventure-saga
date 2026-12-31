/** 喚名戰的受擊碎屑。每種材質只繪製一張小紋理，整束共用一條時間軸。 */
import type Phaser from 'phaser';
import type { Foe } from '../../src/content/schema.ts';

type Motion = 'chip' | 'float' | 'spray' | 'spark' | 'rise';
type Paint = readonly [Motion, number, string, string, string, string];
/** 軌跡、相對大小、底色、亮面、輪廓與亮面路徑（64 × 64）。 */
const paints = {
  stone: ['chip', 1, '#665b50', '#d7c5a4', 'M6 33L19 9 49 15 58 39 35 55 13 49Z', 'M6 33L19 9 49 15 35 30Z M35 30L49 15 58 39 39 42Z'],
  slate: ['chip', .9, '#39424c', '#a1b3b8', 'M3 44L18 23 53 10 61 29 33 52Z', 'M3 44L18 23 53 10 38 30Z'],
  wood: ['chip', 1.15, '#82441e', '#e0a55d', 'M2 37L16 21 58 27 44 32 63 38 17 43Z', 'M2 37L16 21 58 27 21 29Z M12 39L41 32 20 39Z'],
  straw: ['float', 1.14, '#c6892e', '#fff2a9', 'M1 33L23 25 62 32 24 36 5 43 17 34Z', 'M2 33L23 25 62 32 24 30Z'],
  grain: ['chip', .75, '#bd7718', '#ffe689', 'M5 37Q18 3 58 26Q41 61 5 37', 'M6 35Q18 5 58 26Q29 17 6 35'],
  moss: ['float', .92, '#43532c', '#aabd60', 'M5 46Q7 12 28 23L24 12 58 14 48 32 36 30 40 41Q24 52 5 46', 'M6 46L55 15 32 37Z'],
  feather: ['float', 1.45, '#344468', '#c6eeff', 'M4 50Q9 14 38 16L30 23 45 15 61 13Q52 38 35 38L37 31 28 42Z', 'M4 50Q9 14 38 16L30 23 45 15 61 13Q28 24 4 50'],
  paper: ['float', 1.13, '#ebcf92', '#fff4c8', 'M4 9Q19 19 47 9L59 46 42 43 40 51Q27 45 14 54Z', 'M4 9Q19 19 47 9L52 23 23 25 14 54Z'],
  ink: ['spray', 1.2, '#17172b', '#777da3', 'M4 35Q9 12 27 23L48 31 30 42Q8 57 4 35 M50 19a5 5 0 1 0 1 0 M50 44a4 4 0 1 0 1 0', 'M10 30Q16 20 27 28L18 27Z'],
  wax: ['chip', .94, '#942b17', '#ed7440', 'M8 23L28 8 49 14 56 32 38 53 27 40 17 46Z', 'M8 23L28 8 49 14 31 14 15 29Z'],
  spark: ['spark', 1.55, '#ff9a29', '#fffadb', 'M1 32L52 24 62 32 51 39Z', 'M8 32L52 28 61 32 52 36Z'],
  bolt: ['spark', 1.72, '#7caafa', '#f0ffff', 'M1 39L34 20 32 31 63 21 21 46 24 34Z', 'M2 39L30 26 27 36 63 21 25 41 26 31Z'],
  bronze: ['chip', .96, '#27675b', '#d5b36a', 'M4 29L36 9 59 19 42 50 13 48Z', 'M4 29L36 9 59 19 37 16Z M13 48L41 36 58 20 42 50Z'],
  steel: ['chip', .88, '#516078', '#e6eff6', 'M4 31L26 15 58 17 47 46 13 50Z', 'M4 31L26 15 58 17 20 32 13 50Z M24 44L58 17 47 46Z'],
  water: ['spray', .94, '#509dba', '#e0fffc', 'M6 32Q8 9 32 20L60 32 32 44Q8 55 6 32', 'M10 29Q16 15 34 23L55 31Q25 21 10 29'],
  cider: ['spray', 1.04, '#c8681a', '#ffe490', 'M5 32Q9 10 34 22L59 32 35 44Q9 56 5 32', 'M10 27Q18 13 49 30Q25 22 10 27'],
  shell: ['chip', 1, '#a74322', '#ffb779', 'M4 42Q9 3 55 13L60 37 47 33 37 52Z', 'M4 42Q9 3 55 13Q24 16 4 42 M34 45L50 22 42 39Z'],
  letter: ['rise', 1, '#ffb537', '#fff4b1', 'M8 12L22 6 53 16 46 26 38 20 32 55 18 59 24 40 7 41 13 31 26 30 27 17Z', 'M8 12L22 6 53 16 22 13Z M18 59L29 19 32 21 24 53Z'],
  star: ['rise', .85, '#fff19c', '#ffffff', 'M3 32L25 25 32 1 39 25 61 32 39 39 32 63 25 39Z', 'M10 32L32 28 54 32 32 36Z'],
  cloth: ['float', 1.23, '#8f2923', '#f6945f', 'M2 41Q10 10 33 23T62 19L54 42 45 36 48 44Q22 24 2 41', 'M2 41Q10 10 33 23T62 19Q54 40 30 26T2 41'],
} as const satisfies Record<string, Paint>;
type Material = keyof typeof paints;
type Pair = readonly [Material, Material];

/** 主材與伴隨物依造型決定，與出題學科、龍息屬性分開。含製作總表後續的可戰鬥代號。 */
export const HIT_MATERIALS: Readonly<Partial<Record<string, Pair>>> = {
  'decoy-duck': ['wood', 'water'], weathercock: ['bronze', 'spark'], 'curl-fern': ['moss', 'water'],
  'boundary-stone': ['stone', 'moss'], 'sled-deer': ['wood', 'straw'], 'snow-gauge': ['wood', 'cloth'],
  'lost-punt': ['water', 'wood'], 'bell-wether': ['bronze', 'straw'], 'stray-chart': ['paper', 'ink'],
  'lone-plough': ['steel', 'wood'], 'cape-watcher': ['slate', 'moss'], 'blank-signpost': ['wood', 'steel'],
  'still-well': ['water', 'stone'], 'loose-paver': ['stone', 'slate'],
  'stone-ox': ['stone', 'wood'], 'parchment-wyvern': ['paper', 'wax'], 'gate-gargoyle': ['slate', 'stone'],
  'straw-guard': ['straw', 'spark'], 'cairn-hound': ['stone', 'slate'], 'grain-measure': ['stone', 'grain'],
  'loose-page': ['paper', 'ink'], 'fog-bell': ['bronze', 'spark'], 'chest-mimic': ['wood', 'steel'],
  'old-treant': ['wood', 'moss'], 'prow-siren': ['wood', 'water'], 'hollow-armor': ['spark', 'steel'],
  'ink-wraith': ['ink', 'paper'], 'half-thunderbird': ['feather', 'bolt'], 'net-crab': ['shell', 'water'],
  bookworm: ['letter', 'paper'], 'chained-tome': ['paper', 'spark'], 'lost-courier-horse': ['wood', 'cloth'], 'lost-courier-horse-grey': ['wood', 'cloth'],
  'tankard-imp': ['cider', 'steel'],
  // 雁歸驛、風鈴哨塔至灰渡
  'paper-kite': ['paper', 'cloth'], 'gate-lion': ['stone', 'moss'], 'stele-turtle': ['slate', 'letter'],
  'ink-carp': ['ink', 'water'], 'lost-goose': ['bronze', 'paper'], 'windless-griffin': ['feather', 'ink'],
  'torn-banner': ['cloth', 'wood'], 'bridge-colossus': ['stone', 'water'], 'barnacle-knight': ['steel', 'shell'],
  'beam-giant': ['slate', 'wood'], 'lamp-moth': ['star', 'feather'], 'scraped-sheep': ['paper', 'straw'],
  'river-serpent': ['water', 'star'], 'scale-sentinel': ['bronze', 'stone'], 'star-hound': ['star', 'bolt'],
  'quill-harpy': ['ink', 'feather'], 'tide-choir': ['water', 'shell'], 'last-footprint': ['ink', 'slate'],
  'door-keeper': ['wood', 'bronze'], 'waiting-boots': ['cloth', 'moss'], 'pass-latch': ['wood', 'steel'],
  'absent-slip': ['paper', 'ink'], 'nodding-gavel': ['wood', 'bronze'], 'leaning-wall': ['slate', 'grain'],
};
const byKind: Record<Foe['kind'], Pair> = {
  stone: ['stone', 'slate'], paper: ['paper', 'ink'], sea: ['water', 'bronze'],
  wild: ['moss', 'straw'], relic: ['wood', 'spark'],
};

function texture(scene: Phaser.Scene, name: Material): string {
  const key = 'hit-' + name;
  if (scene.textures.exists(key)) return key;
  const [motion, , base, light, shape, face] = paints[name];
  const el = document.createElement('canvas');
  el.width = el.height = 64;
  const g = el.getContext('2d')!, outline = new Path2D(shape);
  if (motion === 'spark' || motion === 'rise') {
    g.shadowBlur = 9; g.shadowColor = base;
  } else {
    g.lineWidth = 5; g.lineJoin = 'round'; g.strokeStyle = name === 'ink' ? '#9381ab' : '#412411';
    g.stroke(outline);
  }
  const wash = g.createLinearGradient(10, 10, 45, 58);
  wash.addColorStop(0, light); wash.addColorStop(.43, base);
  wash.addColorStop(1, motion === 'spark' || motion === 'rise' ? base : '#372332');
  g.fillStyle = wash; g.fill(outline);
  g.fillStyle = light; g.fill(new Path2D(face));
  if (name === 'stone' || name === 'slate' || name === 'bronze') {
    g.save(); g.clip(outline);
    g.fillStyle = '#26172575'; g.fill(new Path2D('M0 47L34 29 21 64H0Z M35 30L56 36 60 46Z'));
    g.strokeStyle = '#fff4cebc'; g.lineWidth = 2; g.stroke(new Path2D('M8 34L35 29 49 16 M12 50L26 48'));
    g.restore();
  }
  if (name === 'paper') {
    g.strokeStyle = '#8c532a'; g.lineWidth = 3;
    g.stroke(new Path2D('M17 23L41 20 M20 31L46 27 M23 39L36 36'));
  }
  scene.textures.addCanvas(key, el);
  return key;
}

/** 命中點使用場景座標。合擊前兩刀各帶少量碎片，尾刀才完整散開。 */
/** 硬的石面、金屬才會迸出短火星。布、羽毛和紙保留自己的碎屑。 */
export function hardEdge(foe:Pick<Foe,'id'|'kind'>) {
  const [surface]=HIT_MATERIALS[foe.id]??byKind[foe.kind];
  return surface==='stone'||surface==='slate'||surface==='steel'||surface==='bronze';
}

export function scatter(scene: Phaser.Scene, foe: Pick<Foe, 'id' | 'kind'>, x: number, y: number,
  metre: number, floor: number, hit: 'cut' | 'slash' | 'breath' | 'finish', along = 0): void {
  const pair = HIT_MATERIALS[foe.id] ?? byKind[foe.kind];
  const count = { cut: 4, slash: 10, breath: 8, finish: 14 }[hit];
  const power = hit === 'finish' ? 1.17 : hit === 'cut' ? .76 : 1;
  // 鐘身送出兩重聲波，石牛的力量從蹄下擴散。前兩刀不要重複疊環。
  if (hit !== 'cut' && (foe.id === 'fog-bell' || foe.id === 'stone-ox')) {
    const bell = foe.id === 'fog-bell';
    const echo = scene.add.graphics({ x, y: bell ? y : floor }).setDepth(bell ? 6 : 1.6);
    for (const r of [.68, 1]) {
      echo.lineStyle(2.4, bell ? 0xffe8a9 : 0xe5bb7d, .85)
        .strokeEllipse(0, 0, r * metre * 2.45, r * metre * (bell ? 1.48 : .3));
    }
    echo.setScale(.28);
    scene.tweens.add({ targets: echo, scale: 1.2 * power, alpha: 0, ease: 'Quad.out', duration: 425,
      onComplete: () => echo.destroy() });
  }
  const phase = Math.random() * .6;
  const pieces = Array.from({ length: count }, (_, i) => {
    const name = i % 3 === 1 ? pair[1] : pair[0];
    const [motion, size] = paints[name];
    const img = scene.add.image(x, y, texture(scene, name)).setDepth(7.5);
    const a = i * 2.4 + phase;
    const r = (.76 + Math.random() * .47) * metre * power;
    // 順著劍路多帶一點碎石，紙葉仍依自身材質翻飛。沿用同一批圖與時序。
    const carried=motion==='chip'||motion==='spark';
    const dx = (Math.cos(a)+(carried?along*.31:0)) * r, dy = Math.sin(a) * r;
    const scale = size * metre * (.14 + Math.random() * .09) * power / 64;
    img.setScale(scale).setRotation(a);
    return { img, motion, dx, dy, a, scale };
  });
  const flight = { t: 0 };
  scene.tweens.add({ targets: flight, t: 1, duration: hit === 'cut' ? 245 : 455,
    onUpdate: () => {
      for (const { img, motion, dx, dy, a, scale } of pieces) {
        const t = Math.min(1, flight.t * (motion === 'spark' ? 1.65 : 1));
        const spread = 1 - (1 - t) ** 3, turn = a + Math.sign(dx) * 5 * t;
        let px = dx * spread, py = dy * spread, rotation = turn, width = 1;
        switch (motion) {
          case 'chip': {
            // 重碎片先拋起，只在地面彈一次。
            py = (dy * 1.25 - metre) * t + 2.1 * metre * t * t;
            const ground = floor - y;
            if (py > ground) py = ground - Math.max(0, Math.sin(Math.min(Math.PI, (py - ground) * 5 / metre))) * .09 * metre;
            break;
          }
          case 'float':
            px += .16 * metre * Math.sin(8 * t + a) * t;
            py += metre * (t * t - .55 * t);
            width = .22 + .78 * Math.abs(Math.cos(turn));
            break;
          case 'spray':
            py += metre * (1.25 * t * t - .45 * t);
            rotation = Math.atan2(dy * (2 - 2 * t) + metre * (2.5 * t - .45), dx * (2 - 2 * t)) + Math.PI;
            break;
          case 'spark':
            px *= 1.28; py *= 1.28; rotation = a; width = 1.65 - 1.4 * t;
            break;
          case 'rise':
            py = dy * .55 * spread - metre * t * .85; rotation = Math.sin(turn) * .3;
            break;
        }
        img.setPosition(x + px, Math.min(floor, y + py)).setRotation(rotation)
          .setScale(scale * width, scale).setAlpha(Math.min(1, (1 - t) * 2.2));
      }
    },
    onComplete: () => { for (const p of pieces) p.img.destroy(); },
  });
}
