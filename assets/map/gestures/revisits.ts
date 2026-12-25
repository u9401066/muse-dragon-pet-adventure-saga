import type { Zone, ZoneObject } from '../../../src/content/schema.ts';

/** 只認畫面上真正留下的物件。有人或任務佔住了位置，就不朝空地做動作。 */
type Action = 'count' | 'listen' | 'polish' | 'inspect' | 'sneeze';
type Rule = readonly [who: string, trace: string, action: Action];
export const routines: Readonly<Record<string, readonly Rule[]>> = {
  millstone: [
    ['thomas', 'tr-wall-76', 'count'], ['thomas', 'tr-wall-charcoal', 'inspect'],
    ['thomas', 'tr-cat-bucket', 'inspect'], ['thomas', 'tr-long-table', 'count'],
    ['bram', 'tr-mill-notches', 'count'], ['rose', 'tr-sill-flowers', 'inspect'],
  ],
  'three-lamps-harbor': [
    ['hank', 'tr-pier-bowl', 'inspect'], ['hank', 'tr-red-buoys', 'count'],
    ['arno', 'tr-tag-line', 'listen'], ['arno', 'tr-fourth-berth', 'inspect'],
    ['finn', 'tr-saved-bed', 'count'], ['finn', 'tr-mothers-lamp', 'polish'],
  ],
  'silent-granary': [
    ['bart', 'tr-salt-bell', 'listen'], ['bart', 'tr-half-bench', 'inspect'],
    ['mira', 'tr-three-knots', 'count'],
  ],
  'thunder-cliff': [
    ['ike', 'tr-two-lamps', 'sneeze'], ['ruben', 'tr-two-hammers', 'inspect'],
    ['ruben', 'tr-weather-bill', 'count'], ['cairn-man', 'tr-day-lamp', 'inspect'],
  ],
  'crossroads-inn': [['rowan', 'tr-ducks', 'count'], ['rowan', 'tr-own-straw', 'inspect']],
  'sealed-library': [
    ['cyrus', 'tr-young-bird', 'listen'],
    ['becca', 'tr-judge-bowl', 'inspect'], ['becca', 'tr-two-lids', 'count'],
  ],
};

type Cue = { action: Action; x: number; y: number; trace: string };
export const CYCLE = 7200;
const scenes = new WeakMap<Zone, Map<string, Cue[]>>();

/** viewOf 每次換內容都會給新的鎮圖。進入該圖時只找一次，換檔不沿用。 */
function compile(zone: Zone) {
  const plans = new Map<string, Cue[]>();
  scenes.set(zone, plans);
  const rules = routines[zone.id];
  if (!rules) return plans;
  const visible = new Map<string, readonly [number, number]>();
  for (const o of zone.objects as ZoneObject[]) {
    if (o.buried) continue;
    if (o.id === 'granary' && o.wall) visible.set(o.wall.strike ? 'tr-wall-76' : 'tr-wall-charcoal',
      [o.at[0] + 1, o.at[1]]);
    if (o.id.startsWith('tr-')) visible.set(o.id, o.at);
    for (const t of o.left ?? []) if (t.sprite) visible.set(t.id, [t.at?.[0] ?? o.at[0], o.at[1] + (o.size?.[1] ?? 1) - 1]);
  }
  for (const [who, trace, action] of rules) {
    const at = visible.get(trace);
    if (!at) continue;
    // 同一個人有兩件事時輪流看。各人錯開時間，免得整條街同時回頭。
    const plan = plans.get(who) ?? [];
    plan.push({ x: at[0], y: at[1], trace, action });
    plans.set(who, plan);
  }
  return plans;
}

/** 巡街的鎮民只在原有停步時間內動作，且要走到物件附近。 */
export function errand(zone: Zone, who: string, col: number, row: number, time: number) {
  const plan = (scenes.get(zone) ?? compile(zone)).get(who);
  if (!plan) return;
  const start = Math.floor(time / CYCLE);
  for (let i = 0; i < plan.length; i++) {
    const cue = plan[(start + i) % plan.length]!;
    if ((cue.x - col) ** 2 + (cue.y - row) ** 2 <= 16) return cue;
  }
}

function pulse(t: number, start: number, length: number) {
  const f = (t - start) / length;
  return f <= 0 || f >= 1 ? 0 : Math.sin(Math.PI * f) ** 2;
}

/** 以腳底為軸。側身微傾、數到第三下停住、聽見聲音時稍微往後仰。 */
function lean(kind: Action, t: number) {
  if (t <= 0 || t >= 1930) return 0;
  switch (kind) {
    case 'count': return .052 * (pulse(t, 0, 370) + pulse(t, 460, 370) + pulse(t, 940, 460));
    case 'listen': return .082 * pulse(t, 0, 650) - .046 * pulse(t, 620, 1060);
    case 'polish': return .07 * pulse(t, 0, 1800) + .046 * (pulse(t, 240, 400) + pulse(t, 750, 400) + pulse(t, 1260, 400));
    case 'inspect': return .105 * pulse(t, 120, 1810);
    case 'sneeze': return -.054 * pulse(t, 0, 660) + .122 * pulse(t, 620, 360) + .041 * pulse(t, 1050, 550);
  }
}

export interface Turn { dx: number; dy: number; rotation: number }

/** 沿用場景時鐘與三向立牌。轉身期間不改腳點、大小、碰撞或原有停留長度。 */
export function turnTo(out: Turn, cue: Cue, col: number, row: number, elapsed: number) {
  const dx = cue.x - col, dy = cue.y - row;
  const side = dx < 0 ? -1 : 1;
  out.dx = 0; out.dy = 1; out.rotation = 0;
  if (elapsed >= 0 && elapsed < 3300) {
    if (dy < 0 && (elapsed < 220 || elapsed >= 3080)) {
      out.dx = side; out.dy = 0;
    } else {
      out.dx = dx; out.dy = dy;
      out.rotation = side * lean(cue.action, elapsed - 280);
    }
  }
}
