/** 失名者的招式紋章。蓄力時顯示一枚，下一招確定是重擊時展開雙翼。
 * 前七招已有實體演出，這裡只補紋章。五塔主依舊用對證。 */
import type Phaser from 'phaser';
import { canvas } from '../../src/ui/world/ink.ts';

import { ROAMER_SIGNS } from './roamer-signs.ts';
import { G4_SIGNS } from './foes-040-g4.ts';
import { G6_SIGNS } from './foes-040-g6.ts';
import { G7_SIGNS } from './foes-040-g7.ts';

type Art = readonly [string, string, string]; // 主色、外形、刻線
export const signatures: Readonly<Partial<Record<string, Art>>> = {
  ...G4_SIGNS, ...G6_SIGNS, ...G7_SIGNS, ...ROAMER_SIGNS,
  'net-crab': ['#f6b450', 'M32 6L59 31 32 58 5 31Z', 'M19 18L46 45M19 45L46 18M7 31H57M32 7V57'],
  'half-thunderbird': ['#98ddff', 'M39 5L10 36 28 34 22 60 55 24 36 27Z', 'M34 17L23 30H33L28 45'],
  'cairn-hound': ['#de9f61', 'M6 54L14 36 44 34 57 54ZM17 31L23 18 42 17 48 29ZM25 13L30 4 41 12Z', 'M11 49L29 41 47 45M20 28L32 22'],
  'chained-tome': ['#da8b38', 'M6 12L30 19 58 12V48L32 54 6 48Z','M32 20V52M10 27L32 32 54 27M28 27H36V38H28Z'],
  'lost-courier-horse': ['#dd5735', 'M12 58V6L58 17 44 27 56 39 18 32V58Z', 'M18 11V32M23 18L36 28 46 22'],
  bookworm: ['#ffbd44', 'M6 18L24 6 52 14 56 37 42 31 38 56 18 51 26 25Z','M10 18L25 15 46 22M26 48L33 25'],
  'tankard-imp': ['#f79b28', 'M8 12H43L39 54H13ZM43 20Q68 18 54 39L41 44V36Q60 25 43 27Z','M12 20H41M18 26L21 47M29 26V47'],
  'stone-ox': ['#ffa438', 'M3 43L20 31 9 28 39 5 33 24 61 17 43 40 55 39 18 59 25 42Z','M5 42L30 33 23 29 38 10M18 57L39 37 34 33 55 22'],
  'parchment-wyvern': ['#f9d897', 'M3 38L59 7 42 56 30 38 17 49 20 39Z','M3 38L58 8 30 38 42 56M20 38L57 10'],
  'gate-gargoyle': ['#a9c6d7', 'M5 57Q8 21 27 8L33 12Q15 29 5 57M22 55Q25 18 46 8L50 15Q31 30 22 55M40 57Q44 27 59 22L60 30Q49 36 40 57','M11 38L23 17M29 34L42 16M46 40L56 29'],
  'straw-guard': ['#ffb82e', 'M2 32L32 16 28 27 62 29 62 35 28 37 32 48Z','M3 32H61M31 23L39 41M39 23L47 41'],
  'grain-measure': ['#e7b061', 'M5 19L32 5 59 19 51 48 32 58 13 48Z','M5 19L32 32 59 19M32 32V58M14 20L32 11 51 20 32 26Z'],
  'loose-page': ['#f0be69', 'M6 11Q27 20 48 9L58 48Q42 57 14 51Z','M14 23Q27 29 44 21M18 32Q30 39 48 30M20 42Q32 46 42 41'],
  'fog-bell': ['#82e2cf', 'M44 3C-3 9 -3 55 44 61C15 48 15 16 44 3M55 12Q13 32 55 52Q31 32 55 12','M39 5Q-2 32 39 59M54 13Q23 32 54 51'],
  'chest-mimic': ['#e6933f', 'M5 16L31 4 59 16 54 31 48 23 40 38 29 26 22 40 14 24 8 31ZM5 39L19 48 29 37 40 49 59 35 48 57 17 57Z','M7 17H54M22 52L40 54'],
  'old-treant': ['#a5ce5b', 'M10 59Q17 41 30 33Q11 23 21 6Q20 21 36 23L55 5Q53 19 38 33L49 47 43 59Z','M19 56Q39 44 37 25M34 55Q50 42 33 37M13 56Q4 43 6 30'],
  'prow-siren': ['#7ae6fa', 'M26 32V13L55 6V42C49 56 26 47 41 38L49 36V20L32 25V45C28 61 2 56 9 43Q12 37 26 38Z','M30 18L52 12M13 46L22 43M42 43L48 41'],
  'hollow-armor': ['#cbe1ff', 'M3 55L19 29 43 20 41 12 47 8 49 16 58 8 62 15 54 22 59 28 54 33 47 27 28 47Z','M5 54L47 22M38 15L56 36'],
  'ink-wraith': ['#6651ac', 'M7 5Q40 15 39 27L57 14 48 34Q62 53 40 45Q19 67 11 46Q2 33 21 26Z','M14 40Q21 29 27 41M22 49L28 45M35 34L39 36'],
  'windless-griffin': ['#a5d8ff', 'M4 56Q8 18 22 11L23 21 30 7 58 5 49 22 37 23 42 29 28 41 17 39 19 45Z','M4 56Q26 25 54 9M18 37L17 26M28 27L38 28'],
  'torn-banner': ['#e14534', 'M5 8Q19 21 33 12T59 8L51 23 61 32 42 37 53 44Q33 40 26 46T6 43Z','M8 17Q24 28 35 18L51 15M8 36Q21 44 36 30L48 29'],
  'barnacle-knight': ['#61cfdb', 'M2 31C24 -5 38 35 60 16L58 54Q26 62 17 35Q12 26 2 31Z','M4 31Q19 17 31 33T58 31M19 31Q28 50 55 46'],
  'bridge-colossus': ['#9eabb4', 'M4 18L20 8 59 15 55 48 34 56 6 46Z','M5 19L37 26 59 15M37 26L34 56M20 10L16 22 23 28 19 46M9 27L34 33'],
};

