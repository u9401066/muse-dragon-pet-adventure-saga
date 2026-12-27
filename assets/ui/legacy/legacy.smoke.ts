import { expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { NameSeal, RubbingBook } from './Legacy.tsx';
import { glyphs } from './glyphs.ts';

test('六個小篆逐字有出處，字圖只含本地路徑', async () => {
  const credits = await Bun.file(import.meta.dir + '/README.md').text();
  // 只在逐字重做來源與像素比對後更新，防止無意間互換字圖或改壞筆畫。
  const hash = new Bun.CryptoHasher('sha256').update(JSON.stringify(glyphs)).digest('hex');
  expect(hash).toBe('a77a6c23a335155c0f39e1a7033bd56cb00695a3267e5bb111a0641b491a91e7');
  expect(Object.keys(glyphs)).toEqual([...'日月山水歸名']);
  for (const [word, glyph] of Object.entries(glyphs)) {
    expect(credits).toContain('File:' + word + '-seal.svg');
    expect(glyph.path.length).toBeGreaterThan(0);
    for (const d of glyph.path) expect(d).toMatch(/^[MLCQAZSTHV\d\s,.+-]+$/i);
  }
});

test('拓本預設收起，可自行翻看四張圖，未打開答案時不藏今字或讀音', () => {
  const book = renderToStaticMarkup(createElement(RubbingBook));
  expect(book).not.toMatch(/<details[^>]* open|[日月山水]|(?:src|href)=|animation:/);
  expect(book.match(/aria-pressed="true"/g)).toHaveLength(1);
  expect(book.match(/aria-pressed="false"/g)).toHaveLength(3);
  expect(book).toContain('看今天的寫法');
  for (const mark of ['日', '月', '山', '水'] as const) {
    for (const path of glyphs[mark].path) expect(book).toContain(path);
  }
});

test('朱白兩種歸名印的字形一致，縮小仍有完整文字標籤', () => {
  for (const white of [false, true]) {
    const seal = renderToStaticMarkup(createElement(NameSeal, { white, size: 50 }));
    expect(seal).toContain(white ? '歸名印，白文' : '歸名印，朱文');
    expect(seal).toContain(white ? 'fill="#fff1cd"' : 'fill="#992e1c"');
    expect(seal).toContain('width="50" height="40"');
    for (const mark of ['歸', '名'] as const) {
      for (const path of glyphs[mark].path) expect(seal).toContain(path);
    }
  }
});
