import { gentleText } from './display.ts';
import { scriptOf } from '../../src/ui/content.ts';
import { expect, test } from 'bun:test';
import '../../src/ui/packs-all.ts';
import { SCENE } from '../../src/ui/art-list.ts';
import { practiceQuestions, handRound, hardQuestions, heartQuestions, hearts, foes, questionsFor } from '../../src/ui/content.ts';
import { available, practiceSet } from './quiz.ts';
import { main } from './main.ts';
import { side } from './side.ts';
import { gentle, setGentle } from './mode.ts';
import { mayWarm, sceneFor } from './scenes.ts';
import { reviewed } from './reviewed.ts';

test('安心版逐張核對劇情圖、地區預載及一般版還原，尚未檢查的圖先只讀文字', () => {
  const old = gentle(), changed = new Set([...main, ...side]);
  try {
    setGentle(true);
    // 清單裡的圖都還在。新插圖不擋提交，沒看過以前安心顯示只放文字，這裡提醒一聲
    for (const key of reviewed) expect(SCENE[key], key).toBeTruthy();
    const waiting = Object.keys(SCENE).filter((key) => !reviewed.has(key));
    if (waiting.length) console.warn(`安心顯示還沒看過 ${waiting.length} 張新插圖：${waiting.join('、')}`);
    expect(changed.size).toBe(main.size + side.size);
    for (const key of changed) expect(SCENE[key]).toBeTruthy();
    for (const [key, url] of Object.entries(SCENE)) {
      const safe = sceneFor(key, url);
      if (!reviewed.has(key)) { expect(safe).toBeUndefined(); continue; }
      expect(safe).toBeTruthy();
      expect(safe === url).toBe(!changed.has(key));
      expect(mayWarm('img/scenes/' + key + '.webp?v=test')).toBe(!changed.has(key));
      if (changed.has(key)) expect(safe).toContain('/horizon/');
    }
    expect(sceneFor('next--unreviewed', 'new.webp')).toBeUndefined();
    expect(mayWarm('img/scenes/next--unreviewed.webp')).toBe(false);
    setGentle(false);
    for (const key of changed) expect(sceneFor(key, SCENE[key])).toBe(SCENE[key]);
    expect(mayWarm('img/scenes/next--unreviewed.webp')).toBe(true);
  } finally { setGentle(old); }
});

test('安心抽題整題避讓，所有敵人、解咒和心石仍可抽題，切回後保留原圖及答案', () => {
  const old = gentle();
  try {
    setGentle(true);
    const bank = practiceQuestions('science', 3, null,'bank');
    const image = bank.find(q=>q.id==='science-g3-fig-003')!;
    expect(image.figure).toBeTruthy();
    expect(practiceSet(bank)).not.toContain(image);
    expect(available({choices:['bird','spider']})).toBe(false);
    expect(available({explanation:'甲是蜘蛛'})).toBe(false);
    expect(available({en:'Spiders'})).toBe(false);
    const original = JSON.stringify(image);
    for (const foe of foes) expect(practiceSet(questionsFor(foe,{})).length).toBeGreaterThan(0);
    for (const grade of [3,4,5,6,7]) {
      expect(practiceSet(hardQuestions(grade,{})).length).toBeGreaterThan(0);
      for (const h of hearts) for (const layer of h.layers.keys())
        expect(practiceSet(heartQuestions(h.breath,layer,0,grade,{})).length).toBeGreaterThan(0);
      for (const subject of ['science','english','math','chinese','social'] as const) {
        const pool = practiceSet(practiceQuestions(subject,grade,null,'all'));
        expect(pool.length).toBeGreaterThanOrEqual(10);
        const hands = practiceSet(handRound(subject,grade,null,[],10));
        expect(JSON.stringify([...hands,...pool])).not.toMatch(/蜘|蛛|spider/i);
      }
    }
    setGentle(false);
    expect(practiceSet(bank)).toBe(bank);
    expect(available(image)).toBe(true);
    expect(JSON.stringify(image)).toBe(original);
  } finally { setGentle(old); }
});

test('安心故事的替身與畫面相符，兩支槳的細絲、燈語和題目選項都還能判讀', async () => {
  const old = gentle();
  try {
    setGentle(true);
    for (const [id, key, word] of [['q3-crab-school','a01','竹籃'],['ch-g5-missing-word','c02','書刷']] as const) {
      const node = scriptOf(id).nodes[key]!;
      if (node.type !== 'narration') throw Error(id);
      expect(gentleText(node.text)).toContain(word);
    }
    expect(gentleText('Where is the worm? We will go with you.')).toContain('Where is the brush?');
    expect(gentleText('三長，兩短')).toBe('三長，兩短');
    // 連同手札、提示和英文旁白檢查。若新增的篇章出現漏字，請逐句重看上下文。
    for (const name of new Bun.Glob('**/*.json').scanSync('src/content')) {
      const data = await Bun.file('src/content/' + name).json();
      JSON.stringify(data, (key: string, v: unknown) => {
        if (typeof v === 'string' && /蛛|spider|大書蟲|大蛾|補網蟹/i.test(v))
          expect(gentleText(v),name).not.toMatch(/蛛|spider|大書蟲|大蛾|補網蟹/i);
        if ((key === 'choices' || key === 'items') && Array.isArray(v) && v.every(x=>typeof x==='string'))
          expect(new Set(v.map(gentleText)).size,name).toBe(new Set(v).size);
        return v;
      });
    }
  } finally { setGentle(old); }
});
