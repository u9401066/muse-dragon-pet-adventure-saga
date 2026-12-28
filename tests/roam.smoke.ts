/** 野外的失名者自己走過來（src/engine/roam）：用一張自己畫的小地圖守住規則，不靠還會改的王國地形 */
import { expect, test } from 'bun:test';
import { aids, answered, diceOf, eligible, fitted, footing, fresh, inTown, lost, practiceNear, rehome, restAt, Roam, settles, TUNE, won, type Body, type Cast, type Country, type Happening, type Kind, type Land, type Now, type Rate, type Road, type Shun } from '../src/engine/roam/index.ts';
import { comeSpeed } from '../src/engine/roam/body.ts';
import { Nests } from '../src/engine/roam/nests.ts';
import { Shuns } from '../src/engine/roam/land.ts';
import { paceOf, SCALE, STROLL, type Pt } from '../src/engine/realm.ts';

const { abs, cos, hypot, max, min, PI, sin } = Math;
/** 小地圖：一條左右走的大道、一條上下走的大道、一條出海的航線；有樹林、水塘和山壁 */
const flat = (x: number) => 100 + 14 * sin(x / 40), tall = (y: number) => 300 + 10 * sin(y / 30);
const ground = (x: number, y: number): string => {
  if (x < 0 || y < 0 || x > 700 || y > 420) return '^';
  if (x > 520) return abs(y - flat(x)) < 7 ? 'b' : '~';
  if (abs(y - flat(x)) < 0.82 || abs(x - tall(y)) < 0.82) return '=';
  if (hypot(((x + 20) % 90) - 45, ((y + 5) % 70) - 35) < 6) return '^';
  return sin(x / 25) + cos(y / 19) > 0.7 ? 't' : '.';
};
const line = (n: number, f: (i: number) => Pt): Pt[] => Array.from({ length: n }, (_, i) => f(i));
const roads: Road[] = [
  { id: 'flat', pts: line(125, (i) => [10 + i * 4, flat(10 + i * 4)]) },
  { id: 'tall', pts: line(95, (i) => [tall(20 + i * 4), 20 + i * 4]) },
  { id: 'sail', pts: line(40, (i) => [524 + i * 4, flat(524 + i * 4)]) },
];
const shuns: Shun[] = [
  { at: [10, flat(10)], kind: 'town' }, { at: [506, flat(506)], kind: 'town' }, { at: [160, flat(160)], kind: 'station' }, { at: [230, flat(230) + 5], kind: 'story' },
  { at: [380, flat(380)], kind: 'bridge' }, { at: [420, flat(420) - 4], kind: 'sight' }, { at: [100, flat(100) + 5], kind: 'wagon' }, { at: [60, flat(60) - 6], kind: 'animal' },
];
const land: Land = { at: footing(ground, paceOf), habitat: (x, y) => ({ t: 'wood', b: 'sea', '~': 'sea' })[ground(x, y)] ?? 'field' };
const country: Country = { land, roads, shuns };
const kind = (id: string, breath: string, haunts: Record<string, number>, more: Partial<Kind> = {}): Kind => ({ id, breath, haunts, from: 3, time: 'any', gait: 'walk', ...more });
const kinds: Kind[] = [
  kind('ox', 'stone', { field: 3 }), kind('knight', 'wild', { field: 3 }, { time: 'day' }), kind('duck', 'sea', { field: 2 }, { time: 'day' }), kind('chest', 'relic', { field: 1, wood: 2 }, { gait: 'hop' }),
  kind('treant', 'wild', { wood: 3 }), kind('worm', 'paper', { wood: 2, field: 1 }), kind('blot', 'paper', { wood: 2, field: 1 }, { time: 'night' }), kind('hound', 'stone', { wood: 1, field: 1 }, { sign: true }),
  kind('siren', 'sea', { sea: 3 }, { gait: 'swim' }), kind('moth', 'relic', { sea: 2 }, { gait: 'float' }), kind('late', 'relic', { field: 9, wood: 9 }, { from: 7 }),
];
const cast: Cast = { kinds: eligible(kinds, 3, () => true) };
const make = (seed = 'a', c: Cast = cast) => { const r = new Roam(country, diceOf(seed), c); r.prepare(); return r; };
/** 畫面左右、上下各看得到幾單位：直拿的手機、橫放 844×390 */
type Screen = readonly [w: number, h: number, /** 被任務列、按鈕列蓋住幾單位；露出半個身體才算看得到 */ top?: number, bottom?: number];
const TALL: Screen = [3.55, 7.65], WIDE: Screen = [7.7, 3.55], DT = 0.05;
/** 真的量出來的 844×390：遊戲框寬 480，一單位 32 像素，看得比較遠，但是上下各有一條被蓋住 */
const LAND: Screen = [7.6, 6.15, 2.5, 3.9];
const eye = (x: number, y: number, [w, h]: Screen = TALL) => ({ left: x - w, right: x + w, top: y - h, bottom: y + h });
const bare = (x: number, y: number, [w, h, top = 0, bottom = 0]: Screen) => ({ left: x - w, right: x + w, top: y - h + top, bottom: y + h - bottom });
const at = (x: number, y: number, vx = 0, vy = 0, more: Partial<Now> = {}): Now => ({ kid: { x, y, vx, vy }, view: eye(x, y), rate: 'rare', night: false, held: false, ready: () => true, ...more });

type Mind = 'walk' | { react: number; think: number; shake: number; miss: number } | 'hunt';
/** 還在學的孩子，每一隻都有看到 */
const LEARNER = { react: 1.6, think: 0.8, shake: 0.7, miss: 0 };
/**
 * 讓一個孩子在路上來回走，每一格都檢查規則。孩子在平面上走，不是貼著路。
 * 躲的手腳和規則定稿的模擬一樣：反應慢、隔一陣子才想一次、方向會偏。
 */
