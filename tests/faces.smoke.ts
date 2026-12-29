/** 對話、旅伴與地圖必須找回同一個人，通用角色代號不能用來猜臉。 */
import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { files as maps } from '../src/content/maps/index.ts';
import { files as quests } from '../src/content/quests/index.ts';
import { files as stories } from '../src/content/story/index.ts';
import { files as traces } from '../src/content/traces/index.ts';
import millstone from '../src/content/maps/millstone.json';
import everlight from '../src/content/maps/everlight.json';
import { questSchema, storyChapterSchema, traceFileSchema, zoneSchema } from '../src/content/schema.ts';
import { crowns } from '../assets/map/town048/crowns.ts';
import { objectsOf } from '../src/engine/map.ts';
import { actorCode, faceArt, PEOPLE, faceOf, avatarOf, portraitOf } from '../src/ui/art.ts';
import { Bubble } from '../src/ui/StoryPanel.tsx';
import { Novel } from '../src/ui/Novel.tsx';
import { bodyOf, isDrawn, SHEETS, zoneSheets } from '../src/ui/world/props.ts';
import { FIGURES } from '../src/ui/world/figures.ts';
import { foes } from '../src/content/foes.json';
import { volumeFlag } from '../src/engine/quest.ts';
import { leaveTraces } from '../src/engine/trace.ts';
import { defaultSave } from '../src/save/types.ts';
import { viewOf } from '../src/ui/aims.ts';
import { zones } from '../src/ui/content.ts';
import { traceSheets } from '../src/ui/realm.ts';

test('石磨鎮閒聊共用小布的立繪，劇本保留表情，皮普不借小布的臉', () => {
  const boy = objectsOf(zoneSchema.parse(millstone)).find(o => o.id === 'bram')!;
  const pip = objectsOf(zoneSchema.parse(everlight)).find(o => o.id === 'pip')!;
  expect(boy.sprite).toBe(pip.sprite);
  expect(bodyOf(boy)).toBe('npc-bram');
  expect(bodyOf(pip)).not.toBe('npc-bram');
  const talk = (who: string, face: string) => renderToStaticMarkup(createElement(Bubble, { who, face, text: boy.talk![0]!, onNext: () => {} }));
  const chat = talk(boy.name, PEOPLE[boy.name]!);
  expect(chat).toContain('class="face"');
  expect(chat).toContain('boy-neutral.webp');
  const script = { id: 'demo', title: '', cast: {}, beats: [], quest: null, tale: null, nodes: { a: { type: 'line' as const, speaker: boy.sprite!, expr: 'sad' as const, text: '我找不到她。', next: 'b' } } };
  const story = renderToStaticMarkup(createElement(Novel, { story: script, lines: ['a'], rest: [], onReach: () => {}, onNext: () => {} }));
  expect(story).toContain('class="portrait boy"');
  expect(story).toContain('boy-sad.webp');
  expect(talk(pip.name, PEOPLE[pip.name]!)).not.toContain('boy-neutral.webp');
  expect(talk('還沒畫的孩子', faceOf('boy', { boy: '還沒畫的孩子' }))).not.toContain('<img');
});

test('小布、皮普和學徒庭的孩子都有自己的圖，地圖和說話者可取得同一人的立繪或頭像', () => {
  const listed = readFileSync('docs/npc-list.md', 'utf-8');
  const missing = Object.entries(PEOPLE).filter(([, code]) => !portraitOf(code) && !avatarOf(code) && !listed.includes(` \`${code}\`\n`));
  expect(missing).toEqual([]);
  const children = ['小布', '皮普', '抱著書的女孩', '坐窗邊的男孩', '綁辮子的女孩'];
  const faces = children.map(name => portraitOf(PEOPLE[name]!) ?? avatarOf(PEOPLE[name]!));
  expect(new Set(faces).size).toBe(children.length);
});

test('主支線的鎮民、說話者和證人都有對應圖像，進地區時載入本人的立牌', () => {
  const tasks = quests.map(q => questSchema.parse(q));
  const missing = new Set<string>();
  const check = (code: string, name: string) => {
    if (!portraitOf(code) && !avatarOf(code)) missing.add(name);
  };
  for (const file of maps) {
    const town = zoneSchema.parse(file);
    const extras = tasks.filter(q => q.zone === town.id).flatMap(q => q.adds ?? []);
    for (const o of [...objectsOf(town), ...extras]) {
      if (o.kind !== 'npc') continue;
      check(PEOPLE[o.name] ?? '', o.name);
      const key = bodyOf(o);
      // 希爾薇和小龍在開場預載，會說話的失名者沿用戰鬥原圖。
      if (key === 'sylvie' || key === 'dragon' || /-(blank|restored)$/.test(key)) continue;
      if (!SHEETS[key] || !zoneSheets([key]).includes(key)) missing.add(o.name + '的地圖立牌');
    }
  }
  for (const script of [...tasks, ...stories.map(s => storyChapterSchema.parse(s))]) {
    for (const n of Object.values(script.nodes)) {
      if (n.type === 'line' || n.type === 'testify') check(faceOf(n.speaker, script.cast), script.cast?.[n.speaker] ?? n.speaker);
    }
  }
  // 還沒畫的人，必須已經寫進委託清單，才可以先用墨線小人上場
  const listed = readFileSync('docs/npc-list.md', 'utf-8');
  const ordered = (name: string) => new RegExp(`^### ${name.replace('的地圖立牌', '')}[ （]`, 'm').test(listed);
  expect([...missing].filter((name) => !ordered(name))).toEqual([]);
});

