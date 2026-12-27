#!/usr/bin/env bun
/**
 * 檢查來源網址還打不打得開：bun run links（docs/truth.md）
 * 手動或出版前才跑，不放進提交檢查。每個網站同時只開一個、隔一下再開下一個；結果寫進 docs/links.md。
 *   bun run links                 全部檢查一次
 *   bun run links again           只重查上次沒有過的（每一個網址的結果記在 data/links.json，要一起提交）
 *   bun run links nps.gov m5-     只查網址或出處含有這些字的，其他沿用上次的結果
 */
import { lookup } from 'node:dns/promises';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { citedIn } from './cited.ts';

const LIMIT = { /** 同時開幾個網站 */ sites: 8, /** 同一個網站，兩次之間隔多久 */ gap: 1500, /** 最久等多久 */ wait: 25_000 };
/** ok 打得開；dead 找不到這一頁、網域不見了，要換；look 不讓程式看、太慢或怪怪的，要請人打開看一眼 */
type State = 'ok' | 'dead' | 'look';
interface Found { state: State; why: string }
const KEPT = 'data/links.json';

const rest = (ms: number) => new Promise((r) => { setTimeout(r, ms); });
const get = (url: string) => fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(LIMIT.wait), headers: { 'User-Agent': 'Mozilla/5.0 (compatible; link-check/1.0)', 'Accept-Language': 'zh-TW,zh;q=0.9,en;q=0.7' } });
/** 只讀開頭一小段，夠看標題就好 */
async function head(res: Response): Promise<string> {
  const reader = res.body?.getReader(), parts: Uint8Array[] = [];
  for (let n = 0; reader && n < 60_000;) { const { done, value } = await reader.read(); if (done) break; parts.push(value); n += value.length; }
  await reader?.cancel().catch(() => undefined);
  return new TextDecoder().decode(Buffer.concat(parts));
}

async function check(url: string): Promise<Found> {
  const { hostname, pathname, search } = new URL(url);
  let res: Response;
  try { res = await get(url); } catch (e) {
    const gone = await lookup(hostname).then(() => false, (x: { code?: string }) => x.code === 'ENOTFOUND');
    if (gone) return { state: 'dead', why: '網域不見了' };
    return { state: 'look', why: (e as Error).name === 'TimeoutError' ? '等太久沒有回應' : '連不上' };
  }
  // 教育部的辭典查得到字，狀態卻寫 404；看標題有沒有字義頁
  if (res.status === 404 && /^dict\.(revised|concised)\.moe\.edu\.tw$/.test(hostname) && (await head(res)).includes('辭典檢視')) return { state: 'ok', why: '' };
  if (res.status === 404 || res.status === 410) { await res.body?.cancel().catch(() => undefined); return { state: 'dead', why: `${res.status} 找不到這一頁` }; }
  if (!res.ok) { await res.body?.cancel(); return { state: 'look', why: [401, 403, 405, 406, 429].includes(res.status) ? `${res.status} 不讓程式看` : `${res.status} 對方的網站出錯` }; }
  const title = /<title[^>]*>([^<]*)/i.exec(await head(res).catch(() => ''))?.[1]?.trim() ?? '', now = new URL(res.url);
  if (/\b404\b|not found|找不到|不存在|已刪除/i.test(title)) return { state: 'look', why: `打得開，但標題像是找不到：${title.slice(0, 40)}` };
  if (now.pathname.length <= 1 && !now.search && !now.hash && (pathname.length > 1 || search)) return { state: 'look', why: '被轉到首頁' };
  return { state: 'ok', why: '' };
}