function journey(roam: Roam, seed: string, road: Road, mind: Mind, rate: Rate, trips = 4, night = false, screen: Screen = TALL) {
  const dice = diceOf(`${seed}/孩子`), log: string[] = [], seen: number[] = [];
  let [x, y] = road.pts[0]!, clock = 0, came = 0, caught = 0, sought = 0, n = 0, freed = -Infinity, wrong = 0, dodged = 0;
  const left = new Map<string, number>(), tried = new Map<string, number>();
  /** 每一隻抬著頭、孩子也看得到牠，幾秒了 */
  const glance = new Map<string, number>();
  type Spot = { x: number; y: number };
  let last = new Map<string, Spot & { mate: Spot | null }>();
  roam.arrive('load', rate);
  for (let t = 0; t < trips; t++) {
    const pts = t % 2 ? [...road.pts].reverse() : road.pts;
    let i = 1, aware = 0, think = 0, stuck = 0, dir: readonly [number, number] | null = null;
    while (i < pts.length && n < 200_000) {
      while (i < pts.length && hypot(pts[i]![0] - x, pts[i]![1] - y) < 2.4) i++;
      const goal = pts[min(i, pts.length - 1)]!, foe = roam.coming;
      let tx = goal[0] - x, ty = goal[1] - y;
      const [gx, gy] = [tx, ty], open = bare(x, y, screen), sees = (b: Body) => b.x > open.left && b.x < open.right && b.y > open.top && b.y < open.bottom;
      if (mind === 'hunt') {
        // 找八秒還碰不到（中間隔著山壁或水）就算了，繼續走
        const prey = [...roam.bodies.values()].filter((b) => sees(b) && b.mood !== 'asleep' && b.mood !== 'home' && b.wary === 0 && (tried.get(b.nest.key) ?? 0) < 8 && land.at(b.x, b.y).wet === land.at(x, y).wet).sort((a, b) => hypot(a.x - x, a.y - y) - hypot(b.x - x, b.y - y))[0];
        if (prey) { tx = prey.x - x; ty = prey.y - y; tried.set(prey.nest.key, (tried.get(prey.nest.key) ?? 0) + DT); }
      } else if (mind !== 'walk' && foe && sees(foe) && dice(foe.nest.key, t, 'miss') >= mind.miss) {
        aware += DT;
        if (aware > mind.react && (think -= DT) <= 0 && hypot(foe.x - x, foe.y - y) < 5) {
          think = mind.think;
          let best = -Infinity;
          for (let a = 0; a < 16; a++) {
            const cx = cos((a * PI) / 8), cy = sin((a * PI) / 8);
            let px = x, py = y, fx = foe.x, fy = foe.y, close = 9, blocked = 0;
            for (let s = 0; s < 10; s++) {
              const v = TUNE.kid * (land.at(px, py).pace || 1) * 0.2, next = land.at(px + cx * v, py + cy * v);
              if (next.pace && next.wet === land.at(px, py).wet) { px += cx * v; py += cy * v; } else blocked++;
              const d = hypot(px - fx, py - fy) || 1, w = comeSpeed(land.at(fx, fy).pace || 1, land.at(px, py).pace || 1) * 0.2;
              fx += ((px - fx) / d) * w; fy += ((py - fy) / d) * w; close = min(close, d);
            }
            const score = min(close, 2.2) + (0.25 * (cx * gx + cy * gy)) / (hypot(gx, gy) || 1) - blocked * 0.05;
            if (score > best) { best = score; dir = [cx, cy]; }
          }
          const off = (dice(n, 'wob') - 0.5) * 2 * mind.shake, [ax, ay] = dir as readonly [number, number];
          dir = [ax * cos(off) - ay * sin(off), ax * sin(off) + ay * cos(off)];
        }
        if (dir) [tx, ty] = dir;
      } else { aware = think = 0; dir = null; }
      const v = TUNE.kid * (land.at(x, y).pace || 1), d = hypot(tx, ty) || 1;
      let vx = (tx / d) * v, vy = (ty / d) * v;
      if (land.at(x + vx * DT, y + vy * DT).pace) { x += vx * DT; y += vy * DT; stuck = 0; }
      else { vx = vy = 0; if ((stuck += DT) > 1.5) { [x, y] = goal; stuck = 0; } }
      clock += DT; n++;
      const now = at(x, y, vx, vy, { rate, night, view: eye(x, y, screen), clear: bare(x, y, screen) }), before = roam.quiet, had = roam.coming, events: readonly Happening[] = roam.step(DT, now), view = now.view;
      const inView = (b: { x: number; y: number }, more = 0) => b.x > view.left - more && b.x < view.right + more && b.y > view.top - more && b.y < view.bottom + more;
      const { clear } = now, shown = (b: { x: number; y: number }) => b.x > clear!.left && b.x < clear!.right && b.y > clear!.top && b.y < clear!.bottom;
      // 每一格都要守住的事
      if ([...roam.bodies.values()].filter((b) => b.mood === 'notice' || b.mood === 'come').length > 1) wrong++;
      const pace = land.at(x, y).pace;
      if (had && had === roam.coming && pace && hypot(had.dx, had.dy) / DT > 0.77 * TUNE.kid * pace + 1e-9) wrong++;
      // 一對的，跟班也不能在畫面裡冒出來或不見
      const either = (b: Spot & { mate: Spot | null }) => inView(b) || (!!b.mate && inView(b.mate));
      for (const [key, b] of roam.bodies) if (!last.has(key) && either(b)) wrong++;
      for (const [key, b] of last) if (!roam.bodies.has(key) && either(b)) wrong++;
      for (const [key, b] of roam.bodies) if (b.mood === 'notice') glance.set(key, (b.age <= DT ? 0 : glance.get(key) ?? 0) + (shown(b) ? DT : 0));
      last = new Map([...roam.bodies].map(([k, b]) => [k, { x: b.x, y: b.y, mate: b.mate && { x: b.mate.x, y: b.mate.y } }]));
      for (const e of events) {
        const { key } = e.body.nest;
        log.push(`${n} ${e.type} ${key} ${e.body.kind.id}`);
        // 短音和光圈跟著 notice，所以牠要在畫面裡
        if (e.type === 'notice') { came++; if (!shown(e.body)) wrong++; if (before > DT + 1e-9 || clock - freed < TUNE.quiet.after[rate as 'rare'] - DT * 2) wrong++; }
        if (e.type === 'quit') { dodged++; freed = clock; left.set(key, clock); }
        if (e.type !== 'touch') continue;
        if (e.sought) sought++; else { caught++; seen.push(e.body.seen); if (e.body.seen < (land.at(x, y).wet ? TUNE.fair.sea : TUNE.fair.land) || !inView(e.body)) wrong++;
          // 沒看到牠抬頭，就不會碰到
          if (glance.get(key)! < TUNE.glance - DT * 1.5) wrong++; }
        // 躲掉的那一隻，150 走路秒內不會自己再追上來
        if (!e.sought && clock - (left.get(key) ?? -Infinity) < TUNE.again.secs) wrong++;
        if (shuns.some((s) => s.kind === 'town' && hypot(s.at[0] - x, s.at[1] - y) < 10)) wrong++;
        roam.resolve('won', rate); freed = clock; last.delete(key); tried.delete(key);
      }
    }
  }
  return { log, clock, came, caught, sought, dodged, wrong, seen: seen.sort((a, b) => a - b) };
}
const sum = (list: ReturnType<typeof journey>[]) => list.reduce((a, b) => ({ clock: a.clock + b.clock, came: a.came + b.came, caught: a.caught + b.caught, sought: a.sought + b.sought, wrong: a.wrong + b.wrong, seen: [...a.seen, ...b.seen].sort((p, q) => p - q) }), { clock: 0, came: 0, caught: 0, sought: 0, wrong: 0, seen: [] as number[] });
const many = (mind: Mind, rate: Rate, days = 8, ways = roads, screen = TALL, c = cast) => sum(line(days, (i) => [i, 0]).flatMap(([day]) => ways.map((r) => journey(make(`第${day}天`, c), `第${day}天`, r, mind, rate, 4, false, screen))));