/** 紋章是金屬嵌片，出招時則畫裂縫、飛沫與光跡。物件以外的亮粉只在第一次製紋時取樣。 */
function castTexture(g: CanvasRenderingContext2D, id: string, [color, shape, line]: Art, rnd: (a: number, b: number) => number) {
  let body = shape, filaments = line;
  switch (id) {
    case 'decoy-duck':
      body = 'M0 35Q11 13 25 29Q36 39 60 29L48 39 69 42Q30 58 0 35Z';
      filaments = 'M2 35Q13 19 26 33T61 34M8 42Q38 49 60 43M7 23L4 18M16 19L15 13'; break;
    case 'weathercock':
      body = 'M6 14C-10 63 57 70 62 22L47 33 39 26 33 41Q7 41 6 14Z';
      filaments = 'M6 14Q0 64 50 45L60 26M4 28Q1 52 23 58M20 6L33 32 43 10'; break;
    case 'sled-deer':
      body = 'M-1 17Q10 35 22 29L64 24 66 41 17 48Q-1 46 -1 17Z';
      filaments = 'M1 28Q10 47 24 42L65 35M17 32L16 45M48 28V42M9 51L54 47'; break;
    case 'lost-punt':
      body = 'M-3 24Q12 1 30 26Q44 40 66 17L59 43Q28 63 13 34Q5 21 -3 24Z';
      filaments = 'M0 23Q12 10 24 27T64 30M14 27Q31 56 52 43M37 55L56 49'; break;
    case 'bell-wether':
      body = 'M0 31L18 17 50 26 68 29 54 37 20 46Z';
      filaments = 'M1 31L27 29 61 31M16 25L47 30M7 16Q33 7 58 20M9 49Q30 53 54 41'; break;
    case 'cape-watcher':
      body = 'M0 24L20 12 57 19 63 32 47 45 9 43Z';
      filaments = 'M1 24L41 31 56 19M41 31L46 44M24 15L23 20 31 24M12 34L30 37'; break;
    case 'still-well':
      body = 'M58 8Q-5 28 56 58Q-36 33 58 8ZM60 21Q29 34 59 46Q3 34 60 21Z';
      filaments = 'M49 12Q-11 31 47 53M51 24Q19 34 51 43'; break;
    case 'loose-paver':
      body = 'M3 31L18 12 59 15 61 34 47 50 5 47Z';
      filaments = 'M4 31L45 33 58 16M45 34L47 49M19 17L42 19M10 39L32 41'; break;
    case 'stone-ox':
      body = 'M-6 35L12 29 8 24 37 28 53 21 71 25 50 26 39 37 18 32 27 39Z';
      filaments = 'M-5 34L15 30 12 26 38 31 52 23 70 25M27 30L17 18 27 19 22 6M40 31L53 39 47 40 61 50'; break;
    case 'straw-guard':
      body = 'M-5 32L22 23 19 30 70 31 68 35 19 34 23 41Z';
      filaments = 'M-3 32H70M10 27Q42 12 72 21M20 36Q57 47 74 38M29 28L34 35M35 28L41 36'; break;
    case 'hollow-armor':
      body = 'M1 4Q-1 50 71 57Q13 38 1 4';
      filaments = 'M2 4Q-6 42 60 60M6 8Q16 37 60 49M-1 19Q5 49 38 55'; break;
    case 'barnacle-knight':
      body = 'M-3 26Q15 2 38 28Q59 51 69 24L66 57Q15 62 15 29Q9 20 -3 26';
      filaments = 'M-4 25Q9 6 25 22T66 36M12 18Q24 19 28 38T63 47M18 25Q17 51 48 53'; break;
    case 'old-treant':
      body = 'M6 63Q8 37 35 31Q19 17 27 1Q24 15 42 23L59 2Q49 26 40 33L54 61Z';
      filaments = 'M6 61Q7 49 28 39T55 9M13 63Q36 40 38 26L27 6M35 60Q57 48 40 34M16 49Q-2 43 -1 21'; break;
    case 'ink-wraith':
      body = 'M6 4Q36 22 36 29Q53 -3 49 22Q44 43 63 39Q62 47 43 44Q46 58 24 59Q-2 57 22 31Z';
      filaments = 'M8 8Q24 27 27 35M17 38Q6 55 27 54M37 34Q47 27 55 3'; break;
    case 'bridge-colossus':
      filaments += 'M6 17L31 24 57 16M20 14L26 20 34 18 45 22M29 49L30 40 36 38 43 30 49 28'; break;
  }
  const solid = ['boundary-stone', 'cape-watcher', 'loose-paver', 'lone-plough', 'blank-signpost', 'grain-measure', 'bridge-colossus', 'loose-page', 'parchment-wyvern', 'torn-banner', 'old-treant', 'ink-wraith'].includes(id);
  const rock = ['bridge-colossus', 'grain-measure', 'boundary-stone', 'cape-watcher', 'loose-paver'].includes(id);
  const path = new Path2D(body), veins = new Path2D(filaments);
  const gradient = g.createLinearGradient(0, 1, 56, 59);
  gradient.addColorStop(0, '#fffad1'); gradient.addColorStop(.35, color); gradient.addColorStop(.66, solid ? '#493c36' : color + 'be');
  gradient.addColorStop(1, solid ? '#201823' : color + '0a');
  g.shadowBlur = 18; g.shadowColor = color; g.fillStyle = gradient; g.fill(path);
  g.lineWidth = 3; g.strokeStyle = color; g.stroke(veins); g.shadowBlur = 0;
  g.save(); g.clip(path);
  for (let i = 0; i < 144; i++) {
    g.fillStyle = i % 2 ? '#fffcd444' : '#3522114a';
    g.fillRect(rnd(0, 63), rnd(0, 63), rnd(.25, rock ? 4 : 1), rnd(.2, 1));
  }
  g.restore();
  g.strokeStyle = solid ? '#372318ce' : '#fff9cacf'; g.lineWidth = 1.2; g.stroke(veins);
  g.lineWidth = .86; g.strokeStyle = '#fffedfff'; g.stroke(path);
  for (let i = 0; i < 40; i++) {
    const x = rnd(1, 71), y = rnd(3, 62), r = rnd(.14, .96);
    g.fillStyle = i % 2 ? color : '#fff8ce'; g.beginPath();
    g.moveTo(x - r, y); g.lineTo(x + r, y - r); g.lineTo(x + 4 * r, y - r); g.lineTo(x, y + r);
    g.fill();
  }
}

