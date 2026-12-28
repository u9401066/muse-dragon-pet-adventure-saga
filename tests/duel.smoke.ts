/** Smoke／edge：回合規則、抽題、打亂選項、測繪題 */
import { grips } from '../assets/battle/worn/grip.ts';
import { walkingArms } from '../assets/map/party/arms.ts';
import { bladeOf, shields } from '../assets/battle/worn/blade.ts';
import { inherits } from '../assets/battle/worn/templates.ts';
import { stepMount } from '../assets/battle/worn/placement.ts';
import { bounds, count } from '../assets/map/party/frames/play.ts';
import { response } from '../assets/battle/recoil.ts';
import { stream } from '../assets/battle/stream.ts';
import { dragonFrame, scaleColors } from '../assets/dragon/battle.ts';
import { dragonProfile } from '../assets/dragon/growth.ts';
import { STAGES, xpAt } from '../src/engine/growth.ts';
import { describe, expect, test } from 'bun:test';
import { existsSync, readFileSync } from 'node:fs';
import { KIDS, measure, table, TEAMS } from '../scripts/balance.ts';
import { foeFileSchema, itemFileSchema, kingdomSchema, questionFileSchema } from '../src/content/schema.ts';
import { answer, CHAIN, type Duel, MAX_STARS, heal, equippedTime, FRESH, hintChoice, callName, steady, canCall, tilesOf, canUse, cast, clueOf, costOf, opening, draw, mixedDraw, inscriptionOf, intentOf, NEW_TEAM, newDuel, stopsOf, verseDone, shuffleChoices, spellPower, spellsOf, type Team, timeout } from '../src/engine/duel.ts';
import { surveyQuestion } from '../src/engine/survey.ts';
import { bladeClip, ACTOR_ART, HEIGHT, FOES, foeSkin, FOE_FRAMES, battleBackdrop, battleScale, foeMeasure, bodyPiece, suitOf, suitPoses, lookTextures, dragonArt, mountOf, outfitFromPerks, wardrobe, wornItems } from '../src/ui/battle-art.ts';
import { NO_PERKS, perksOf } from '../src/engine/gear.ts';
import { canLearn, earned, gateOf, learned, pointsLeft, TREE } from '../src/engine/skilltree.ts';
import { files as goodsFiles } from '../src/content/goods/index.ts';
import { BREATH_BASE, breathBase, breathDamage, slashDamage } from '../src/engine/battle.ts';
import { bareSlots, defaultSave } from '../src/save/types.ts';
import type { Foe } from '../src/content/schema.ts';
import { BREATHS, breathOf, type Breath } from '../src/engine/breath.ts';
import { RIVAL, rivalAt, versesOf } from '../src/engine/growth.ts';
import { wardFrame } from '../assets/battle/ward.ts';
import { HIT_MATERIALS } from '../assets/battle/impact.ts';
import { FINALE, GATE, GUARD, REGALIA, regaliaGuard, regaliaState } from '../assets/battle/worn/regalia.ts';
import { ProofSeal } from '../assets/battle/masters/ProofSeal.tsx';

const json = (path: string): unknown => JSON.parse(readFileSync(path, 'utf-8'));
const pool = questionFileSchema.parse(json('data/questions/math-grade3-hub.json')).questions;

describe('smoke：喚名戰', () => {
  const { foes } = foeFileSchema.parse(json('src/content/foes.json'));

  test('程度相符的對手，全部答對要 4–8 題；全部答錯會退回營地', () => {
    for (const foe of foes) {
      let win = newDuel(foe.hp), lose = newDuel(foe.hp), turns = 0;
      const used = new Set<string>();
      while (win.foeHp > 0 && turns++ < 20) {
        const q = draw(pool, used, win.difficulty, Math.random);
        expect(used.has(q.id)).toBe(false);
        used.add(q.id);
        if (canUse(win, 'combo', foe)) win = cast(win, 'combo', foe).next;
        if (win.foeHp > 0) win = answer(win, true, q, foe, 0.2).next;
      }
      expect([foe.id, win.foeHp]).toEqual([foe.id, 0]);
      expect(turns).toBeWithin(4, foe.level > 3 ? 11 : 9);
      for (let i = 0; i < 16; i++) lose = answer(lose, false, { difficulty: 1 }, foe, 0).next;
      expect(lose).toMatchObject({ hp: 0, difficulty: 1, stars: 0 });
    }
  });

  const foe = { power: 10, period: 3 }; // 攻擊、蓄力、大招

  test('預告照表操課：蓄力不打人，大招答對也會打，護盾擋一次', () => {
    expect([0, 1, 2, 3].map((n) => intentOf(n, 3))).toEqual(['attack', 'charge', 'heavy', 'attack']);
    const one = answer(newDuel(500), true, { difficulty: 1 }, foe, 0);
    expect(one).toMatchObject({ taken: 0, next: { stars: 1, turn: 1 } });
    const two = answer(one.next, false, { difficulty: 1 }, foe, 0);
    expect(two).toMatchObject({ taken: 0, next: { stars: 0, streak: 0 } });
    expect(answer(two.next, true, { difficulty: 1 }, foe, 0).taken).toBe(15);
    const safe = cast({ ...two.next, stars: 2 }, 'guard').next;
    expect(canUse({ ...safe, stars: 5 }, 'guard', foe)).toBe(false);
    expect(answer(safe, true, { difficulty: 1 }, foe, 0)).toMatchObject({ taken: 0, blocked: true, next: { shield: false } });
  });

  test('逾時只被打一次，不影響連對；星星不足不能放技能；連對給得比較多但有上限', () => {
    const late = timeout({ ...newDuel(500), streak: 2, stars: 1 }, foe);
    expect(late).toMatchObject({ taken: 10, next: { streak: 2, stars: 1, answered: 0 } });
    expect(answer(late.next, false, { difficulty: 1 }, foe, 0).taken).toBe(0);
    expect(cast(late.next, 'breath')).toMatchObject({ dealt: 0, next: { stars: 1 } });
    expect(answer(late.next, true, { difficulty: 1 }, foe, 0).next.stars).toBe(3);
    expect(answer({ ...late.next, stars: 5 }, true, { difficulty: 1 }, foe, 0).next.stars).toBe(5);
    expect(cast({ ...late.next, stars: 5, foeHp: 3 }, 'combo')).toMatchObject({ dealt: 3, next: { foeHp: 0, stars: 0 } });
  });

  test('真名隨命中補回，血量歸零才完整', () => {
    const shown = (hp: number) => inscriptionOf('石磨鎮水磨之牛', hp, 100).filter((c) => c.known).length;
    expect([shown(100), shown(1), shown(0)]).toEqual([3, 6, 7]);
  });

  test('名字補回一半才能喊；全對直接獲勝，喊錯就挨打', () => {
    const d = newDuel(100), name = '負磨而行日落則息';
    expect(canCall(d, 100)).toBe(false);
    const half = { ...d, foeHp: 50 };
    expect(canCall(half, 100)).toBe(true);
    const missing = inscriptionOf(name, 50, 100).filter((c) => !c.known).map((c) => c.char), tiles = tilesOf(name, 50, 100, ['霧起三響引船歸港'], Math.random);
    expect(tiles).toHaveLength(missing.length + 6);
    for (const c of missing) expect(tiles).toContain(c);
    const again = (hp: number) => tilesOf(name, hp, 100, foes.map((f) => f.inscription), steady(0.4)).filter((c) => !name.includes(c)).sort().join('');
    expect(again(50)).toBe(again(20));
    expect(callName(half, name, name, { power: 12 })).toMatchObject({ right: true, taken: 0, next: { foeHp: 0, hp: 100 } });
    expect(callName(half, '負磨而行日落則歸', name, { power: 12 })).toMatchObject({ right: false, taken: 12, next: { foeHp: 50, hp: 88 } });
    expect(callName({ ...half, shield: true }, '亂猜', name, { power: 12 })).toMatchObject({ right: false, blocked: true, next: { hp: 100, shield: false } });
  });

  test('打亂選項後答案仍指向同一個選項；題庫抽完也能繼續', () => {
    for (let i = 0; i < 40; i++) {
      const s = shuffleChoices(['甲', '乙', '丙', '丁'], 2, Math.random);
      expect(s.choices[s.answer]).toBe('丙');
    }
    expect(shuffleChoices(['甲', '乙', '以上皆是'], 2, Math.random).answer).toBe(2);
    expect(draw(pool, new Set(pool.map((q) => q.id)), 3, Math.random)).toBeDefined();
  });
});