test('每一種地面的組合，牠都比孩子慢；孩子的腳程和王國的一樣', () => {
  expect(TUNE.kid).toBe(STROLL / SCALE);
  const paces = ['=', '.', 't', 'b'].map(paceOf);
  for (const foe of [...paces, 1]) for (const kid of paces) expect(comeSpeed(foe, kid) / (TUNE.kid * kid)).toBeLessThan(0.77);
});

test('不躲的孩子：三檔的間隔照規則，看得到牠過來才開打，每一格都守規矩', () => {
  const [rare, normal, often] = (['rare', 'normal', 'often'] as const).map((r) => many('walk', r));
  for (const r of [rare!, normal!, often!]) expect(r.wrong).toBe(0);
  const gap = (r: typeof rare) => r!.clock / (r!.caught + r!.sought);
  expect(gap(rare)).toBeWithin(150, 230); expect(gap(normal)).toBeWithin(85, 145); expect(gap(often)).toBeWithin(50, 100);
  const { seen } = often!;
  expect(seen[Math.floor(seen.length * 0.1)]!).toBeGreaterThanOrEqual(1.5);
}, 20_000);

test('想躲就躲得掉：還在學的孩子每一隻都有看到的話，陸上和船上碰到的都不超過一成', () => {
  // 橫放的上下只看得到三個半單位，最難躲。LAND 是扣掉任務列以後的真手機
  for (const [ways, days, screen] of [[roads.slice(0, 2), 10, TALL], [roads.slice(2), 24, TALL], [roads.slice(0, 2), 10, WIDE], [roads.slice(0, 2), 10, LAND]] as const) {
    const r = many(LEARNER, 'often', days, [...ways], screen);
    expect(r.wrong).toBe(0); expect(r.came).toBeGreaterThan(150);
    expect(r.caught / r.came).toBeLessThanOrEqual(0.1);
  }
}, 20_000);

test('自己走過去可以一直打，還是一次一隻', () => {
  const r = many('hunt', 'rare', 4);
  expect(r.wrong).toBe(0); expect(r.sought).toBeGreaterThan(20);
}, 20_000);

test('旁邊擠滿了也只有一隻過來，別隻照樣閒晃', () => {
  const { gap, rest, spread } = TUNE.nest, most = TUNE.most, { often } = TUNE.quiet.after;
  try {
    Object.assign(TUNE.nest, { gap: 2, rest: 1, spread: 0.5 }); TUNE.most = 20; TUNE.quiet.after.often = 0;
    const roam = make('擠'); let crowd = 0;
    for (let x = 20; x < 480; x += 1.72 * DT) {
      for (const e of roam.step(DT, at(x, flat(x), 1.72, 0, { rate: 'often' }))) if (e.type === 'touch') roam.resolve('won', 'often');
      const up = [...roam.bodies.values()].filter((b) => b.mood === 'notice' || b.mood === 'come');
      expect(up.length).toBeLessThanOrEqual(1);
      if (up.length && roam.bodies.size > 4) crowd++;
    }
    expect(crowd).toBeGreaterThan(500);
  } finally { Object.assign(TUNE.nest, { gap, rest, spread }); TUNE.most = most; TUNE.quiet.after.often = often; }
});

test('同一個種子每次都一樣；一次排完和一格排一點，住處也一樣；換一天就不同', () => {
  const run = (seed: string) => journey(make(seed), 's', roads[0]!, 'walk', 'often', 2).log;
  expect(run('甲')).toEqual(run('甲')); expect(run('甲')).not.toEqual(run('乙'));
  const homes = (budget: number) => { const n = new Nests(land, new Shuns(shuns), diceOf('甲'), roads); while (!n.done) n.advance(budget); for (let x = 0; x < 700; x += 24) for (let y = 0; y < 400; y += 24) n.around(x, y, 12, (q) => { if (!n.all.includes(q)) n.all.push(q); }); return n.all.map((q) => [q.key, ...q.home, q.habitat]); };
  expect(homes(40)).toEqual(homes(Infinity));
});