function texture(scene: Phaser.Scene, id: string, art: Art, mode: 'charge' | 'heavy' | 'cast') {
  const key = 'signature-' + mode + '-' + id;
  if (scene.textures.exists(key)) return key;
  const [color, shape, cut] = art;
  const seal = mode !== 'cast';
  scene.textures.addCanvas(key, canvas(96, 96, seal ? 1.5 : 2, (ink) => {
    const g = ink.g;
    g.translate(48, 48);
    g.lineJoin = 'round'; g.lineCap = 'round';
    if (!seal) {
      g.translate(-32, -32);
      castTexture(g, id, art, (a, b) => ink.rnd(a, b));
      return;
    }
    if (mode === 'heavy') {
      const wings = new Path2D('M-21 18L-44 34 -40 16 -47 10 -21 -12H21L47 10 40 16 44 34 21 18Z');
      g.fillStyle = '#a12514'; g.fill(wings);
      g.strokeStyle = '#ffe090'; g.lineWidth = 2.6; g.stroke(wings);
    }
    for (const [r, fill] of [[35, '#342216'], [32, '#f9d486'], [29, mode === 'heavy' ? '#7e2215' : '#392922']] as const) {
      g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fillStyle = fill; g.fill();
    }
    g.scale(.73, .73);
    g.translate(-32, -32);
    const path = new Path2D(shape);
    const grad = g.createLinearGradient(0, 8, 13, 60);
    grad.addColorStop(0, '#fff9da'); grad.addColorStop(.46, color); grad.addColorStop(.8, color); grad.addColorStop(1, '#48342a');
    g.lineWidth = 4; g.strokeStyle = '#281622'; g.stroke(path);
    g.fillStyle = grad; g.fill(path);
    g.strokeStyle = '#fff8c7'; g.lineWidth = 1.5; g.stroke(path);
    g.lineWidth = 2.4; g.strokeStyle = '#53342b'; g.stroke(new Path2D(cut));
  }));
  return key;
}