test('smoke：每個地點、每個年級的測繪題都有四個不同選項與唯一答案', () => {
  const k = kingdomSchema.parse(json('src/content/maps/kingdom.json'));
  for (const stop of k.regions.flatMap((r) => r.stops)) {
    for (let grade = 3; grade <= 7; grade++) {
      const q = surveyQuestion(k, k.center, stop, grade, Math.random);
      expect([stop.name, grade, new Set(q.choices).size]).toEqual([stop.name, grade, 4]);
      expect(q.explanation).toContain(q.choices[q.answer]!.replace(/ .*/, ''));
    }
  }
});

test('希爾薇與龍的待機圖、特效和替代圖共用身高基準', () => {
  expect(HEIGHT).toEqual({ sylvie: 1.60, dragon: 0.70, juvenile: 1.50 });
  for (const id of ['sylvie', 'dragon', 'juvenile'] as const) {
    const pixels = { sylvie: 850, dragon: 700, juvenile: 840 };
    expect(pixels[id] / ACTOR_ART[id]!.perMeter).toBeCloseTo(HEIGHT[id]);
  }
});

test('smoke：護盾隨戰場縮放，命中點在小龍前方，盾尖不伸入題目', () => {
  const { foes } = foeFileSchema.parse(json('src/content/foes.json'));
  for (const { id, height, lift } of foes) {
    const fit = foeMeasure(id, height, 1024, 1024);
    for (const [w, h] of [[320, 256], [390, 380], [1100, 333]] as const) {
      for (const stage of ['hatchling', 'juvenile', 'ancient'] as const) {
        const small = stage === 'hatchling';
        const m = Math.min(battleScale(w, h, small, fit, lift), stage === 'ancient' ? Math.min(h * .239, w * .196) : Infinity);
        const dragon = dragonFrame(stage, w, h, m, w * .5);
        const shield = wardFrame(w, h, m, dragon);
        expect(shield.x).toBeGreaterThan(dragon.x);
        expect(shield.x).toBeLessThan(w * .54);
        expect(shield.y + 216 * shield.scale).toBeLessThanOrEqual(h);
        expect(shield.y - 216 * shield.scale).toBeGreaterThanOrEqual(0);
      }
    }
  }
});

test('受擊：手機兩種站位都留得下末劍，懸空者不揚塵，下一招前能回穩', () => {
  const { foes } = foeFileSchema.parse(json('src/content/foes.json'));
  for (const foe of foes) {
    const fit = foeMeasure(foe.id, foe.height, 1024, 1024);
    for (const [w, h] of [[320, 256], [390, 380], [812, 180]] as const) for (const small of [true, false]) {
      const m = battleScale(w, h, small, fit, foe.lift);
      const x = Math.min(w * (small ? .74 : .765), w * .96 - fit.widest * m);
      const room = (w * .99 - x) / m - fit.widest;
      let last = 0;
      for (const [hit, limit] of [['singe', 235], ['cut', 150], ['slash', 245], ['breath', 400], ['finish', 490]] as const) {
        const motion = response(hit, foe, room, fit.height);
        const extent = motion.shift + motion.lean * fit.height * 1.018;
        expect(extent).toBeGreaterThan(last);
        expect(extent).toBeLessThanOrEqual(room + 1e-6);
        expect(motion.hold + motion.duration).toBeLessThanOrEqual(limit);
        if (foe.lift || hit === 'cut' || hit === 'singe') expect(motion.dust).toBe(0);
        last = extent;
      }
    }
  }
});

test('戰場橫圖在手機上保留地標和鏡頭震動餘量', () => {
  const marks = { 'tower-square': [.38, .84], 'evening-bell': [.09], 'old-ferry': [.78], 'seven-wells': [.86] };
  for (const [id, landmarks] of Object.entries(marks)) {
    for (const [w, h] of [[320, 256], [390, 380], [768, 462], [900, 300]] as const) {
      const { x, y, scale } = battleBackdrop(id, w, h, 1600, 900);
      expect(x - scale * 800).toBeLessThanOrEqual(-11.99);
      expect(x + scale * 800).toBeGreaterThanOrEqual(w + 11.99);
      expect(y - scale * 900).toBeLessThanOrEqual(-11.99);
      expect(y - h).toBe(12);
      for (const mark of landmarks) expect(x + (mark - .5) * scale * 1600).toBeWithin(0, w);
    }
  }
  expect(battleBackdrop('millstone', 390, 380, 1600, 900).x).toBe(195);
});

test('smoke：戰鬥依可見身高換算，三種姿勢都在手機畫面內', () => {
  const { foes } = foeFileSchema.parse(json('src/content/foes.json'));
  for (const { id, height, lift } of foes) {
    expect(FOES[id]).toBeDefined();
    const frame = FOE_FRAMES[id];
    expect(frame).toBeDefined();
    const [foot, body, tallest, radius, widest] = frame!;
    expect(body <= tallest && tallest <= foot && radius <= widest).toBe(true);
    const fit = foeMeasure(id, height, widest * 2, foot);
    expect(body * fit.unit).toBeCloseTo(height);
    for (const [w, h] of [[320, 256], [390, 380]] as const) for (const small of [false, true]) {
      const m = battleScale(w, h, small, fit, lift);
      expect(m * fit.widest * 2).toBeLessThanOrEqual(.451 * w);
      expect(h * .93 - (lift + fit.height * 1.018) * m - (lift ? 9 : 0)).toBeGreaterThan(117);
    }
  }
  const cup = foeMeasure('tankard-imp', .8, 640, 1024);
  expect(cup.origin * 1024).toBeCloseTo(1018);
  expect(cup.unit * 736).toBeCloseTo(.8);
  expect(foeMeasure('', 1.6, 500, 800).unit).toBeCloseTo(.002, 5);
});

test('edge：失名禮甲只在終局前可挑戰，復名後與其他鎧甲互斥', () => {
  expect(regaliaState({ flags: [], lifted: [] })).toBe('lost');
  expect(regaliaState({ flags: [GATE], lifted: [] })).toBe('ready');
  expect(regaliaState({ flags: [GATE, FINALE], lifted: [] })).toBe('closed');
  expect(regaliaState({ flags: [GATE, FINALE], lifted: [REGALIA] })).toBe('restored');
  expect(regaliaGuard(null, [])).toBe(0);
  expect(regaliaGuard(null, [REGALIA])).toBe(GUARD);
  expect(regaliaGuard('wayfarer-quilted-coat', [REGALIA])).toBe(0);
});

test('edge：所有可換劍都保留握柄前的手指，換姿勢不放大盾牌', () => {
  for (const item of wardrobe) {
    if (item.slot === 'weapon') {
      const clip = bladeClip(item)!;
      expect(clip).toHaveLength(5);
      for (const [x, y] of clip) {
        expect(Math.min(x, y)).toBeGreaterThanOrEqual(0);
        expect(Math.max(x, y)).toBeLessThanOrEqual(1);
      }
    } else if (item.slot === 'shield') {
      const sizes = suitPoses.map(p => mountOf('actor-sylvie-' + p, item)!.width);
      expect(new Set(sizes).size).toBe(1);
    }
  }
});

test('smoke：旅人盔、甲單穿與合穿的每個動作保留武器、胸針、盾牌掛點', () => {
  const helm = 'rain-brim-helm', armor = 'wayfarer-quilted-coat';
  expect(suitOf(wornItems({}))).toBe('sylvie');
  for (const [equipment, suit] of [[{ helm }, 'road-3-helm'], [{ armor }, 'road-3-coat'], [{ helm, armor }, 'road-3']] as const) {
    expect(suitOf(wornItems(equipment))).toBe(suit);
    for (const pose of suitPoses) {
      expect(existsSync('assets/battle/worn/' + suit + '-' + pose + '.webp')).toBe(true);
      for (const item of wardrobe.filter(i => ['weapon', 'charm', 'shield'].includes(i.slot))) {
        const mount = mountOf('actor-' + suit + '-' + pose, item);
        expect(mount?.x).toBeWithin(0, 1200);
        expect(mount?.y).toBeWithin(0, 1024);
      }
    }
  }
});