test('住處避開城鎮、小站、見聞、田車與動物，站得住、不在路上、彼此隔得夠遠', () => {
  const all: { key: string; home: Pt; wet: boolean }[] = [];
  const n = new Nests(land, new Shuns(shuns), diceOf('住處'), roads); n.advance(Infinity);
  for (let x = 0; x < 700; x += 24) for (let y = 0; y < 400; y += 24) n.around(x, y, 1, (q) => { if (!all.includes(q)) all.push(q); });
  expect(all.filter((q) => q.key.startsWith('wild')).length).toBeGreaterThan(20); expect(n.all.length).toBeGreaterThan(20);
  expect(all.some((q) => q.wet)).toBe(true);
  for (const q of all) {
    for (const s of shuns) expect(hypot(q.home[0] - s.at[0], q.home[1] - s.at[1])).toBeGreaterThan(TUNE.shun[s.kind]);
    for (const o of all) if (o !== q) expect(hypot(q.home[0] - o.home[0], q.home[1] - o.home[1])).toBeGreaterThanOrEqual(TUNE.nest.gap - 1e-9);
    const f = land.at(...q.home); expect(f.road).toBe(false); expect(f.wet || f.pace > 0).toBe(true);
  }
});

/** 站在一隻閒晃的旁邊，朝牠走 */
function meet(roam: Roam, more: Partial<Now> = {}, from: Pt = [100, flat(100)]) {
  let body: Body | undefined;
  for (let x = from[0]; x < 480 && !body; x += 0.5) { roam.step(DT, at(x, flat(x), 0, 0, more)); body = [...roam.bodies.values()].find((b) => b.mood === 'wander'); }
  const b = body!;
  let x = b.x - 3, y = b.y;
  /** 朝牠走 secs 秒，回傳發生的事 */
  const push = (secs: number, extra: Partial<Now> = {}) => { const out: string[] = []; for (let t = 0; t < secs; t += DT) { const d = hypot(b.x - x, b.y - y) || 1, vx = ((b.x - x) / d) * TUNE.kid, vy = ((b.y - y) / d) * TUNE.kid; if (d > 0.4) { x += vx * DT; y += vy * DT; } out.push(...roam.step(DT, at(x, y, vx, vy, { ...more, ...extra })).map((e) => e.type)); if (roam.fighting) break; } return out; };
  return { b, push, stand: (secs: number, extra: Partial<Now> = {}) => { const out: string[] = []; for (let t = 0; t < secs; t += DT) out.push(...roam.step(DT, at(x, y, 0, 0, { ...more, ...extra })).map((e) => e.type)); return out; } };
}
test('先離開以後，同一隻 150 走路秒內怎麼碰都不開打；站著不動不會倒數；離開再走回來才行', () => {
  const roam = make(), { b, push, stand } = meet(roam);
  roam.arrive('tab', 'rare');
  expect(push(6)).toEqual(['touch']);
  roam.resolve('left', 'rare');
  expect(b.mood).toBe('home'); expect(roam.quiet).toBe(TUNE.quiet.after.rare);
  stand(200); expect(roam.quiet).toBe(TUNE.quiet.after.rare);
  expect(push(140)).toEqual([]);
  expect(push(20)).toContain('touch');
  // 離開 4 單位以上再走回來，不用等
  roam.resolve('left', 'rare');
  for (let i = 0; i < 200; i++) roam.step(DT, at(b.nest.home[0] - 5, b.nest.home[1]));
  expect(push(8)).toEqual(['touch']);
});

test('不該開打的時候都不開打：是蛋、停住、關閉、帶路擦到、題目沒載好', () => {
  expect(meet(make(), { peace: true }).push(8)).toEqual([]);
  expect(meet(make()).push(8, { held: true })).toEqual([]);
  expect(meet(make()).push(8, { guided: true, truce: true })).toEqual([]);
  // 題目沒好：面對面等四秒，牠回家
  const slow = meet(make(), { ready: () => false }); expect(slow.push(12)).toEqual(['face', 'quit']);
  const late = meet(make(), { ready: () => false }); expect([...late.push(3.5), ...late.stand(0.2), ...late.stand(1, { ready: () => true })]).toEqual(['face', 'touch']);
  const off = make(); for (let x = 20; x < 480; x += 0.1) { off.step(DT, at(x, flat(x), 1.7, 0, { rate: 'off' })); expect(off.bodies.size).toBe(0); }
  // 牠是蛋、題目沒好、選了先別過來、快到目的地：整條路都沒有一隻抬頭
  for (const more of [{ peace: true }, { ready: () => false }, { truce: true }, { left: 10 }]) { const r = make(); for (let x = 20; x < 480; x += 0.08) for (const e of r.step(DT, at(x, flat(x), 1.7, 0, more))) expect(e.type).not.toBe('notice'); }
});

/** 沿大道走到有一隻過來 */
function chased(roam: Roam, rate: Rate = 'often', more: Partial<Now> = {}) { let x = 20; for (; x < 480; x += 1.72 * DT) if (roam.step(DT, at(x, flat(x), 1.72, 0, { rate, ...more })).some((e) => e.type === 'notice')) break; return x; }
test('放下手機躲不掉已經在追的；走進保護範圍牠就回家；選單開著牠停在原地', () => {
  const roam = make('追'), x = chased(roam), foe = roam.coming!;
  // notice 等牠進了畫面才給，這時候牠可能已經動身了
  expect(['notice', 'come']).toContain(foe.mood);
  const [fx, age] = [foe.x, foe.age];
  for (let i = 0; i < 100; i++) roam.step(DT, at(x, flat(x), 1.72, 0, { rate: 'often', held: true }));
  expect([foe.x, foe.age]).toEqual([fx, age]);
  // 停在牠面前
  const got: string[] = [];
  for (let i = 0; i < 160 && !got.length; i++) got.push(...roam.step(DT, at(foe.nest.home[0], foe.nest.home[1] + 2.6, 0, 0, { rate: 'often' })).map((e) => e.type));
  expect(got).toEqual(['touch']);
  const safe = make('追'); chased(safe);
  expect(safe.step(DT, at(160, flat(160), 1, 0, { rate: 'often' })).map((e) => e.type)).toEqual(['quit']);
  expect(safe.coming).toBeNull(); expect(safe.quiet).toBe(TUNE.quiet.after.often);
});

