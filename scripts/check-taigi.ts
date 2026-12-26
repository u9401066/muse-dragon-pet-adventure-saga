#!/usr/bin/env bun
/** 核對臺語詞表（docs/taigi-words.md）：欄位齊全、臺羅拼得出來、網址格式、句長、不重複。不連網路 */
import { readFileSync } from 'node:fs';

const INITIAL = '(?:tsh|ts|ph|th|kh|ng|p|b|m|t|n|l|k|g|h|s|j)?';
const FINAL = '(?:(?:iau|uai|ai|au|ia|io|iu|ua|ue|ui|oo|a|e|i|o|u)(?:nn)?h?|(?:iang|iong|uang|ang|ing|ong|iam|ian|uan|am|an|im|in|om|un)|(?:iap|iat|iak|iok|uat|ap|at|ak|ip|it|ik|op|ok|ut)|(?:m|ng)h?)';
const SYLLABLE = new RegExp(`^${INITIAL}${FINAL}$`);
/** 聲調符號：́ ̀ ̂ ̌ ̄ ̍ ̋ */
const TONES = /[\u0301\u0300\u0302\u030c\u0304\u030d\u030b]/g;
const URL = /^\[[^\]]+\]\(https:\/\/sutian\.moe\.edu\.tw\/zh-hant\/su\/\d+\/\)$/;

/** 回傳拼不出來的音節 */
export function badSyllables(tailo: string): string[] {
  return tailo.split(/[\s,.?!;、；：-]+/).filter(Boolean).filter((s) => {
    const nfd = s.normalize('NFD').toLowerCase(), plain = nfd.replace(TONES, '');
    const marks = nfd.length - plain.length, stop = /[ptkh]$/.test(plain);
    // 入聲只有第四聲（不標）、第八聲（̍）和合音的第九聲（̋）
    return !SYLLABLE.test(plain) || marks > 1 || (stop && /[\u0301\u0300\u0302\u030c\u0304]/.test(nfd)) || (!stop && /\u030d/.test(nfd));
  });
}

type Row = { line: number; section: string; head: string[]; cells: string[] };
export function rows(md: string): Row[] {
  const out: Row[] = [];
  let section = '', head: string[] | undefined;
  md.split('\n').forEach((text, i) => {
    if (text.startsWith('#')) section = text.replace(/^#+\s*/, '');
    if (!text.startsWith('|')) return void (head = undefined);
    const cells = text.split('|').slice(1, -1).map((c) => c.trim());
    if (!head) head = cells;
    else if (!/^-+$/.test(cells[0]!)) out.push({ line: i + 1, section, head, cells });
  });
  return out;
}

export function check(md: string): string[] {
  const errors: string[] = [], seen = new Map<string, number>();
  for (const { line, section, head, cells } of rows(md)) {
    const say = (m: string) => errors.push(`第 ${line} 行（${section}）：${m}`), at = (name: string) => cells[head.indexOf(name)];
    if (cells.length !== head.length) say(`有 ${cells.length} 欄，應該是 ${head.length} 欄`);
    cells.forEach((c, i) => { if (!c) say(`「${head[i]}」是空的`); });
    const tailo = at('臺羅'), other = at('另一種說法');
    if (tailo) for (const s of badSyllables(tailo)) say(`臺羅拼不出來：${s}`);
    if (other && other !== '—') for (const s of badSyllables(other.replace(/腔調差異|又唸|合音|俗唸/g, ''))) say(`另一種說法拼不出來：${s}`);
    const links = head.includes('組成的詞') ? at('組成的詞')!.split('、') : [at('辭典') ?? ''];
    for (const l of links) if (!URL.test(l)) say(`詞目網址不對：${l}`);
    if (section === '二、短句') {
      const n = [...cells[0]!.replace(/[，。？！]/g, '')].length;
      if (n > 10) say(`短句有 ${n} 個字`);
      if (links.map((l) => l.slice(1, l.indexOf(']'))).join('') !== cells[0]!.replace(/[，。？！]/g, '')) say('組成的詞和句子對不起來');
    }
    // 錯字表會再提到詞表裡的詞，所以只在同一類裡查重複
    const kind = section === '二、短句' || section === '三、諺語' || head.includes('推薦用字') || head.includes('容易以為是') ? section : '詞語';
    const key = `${kind}|${cells[0]}`;
    if (seen.has(key)) say(`和第 ${seen.get(key)} 行重複：${cells[0]}`);
    seen.set(key, line);
  }
  return errors;
}

if (import.meta.main) {
  const md = readFileSync(process.argv[2] ?? 'docs/taigi-words.md', 'utf-8'), errors = check(md), all = rows(md);
  const count = (f: (r: Row) => boolean) => all.filter(f).length;
  errors.forEach((e) => console.log(e));
  console.log(`詞語 ${count((r) => r.head.includes('另一種說法'))}、短句 ${count((r) => r.section === '二、短句')}（待確認 ${count((r) => r.cells.some((c) => c.startsWith('待母語者確認')))}）、諺語 ${count((r) => r.section === '三、諺語')}，問題 ${errors.length} 個`);
  if (errors.length) process.exit(1);
}