test('smoke：每件裝備都有對應的姿勢，對手有蓄力和復名圖', () => {
  const appearance = outfitFromPerks({ ...NO_PERKS, slash: .08, breath: .08, stars: 1 });
  expect(appearance).toEqual({ weapon: 'mill-blade', cape: 'wool-cape' });
  expect(wornItems({ shield: 'unknown', bell: 'wheat-knot' })).toEqual([]);
  expect(wornItems({ ...appearance, bell: 'ship-bell' })).toHaveLength(3);
  const gear = itemFileSchema.parse(json('src/content/gear.json')).items;
  for (const item of gear.filter(g => g.art)) expect(wardrobe.some(g => g.id === item.id)).toBe(true);
  for (const id of ['granary-watch-blade', 'debt-sword', 'first-flight-bell', 'snow-road-bell', 'mill-watch-brooch']) {
    expect(wardrobe.find(item => item.id === id)?.url).toEndWith('/item-' + id + '.webp');
  }
  expect(wornItems({ weapon: 'debt-sword', bell: 'snow-road-bell' })).toHaveLength(2);
  expect(outfitFromPerks({ ...NO_PERKS, berry: 1 })).toEqual({});
  expect(new Set(wardrobe.map(g => g.id)).size).toBe(wardrobe.length);
  for (const [actor, { poses }] of Object.entries(ACTOR_ART)) {
    for (const pose of Object.keys(poses)) {
      for (const item of wardrobe) {
        const mount = mountOf(`actor-${actor}-${pose}`, item);
        if (bodyPiece(item) || (actor === 'sylvie') === (item.slot === 'cape' || item.slot === 'bell' || item.slot === 'crest')) {
          expect(mount).toBeUndefined();
          continue;
        }
        expect(mount?.x).toBeWithin(0, 1200);
        expect(mount?.y).toBeWithin(0, 1024);
        expect(mount?.width).toBeGreaterThan(0);
      }
    }
  }
  // 由實際對手清單驗證，不能讓缺圖的對手悄悄換成另一隻。
  for (const { id } of foeFileSchema.parse(json('src/content/foes.json')).foes) {
    for (const pose of ['blank', 'charge', 'restored'] as const) {
      const file = `assets/foes/${id}-${pose}.webp`;
      expect(existsSync(file)).toBe(true);
      expect(FOES[id]?.[pose]).toEndWith('/' + file);
    }
  }
});

test('七井老馬只換外觀，三姿共用自己的量尺，其他地方仍用原圖', () => {
  const id = 'lost-courier-horse', grey = foeSkin(id, 'seven-wells');
  expect(grey).toBe('lost-courier-horse-grey');
  expect(foeSkin(id, 'crossroads-inn')).toBe(id);
  expect(foeSkin('beam-giant', 'seven-wells')).toBe('beam-giant');
  expect(FOE_FRAMES[grey]).toBeDefined();
  expect(FOE_FRAMES[grey]).not.toEqual(FOE_FRAMES[id]);
  for (const pose of ['blank', 'charge', 'restored'] as const) {
    expect(FOES[grey]?.[pose]).toEndWith(`/${grey}-${pose}.webp`);
  }
});

test('edge：少年龍第三題放龍息，羊皮飛龍和帳頁仍有下一回合', () => {
  const { foes } = foeFileSchema.parse(json('src/content/foes.json'));
  for (const foe of foes.filter((f) => ['parchment-wyvern', 'loose-page'].includes(f.id))) {
    const perks = { ...NO_PERKS, slash: .15, breath: .15 };
    let duel = newDuel(foe.hp, { stage: 'juvenile', mastery: 60, hunger: 100, sylvieLevel: 3, perks });
    for (let i = 0; i < 3; i++) duel = answer(duel, true, { difficulty: 1 }, foe, .5).next;
    const fire = cast(duel, 'breath', foe);
    expect(fire.dealt).toBeGreaterThan(50);
    expect(fire.next.foeHp).toBeGreaterThan(0);
  }
});

describe('喚名戰的預告和實際結算一致', () => {
  const { foes } = foeFileSchema.parse(json('src/content/foes.json'));
  /** 這裡測的是規則，不是平衡：週期與傷害固定，foes.json 由 Muse 隨時調整也不影響 */
  const FIXED: Record<string, readonly [period: number, power: number]> = { 'stone-ox': [3, 14], 'parchment-wyvern': [4, 9], 'gate-gargoyle': [3, 24], 'straw-guard': [3, 16], 'cairn-hound': [3, 16], 'grain-measure': [4, 15], 'loose-page': [3, 13], 'fog-bell': [4, 10], 'chest-mimic': [3, 15], 'old-treant': [5, 11], 'prow-siren': [4, 18], 'hollow-armor': [5, 21], 'ink-wraith': [3, 19], 'half-thunderbird': [4, 19], 'net-crab': [4, 10], 'bookworm': [4, 19], 'chained-tome': [3, 19], 'lost-courier-horse': [4, 12], 'tankard-imp': [3, 13] };
  const rival = (id: string) => { const f = foes.find(e => e.id === id)!, [period, power] = FIXED[id] ?? [f.period, f.power]; return { ...f, period, power }; };
  const q = { difficulty: 1 } as const;
  const fresh = newDuel(500);
  test('信使馬轉圈時架盾，衝撞時才消耗並回血，逾時也只回一次', () => {
    const f = rival('lost-courier-horse');
    const raised = cast({ ...fresh, turn: 2, stars: 2, hp: 60 }, 'guard', f).next;
    const ready = answer(raised, false, q, f, 0).next;
    expect(ready).toMatchObject({ hp: 60, shield: true, turn: 3 });
    const late = timeout(ready, f);
    expect(late).toMatchObject({ blocked: true, next: { hp: 69, shield: false } });
    expect(answer(late.next, false, q, f, 0).next.hp).toBe(69);
    expect(timeout({ ...ready, hp: 97 }, f).next.hp).toBe(100);
  });
  test('在正確的回合或維持指定狀態時答對才有劍技加成', () => {
    for (const [id, change, extra] of [
      ['bookworm', { turn: 2 }, 4], ['parchment-wyvern', { turn: 2 }, 2], ['grain-measure', { stars: 2 }, 5],
      ['cairn-hound', { turn: 3 }, 6], ['fog-bell', { turn: 5 }, 5], ['chest-mimic', { shield: true }, 3], ['ink-wraith', { streak: 2 }, 3],
    ] as const) {
      const f = rival(id), d = { ...fresh, ...change };
      expect(clueOf(id)).toBeTruthy();
      expect(opening(fresh, f)).toBeUndefined();
      expect(opening(d, f)).toMatchObject({ effect:'slash', amount:extra });
      expect(answer(d, true, q, f, 0).dealt).toBe(answer(d, true, q, { power:f.power, period:f.period }, 0).dealt + extra);
      expect(answer(d, false, q, f, 0).dealt).toBe(0);
    }
  });
  test('龍息和合擊只強化預告的技能，照常消耗星星', () => {
    for (const [id, turn, streak, skill, extra] of [
      ['gate-gargoyle', 3, 0, 'breath', 8], ['straw-guard', 2, 0, 'breath', 6],
      ['loose-page', 1, 0, 'breath', 7], ['old-treant', 2, 2, 'breath', 5],
      ['chained-tome', 5, 5, 'combo', 12], ['net-crab', 3, 3, 'breath', 9], ['hollow-armor', 4, 4, 'combo', 10],
    ] as const) {
      const f = rival(id), d = { ...fresh, turn, streak, stars:5 };
      expect(opening(fresh, f)).toBeUndefined();
      expect(opening(d, f)).toMatchObject({ effect:skill, amount:extra });
      const normalFoe = { kind: f.kind, period: f.period }, boosted = cast(d, skill, f), normal = cast(d, skill, normalFoe);
      expect(boosted.dealt).toBe(normal.dealt + extra);
      expect(boosted.next.stars).toBe(normal.next.stars);
      expect(cast({ ...d, stars:0 }, skill, f).dealt).toBe(0);
      const other = skill === 'combo' ? 'breath' : 'combo';
      expect(cast(d, other, f)).toEqual(cast(d, other, normalFoe));
    }
  });
  test('石牛衝撞只回復一次，逾時後保留題目，擋普通攻擊不回復', () => {
    const f = rival('stone-ox'), d = { ...fresh, turn:2, hp:70, shield:true };
    const late = timeout(d, f);
    expect(late).toMatchObject({ blocked:true, next:{ hp:78, shield:false, turn:2 } });
    expect(opening(late.next, f)).toBeUndefined();
    expect(answer(late.next, false, q, f, 0).next.hp).toBe(78);
    expect(timeout({ ...d, turn:0 }, f).next.hp).toBe(70);
    expect(answer({ ...d, hp:99 }, true, q, f, 0).next.hp).toBe(100);
  });
  test('塞壬、酒杯小妖與雷鳥的大招依前面的作答減傷，答錯當題或逾時不改預告', () => {
    for (const [id, streak, hit] of [['tankard-imp',1,10], ['prow-siren',2,14], ['half-thunderbird',1,21]] as const) {
      const f = rival(id), d = { ...fresh, streak, turn:f.period - 1 };
      expect(opening({ ...d, streak:streak - 1 }, f)).toBeUndefined();
      expect(answer(d, false, q, f, 0).taken).toBe(hit);
      expect(answer(d, true, q, f, 0).taken).toBe(hit);
      const late = timeout(d, f);
      expect(late.taken).toBe(hit);
      expect(answer(late.next, false, q, f, 0).taken).toBe(0);
      expect(timeout({ ...d, shield:true }, f).taken).toBe(0);
    }
  });
});
test('營火的幫助：餘燼 2 顆星、保留真名、夥伴擋第一擊；預設沒有任何幫助', () => {
  const plain = newDuel(60), helped = newDuel(60, undefined, { ember: true, kept: 1 / 3, ally: '橡果', times: 3 });
  expect([plain.foeHp, plain.stars, plain.shield]).toEqual([60, 0, false]);
  expect([helped.foeHp, helped.stars, helped.shield]).toEqual([40, 2, true]);
});
test('少年龍外觀，讀圖不全或切回銀白時三種動作一起還原', () => {
  const poses = lookTextures('juvenile', 'flame');
  expect(poses.length).toBe(3);
  expect(lookTextures('hatchling', 'flame')).toEqual([]);
  expect(lookTextures('juvenile', 'unknown')).toEqual([]);
  expect(dragonArt('juvenile', 'silver', () => true)).toBe('actor-juvenile');
  expect(dragonArt('juvenile', 'flame', k => !k.endsWith('-hurt'))).toBe('actor-juvenile');
  expect(dragonArt('juvenile', 'flame', () => true)).toBe('actor-juvenile-flame');
  const bell = wardrobe.find(g => g.slot === 'bell')!;
  for (const [key, url] of poses) {
    expect(url).toEndWith('/' + key.slice('actor-juvenile-'.length) + '.webp');
    const base = mountOf(key.replace('-flame-', '-'), bell);
    expect(base).toBeDefined();
    expect(mountOf(key, bell)).toEqual(base);
  }
});