test('切走分頁只是停住：回來還是同一隻、同樣的距離，照樣過來', () => {
  const roam = make('追'), x = chased(roam), foe = roam.coming!, was = [foe.x, foe.y, foe.mood, foe.age];
  roam.step(DT, at(x, flat(x), 0, 0, { rate: 'often', held: true })); roam.arrive('tab', 'often');
  expect(roam.coming).toBe(foe); expect([foe.x, foe.y, foe.mood, foe.age]).toEqual(was); expect(roam.quiet).toBe(0);
  const got: string[] = [];
  for (let i = 0; i < 160 && !got.length; i++) got.push(...roam.step(DT, at(foe.nest.home[0], foe.nest.home[1] + 2.6, 0, 0, { rate: 'often' })).map((e) => e.type));
  expect(got).toEqual(['touch']);
  const calm = make(); calm.arrive('tab', 'often'); expect(calm.quiet).toBe(20);
});

/** 任務列蓋住上面，牠在後面抬頭、孩子看不到 */
const behind = (x: number, y: number): Partial<Now> => ({ rate: 'often', clear: { ...eye(x, y), top: y - 2 } });
function waiting() {
  const roam = make('追'), { b } = meet(roam); let y = b.y + 5;
  for (let i = 0; i < 200 && !roam.coming; i++) { y -= TUNE.kid * DT; expect(roam.step(DT, at(b.x, y, 0, -TUNE.kid, behind(b.x, y)))).toEqual([]); }
  expect(roam.coming).toBe(b); expect([b.mood, b.told, b.seen]).toEqual(['notice', false, 0]);
  const stand = (secs: number, more: Partial<Now> = {}) => { const got: string[] = []; for (let t = 0; t < secs; t += DT) got.push(...roam.step(DT, at(b.x, y, 0, 0, { ...behind(b.x, y), ...more })).map((e) => e.type)); return got; };
  return { roam, b, stand };
}
test('牠抬頭了、孩子還沒看到：留在原地等，不會走過來；最多等四秒就回去，不響、不用掉安靜時間，走過去還是打得到', () => {
  const { roam, b, stand } = waiting(), from = [b.x, b.y];
  expect(stand(TUNE.patience - 0.5)).toEqual([]); expect([roam.coming, b.x, b.y]).toEqual([b, ...from]);
  expect(stand(1)).toEqual([]); expect([roam.coming, roam.quiet, roam.willing(b)]).toEqual([null, 0, true]);
  // 等到一半看到了：響一聲，看夠了才動身
  const late = waiting(); late.stand(2);
  const all = { clear: eye(late.b.x, late.b.y) };
  expect(late.stand(TUNE.glance - DT * 2, all)).toEqual(['notice']); expect(late.b.mood).toBe('notice');
  late.stand(DT * 3, all); expect(late.b.mood).toBe('come');
});

test('整本書第一次：旅伴在說怎麼躲，牠多等到孩子讀得完才走過來；之後照平常', () => {
  const { roam, b, stand } = waiting(), all = { clear: eye(b.x, b.y), lesson: true };
  // 還沒看到的時候也多等一下，不會話才說到一半就回去
  expect(stand(TUNE.patience, { lesson: true })).toEqual([]); expect(b.mood).toBe('notice');
  expect(stand(TUNE.lesson.glance - DT * 2, all)).toEqual(['notice']); expect(b.mood).toBe('notice');
  stand(DT * 3, all); expect(b.mood).toBe('come');
  // 孩子就站在牠身邊：話還沒讀完，牠先停在一步外，讀完了才碰得到
  const near = (secs: number) => { const got: string[] = []; for (let t = 0; t < secs && !got.length; t += DT) got.push(...roam.step(DT, at(b.x + .5, b.y, 0, 0, { rate: 'often', lesson: true })).map((e) => e.type)); return got; };
  expect(near(TUNE.lesson.touch - b.seen - DT * 2)).toEqual([]); expect(b.seen).toBeGreaterThan(TUNE.lesson.read);
  expect(near(1)).toEqual(['touch']);
  const next = waiting(); next.stand(2, { clear: eye(next.b.x, next.b.y) }); expect(next.b.mood).toBe('come');
});

test('等到一半什麼都可能發生：每一種都放得開，後面照樣有別隻過來', () => {
  const calm: Partial<Now>[] = [{ peace: true }, { truce: true }, { rate: 'off' }];
  const patient: Partial<Now>[] = [{ ready: () => false }, { wait: true }, { slow: true }, { night: true }, { guided: true, left: 5 }, { rain: true, wind: true }];
  for (const more of [...calm, ...patient, { held: true }]) {
    const { roam, b, stand } = waiting();
    if (more.held) { stand(30, more); expect([roam.coming, b.age < 1]).toEqual([b, true]); }
    // 小龍病倒、選了先別過來、設定關掉：馬上放開。其他的最多等四秒
    stand(calm.includes(more) ? DT : TUNE.patience + DT, more.held ? {} : more); expect([more, roam.coming, roam.fighting]).toEqual([more, null, null]);
    chased(roam); expect(roam.coming).not.toBeNull();
  }
  // 人到了別的地方、換日、孩子自己找上另一隻
  const gate = waiting().roam; gate.arrive('gate', 'often'); expect(gate.coming).toBeNull();
  const next = waiting().roam; next.dawn(diceOf('隔天')); expect([next.coming, next.quiet]).toEqual([null, 0]);
  const tab = waiting(); tab.roam.arrive('tab', 'often'); tab.stand(TUNE.patience + DT); expect(tab.roam.coming).toBeNull();
});

test('任務列後面不算看得到：短音和光圈等牠走出來才放，從那時起才數夠不夠久；冒出來仍要在整個畫面外', () => {
  const roam = make('追'), cover = (x: number, y: number) => ({ ...eye(x, y), top: y - 2 });
  const { b } = meet(roam); let told = 0, touched = 0;
  // 從上面來的那一隻：站到牠正下方五單位，朝牠走
  const me = { x: b.x, y: b.y + 5 };
  for (let i = 0; i < 400 && !touched; i++) {
    // 看到牠抬頭才站住
    const still = roam.coming?.told ? 0 : -1.375;
    me.y += still * DT;
    for (const e of roam.step(DT, at(me.x, me.y, 0, still, { rate: 'often', clear: cover(me.x, me.y) }))) { if (e.type === 'notice') { expect(e.body.y).toBeGreaterThan(me.y - 2); told = i; } if (e.type === 'touch') { touched = i; expect(e.body.seen).toBeGreaterThanOrEqual(TUNE.fair.land); } }
  }
  expect(told).toBeGreaterThan(0); expect((touched - told) * DT).toBeGreaterThanOrEqual(TUNE.fair.land - DT);
});

