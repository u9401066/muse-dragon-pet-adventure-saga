import { expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ProofSeal } from '../battle/masters/ProofSeal.tsx';
import { TowerReply } from '../battle/masters/TowerReply.tsx';
import { REGALIA } from '../../src/engine/regalia.ts';
import { clueOf } from '../../src/engine/duel.ts';
import { curseFoe, foes, heartFoe, hearts } from '../../src/ui/content.ts';
import { FOES, foeSkin, gentleUrl } from '../../src/ui/battle-art.ts';
import { BattleImages } from '../runtime/capacity/battle.ts';
import { tokens } from './art.ts';
import { gentleName, gentleText, shownMoves } from './display.ts';
import { gentle, setGentle } from './mode.ts';
import { battleCue } from './trials.ts';

const equipment = ['hush-crest', 'suspicious-lens', 'cannot-stop-boots', 'look-back-helm',
  'too-heavy-armor', 'stamping-boots', 'clinging-ring', 'debt-sword', REGALIA];
const echoes = hearts.flatMap(h => h.layers.map((_, i) => heartFoe(h.breath, i, 0)));

test('安心試煉涵蓋五門十五層、八件解咒與禮甲。回到門前也讀同一版，保留真名、數字和技能條件', () => {
  const before = gentle();
  try {
    const trials = equipment.map(curseFoe);
    expect(echoes).toHaveLength(15);
    setGentle(true);
    for (const f of [...foes, ...echoes, ...trials]) {
      const original = JSON.stringify(f);
      const clue = clueOf(f.id) ?? '';
      const moves = shownMoves(f.id, f.moves);
      const lines = [gentleName(f.id, f.name), gentleText(f.intro), gentleText(f.restored), gentleText(clue), ...Object.values(moves)];
      expect(lines.join(''), f.name).not.toMatch(/蛀書蟲|書蠹|石像鬼|露齒|鉗尖|撲|咬|衝撞|鬼影|墨影|黑色的眼睛|黑黑的手|纏住戒指|砍|刺|抽打/);
      expect(gentleText(clue).match(/\d+/g)).toEqual(clue.match(/\d+/g));
      expect(moves.heavy).not.toBe('彩線飛舞');
      expect(JSON.stringify(f)).toBe(original);
    }
    for (const f of trials) expect(gentleUrl(foeSkin(f.id, 'tower-square'))).toBe(tokens.get('ink-wraith')!);
    setGentle(false);
    for (const f of [...echoes, ...trials]) {
      expect(gentleName(f.id, f.name)).toBe(f.name);
      expect(gentleText(f.intro)).toBe(f.intro);
      expect(gentleText(f.restored)).toBe(f.restored);
      expect(shownMoves(f.id, f.moves)).toBe(f.moves);
    }
  } finally { setGentle(before); }
});

test('塔底換層時舊圖尚在，安心版主圖和場景斷線都不補載攻擊姿勢', async () => {
  const before = gentle();
  try {
    setGentle(true);
    const battle = new BattleImages();
    for (const foe of [...echoes, curseFoe(REGALIA)]) {
      const requested: string[] = [];
      const cached = new Set(['art-' + foe.id + '-blank', 'art-' + foe.id + '-charge', foe.id + '-blank']);
      await battle.prepare({foe, scene:'tower-deep', stage:'hatchling'}, {
        exists: key => cached.has(key), remove: key => cached.delete(key), addImage: key => cached.add(key),
      }, async src => { requested.push(src); throw Error('斷線'); }, false);
      expect(requested).toContain(gentleUrl(foe.id));
      expect(requested).not.toContain(FOES[foe.id]!.blank);
      expect(requested).not.toContain(FOES[foe.id]!.charge);
    }
  } finally { setGentle(before); }
});

test('塔主對證保留進度與圖案，安心時停用章印動態與打擊聲', () => {
  const before = gentle();
  try {
    for (const on of [false, true]) {
      setGentle(on);
      for (const speaker of ['glenn','cyrus','elaine','maree','rhodes']) {
        const seal = renderToStaticMarkup(createElement(ProofSeal, { speaker }));
        const show = (solved: number) => renderToStaticMarkup(createElement(TowerReply, { speaker, solved, total: 2 }));
        expect(show(0)).not.toBe(show(2));
        for (const markup of [show(1), seal]) {
          expect(markup).toContain('<svg');
          expect(markup.includes('data-still="true"')).toBe(on);
        }
      }
      for (const action of ['slash','breath','combo','hurt','guard'] as const) {
        const cue = battleCue(on, action, .14);
        if (!on) expect(cue).toEqual([action, .14, 1]);
        else {
          expect(['tap','page','bell']).toContain(cue[0]);
          expect(cue[2]).toBeLessThanOrEqual(.5);
        }
      }
    }
  } finally { setGentle(before); }
});