describe('逐件試穿戰鬥裝備，以實際結算和空手比較', () => {
  const all = [json('src/content/items.json'), json('src/content/gear.json'), ...goodsFiles]
    .flatMap(f => itemFileSchema.parse(f).items);
  const foe = { period: 3, power: 14 };
  const bare = { ...newDuel(9999), stars: 5 };
  const strike = (d: typeof bare) => answer(d, true, { difficulty: 1 }, foe, 0).dealt;
  for (const item of all) {
    if (item.kind !== 'gear' || ['pace', 'sight', 'berry'].includes(item.perk.kind)) continue;
    test(item.name, () => {
      const perks = perksOf({ ...bareSlots(), [item.slot]: item.id }, id => all.find(i => i.id === id), [item.id]);
      const d = newDuel(9999, { ...NEW_TEAM, perks }), ready = { ...d, stars: 5 };
      switch (item.perk.kind) {
        case 'slash':
          expect(strike(d)).toBeGreaterThan(strike(bare));
          expect(cast(ready, 'combo').dealt).toBeGreaterThan(cast(bare, 'combo').dealt);
          break;
        case 'breath':
          for (const air of BREATHS) expect(spellPower(d.team, air, air)).toBeGreaterThan(spellPower(bare.team, air, air));
          for (const skill of ['breath', 'combo'] as const) expect(cast(ready, skill).dealt).toBeGreaterThan(cast(bare, skill).dealt);
          break;
        case 'guard':
          expect(answer(d, false, { difficulty: 1 }, foe, 0).taken).toBeLessThan(14);
          expect(timeout(d, foe).taken).toBeLessThan(14);
          expect(timeout({ ...d, turn: 2 }, foe).taken).toBeLessThan(21);
          expect(callName(d, '錯', '對', foe).taken).toBeLessThan(14);
          break;
        case 'time':
          expect(equippedTime(20, perks.time)).toBeGreaterThan(20);
          expect(equippedTime(null, perks.time)).toBeNull();
          break;
        case 'stars': expect(d.stars).toBe(item.perk.amount); break;
        case 'hint':
          expect(d.team.perks.hint).toBe(item.perk.amount);
          for (let right = 0; right < 4; right++) {
            const wrong = [0, .5, .999].map(x => hintChoice(4, right, () => x));
            expect(wrong).toEqual([0, 1, 2, 3].filter(n => n !== right));
          }
          break;
        default: throw Error(item.id);
      }
    });
  }

  test('小額減傷與劍技的零頭跨回合結算，護盾不浪費，下一場重新算', () => {
    const team = { ...NEW_TEAM, perks: { ...NO_PERKS, guard: .03, slash: .04 } };
    let d = newDuel(9999, team), saved = 0, bonus = 0;
    expect(timeout({ ...d, shield: true }, foe).taken).toBe(0);
    for (let i = 0; i < 50; i++) {
      const h = callName({ ...d, hp: 100 }, '錯', '對', foe);
      const hit = answer({ ...h.next, turn: 0, streak: 0 }, true, { difficulty: 1 }, foe, 0);
      saved += 14 - h.taken; bonus += hit.dealt - 10;
      d = hit.next;
    }
    expect([saved, bonus]).toEqual([21, 20]);
    expect(timeout(newDuel(9999, team), foe).taken).toBe(13);
    expect(timeout(newDuel(9999, { ...NEW_TEAM, perks: { ...NO_PERKS, guard: -.03 } }), foe).taken).toBe(15);
  });

  test('不在滿血或勝負已定時喝湯，提示不代答', () => {
    for (const end of [bare, { ...bare, hp: 0 }, { ...bare, hp: 1, foeHp: 0 }]) expect(heal(end)).toBe(end);
    expect(heal({ ...bare, hp: 40 }).hp).toBe(80);
    expect(heal({ ...bare, hp: 93 }).hp).toBe(100);
    expect(hintChoice(2, 0, () => 0)).toBeNull();
  });
});

test('數值表是最新的，而且每種對手普通孩子都打得贏', () => {
  const foes = foeFileSchema.parse(JSON.parse(readFileSync(`${import.meta.dir}/../src/content/foes.json`, 'utf8'))).foes;
  const now = table(foes);
  expect(readFileSync(`${import.meta.dir}/../docs/balance.md`, 'utf8')).toBe(now);
  // 表上「剛出發勝率」依序是還在學、普通、熟練；要算的都在表裡，不必再模擬一次
  const wins = [...now.matchAll(/^\| .+<br>`([\w-]+)` \|(?: [^|]+ \|){4} \d+%／(\d+)%／\d+% \|/gm)];
  expect(wins.map(([, id]) => id).sort()).toEqual(foes.map((f) => f.id).sort());
  expect(wins.filter(([, , win]) => Number(win) <= 60).map(([, id]) => id)).toEqual([]);
}, 30_000);