test('小天空和提示字後面也不算看得到：不響、不動身，等不到就回去；移開以後才重新數', () => {
  const { roam, b, stand } = waiting(), open = eye(b.x, b.y + 3), all: Partial<Now> = { clear: open }, dial = (x: number, y: number) => hypot(x - b.x, y - b.y) < 0.5;
  expect(stand(TUNE.patience - 1, { ...all, hidden: dial })).toEqual([]); expect([b.mood, b.told, b.seen]).toEqual(['notice', false, 0]);
  // 蓋住的是別的地方就沒關係
  expect(stand(TUNE.glance + DT, { ...all, hidden: (x, y) => dial(x - 3, y) })).toEqual(['notice']); expect([roam.coming, b.mood]).toEqual([b, 'come']);
  const lost = waiting(); expect(lost.stand(TUNE.patience + DT, { clear: open, hidden: () => true })).toEqual([]); expect([lost.roam.coming, lost.roam.quiet, lost.roam.willing(lost.b)]).toEqual([null, 0, true]);
});

test('還沒打過第一場、小龍在休養：說得出不會開打，孩子靠近就讓開，不會一路被趕走', () => {
  const roam = make(), { b } = meet(roam), me = { x: b.x + 1.2, y: b.y };
  expect(roam.willing(b)).toBe(true);
  for (let i = 0; i < 200; i++) { me.x += (b.x - me.x) * 0.2; me.y += (b.y - me.y) * 0.2; expect(roam.step(DT, at(me.x, me.y, 0.5, 0, { peace: true }))).toEqual([]); }
  expect(roam.willing(b)).toBe(false);
  const away = hypot(b.x - b.nest.home[0], b.y - b.nest.home[1]);
  expect(away).toBeWithin(0.8, TUNE.shy.leash + 0.01);
});

test('和夥伴練習完：先緩三秒，再安靜一段；設定關掉的不數', () => {
  const roam = make(); roam.practised('often'); expect(roam.quiet).toBe(TUNE.quiet.story.often);
  const off = make(), { push } = meet(off); off.practised('off'); expect(off.quiet).toBe(0); expect(push(2.5)).toEqual([]); expect(push(4)).toContain('touch');
});

test('面對面等題目的時候走開，題目載好也不開打', () => {
  const roam = make(), { b, push } = meet(roam, { ready: () => false });
  let got: string[] = []; while (!got.length) got = push(DT);
  expect(got).toEqual(['face']);
  const y = b.y; let x = b.x - 0.8;
  for (let t = 0; t < 1.5; t += DT) { x -= TUNE.kid * DT; got.push(...roam.step(DT, at(x, y, -TUNE.kid, 0, { ready: () => false })).map((e) => e.type)); }
  expect(got).toEqual(['face', 'quit']); expect(b.mood).not.toBe('face');
  for (let t = 0; t < 2; t += DT) got.push(...roam.step(DT, at(x, y)).map((e) => e.type));
  expect(got).toEqual(['face', 'quit']); expect(roam.fighting).toBeNull(); expect(roam.quiet).toBe(0);
});

test('打到一半、追到一半換日：安靜時間照給；畫面裡的走出去才收掉，不會當場不見', () => {
  const roam = make(); meet(roam).push(8); const foe = roam.fighting!;
  roam.dawn(diceOf('隔天')); roam.prepare(); expect(roam.fighting).toBe(foe);
  roam.resolve('lost', 'rare', 3); expect(roam.quiet).toBe(180); expect(foe.mood).toBe('home');
  const { x, y } = foe; roam.step(DT, at(x, y)); expect([...roam.bodies.values()]).toContain(foe);
  roam.step(DT, at(x + 60, y)); expect([...roam.bodies.values()]).not.toContain(foe);
  // 打贏的那一隻，不會讓新的一天同一個代號的住處空著
  const won = make(); meet(won).push(8); const key = won.fighting!.nest.key; won.dawn(diceOf('隔天')); won.prepare(); won.resolve('won', 'rare');
  expect(won.bodies.has(key)).toBe(false); expect((won as unknown as { empty: Map<string, number> }).empty.size).toBe(0);
  const run = make('追'), at0 = chased(run), chaser = run.coming!;
  run.dawn(diceOf('隔天')); expect(run.coming).toBeNull(); expect(run.quiet).toBe(TUNE.quiet.after.often); expect(chaser.mood).toBe('home');
  run.step(DT, at(at0, flat(at0), 0, 0, { rate: 'often' })); expect([...run.bodies.values()]).toContain(chaser);
});

test('追到一半去設定關掉，再打開不會馬上又有一隻', () => {
  const roam = make('追'), x = chased(roam);
  roam.step(DT, at(x, flat(x), 1.72, 0, { rate: 'off' })); roam.step(DT, at(x, flat(x), 1.72, 0, { rate: 'off' })); expect(roam.bodies.size).toBe(0);
  roam.step(DT, at(x, flat(x), 0, 0, { rate: 'often' })); expect(roam.quiet).toBe(TUNE.quiet.after.often);
  const calm = make(); calm.step(DT, at(300, 200, 0, 0, { rate: 'off' })); calm.step(DT, at(300, 200, 0, 0, { rate: 'often' })); expect(calm.quiet).toBe(20);
});