export function warning(scene: Phaser.Scene, id: string, intent: 'charge' | 'heavy', x: number, top: number, m: number) {
  const art = signatures[id];
  if (!art) return;
  const d = Math.max(36, Math.min(56, m * .61)) * (intent === 'heavy' ? 1.17 : 1);
  return scene.add.image(x, Math.max(d * .58, top - d * .46), texture(scene, id, art, intent)).setDepth(4.9).setDisplaySize(d, d);
}

type Stroke = { reach: number; copies: number };
/** 大小單位為公尺。已在 BattleScene 另有演出的七招不重複派發。 */
export const strokes: Readonly<Partial<Record<string, Stroke>>> = {
  'decoy-duck': { reach: .92, copies: 1 }, weathercock: { reach: 1.14, copies: 1 },
  'curl-fern': { reach: .93, copies: 1 }, 'boundary-stone': { reach: 1.21, copies: 1 },
  'sled-deer': { reach: 1.31, copies: 1 }, 'snow-gauge': { reach: 1.57, copies: 1 },
  'lost-punt': { reach: 1.42, copies: 1 }, 'bell-wether': { reach: .87, copies: 3 },
  'stray-chart': { reach: 1.6, copies: 1 }, 'lone-plough': { reach: 1.25, copies: 1 },
  'cape-watcher': { reach: .94, copies: 3 }, 'blank-signpost': { reach: 1.37, copies: 2 },
  'still-well': { reach: .9, copies: 3 }, 'loose-paver': { reach: .79, copies: 5 },
  'beam-giant': { reach: .76, copies: 5 }, 'lamp-moth': { reach: .59, copies: 4 },
  'scraped-sheep': { reach: 1.04, copies: 1 }, 'river-serpent': { reach: 1.18, copies: 4 },
  'waiting-boots': { reach: .52, copies: 4 }, 'scale-sentinel': { reach: 1.42, copies: 1 },
  'star-hound': { reach: .66, copies: 4 }, 'quill-harpy': { reach: .9, copies: 5 },
  'tide-choir': { reach: 1.03, copies: 3 }, 'last-footprint': { reach: .58, copies: 5 },
  'pass-latch': { reach: 1.54, copies: 1 }, 'absent-slip': { reach: .68, copies: 5 },
  'door-keeper': { reach: 1.08, copies: 2 }, 'nodding-gavel': { reach: 1.25, copies: 1 },
  'leaning-wall': { reach: 1.15, copies: 3 },
  'stone-ox': { reach: 1.36, copies: 5 }, 'straw-guard': { reach: 1.96, copies: 1 },
  'parchment-wyvern': { reach: 1.18, copies: 3 }, 'gate-gargoyle': { reach: 1.48, copies: 1 },
  'grain-measure': { reach: 1.33, copies: 1 }, 'loose-page': { reach: .74, copies: 6 },
  'fog-bell': { reach: 1.9, copies: 3 }, 'chest-mimic': { reach: 1.61, copies: 1 },
  'old-treant': { reach: 1.25, copies: 4 }, 'prow-siren': { reach: .74, copies: 5 },
  'hollow-armor': { reach: 1.86, copies: 1 }, 'ink-wraith': { reach: 1.23, copies: 5 },
  'windless-griffin': { reach: 1.16, copies: 4 }, 'torn-banner': { reach: 1.02, copies: 3 },
  'barnacle-knight': { reach: 1.42, copies: 4 }, 'bridge-colossus': { reach: 1.53, copies: 3 },
};