test('每一位鎮民在地圖上都畫得出來，不會變成黑色方框', () => {
  const tasks = quests.map((q) => questSchema.parse(q));
  const blank = maps.flatMap((file) => {
    const town = zoneSchema.parse(file);
    return [...objectsOf(town), ...tasks.filter((q) => q.zone === town.id).flatMap((q) => q.adds ?? [])];
  }).filter((o) => o.kind === 'npc').filter((o) => {
    const key = bodyOf(o), foe = /^(.+)-(blank|restored)$/.exec(key)?.[1];
    return !(key === 'sylvie' || key in FIGURES || SHEETS[key] || isDrawn(key) || foes.some((f) => f.id === foe));
  }).map((o) => `${o.name}：${bodyOf(o)}`);
  expect(blank).toEqual([]);
});

test('做完事才出現的人和東西，擺出來要用的立牌都先備好了，不會變成黑色方塊', () => {
  const missing = traces.map((f) => traceFileSchema.parse(f)).flatMap((f) => f.traces.filter((t) => t.kind !== 'swap' && t.kind !== 'move' && !t.on).flatMap((t) => {
    const town = zones.find((z) => z.id === f.zone)!, bare = { ...town, objects: [], exits: [], rooms: town.rooms?.map((r) => ({ ...r, objects: [] })) };
    const ready = traceSheets([t]);
    return objectsOf(leaveTraces(bare, [t])).filter((o) => !ready.includes(bodyOf(o))).map((o) => `${o.name}：${bodyOf(o)}`);
  }));
  expect(missing).toEqual([]);
});

test('孩子和大人不共用名字：臉、立牌和身高都照名字找，同名就會變成同一個人', () => {
  const cast = [
    ...maps.flatMap((f) => objectsOf(zoneSchema.parse(f))),
    ...quests.flatMap((q) => questSchema.parse(q).adds ?? []),
    ...traces.flatMap((f) => traceFileSchema.parse(f).traces),
  ].flatMap((o) => o.kind === 'npc' && o.sprite && o.name ? [{ id: o.id, name: o.name, looks: o.sprite.split('|') }] : []);
  const child = (looks: readonly string[]) => looks.some((l) => l === 'boy' || l === 'girl');
  const GROWNUP = new Set(['man', 'woman', 'elder', 'sailor', 'smith', 'merchant', 'messenger', 'copyist', 'hunter', 'innkeeper', 'shipwright']);
  // 有自己立牌的大人不用通用的樣子，改看人物表寫的年紀：二十歲以上算大人
  const listed = readFileSync('docs/npc-list.md', 'utf-8');
  const grownup = (name: string) => {
    const about = listed.split(` \`${PEOPLE[name] ?? '-'}\`\n`)[1]?.split('\n### ')[0]?.split('\n- ')[0] ?? '';
    return /^[二三四五六七八九]十/.test(/[一二三四五六七八九十]+多?歲/.exec(about)?.[0] ?? '');
  };
  const adults = new Set(cast.filter((o) => o.looks.some((l) => GROWNUP.has(l))).map((o) => o.name));
  expect(cast.some((o) => o.id === 'tr-counting-boy')).toBe(true);
  expect(cast.filter((o) => child(o.looks) && (adults.has(o.name) || grownup(o.name))).map((o) => `${o.name}（${o.id}）`)).toEqual([]);
});

test('升級橫幅與旅伴頁用得到小龍和希爾薇的臉', () => {
  for (const [who, expr] of [['dragon', 'excited'], ['sylvie', 'neutral'], ['sylvie', 'gentle']] as const) expect(portraitOf(who, expr)).toContain(who);
});

test('露露讀到六年級以後換成大一點的樣子；載入圖時不需要先翻開哪一本書', () => {
  const app = readFileSync('src/ui/sprites.ts', 'utf-8'), list = /const spritesOf = [^;]*;/.exec(app)![0];
  expect(list).toContain('grow(o)');
  expect(list).not.toContain('book.current');
  expect(list).not.toContain('view(');
  const z = zones.find((x) => x.id === 'everlight')!, s = defaultSave('試', 3, new Date());
  const lulu = () => objectsOf(viewOf(z, s.progress)).filter((o) => o.name === '露露').map(bodyOf);
  const chat = () => {
    const lulu = objectsOf(viewOf(z, s.progress)).find(o => o.id === 'lulu')!;
    return renderToStaticMarkup(createElement(Bubble, { who:lulu.name, face:actorCode(lulu), text:'回來啦。', onNext:() => {} }));
  };
  expect(lulu()).toEqual(['npc-lulu']);
  expect(chat()).toContain('lulu-neutral.webp');
  s.progress.flags.push(volumeFlag(6));
  expect(lulu()).toEqual(['npc-lulu-grown']);
  expect(chat()).toContain('lulu-grown-neutral.webp');
  expect(actorCode({ name: '北坡的老樹人', sprite: 'old-treant-blank' })).toBe('old-treant-blank');
  expect(actorCode({ name: '不認識的孩子', sprite: 'girl' })).toBe('');
  expect(faceArt('').src).toBeUndefined();
});