test('安靜時間取長的：進出城、換分頁不會變短，追到一半進城也算躲掉', () => {
  const roam = make('追'); chased(roam); roam.arrive('gate', 'rare');
  expect(roam.coming).toBeNull(); expect(roam.quiet).toBe(TUNE.quiet.after.rare);
  roam.arrive('load', 'rare'); roam.storied('rare'); expect(roam.quiet).toBe(TUNE.quiet.after.rare);
  const sore = make(); sore.arrive('sore', 'often'); expect(sore.quiet).toBe(60); sore.arrive('gate', 'often'); expect(sore.quiet).toBe(60);
  const worn = make(); meet(worn).push(8); expect(worn.fighting).not.toBeNull(); worn.resolve('lost', 'often', 3); expect(worn.quiet).toBe(180);
  // 打到一半就換地方：當作先離開，不會卡在那一場
  const half = make(); meet(half).push(8); half.arrive('gate', 'rare'); expect(half.fighting).toBeNull(); expect(half.quiet).toBe(TUNE.quiet.after.rare);
});

test('白天和夜裡各一個住客、不連續同一種、年級沒到的不出來；下雨時怕雨的不過來', () => {
  const list = (night: boolean) => { const r = make('住客'), ids: string[] = []; for (let x = 20; x < 480; x += 0.5) { r.step(DT, at(x, flat(x), 0, 0, { night })); for (const b of r.bodies.values()) if (b.nest.key.startsWith('flat')) ids[Number(b.nest.key.slice(5))] = `${b.kind.id}${b.mood === 'asleep' ? '睡' : ''}`; } return ids; };
  const [day, dark] = [list(false), list(true)];
  expect(day).not.toEqual(dark); expect(day.filter(Boolean).length).toBeGreaterThan(8);
  for (const ids of [day, dark]) { ids.forEach((id, i) => { if (id && ids[i + 1]) expect(ids[i + 1]!.replace('睡', '')).not.toBe(id.replace('睡', '')); }); expect(ids.join()).not.toContain('late'); }
  expect(day.some((id) => id?.includes('knight睡') || id?.includes('duck睡'))).toBe(false); expect(dark.some((id) => id === 'blot')).toBe(true);
  const paper: Cast = { kinds: [kind('a', 'paper', { field: 1, wood: 1 }, { shy: ['rain'] }), kind('b', 'paper', { field: 1, wood: 1 }, { shy: ['rain'] })] };
  const wet = make('雨', paper); chased(wet, 'often', { rain: true }); expect(wet.coming).toBeNull();
  const dry = make('雨', paper); chased(dry); expect(dry.coming).not.toBeNull();
});

test('一對算一個名額：前面那隻追，後面那隻跟著看；手機變慢就只剩一隻', () => {
  const roam = make('一對', { ...cast, pairs: [{ lead: 'ox', mate: 'duck' }, { lead: 'treant', mate: 'worm' }], sure: () => true });
  let two = 0, x = 20;
  for (; x < 480; x += 1.72 * DT) { roam.step(DT, at(x, flat(x), 1.72, 0, { rate: 'often' })); if (roam.fighting) roam.resolve('won', 'often'); const n = [...roam.bodies.values()].reduce((s, b) => s + (b.mate ? 2 : 1), 0); if ([...roam.bodies.values()].some((b) => b.mate)) two++; expect(n).toBeLessThanOrEqual(TUNE.most); }
  expect(two).toBeGreaterThan(100);
  const slow = make('一對'); for (x = 20; x < 480; x += 1.72 * DT) { slow.step(DT, at(x, flat(x), 1.72, 0, { rate: 'often', slow: true })); if (slow.fighting) slow.resolve('won', 'often'); expect(slow.bodies.size).toBeLessThanOrEqual(1); }
});

test('一對的跟班：不在畫面裡冒出來，只挑這個時段醒著的，圖也先抓', () => {
  const two: Cast = { ...cast, pairs: [{ lead: 'ox', mate: 'duck' }, { lead: 'treant', mate: 'worm' }], sure: () => true };
  // journey 每一格都查本體和跟班；橫放最容易看到
  for (const screen of [TALL, WIDE]) expect(many('walk', 'often', 6, roads, screen, two).wrong).toBe(0);
  for (const night of [false, true]) {
    const roam = make('一對', two), mates = new Set<string>();
    for (let x = 20; x < 480; x += 0.5) { roam.step(DT, at(x, flat(x), 0, 0, { night })); for (const b of roam.bodies.values()) if (b.mate) { mates.add(b.mate.kind.id); expect(roam.wanted(() => false)).toContain(b.mate.kind.id); } }
    // 鴨子白天才出來
    expect([night, mates.has('duck')]).toEqual([night, !night]); expect(mates.has('worm')).toBe(true);
  }
});

test('家在水面上的只有會游泳或會飄的；來回打贏換了人，隔壁也不是同一種，走遠再回來還是同一隻', () => {
  const crab: Cast = { ...cast, kinds: [...cast.kinds, kind('crab', 'stone', { sea: 9 })] }, sea = make('水', crab);
  for (let x = 524; x < 680; x += 0.5) { sea.step(DT, at(x, flat(x))); for (const b of sea.bodies.values()) expect(b.nest.wet && b.kind.id === 'crab').toBe(false); }
  let same = 0, pairs = 0, changed = 0;
  for (const day of ['換一', '換二', '換三']) {
    const roam = make(day), now = new Map<string, string>();
    // 走上下的那條路：左右走的話，一直往前走的孩子很少被追上
    for (let t = 0; t < 14; t++) for (let i = 20; i < 396; i += 1.72 * DT) {
      const y = t % 2 ? 416 - i : i;
      for (const e of roam.step(DT, at(tall(y), y, 0, t % 2 ? -1.72 : 1.72, { rate: 'often' }))) if (e.type === 'touch') { now.delete(e.body.nest.key); roam.resolve('won', 'often'); changed++; }
      for (const [k, b] of roam.bodies) { if (now.has(k)) expect([k, b.kind.id]).toEqual([k, now.get(k)!]); now.set(k, b.kind.id); }
    }
    for (const [k, id] of now) { const [road, n] = k.split(':'), next = now.get(`${road}:${Number(n) + 1}`); if (next) { pairs++; if (next === id) same++; } }
  }
  console.log(`換了 ${changed} 次人，隔壁同一種 ${same}／${pairs}`);
  expect(changed).toBeGreaterThan(40); expect(pairs).toBeGreaterThan(10); expect(same / pairs).toBeLessThan(0.1);
});