test('喚名戰：每個登場對手和製作總表上的可交戰對手都有主材與伴隨物', () => {
  const { foes } = foeFileSchema.parse(json('src/content/foes.json'));
  const plan = readFileSync('docs/production-list.md', 'utf8').split('## 2. 塔主')[0]!;
  const planned = plan.split('\n').filter(row => /^\| \d+ \|/.test(row) && !row.includes('不戰鬥'))
    .flatMap(row => [...row.split('|')[2]!.matchAll(/`([\w-]+)`/g)].map(m => m[1]!));
  expect(planned).toContain('stone-ox');
  for (const id of new Set([...foes.map(f => f.id), ...Object.keys(FOES), ...planned])) {
    const pair = HIT_MATERIALS[id];
    expect([id, pair?.length]).toEqual([id, 2]);
    expect(pair![0]).not.toBe(pair![1]);
  }
  expect(HIT_MATERIALS['nameless-crowd']).toBeUndefined();
});

test('五塔的對證印記只給塔主，普通證人沒有印記', () => {
  for (const speaker of ['glenn', 'elaine', 'cyrus', 'maree', 'rhodes']) {
    expect(ProofSeal({ speaker })).not.toBeNull();
    expect(HIT_MATERIALS[speaker]).toBeUndefined();
  }
  expect(ProofSeal({ speaker: 'bart' })).toBeNull();
});

test('青年、成年和古龍在矮手機能完整吐息，三個姿勢可裝備、缺圖整套退回', () => {
  const { foes } = foeFileSchema.parse(json('src/content/foes.json'));
  const cape = wardrobe.find(g => g.slot === 'cape')!, bell = wardrobe.find(g => g.slot === 'bell')!;
  expect(lookTextures('egg')).toHaveLength(1);
  expect(dragonArt('egg', 'silver', () => true)).toBe('actor-egg');
  expect(STAGES.map(stage => dragonProfile(stage).height)).toEqual([.45, .7, 1.5, 3, 6, 12]);
  for (const stage of ['young', 'adult', 'ancient'] as const) {
    const images = lookTextures(stage, 'frostflame');
    expect(images).toHaveLength(3);
    expect(dragonArt(stage, 'silver', () => true)).toBe('actor-' + stage);
    expect(dragonArt(stage, 'silver', key => !key.endsWith('-hurt'))).toBe('actor-juvenile');
    for (const [key, url] of images) {
      expect(existsSync(url)).toBe(true);
      for (const item of [cape, bell]) {
        const plain = mountOf(key, item)!;
        const dyed = mountOf(key.replace(stage, stage + '-glaze'), item)!;
        expect(dyed.x * 2).toBe(plain.x);
        expect(dyed.y * 2).toBe(plain.y);
        expect(dyed.width * 2).toBe(plain.width);
      }
    }
    for (const [w, h] of [[320, 256], [390, 380]] as const) {
      for (const f of foes) {
        const foe = foeMeasure(f.id, f.height, 1024, 1024);
        const m = Math.min(battleScale(w, h, false, foe, f.lift), h * .239, w * .196);
        const left = Math.min(.765 * w, .96 * w - m * foe.widest) - m * foe.widest;
        const frame = dragonFrame(stage, w, h, m, left), extent = frame.tall * 580 / 840;
        expect(frame.x - extent).toBeGreaterThan(4);
        expect(frame.x + extent + frame.dash).toBeLessThan(left);
        expect(frame.y - 1.018 * frame.tall).toBeGreaterThan(100);
      }
    }
  }
  expect(scaleColors('silver')).toEqual([]);
  expect(scaleColors('frostflame')).toHaveLength(2);
  expect(scaleColors('myriad')).toHaveLength(5);
});

test('解咒某科只剩一題時，仍先用完其他科新題，草稿不列入', () => {
  const seed = pool.find(q => q.type === 'choice' && q.status === 'published')!;
  const deck = ['a', 'b', 'c', 'd'].map(id => ({ ...seed, id }));
  const next = mixedDraw([...deck, { ...seed, id: 'e', status: 'draft' }], id => id === 'a' ? 'english' : 'math', () => 0);
  expect([next(1).id, next(1).id, next(1).id, next(1).id]).toEqual(['a', 'b', 'c', 'd']);
  expect(next(1).id).toBe('a');
});

test('同一階段裡每升一級，龍息都長一點；進化仍然跳得最多', () => {
  expect(breathBase('hatchling', 1)).toBe(15);
  for (let l = 2; l <= 10; l++) expect(breathBase('hatchling', l)).toBeGreaterThan(breathBase('hatchling', l - 1));
  // 還沒進化就停在差距的四成
  expect(breathBase('hatchling', 30)).toBeCloseTo(22.6);
  expect(breathBase('juvenile', 10) - breathBase('hatchling', 10)).toBeGreaterThan(breathBase('hatchling', 10) - breathBase('hatchling', 1));
  expect(breathBase('ancient', 99)).toBe(BREATH_BASE.ancient);
});

test('五種氣息各有一種餘威', () => {
  const d = { ...newDuel(500), hp: 50, stars: 3 }, use = (kind: Foe['kind']) => cast(d, 'breath', { period: 3, kind });
  const burning = use('stone').next, once = answer(burning, false, { difficulty: 1 }, { period: 3, power: 1 }, 0), twice = answer(once.next, false, { difficulty: 1 }, { period: 3, power: 1 }, 0);
  expect([burning.burn, once.burnt, twice.burnt, twice.next.burn, burning.foeHp - twice.next.foeHp]).toEqual([2, 4, 4, 0, 8]);
  expect(use('paper').next.hp).toBe(56);
  expect(use('wild').next.stars).toBe(1);
  expect(use('relic').next.shield).toBe(true);
  const cold = use('sea').next, hit = timeout(cold, { period: 3, power: 10 });
  expect([cold.chill, hit.taken, hit.next.chill]).toEqual([1, 7, 0]);
});

test('技能樹：一格一格往上學，點數不夠或前一格沒學都不行，可以全部重點', () => {
  const save = defaultSave('小米', 3);
  save.sylvie.level = 5; save.dragon.xp = xpAt(10);
  expect([earned('sylvie', 1), earned('sylvie', 5), earned('dragon', 3), earned('dragon', 10), earned('dragon', 99)]).toEqual([0, 4, 0, 2, 20]);
  expect(gateOf(save, 'sylvie', 'first-step')).toBe('before');
  save.sylvie.skills = ['dawn-drill', 'first-step', 'slant-moon'];
  expect([pointsLeft(save, 'sylvie'), gateOf(save, 'sylvie', 'breathe-together'), gateOf(save, 'sylvie', 'stand-firm')]).toEqual([0, 'points', 'points']);
  // 龍的第二、三格要先把那種氣息練熟
  save.dragon.arts = ['ice-1'];
  expect(gateOf(save, 'dragon', 'ice-2')).toBe('breath');
  save.dragon.essence = { ice: 60 };
  expect([gateOf(save, 'dragon', 'ice-2'), canLearn(save, 'dragon'), gateOf(save, 'dragon', 'nothing')]).toEqual(['ready', true, null]);
  // 舊存檔跳著學的不算，點數自動還回來
  expect(learned('sylvie', 15, ['slant-moon', 'stand-firm']).map((s) => s.id)).toEqual(['stand-firm']);
  const ids = Object.values(TREE).flat().flatMap((b) => b.skills.map((s) => s.id));
  expect(new Set(ids).size).toBe(ids.length);
});