/** 維基的頁面一次問五十頁就好，不要一頁一頁抓 */
const wiki = (host: string) => /\.(wikipedia|wiktionary|wikisource)\.org$/.test(host) && !host.startsWith('www.');
async function checkWiki(host: string, urls: readonly string[], tell: (url: string, f: Found) => void) {
  const titleOf = (u: string) => { const { pathname, searchParams } = new URL(u); return (searchParams.get('title') ?? decodeURIComponent(pathname.replace(/^\/[^/]+\//, ''))).replaceAll('_', ' '); };
  for (let i = 0; i < urls.length; i += 50) {
    const part = urls.slice(i, i + 50), ask = new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', titles: [...new Set(part.map(titleOf))].join('|') });
    try {
      const res = await get(`https://${host}/w/api.php?${ask}`);
      if (!res.ok) throw new Error(String(res.status));
      const { query } = (await res.json()) as { query: { normalized?: { from: string; to: string }[]; pages: { title: string; missing?: boolean }[] } };
      for (const u of part) {
        const t = titleOf(u), name = query.normalized?.find((n) => n.from === t)?.to ?? t, page = query.pages.find((p) => p.title === name);
        tell(u, !page ? { state: 'look', why: '沒有問到這一頁' } : page.missing ? { state: 'dead', why: '維基沒有這一頁' } : { state: 'ok', why: '' });
      }
    } catch (e) { for (const u of part) tell(u, { state: 'look', why: `維基沒有回答（${(e as Error).message}）` }); }
    await rest(LIMIT.gap);
  }
}

const list = (all: ReadonlyMap<string, readonly string[]>, found: Readonly<Record<string, Found>>, state: State) =>
  [...all].filter(([u]) => found[u]?.state === state).map(([u, from]) => `| ${found[u]!.why} | <${u.replaceAll('|', '%7C')}> | ${from.join('、')} |`).sort();
function report(all: ReadonlyMap<string, readonly string[]>, found: Readonly<Record<string, Found>>): string {
  const dead = list(all, found, 'dead'), look = list(all, found, 'look'), ok = [...all.keys()].filter((u) => found[u]?.state === 'ok').length;
  const table = (rows: readonly string[]) => (rows.length ? `| 怎麼了 | 網址 | 用在哪裡 |\n|---|---|---|\n${rows.join('\n')}\n` : '沒有。\n');
  const day = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Taipei' }).format(new Date());
  return `# 來源網址檢查\n\n自動產生，請勿手改：\`bun run links\`。最後一次檢查：${day}。\n\n一共 ${all.size} 個網址，${ok} 個打得開，${dead.length} 個找不到了，${look.length} 個要人看。\n\n## 找不到了，要換\n\n${table(dead)}\n## 要人看\n\n對方不讓程式看、太慢，或樣子怪怪的。用瀏覽器打得開就沒有事，不算壞掉。\n\n${table(look)}`;
}

if (import.meta.main) {
  process.chdir(resolve(import.meta.dir, '..'));
  const all = citedIn(), words = process.argv.slice(2), found: Record<string, Found> = existsSync(KEPT) ? (JSON.parse(readFileSync(KEPT, 'utf-8')) as Record<string, Found>) : {};
  const again = words[0] === 'again', todo = [...all].filter(([u, from]) => !found[u] || (again ? found[u].state !== 'ok' : !words.length || words.some((w) => u.includes(w) || from.some((f) => f.includes(w))))).map(([u]) => u);
  const byHost = new Map<string, string[]>();
  for (const u of todo) { const h = new URL(u).hostname; byHost.set(h, [...(byHost.get(h) ?? []), u]); }
  const sites = [...byHost].sort((a, b) => b[1].length - a[1].length);
  let n = 0;
  /** 一個網址一行，照字母排，改了哪幾個看得出來；已經不用的不留 */
  const keep = () => writeFileSync(KEPT, `{\n${Object.keys(found).filter((u) => all.has(u)).sort().map((u) => `${JSON.stringify(u)}: ${JSON.stringify(found[u])}`).join(',\n')}\n}\n`);
  const tell = (u: string, f: Found) => { found[u] = f; n++; if (f.state !== 'ok') console.log(`${n}/${todo.length} ${f.state === 'dead' ? '✗' : '？'} ${f.why}　${u}`); };
  console.log(`要查 ${todo.length} 個網址，${sites.length} 個網站`);
  await Promise.all(Array.from({ length: LIMIT.sites }, async () => {
    for (let s = sites.shift(); s; s = sites.shift()) {
      const [host, urls] = s;
      if (wiki(host)) await checkWiki(host, urls, tell);
      else for (const [i, u] of urls.entries()) { if (i) await rest(LIMIT.gap); tell(u, await check(u)); }
      keep();
    }
  }));
  keep(); writeFileSync('docs/links.md', report(all, found));
  const count = (s: State) => [...all.keys()].filter((u) => found[u]?.state === s).length;
  console.log(`打得開 ${count('ok')}，找不到 ${count('dead')}，要人看 ${count('look')}。清單在 docs/links.md`);
  process.exit(count('dead') ? 1 : 0);
}
