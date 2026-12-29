import '../src/ui/packs-all.ts';
import {test, expect} from 'bun:test';
import {renderToStaticMarkup} from 'react-dom/server';
import {createElement} from 'react';
import {sceneInk} from '../src/ui/scene-ink.ts';
import {Plate} from '../src/ui/Plate.tsx';
import {SCENE} from '../src/ui/art-list.ts';

const barrel = 'q4-rain-barrel--t01';
const dragon = 'q4-who-wastes-more--d24';
const render = (src: string) => renderToStaticMarkup(createElement(Plate, {src}));

test('物證只疊在指定原圖，分包版、網址與快取版一致，替代遠景和同名查詢字串留白', () => {
  const src = SCENE[barrel]!;
  const {alt} = sceneInk(src)!;
  expect(alt).toContain('八格');
  expect(sceneInk('pack:scene-port-1/' + barrel + '.webp')?.alt).toBe(alt);
  expect(render('img/scenes/' + barrel + '.webp?v=3')).toContain(alt);
  expect(render('img/map/horizon/millstone.webp?from=' + barrel + '.webp')).not.toContain('<svg');
  expect(sceneInk('img/scenes/unrelated-' + barrel + '.webp')).toBeUndefined();
  expect(sceneInk('img/scenes/' + barrel + '.webp.old')).toBeUndefined();
  expect(sceneInk('img/scenes/' + barrel + 'a.webp')).toBeUndefined();
});

test('兩個桶子各有八格，塗九格。五個補丁的形狀和順序能從右翅認出來', () => {
  const table = render(SCENE[barrel]!);
  expect(table.match(/#ffe2a5/g)).toHaveLength(9);
  expect(table.match(/skewX\(-4\)/g)).toHaveLength(2);
  expect(table.match(/stroke-width="4"/g)).toHaveLength(18);
  const patches = [...render(SCENE[dragon]!).matchAll(/<polygon points="([^"]+)"/g)];
  const vertices = patches.map(m => m[1]!.split(' '));
  expect(vertices.map(v => v.length)).toEqual([4,4,4,3,3]);
  expect(vertices[0]!.slice(1,3)).toEqual([vertices[1]![0]!,vertices[1]![3]!]);
  expect(render(SCENE[dragon]!)).not.toContain('八格');
});

test('地圖、蠟印與分糧圖都把線索留在同一張故事插圖', () => {
  for (const key of ['m3-four-small-things--p02','m5-thirty-seventh--c02','m5-thirty-seventh--c03','m6-bread-first--p02','m6-bread-first--t02']) {
    const page = render(SCENE[key]!);
    expect(page.match(/<img /g)).toHaveLength(1);
    expect(page.match(/<svg /g)).toHaveLength(1);
    expect(page).toContain('viewBox="0 0 1080 720"');
    expect(page).toContain('pointer-events:none');
  }
});

test('黑板照課文原句書寫，讓孩子自己找錯字', () => {
  const chalk = render(SCENE['m7-wrong-word--a16']!);
  expect(chalk).toContain('四月二日，天氣啨，風從南邊來。');
});

test('月份表逐行取自正文，保留當年少掉的三角與十四年前的五個問號', () => {
  const page = render(SCENE['ch-g3-eleventh-chime--p03']!);
  expect(page.match(/<circle /g)).toHaveLength(6);
  expect(page.match(/stroke="#8a391d"/g)).toHaveLength(5);
  expect(page.match(/>？<\/text>/g)).toHaveLength(5);
  expect(page).toContain('五年前到十二年前');
  expect(page).toContain('第十一個又會響的那個月');
  expect(sceneInk('ch-g3-eleventh-chime--p03.webp', () => '未完成的表格')).toBeUndefined();
});