type Point = { x: number; y: number };
/** 使用一條時鐘，最大六片。與原有 140ms 命中點同步，不接管傷害、鏡頭或音效。 */
export function signatureStrike(scene: Phaser.Scene, id: string, m: number, from: Point, target: Point, floor: number, blocked: boolean) {
  const stroke = strokes[id], art = signatures[id];
  if (!stroke || !art) return;
  const { copies, reach } = stroke;
  const key = texture(scene, id, art, 'cast');
  const parts = Array.from({ length: copies }, () => scene.add.image(from.x, from.y, key).setDepth(5.8).setVisible(false));
  const clock = { ms: 0 };
  let landed = false, done = false;
  const draw = () => {
    const ms = Math.max(landed ? 140 : 0, clock.ms);
    const fly = Math.min(1, ms / 140), fade = Math.max(0, ms - 140) / 210;
    for (let i = 0; i < copies; i++) {
      const part = parts[i]!, lane = i - (copies - 1) / 2, side = i % 2 ? -1 : 1;
      const t = Math.max(0, (fly - .05 * i) / (1 - .05 * i));
      const arc = 4 * t * (1 - t);
      const rise = 1 - (1 - t) ** 2;
      let x = from.x + (target.x - from.x) * t, y = from.y + (target.y - from.y) * t;
      let size = reach * (.38 + .62 * rise), angle = 0;
      switch (id) {
        // 跟著對手預告的動作走。每個分身的 t 已錯開，格擋和消散由下方統一收尾。
        case 'decoy-duck':
          y = floor - m * (.30 * size + .11 * arc); angle = -.24 * arc; break;
        case 'weathercock':
          angle = -2 * Math.PI * t - fade; y -= m * .62 * arc; break;
        case 'curl-fern':
          y = floor - m * (.42 * size + .74 * arc); angle = -2 * Math.PI * t; break;
        case 'boundary-stone':
          x = from.x + (target.x - from.x) * t * t;
          y = floor - m * .35 * size; angle = -.36 * t; break;
        case 'sled-deer':
          y = floor - m * (.4 * size + .47 * arc); angle = 1.3 * (1 - t) - .36 * fade; break;
        case 'snow-gauge':
          angle = -.35 - 1.23 * t * t; y -= .4 * m * arc; break;
        case 'lost-punt':
          y = floor - m * (.26 * size + .4 * arc); angle = .5 * arc - .23 * t; break;
        case 'bell-wether':
          x += .36 * i * m; y += m * (.16 * Math.sin(6 * t + i) - i * .11);
          size *= 1 - .22 * i; angle = .62 * Math.sin(7 * t + i); break;
        case 'stray-chart':
          y -= 1.13 * m * arc; angle = -.88 * (1 - t); size *= .52 + .48 * t; break;
        case 'lone-plough':
          y = floor - m * (.3 * size + .05 * Math.sin(10 * t)); angle = -.26 * t; break;
        case 'cape-watcher':
          x += m * lane * .33 * t; y -= m * (arc * (1.2 + .2 * lane) - .37 * fade);
          angle = side * .9 * t; break;
        case 'blank-signpost':
          angle = side * (2 * Math.PI * t + fade); y += m * lane * .48; break;
        case 'still-well':
          x += m * .23 * i; y += m * lane * (.28 + .22 * t); size *= .75 + .45 * (t + fade); break;
        case 'loose-paver':
          x += m * .32 * i; y = floor - m * (.28 + (.39 + .12 * i) * arc);
          angle = -Math.PI * t; break;
        case 'beam-giant':
          x += lane * m * .34 * t; y -= m * (arc * (1.16 + .24 * side) - .35 * fade);
          angle = side * (t * 2.1 + fade); break;
        case 'lamp-moth':
          x += m * arc * side * .34; y += m * (arc * Math.sin(i + 7 * t) * .46 + lane * .25 * t);
          angle = side * (.44 * arc + fade); break;
        case 'scraped-sheep':
          y = floor - m * (.5 * size + arc * .32); angle = -Math.PI * 2 * t - fade; break;
        case 'river-serpent':
          x += m * .3 * i; y = floor - m * (.44 + .24 * Math.sin(t * 6 - i) - .18 * fade);
          angle = .34 * Math.sin(i - t * 6); break;
        case 'waiting-boots':
        case 'last-footprint':
          x += m * .29 * i; y = floor - m * (.18 + .09 * side + arc * (id === 'waiting-boots' ? .42 : .12));
          angle = -.96 + side * .23; break;
        case 'scale-sentinel':
          y -= m * arc * 1.3; angle = (1 - t) * .46; break;
        case 'star-hound':
          x += m * .33 * i; y -= m * (arc * .94 + i * .13); size *= 1 - i * .17;
          angle = 1.5 * t; break;
        case 'quill-harpy':
          x += lane * m * .26 * t; y -= m * arc * (1.05 + .12 * i);
          angle = (1 - t) * .93 + lane * .14; break;
        case 'tide-choir':
          y += m * (.3 * lane + arc * .25 * Math.sin(5 * t + i)); size *= .8 + fade * .5;
          angle = lane * .19; break;
        case 'pass-latch':
          y -= m * arc * .73; angle = (1 - t) * 1.25; break;
        case 'absent-slip':
          x += m * (.26 * lane * t + .15 * side * arc); y += m * (fade * .42 - arc * (.62 + i * .14));
          angle = side * (t * 1.21 + fade * .71); break;
        case 'door-keeper':
          x += m * side * .46 * rise; angle = side * .64 * rise; break;
        case 'nodding-gavel':
          y -= m * arc * 1.12; angle = 1.57 - t * t * 2.4 + .4 * fade; break;
        case 'leaning-wall':
          x += m * .34 * i; y = floor - m * (.39 + .18 * i + arc * .31);
          angle = -1.38 * t * t + i * .18; break;
        case 'stone-ox':
          x = from.x + (target.x - from.x) * t * (1 - i * .17);
          y = floor - m * (.02 + .05 * (1 - i / copies) + .04 * fade);
          size *= 1 - .13 * i; angle = side * .11; break;
        case 'straw-guard':
          x += m * .47; y -= m * arc * .08; angle = -.07 + fade * .28; break;
        case 'parchment-wyvern':
          y += m * (.23 * lane * t - arc * .78 + .34 * fade);
          angle = arc * .2 - t * .57 + lane * .15; break;
        case 'gate-gargoyle':
          y += m * (fade * .48 - arc * .6); angle = .8 - t * .58; break;
        case 'grain-measure':
          x = from.x + (target.x - from.x) * rise;
          y += m * (fade * .56 - arc * 1.34); angle = t * Math.PI * 2; break;
        case 'loose-page': {
          const a = Math.PI * (t + fade + 2 * i / copies);
          x += m * Math.cos(a) * .52; y += m * Math.sin(a) * .57;
          angle = a * 1.5; break;
        }
        case 'fog-bell':
          size *= (1 + fade * .3) * (1 - i * .17);
          x += m * (.15 + .29 * i) * t; break;
        case 'chest-mimic':
          y -= m * arc * .87; angle = Math.PI * (t - 1); size *= 1 - fade * .42; break;
        case 'old-treant':
          x += m * .35 * i; y = floor - size * .27;
          size *= .94 - .14 * i; angle = .22 * side - fade * .42; break;
        case 'prow-siren':
          x += m * .22 * i; y += m * (.45 * Math.sin(4.8 * t + i * 1.44) - fade * .63); angle = side * .29; break;
        case 'hollow-armor':
          y -= m * arc * .85; angle = (t - 1) * 1.93 - fade * .52; break;
        case 'ink-wraith':
          y += m * (.21 * lane * t - arc * (.55 + lane * .18) + fade * fade * .54);
          x += m * side * (.21 + fade * .20); angle = i + t * 4;
          size *= (1 - Math.abs(lane) * .25) * (1 + fade * .58); break;
        case 'windless-griffin':
          y += m * (.24 * lane * t - arc * (1 + lane * .11) + fade * .28);
          x += m * Math.abs(lane) * .18; angle = t * -.5 + lane * .23 + fade * 1.6; break;
        case 'torn-banner':
          x += m * .37 * i; y += m * (.13 * Math.sin(t * 8 + i) + .30 * lane);
          angle = side * .14; break;
        case 'barnacle-knight':
          x += m * .37 * i; y = floor - size * (.48 + .18 * Math.sin(i + t * 5)) + fade * m * .22;
          angle = .31 * Math.sin(i - t * 4); break;
        case 'bridge-colossus':
          x = from.x + (target.x - from.x) * t * t + m * .50 * i;
          y += m * (.24 * side * t - .24 * fade); angle = side * (.24 * arc + .45 * fade); break;
      }
      // 盾前旋轉時也不穿透。格擋後向右彈，未擋則順著力道散開。
      const d = size * m;
      if (blocked) x = Math.max(x, target.x + d * .44) + m * .4 * fade;
      else x -= m * .25 * fade;
      part.setVisible(t > 0).setPosition(x, y).setDisplaySize(d, d).setRotation(angle)
        .setAlpha(Math.min(.94, t * 5, 1 - fade * fade));
    }
  };
  scene.tweens.add({ targets: clock, ms: 350, duration: 350, onUpdate: draw,
    onComplete: () => { done = true; for (const part of parts) part.destroy(); } });
  // 慢幀時，位移的首幀有機會晚於場景計時器。顯示傷害時要先抵達，下一幀也不倒退。
  return () => { if (!done && clock.ms < 140) { landed = true; draw(); } };
}