test('技能樹學到的本事，戰鬥裡真的有用', () => {
  const foe = { period: 3, power: 10 }, team = (...arts: string[]) => ({ ...NEW_TEAM, arts }), q = { difficulty: 1 as const };
  const combo = (arts: string[]) => canUse({ ...newDuel(500, team(...arts)), stars: 4 }, 'combo', foe);
  expect([combo([]), combo(['full-moon'])]).toEqual([false, true]);
  const guard = { ...newDuel(500, team('shield-wall')), shield: true };
  expect([timeout(guard, foe).next.stars, callName(guard, '錯', '對', foe).next.stars]).toEqual([1, 0]);
  // 紅牌子時立盾只要一顆星：一顆也沒有還答錯，擋下來也不會剩一顆。不然一直答錯、一直立盾，永遠不會受傷
  expect([0, 1, 2, 5].map((stars) => { const r = answer({ ...guard, stars }, false, q, foe, 0); return [r.blocked, r.next.stars]; })).toEqual([[true, 0], [true, 1], [true, 2], [true, 5]]);
  // 牠這一題已經出過手，就等答完再立；蓄力那一題沒有出手，沙漏漏完還是可以立
  const late = timeout({ ...guard, stars: 2 }, foe).next, waiting = timeout({ ...guard, shield: false, turn: 1, stars: 2 }, foe).next;
  expect([canUse(late, 'guard', foe), canUse(answer(late, true, q, foe, 0).next, 'guard', foe), canUse(waiting, 'guard', foe)]).toEqual([false, true, true]);
  const slip = (arts: string[]) => { const d = answer({ ...newDuel(500, team(...arts)), streak: 4, answered: 4, correct: 4 }, false, q, foe, 0).next; return [d.streak, answer({ ...d, turn: 0 }, false, q, foe, 0).next.streak]; };
  expect([slip([]), slip(['try-again'])]).toEqual([[0, 0], [4, 0]]);
  const gift = (kind: Foe['kind'], ...arts: string[]) => cast({ ...newDuel(500, team(...arts)), hp: 50, stars: 3 }, 'breath', { period: 3, kind });
  expect(gift('paper', 'wood-1', 'wood-2').next.hp).toBe(71);
  expect(gift('wild', 'wind-1').next.streak).toBe(1);
  expect(gift('relic', 'earth-1').dealt).toBe(gift('relic').dealt + 4);
  expect(timeout(gift('sea', 'ice-1', 'ice-2').next, foe).taken).toBe(5);
  expect(answer(gift('stone', 'fire-1', 'fire-2').next, true, q, foe, 0).burnt).toBe(9);
  expect(gateOf({ ...defaultSave('小米', 3), dragon: { ...defaultSave('小米', 3).dragon, xp: xpAt(40), arts: ['fire-1', 'fire-2'], essence: { fire: 299 } } }, 'dragon', 'fire-3')).toBe('breath');
});

test('立盾平常兩顆星，牠頭上掛著紅牌子時一顆；連對三題都還一顆', () => {
  const foe = { period: 4, power: 10 }, left = (more: Partial<Duel>) => { const d = { ...newDuel(500), stars: 3, ...more }, { next } = cast(d, 'guard', foe); return next === d ? '不能立' : next.stars; };
  expect([0, 1, 2, 3, 4].map((turn) => left({ turn }))).toEqual([1, 1, 2, 2, 1]);
  expect([0, 3].map((turn) => left({ turn, chain: CHAIN.need }))).toEqual([2, 3]);
  // 只有一顆星：平常立不起來，加強也不能先欠著；紅牌子時可以
  expect([left({ stars: 1 }), left({ stars: 1, chain: CHAIN.need }), left({ stars: 1, turn: 2 }), left({ stars: 1, turn: 3 }), left({ stars: 0, turn: 3 })]).toEqual(['不能立', '不能立', 0, 0, '不能立']);
  // 念完一句，牠從蓄力重來，牌子跟著變紅
  const done = answer({ ...newDuel(20, NEW_TEAM, { ...FRESH, verses: 2 }), stars: 3 }, true, { difficulty: 3 }, foe, 0).next;
  expect([done.foeHp, costOf(done, 'guard', foe)]).toEqual([10, 1]);
});
test('一題都沒答對，再怎麼立盾，體力最後都會歸零', () => {
  const foe = { period: 3, power: 10 }, q = { difficulty: 1 as const }, raise = (d: Duel) => cast(d, 'guard', foe).next;
  const wait = (d: Duel) => raise(timeout(raise(d), foe).next), wrong = (d: Duel) => answer(d, false, q, foe, 0).next, shout = (d: Duel) => callName(raise(d), '錯', '對', foe).next;
  const ways: Record<string, (d: Duel) => Duel> = { 先立盾再答錯: (d) => wrong(raise(d)), 等沙漏漏完再答錯: (d) => wrong(wait(d)), 一直喊錯名字: shout, 等沙漏漏完再喊錯: (d) => shout(wait(d)), 全部混著來: (d) => wrong(shout(wait(d))) };
  for (const [name, way] of Object.entries(ways)) for (const stars of [0, 1, MAX_STARS]) for (const chain of [0, CHAIN.need]) {
    let d: Duel = { ...newDuel(500, { ...NEW_TEAM, arts: ['shield-wall'] }), stars, chain }, n = 0;
    while (d.hp > 0 && n < 60) { d = way(d); n++; }
    expect([name, stars, chain, d.hp]).toEqual([name, stars, chain, 0]);
  }
});

describe('龍的法術', () => {
  test('龍巢餓了不減傷，舊隊伍和不帶飽食的新隊伍預告、出招都一樣', () => {
    const team: Team = { ...NEW_TEAM, stage: 'young', level: 25, mastery: 50, attuned: ['fire'] };
    const fire = (t: Team, skill: 'breath' | 'combo') => cast({ ...newDuel(1000, t), stars: 5 }, skill, undefined, 'fire').dealt;
    expect(breathDamage(team)).toBe(93);
    expect(fire(team, 'combo')).toBeGreaterThan(fire(team, 'breath'));
    expect(fire(team, 'breath')).toBeGreaterThan(0);
    for (const hunger of [0, 5, 49, 50, 100]) {
      const old = { ...team, hunger };
      expect(breathDamage(old)).toBe(93);
      for (const air of BREATHS) expect(spellPower(old, air, air)).toBe(spellPower(team, air, air));
      for (const skill of ['breath', 'combo'] as const) expect(fire(old, skill)).toBe(fire(team, skill));
    }
  });
  const at = (team: Partial<Team>, stars = 5) => ({ ...newDuel(900, { ...NEW_TEAM, stage: 'juvenile', mastery: 40, ...team }), hp: 40, stars }), ox = { period: 3, power: 10, kind: 'stone' as const };
  test('沒學法術只吐得出牠缺的氣息；學會以後可以自己選，但牠缺的那種打得最重', () => {
    expect(cast(at({}), 'breath', ox, 'wood').next.stars).toBe(5);
    const d = at({ arts: ['wood-1'] }), heal = cast(d, 'breath', ox, 'wood'), born = cast(d, 'breath', ox);
    expect([spellsOf(d.team, 'fire'), heal.next.hp, born.next.burn]).toEqual([['fire', 'wood'], 55, 2]);
    expect(born.dealt).toBeGreaterThan(heal.dealt);
  });
  test('每種氣息看自己的力道；冷門的氣息練得深，打得就重', () => {
    const team = { ...NEW_TEAM, arts: ['ice-1'], force: { fire: 0, ice: 100 } };
    expect(spellPower(team, 'ice', undefined)).toBe(30); expect(spellPower(team, 'fire', undefined)).toBe(15);
  });
  test('進化值得：同樣等級，單氣息比銀白強，雙氣息合擊多一種本事', () => {
    const hit = (attuned: readonly Breath[]) => cast(at({ attuned }), 'combo', ox), plain = hit([]), one = hit(['fire']), two = hit(['fire', 'earth']);
    expect(one.dealt).toBeGreaterThan(plain.dealt * 1.1);
    expect([plain.next.burn, one.next.burn, one.next.shield, two.next.burn, two.next.shield]).toEqual([0, 2, false, 2, true]);
  });
  test('龍的一口比希爾薇一劍重；越長大差得越多', () => {
    const ratio = (stage: Team['stage'], sylvieLevel: number) => spellPower({ ...NEW_TEAM, stage, mastery: 50 }, 'fire', 'fire') / slashDamage({ difficulty: 2, sylvieLevel, streak: 0 });
    const all = [ratio('hatchling', 1), ratio('juvenile', 6), ratio('young', 12), ratio('adult', 20), ratio('ancient', 30)];
    expect(all[0]).toBeGreaterThan(1.3); for (let i = 1; i < all.length; i++) expect(all[i]!).toBeGreaterThan(all[i - 1]!);
  });
});