test('第一次喚回名字的住下來，每種一隻，不再打；同一種的別隻照樣出現', () => {
  const roam = make('住下來'), { b, push } = meet(roam); push(8); roam.resolve('won', 'rare');
  const home = settles([], b.kind.id, b.nest)!; expect(hypot(home.at[0] - b.nest.home[0], home.at[1] - b.nest.home[1])).toBeLessThan(0.1);
  expect(settles([home], b.kind.id, b.nest)).toBeNull(); expect(JSON.parse(JSON.stringify(home))).toEqual(home);
  roam.recast({ ...cast, settled: [home] });
  let others = 0;
  for (let t = 0; t < 4; t++) for (let x = 20; x < 480; x += 0.1) { roam.step(DT, at(x, flat(x), t % 2 ? -1.7 : 1.7, 0, { truce: true, guided: true })); for (const o of roam.bodies.values()) { const d = hypot(o.nest.home[0] - home.at[0], o.nest.home[1] - home.at[1]); if (o.kind.id === home.id) { others++; expect(d).toBeGreaterThanOrEqual(TUNE.settled.alone); } expect(d).toBeGreaterThanOrEqual(TUNE.settled.room); } }
  expect(others).toBeGreaterThan(0);
  expect(practiceNear([home], home.at[0] + 1.5, home.at[1])).toEqual(home); expect(practiceNear([home], home.at[0] + 3, home.at[1])).toBeNull();
  // 地形改了：沒事的留在原地，掉進水裡或擋在路上的搬到站得住的地方
  expect(rehome(home, land)).toEqual(home.at);
  for (const bad of [[530, 100], [200, flat(200)]] as Pt[]) { const [x, y] = rehome({ at: bad }, land), f = land.at(x, y); expect(f.pace > 0 && !f.wet && !f.road).toBe(true); expect(hypot(x - bad[0], y - bad[1])).toBeLessThan(20); }
});

test('地形沒變，住下來的一隻都不搬，水上的也一樣；水上的要搬也只搬到水面', () => {
  let wet = 0, dry = 0;
  for (const day of ['一', '二', '三']) {
    const n = new Nests(land, new Shuns(shuns), diceOf(day), roads); n.advance(Infinity);
    for (const q of n.all) { const s = settles([], 'a', q)!; if (q.wet) wet++; else dry++; expect([q.key, rehome(s, land), !!s.wet]).toEqual([q.key, s.at, q.wet]); }
  }
  expect(wet).toBeGreaterThan(5); expect(dry).toBeGreaterThan(40);
  const [x, y] = rehome({ at: [512, 110], wet: true }, land); expect([land.at(x, y).wet, land.at(x, y).pace > 0]).toEqual([true, true]);
});

test('獎勵愈多愈少、不會變零；野外和練習混著算同一個數字', () => {
  let w = fresh(); const xp: number[] = [], coins: number[] = [], air: number[] = [], tired: number[] = [];
  for (let i = 1; i <= 81; i++) { const a = answered(w, 20); w = a.wild; xp[i] = a.xp; coins[i] = a.coins; if (a.tired) tired.push(i); }
  expect([xp[1], xp[40], xp[41], xp[80], xp[81]]).toEqual([20, 20, 10, 10, 5]); expect([coins[40], coins[41]]).toEqual([1, 0]); expect(tired).toEqual([41]);
  expect(answered({ ...w, right: 500 }, 5).xp).toBe(1);
  for (let i = 1; i <= 21; i++) { const a = won(w, i % 2 ? 'road' : 'practice'); w = a.wild; air[i] = a.air; }
  expect([air[3], air[4], air[10], air[11], air[20], air[21]]).toEqual([10, 5, 5, 2, 2, 1]);
  const sad = lost(lost({ ...fresh(), easy: true, calm: true }));
  expect(sad.lost).toBe(2); expect(won(sad, 'practice').wild.lost).toBe(2); expect(won(sad, 'road').wild).toMatchObject({ lost: 0, easy: false }); expect(inTown(sad).calm).toBe(false);
});

test('輸了：29 單位回城、31 單位開營火，沒去過的不算，船上只靠有港的；連輸愈多幫忙愈多', () => {
  const town = { id: '甲', at: [0, 0] as Pt, visited: true };
  expect(restAt([29, 0], [town])).toEqual({ to: 'town', id: '甲' }); expect(restAt([0, 31], [town])).toEqual({ to: 'camp', deck: false });
  expect(restAt([29, 0], [{ ...town, visited: false }])).toEqual({ to: 'camp', deck: false });
  expect(restAt([5, 0], [town, { ...town, id: '港', at: [20, 0], port: true }], true)).toEqual({ to: 'town', id: '港' }); expect(restAt([5, 0], [town], true)).toEqual({ to: 'camp', deck: true });
  expect(aids(1, true)).toEqual(['review', 'ember']); expect(aids(2, false)).toContain('small'); expect(aids(2, true)).not.toContain('truce'); expect(aids(3, true)).toContain('truce');
  const foe = { level: 5, hp: 95, power: 19 };
  expect(fitted(foe, 3, 0)).toEqual({ level: 3, hp: 54, power: 11, maxDifficulty: 2 }); expect(fitted(foe, 6, 3)).toEqual({ level: 5, hp: 80, power: 15, maxDifficulty: 3 });
  expect(fitted(foe, 3, 3, true)).toMatchObject({ hp: 54, power: 11, maxDifficulty: 2 }); expect(fitted(foe, 3, 0, true)).toMatchObject({ hp: 40, power: 9, maxDifficulty: 1 });
});

test('手機上每一格花很少：平均遠低於一格 16 毫秒的百分之一', () => {
  const roam = make('快慢'); let n = 0;
  const run = () => { for (let x = 20; x < 480; x += 1.72 * DT) { roam.step(DT, at(x, flat(x), 1.72, 0, { rate: 'often' })); if (roam.fighting) roam.resolve('won', 'often'); n++; } };
  run(); n = 0;
  const start = performance.now(); run(); run();
  const each = (performance.now() - start) / n;
  console.log(`野外的失名者：每格 ${(each * 1000).toFixed(1)} 微秒`);
  // 手機當作比這台慢十倍也還有餘
  expect(each).toBeLessThan(0.05);
});
