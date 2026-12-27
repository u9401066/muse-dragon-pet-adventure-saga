/** 版型：看樣式表就能抓到的跑版。要打開瀏覽器才看得出來的，在 scripts/play/layout.cjs */
import { expect, test } from 'bun:test';
import { Glob } from 'bun';

const sheets = [...new Glob('{src,assets}/**/*.css').scanSync('.')].map((f) => [f, require('node:fs').readFileSync(f, 'utf-8').replace(/\/\*[\s\S]*?\*\//g, '')] as const);

test('橫的格線畫在內文自己身上，格子和行高一樣高，字才不會被線切過去', () => {
  let seen = 0;
  for (const [file, css] of sheets) for (const [, name, body] of css.matchAll(/([^{}]+)\{([^{}]*repeating-linear-gradient\((?!\s*[\d.-]+deg)[^{}]*)\}/g)) {
    seen++;
    const step = Math.max(...[...body!.slice(body!.indexOf('repeating-linear-gradient(')).matchAll(/([\d.]+)px/g)].map((m) => +m[1]!)), line = /font:[^;]*\/([\d.]+)px/.exec(body!) ?? /line-height:\s*([\d.]+)px/.exec(body!);
    expect([file, name!.trim(), Number(line?.[1])]).toEqual([file, name!.trim(), step]);
  }
  expect(seen).toBeGreaterThan(0);
});

test('結尾頁的按鈕固定在捲動區外面，不必捲到底', () => {
  const page = require('node:fs').readFileSync('src/ui/StoryPanel.tsx', 'utf-8') as string, end = page.slice(page.indexOf('className="sheet low ending"'));
  expect(end.indexOf('</div>\n')).toBeGreaterThan(end.indexOf('className="scroll"'));
  expect(end.indexOf('className="go"')).toBeGreaterThan(end.indexOf('</div>\n'));
});