// 裝備照 docs/pace.md 裡孩子走到那個階段時真的有的加成；法術只算學了第一格，比真的保守
test('對手跟著龍長：血量和攻擊一起長；普通孩子每個階段都好打，也不會一口結束；什麼都沒穿，輸兩次以後也打得贏', () => {
  const foes = foeFileSchema.parse(JSON.parse(readFileSync(`${import.meta.dir}/../src/content/foes.json`, 'utf8'))).foes, kid = KIDS[1]!;
  const at = { juvenile: [16, 6, 1, 0.15, 0.08, 0.15], young: [32, 11, 2, 0.32, 0.14, 0.35], adult: [50, 15, 3, 0.36, 0.26, 0.35], ancient: [62, 19, 5, 0.4, 0.26, 0.35] } as const;
  for (const [stage, [level, sylvieLevel, kinds, slash, breath, guard]] of Object.entries(at)) {
    const s = stage as keyof typeof at, bites: number[] = [], go = (perks: typeof NO_PERKS, lost = 0) => foes.map((f) => {
      const grown = rivalAt(level, s, lost);
      const own = [breathOf(f.kind), ...BREATHS.filter((b) => b !== breathOf(f.kind))].slice(0, kinds), foe = { ...f, hp: Math.round(f.hp + grown.hp), power: Math.round(f.power * grown.power) };
      const team: Team = { ...NEW_TEAM, stage: s, level, sylvieLevel, mastery: 60, attuned: own, arts: BREATHS.map((b) => `${b}-1`), perks };
      bites.push(cast({ ...newDuel(1e6, team), stars: 5 }, 'breath', foe).dealt / foe.hp);
      return measure(foe, team, kid, 40);
    }), runs = go({ ...NO_PERKS, slash, breath, guard, stars: 1 }), most = Math.max(...bites), bare = go(NO_PERKS, 2);
    const mean = (k: 'win' | 'asked') => runs.reduce((n, r) => n + r[k], 0) / runs.length;
    expect(mean('win')).toBeGreaterThan(0.85); expect(bare.reduce((n, r) => n + r.win, 0) / bare.length).toBeGreaterThan(0.9); expect(mean('asked')).toBeGreaterThan(4); expect(mean('asked')).toBeLessThan(10);
    expect(most).toBeLessThan(0.8);
  }
});
test('輸過以後，長出來的部分先剩一半，再剩四分之一；小龍還小的時候沒有長', () => {
  const full = rivalAt(50, 'adult'), once = rivalAt(50, 'adult', 1), more = rivalAt(50, 'adult', 2);
  expect([once.hp, more.hp, rivalAt(50, 'adult', 9).hp]).toEqual([full.hp / 2, full.hp / 4, full.hp / 4]);
  expect(once.power - 1).toBeCloseTo((full.power - 1) / 2); expect(more.power - 1).toBeCloseTo((full.power - 1) / 4);
  for (const lost of [0, 1, 5]) expect(rivalAt(10, 'juvenile', lost)).toEqual({ hp: 0, power: 1 });
  for (let l = 11; l <= 90; l++) expect(rivalAt(l, 'young').hp).toBeGreaterThan(rivalAt(l - 1, 'young').hp);
});
test('多做支線練上去的等級，對手只跟著長一半；還沒超過的一點都不變，也不會練得愈高牠反而愈弱', () => {
  for (const [grade, par] of Object.entries(RIVAL.par) as [string, number][]) {
    expect(rivalAt(par, 'adult', 0, Number(grade))).toEqual(rivalAt(par, 'adult'));
    expect(rivalAt(par + 10, 'adult', 0, Number(grade))).toEqual(rivalAt(par + 5, 'adult'));
    for (let l = 11; l <= 90; l++) expect(rivalAt(l, 'adult', 0, Number(grade)).hp).toBeGreaterThan(rivalAt(l - 1, 'adult', 0, Number(grade)).hp);
  }
  const pars = Object.values(RIVAL.par); expect(pars).toEqual([...pars].sort((a, b) => a! - b!));
});

test('邊界：五種龍息和合擊跳幀時不補發舊粒子，收招不留刻紋和飛屑', () => {
  const { foes } = foeFileSchema.parse(json('src/content/foes.json'));
  const breaths = new Set(foes.map((foe) => breathOf(foe.kind)));
  expect(breaths.size).toBe(5);
  for (const b of breaths) for (const combo of [false, true]) {
    // 模擬手機第一次繪製後停頓到命中，標記用已快取的紋理。
    const live = new Set<Sprite>();
    class Sprite {
      visible = true;
      depth = 0;
      constructor(readonly key: string) { live.add(this); }
      setVisible(v: boolean) { this.visible = v; return this; }
      setDepth(d: number) { this.depth = d; return this; }
      setPosition(x: number, y: number) { expect(Number.isFinite(x + y)).toBe(true); return this; }
      setScale() { return this; }
      setRotation() { return this; }
      setAlpha() { return this; }
      destroy() { live.delete(this); }
    }
    const timelines: { targets: { ms: number }; duration: number; onUpdate(): void; onComplete(): void }[] = [];
    const scene = {
      textures: { exists: () => true },
      add: { image: (_x: number, _y: number, key: string) => new Sprite(key) },
      tweens: { add: (t: typeof timelines[number]) => timelines.push(t) },
    };
    let launches = 0;
    const airs = combo ? [b, ...[...breaths].filter(a => a !== b)] : [b];
    stream(scene as unknown as Phaser.Scene, airs.map(air => ({ air, key: 'breath-' + air })), 56, 5, combo, 230, 160, () => ({ x: 120 + launches++, y: 180 }));
    expect(timelines).toHaveLength(1);
    const run = timelines[0]!;
    const visible = () => [...live].filter((s) => s.visible).map((s) => s.key);
    run.onUpdate();
    expect(visible()).toEqual(['breath-' + b]);
    run.targets.ms = 570;
    run.onUpdate();
    expect(visible()).toContain('breath-mark-' + b);
    for (const air of airs) expect(visible()).toContain('breath-' + air);
    expect(launches).toBeLessThan(combo ? 25 : 20);
    run.targets.ms = 790;
    run.onUpdate();
    expect(visible().length > 0).toBe(combo);
    run.targets.ms = run.duration;
    run.onUpdate();
    run.onComplete();
    expect(live.size).toBe(0);
  }
});

test('試穿用側面帽沿和短披風，額飾隨龍的三個姿勢移動，龍蛋不配戴', () => {
  const hats = wardrobe.filter(i => i.slot === 'helm' && !bodyPiece(i));
  const capes = wardrobe.filter(i => i.slot === 'cape' && i.id !== 'guard-scarf');
  const crests = wardrobe.filter(i => i.slot === 'crest');
  expect(hats.length).toBeGreaterThanOrEqual(8);
  expect(capes.length).toBeGreaterThanOrEqual(9);
  expect(crests.length).toBeGreaterThanOrEqual(9);
  for (const item of [...hats, ...capes]) {
    expect(item.url).toEndWith('/detail-' + item.id + '.webp');
    expect(existsSync(item.url)).toBe(true);
  }
  for (const hat of hats) for (const pose of suitPoses) {
    expect(mountOf('actor-road-3-coat-' + pose, hat)).toBeDefined();
    expect(mountOf('actor-road-3-helm-' + pose, hat)).toBeUndefined();
  }
  for (const crest of crests) {
    expect(mountOf('actor-egg-idle', crest)).toBeUndefined();
    for (const form of ['dragon', 'juvenile-flame', 'young', 'adult', 'ancient']) {
      // 噴息與受擊的額心可以落在同一條垂線上，兩個座標都要核對。
      const points = ['idle', 'breath', 'hurt'].map(pose => {
        const { x, y } = mountOf('actor-' + form + '-' + pose, crest)!;
        return [x,y].join(',');
      });
      expect(new Set(points).size).toBe(3);
    }
  }
});

test('喚名戰中冰息、霜鎖和土盾各自結算，蓄力、擋住和同一題逾時都不多扣', () => {
  const foe = { kind: 'sea' as const, period: 3, power: 10 };
  const d = { ...newDuel(500, { ...NEW_TEAM, arts: ['ice-1'] }), stars: 3 };
  const cold = cast(d, 'breath', foe).next;
  expect(cold.chill).toBe(2);
  expect(cast({ ...cold, stars: 3 }, 'breath', foe).next.chill).toBe(2);
  expect(timeout({ ...cold, shield: true }, foe).next.chill).toBe(2);
  const first = timeout(cold, foe);
  expect([first.taken, first.next.chill]).toEqual([6, 1]);
  const after = answer(first.next, false, { difficulty: 1 }, foe, 0).next;
  expect(timeout(after, foe).next.chill).toBe(1);
  const second = timeout({ ...after, turn: 2 }, foe);
  expect([second.taken, second.next.chill]).toEqual([9, 0]);
  expect(callName(second.next, '錯', '對', foe).taken).toBe(10);
});