import { actorEntries, actorRegressions, checkActors } from '../scripts/check-actors.ts';

test('從每次出場反查頭像與地圖。沿路故事不可退成首字，葛倫和葛蘭不共用臉', () => {
  const report = checkActors();
  expect(actorRegressions(report)).toEqual([]);
  expect(report.uses.filter(u => !u.face)).toEqual([]);
  expect(report.spots.filter(s => !s.face)).toEqual([]);
  expect(report.spots.find(s => s.id === "tr-waiting-man")).toMatchObject({ sprite: "npc-old-courier", face: "tr-waiting-man.webp" });
  expect(report.spots.find(s => s.id === "qrc-wait")?.face).toBe("qrc-wait.webp");
  expect(report.spots.find(s => s.id === "ts-ewe")?.face).toBe("little-afternoon.webp");
  expect(actorRegressions({...report, mapPending:'鎮上\t戶外\t地圖\tnewcomer\tnew\n'})).toHaveLength(1);
  const road = report.uses.filter(u=>/^[ws][3-7]-/.test(u.source));
  expect(road.length).toBeGreaterThan(0);
  expect(road.filter(u=>!u.face)).toEqual([]);
  const glen = road.filter(u=>u.source==='s3-ten-empty-shells' && u.name==='葛倫');
  expect(new Set(glen.map(u=>u.face))).toEqual(new Set(['neutral','determined','surprised','sad'].map(e=>'glen-'+e+'.webp')));
  expect(glen.every(u=>u.state==='指定表情')).toBeTrue();
  expect(report.spots.some(s=>s.room)).toBeTrue();
  const walkers = report.spots.filter(s=>s.path.length);
  expect(walkers.length).toBeGreaterThanOrEqual(42);
  expect(walkers.every(s=>s.motion.kind === '巡路' && s.motion.frames > 0 && s.motion.nightSpeed < s.motion.speed && s.scale && s.scale > 0)).toBeTrue();
  expect(report.spots.find(s=>s.id==='father')?.motion).toMatchObject({kind:'動作',action:'npc-william-light'});
  const aliases = actorEntries(report, '喝茶的人');
  expect(aliases.some(a=>a.name==='等路的人')).toBeTrue();
  expect(aliases.every(a=>a.code==='waiting-man')).toBeTrue();
  expect(report.spots.find(s=>s.id==='las')).toMatchObject({code:'las',face:'las.webp'});
  // 開啟路上認識的人會同時畫出衡塔排隊的四人，確保從立牌、閒聊和實際發言都能找到同一張臉。
  for (const code of ['peg','queue-man','queue-girl','queue-cook']) {
    const resident = report.spots.find(s=>s.zone==='scale-tower' && s.code===code)!;
    const lines = report.uses.filter(u=>u.code===code);
    expect(resident.face).toMatch(new RegExp('^'+code+'[-.]'));
    expect(lines.length).toBeGreaterThan(0);
    expect(lines.every(u=>u.face===resident.face || u.face.startsWith(code+'-'))).toBeTrue();
  }
  expect(report.spots.some(s=>s.shared)).toBeTrue();
  expect(crowns['npc-lulu-grown']!).toBeGreaterThan(crowns['npc-lulu']!);
  expect(report.spots.filter(s=>s.sprite.startsWith('npc-') && !(s.rise && s.rise>0))).toEqual([]);
});

test('船廚、紙坊學徒和旅人各用自己的圖，改稱呼後不換臉', () => {
  const codes = ['las', 'waiting-man', 'paper-boy', 'cook', 'edd', 'cabin-boy', 'big-apprentice', 'nico', 'euan', 'mill-master',
    'hemm', 'old-sailor', 'boot-soldier', 'joanna', 'opal', 'jacob', 'old-penman', 'pia', 'gowen', 'hather'];
  const names = Object.entries(PEOPLE).filter(([, id]) => codes.includes(id));
  expect(new Set(names.map(([, id]) => id)).size).toBe(codes.length);
  for (const [name, id] of names) {
    const speaker = faceOf('visitor', { visitor: name });
    const line = renderToStaticMarkup(createElement(Bubble, { who: name, face: speaker, text: '你好。', onNext: () => {} }));
    expect(line, name).toContain('/avatars/' + id + '.webp');
  }
  expect(PEOPLE['喝茶的人']).toBe('waiting-man');
  expect(PEOPLE['等路的人']).toBe('waiting-man');
});
