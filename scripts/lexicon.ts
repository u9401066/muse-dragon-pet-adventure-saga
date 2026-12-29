import senses from '../src/content/words-senses.json';
/** 詞彙清冊。見 docs/lexicon.md。產物只留遊戲自己的詞頭和兩本辭典的收錄狀態。 */
import { readFileSync, writeFileSync } from 'node:fs';
import { englishWord, keyOf, termsIn, type Term } from '../src/engine/lexicon.ts';
import index from '../src/content/words-index.json';
const checked: Record<string, { book: string; sense: string; no: string }> = senses;

type Page = { glossary?: Term[]; text: string };
const record = new Map<string, Map<string, string[]>>();
const missing: string[] = [];
let pages = 0, total = 0;
for (const file of [...new Bun.Glob('src/content/{story,roads,quests,readings}/*.json').scanSync()].sort()) {
  const data = await Bun.file(file).json() as Page & { nodes?: Record<string, Page> };
  for (const [id, page] of Object.entries(data.nodes ?? { page: data })) {
    if (!page.glossary?.length) continue;
    pages++;
    const found = new Set(termsIn(page.glossary)(page.text).map(t => t.term));
    for (const term of page.glossary) {
      const key = keyOf(term.word), at = file + '#' + id;
      if (!found.has(term)) missing.push(at + ' ' + key);
      if (!record.has(key)) record.set(key, new Map());
      const senses = record.get(key)!;
      if (!senses.has(term.meaning)) senses.set(term.meaning, []);
      senses.get(term.meaning)!.push(at);
      total++;
    }
  }
}
const [mode, short, full] = process.argv.slice(2);
const entries = [...record.keys()].sort();
if (mode === '--update') {
  if (!short || !full) throw Error('請提供簡編本和重編本的詞頭清單');
  const read = (file: string) => new Set(readFileSync(file, 'utf8').split(/\r?\n/).map(keyOf));
  const a = read(short), b = read(full);
  if (a.size < 40000 || b.size < 130000 || !a.has('燈罩') || !b.has('茶亭')) throw Error('請核對來源與詞頭欄');
  writeFileSync('src/content/words-index.json', JSON.stringify(Object.fromEntries(entries.map(w => [w, englishWord(w) ? '英' : (a.has(w) ? '簡' : '') + (b.has(w) ? '重' : '')])), null, 2) + '\n');
} else {
  const matches: Record<string, string> = index;
  if (mode === '--report') {
    console.log('詞頭\t收錄\t已核通義\t上下文解釋\t來源');
    for (const key of entries) for (const [sense, paths] of record.get(key)!) console.log([key, matches[key] || '待查', checked[key]?.sense ?? '', sense, paths.join('、')].join('\t'));
  } else {
    console.log({ pages, total, words: entries.length, variants: [...record.values()].filter(m => m.size > 1).length, checked: Object.keys(checked).length });
    for (const kind of ['簡重','簡','重','英','']) console.log(kind || '未完全符合詞頭', entries.filter(k => matches[k] === kind).length);
    for (const key of entries) if (!Object.hasOwn(matches, key)) missing.push('未登錄 ' + key);
    for (const key of Object.keys(matches)) if (!record.has(key)) missing.push('已移除 ' + key);
    for (const [key, detail] of Object.entries(checked)) if (detail && !matches[key]?.includes(detail.book)) missing.push('書別不合 ' + key);
    if (missing.length) { console.error(missing.join('\n')); process.exitCode = 1; }
  }
}
