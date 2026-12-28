import { expect, test } from 'bun:test';
import { existsSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { comparisons } from '../src/ui/nature/comparisons.ts';
import { FieldGuide } from '../src/ui/nature/FieldGuide.tsx';
import { entries } from '../src/ui/nature/entries.ts';
import { more } from '../src/ui/nature/more.ts';
import { pictures } from '../src/ui/nature/pictures.ts';
import { lookedAt } from '../src/ui/realm.ts';

test('對照沿用七處見聞和臺灣圖版，只顯示已讀的地景，不替原有物種簽到',()=>{
  const flags=['cleft-inside','cleft-pen','school-north','pond-board','tea-bowls','border-heron','border-flag'].map(lookedAt);
  const all=[...entries,...more];
  expect(comparisons([]).size).toBe(0);
  const pairs=comparisons(flags);
  expect(pairs.size).toBe(flags.length);
  for(const [id,{place,prompt}] of pairs){
    expect(all.some(e=>e.id===id)).toBe(true);
    expect(existsSync(pictures[id]!)).toBe(true);
    expect(existsSync(place.url)).toBe(true);
    expect([...comparisons([lookedAt(place.id)]).keys()]).toEqual([id]);
    expect(prompt).toContain('？');
  }
  const render=(flags:string[])=>renderToStaticMarkup(createElement(FieldGuide,{head:null,flags}));
  const start=render([]), later=render(flags);
  expect(start).not.toContain('對照・');
  expect(later).toContain('走訪線索 0／'+all.length);
  for(const {place} of pairs.values())expect(later).toContain('對照・'+place.name);
  expect(later).not.toContain('<img');
});