test('回春在半血時救急，滿血不溢補，沒學會時仍是六點', () => {
  const foe = { kind: 'paper' as const, period: 3 };
  const use = (hp: number, arts: string[]) => cast({ ...newDuel(500, { ...NEW_TEAM, arts }), hp, stars: 3 }, 'breath', foe).next.hp;
  expect([use(30, []), use(50, ['wood-1']), use(51, ['wood-1']), use(94, ['wood-1'])]).toEqual([36, 65, 61, 100]);
  expect(use(30, ['wood-1', 'wood-2', 'wood-3'])).toBe(60);
});

test('龍息小額加成第一口就有感，同一場不會每一口都進位', () => {
  const foe = { kind: 'stone' as const, period: 3 };
  let d = newDuel(1000, { ...NEW_TEAM, perks: { ...NO_PERKS, breath: .02 } });
  const points: number[] = [];
  for (let i = 0; i < 5; i++) {
    const r = cast({ ...d, stars: 3 }, 'breath', foe);
    points.push(r.dealt);
    d = r.next;
  }
  expect(points).toEqual([19, 18, 19, 18, 18]);
});

test('行走裝備跟著每格手腕、領扣與額心，轉身收起看不到的胸飾、鈴與額飾', () => {
  const knight = ['sylvie','road-3-helm','road-3-coat','road-3'];
  for (const item of wardrobe) {
    const { slot, id } = item;
    if (slot!=='weapon' && slot!=='shield' && slot!=='charm' && slot!=='cape' && slot!=='bell' && slot!=='crest') continue;
    const pet = slot==='cape' || slot==='bell' || slot==='crest';
    const blade = bladeOf(id);
    if (slot==='weapon') expect(blade,id).toBeDefined();
    if (slot==='shield') expect(shields[id] ?? shields[inherits(id) ?? ''],id).toBeDefined();
    for (const actor of pet ? ['dragon','juvenile'] : knight) for (const face of ['', '-side', '-back']) {
      const hidden = face==='-back' && (slot==='charm' || slot==='bell' || slot==='crest');
      const set = new Set<string>(), {left,top,w,h} = bounds(actor);
      for (let frame=-1; frame<count; frame++) {
        const m = stepMount(actor,face,frame,slot,id);
        if (hidden) { expect(m).toBeUndefined(); continue; }
        if (!m) throw Error([id,actor,face,frame].join('/'));
        set.add(m.x+','+m.y);
        expect(m.x>=left && m.x<left+w && m.y>=top && m.y<top+h && m.width>0 && Number.isFinite(m.angle)).toBe(true);
        if (blade && slot==='weapon') {
          // 把貼圖的劍尖換回角色座標，檢查不同握柄長度與素材留白。
          const dx=(blade[2]/512-m.originX)*m.width,dy=(blade[3]/512-m.originY)*m.width;
          const sx=m.x+dx*Math.cos(m.angle)-dy*Math.sin(m.angle);
          const sy=m.y+dx*Math.sin(m.angle)+dy*Math.cos(m.angle);
          const staff = id==='crook-staff';
          expect(sx>=left && sx<left+w && sy>=top && sy<top+h).toBe(true);
          expect(staff ? sy<m.y-45 : sy>m.y).toBe(true);
          const fist = walkingArms(actor,face,frame,'weapon')!;
          expect([m.x,m.y]).toEqual([fist.x,fist.y]);
        }
      }
      if (!hidden) expect(set.size,id+'/'+actor+face).toBeGreaterThan(1);
    }
  }
});

test('各把武器隨握心換角度，行囊與戰鬥共用同一副手腕，格擋沿胸甲接招', () => {
  const weapons=wardrobe.filter(i=>i.slot==='weapon');
  for (const item of weapons) expect(grips[item.id] ?? grips[inherits(item.id) ?? ''],item.id).toBeDefined();
  for (const actor of ['sylvie','road-3','road-3-coat','road-3-helm']) {
    const stances=new Set<string>();
    for (const item of weapons) {
      const turns=[];
      for (const pose of suitPoses) {
        const k=actor+'-'+pose, m=mountOf(k,item)!;
        expect(mountOf('actor-'+k,item)).toEqual(m);
        turns.push(m.wrist?.turn ?? 0);
        if (pose==='guard') expect(m.wrist).toBeUndefined();
        if (!m.wrist) continue;
        const {x,y,turn,axis}=m.wrist;
        // 劍鍔、手和武器軸同轉，不可只移動劍尖。
        expect(Math.hypot(m.x-x,m.y-y)).toBeWithin(49,51);
        expect(Math.abs(Math.sin(Math.atan2(m.y-y,m.x-x)-axis!-turn))).toBeLessThan(.02);
      }
      stances.add(turns.join(','));
    }
    expect(stances.size).toBeGreaterThanOrEqual(16);
  }
});

test('真名一句一句念：一招最多念完一句，念完牠重新蓄力；輸過的人少分一句，練習一口氣念完', () => {
  const foe = { hp: 150, power: 20, period: 4, kind: 'wild' as const, id: 'pass-latch' }, team: Team = { ...NEW_TEAM, stage: 'ancient', level: 80, mastery: 80, arts: ['fire-1', 'fire-2'] };
  const start = (verses = 1) => ({ ember: false, kept: 0, ally: null, times: 0, verses }), open = (verses = 1) => ({ ...newDuel(foe.hp, team, start(verses)), stars: 5 });
  const once = cast(open(), 'breath', foe).dealt, two = cast(open(2), 'breath', foe), three = cast({ ...open(3), turn: 3 }, 'breath', foe);
  expect(once).toBeGreaterThan(75);
  expect([two.dealt, two.next.foeHp, verseDone(open(2), two.next)]).toEqual([75, 75, true]);
  expect([three.dealt, intentOf(three.next.turn, foe.period)]).toEqual([50 + 23, 'charge']);
  // 分三句的，念完一句，下一句開頭先亮一兩個字；下一口還是停在下一句的句尾
  expect(cast({ ...three.next, stars: 5, acted: false }, 'breath', foe).next.foeHp).toBe(50 - 23);
  // 最後一句沒有下一道關口，可以直接念完
  expect(cast({ ...open(2), foeHp: 75 }, 'breath', foe).next.foeHp).toBe(0);
  // 念完一句的那一題，牠來不及出大招
  const heavy = { ...open(2), foeHp: 76, turn: 3, stars: 0 };
  expect(intentOf(3, foe.period)).toBe('heavy'); expect([answer(heavy, true, { difficulty: 1 }, foe, 0).taken, answer({ ...heavy, foeHp: 150 }, true, { difficulty: 1 }, foe, 0).taken > 0]).toEqual([0, true]);
  expect([...stopsOf('一二三四五六七八', open(2).gates, foe.hp)]).toEqual([3]);
  expect([...stopsOf('一二三四五六七八九十甲乙丙丁戊己', open(2).gates, foe.hp)]).toEqual([7]);
  for (const [g, small, big] of [[3, 1, 2], [4, 2, 2], [5, 2, 2], [6, 2, 3], [7, 2, 3]] as const) expect([versesOf(g, false), versesOf(g, true)]).toEqual([small, big]);
  // 體力除不盡時，念完的那一句也要亮到最後一個字；分兩句的，這時就能喊真名
  for (const name of ['一二三四五六七八', '一二三四五六七八九十甲乙丙丁戊己']) for (const verses of [2, 3]) for (let hp = 60; hp < 260; hp++) {
    const { gates = [] } = newDuel(hp, team, start(verses)), ends = [...stopsOf(name, gates, hp)];
    gates.forEach((at, i) => expect([hp, inscriptionOf(name, at, hp).slice(0, ends[i]! + 1).every((c) => c.known)]).toEqual([hp, true]));
    if (verses === 2) { expect([hp, canCall({ ...newDuel(hp, team, start(2)), foeHp: gates[0]! }, hp)]).toEqual([hp, true]); if (name.length === 16) expect([hp, ends]).toEqual([hp, [7]]); }
  }
});
