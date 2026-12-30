#!/usr/bin/env bun
/**
 * 健康檢查：bun run doctor。只讀不改，分「一定要修」（孩子會看到，或打包會壞）和「要看一下」。--list 列出每一筆。
 * 成品檢查每次都做：壞檔、缺圖、容量、清單、文字合約、每一條任務走不走得到。
 * 測試不跑全量（AGENTS.md「測試原則」）：直接查成品的七支（ALWAYS）每次都跑，其餘只跑上次出版到現在改到的，而且提交時沒有留下通過紀錄的（scripts/passed.ts）。
 * --all 才把每一支測試都跑一遍，要主人開口才用。
 * 原有的檢查直接拿來跑（scripts/check-quests.ts、assets/ref/scene-check071/scan.ts、各支測試），這裡只補它們沒看的，再把結果翻成白話。
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { faceless, faultOf, idle, MB, registered, root, scanned, sharedFaces, speeches, unnamed, wiring, type Scan } from './assets.ts';
import { artIndex, bankIndex, catalogIndex, indexOf, LISTS, sizeIndex } from './list-content.ts';
import { vouch } from './passed.ts';
import { owed } from './proof.ts';
import { CEILING, said, WEIGHT_FILE, type Weight } from './weight.ts';

/** what：發生什麼事；at：在哪裡；fix：怎麼修 */
export interface Finding { must: boolean; what: string; at: string[]; fix: string }

/** 這幾支測試壞了代表什麼、怎麼修：檔名 → 白話。沒寫在這裡的，只說哪一項沒通過 */
const CHECKS: Record<string, readonly [what: string, fix: string]> = {
  content: ['劇本、題庫、物品或對手的資料寫錯', '照下面寫的檔名與欄位改，再執行 bun run content'],
  zone: ['地圖有問題：走不到、門通錯地方，或目標不見了', '改 src/content/maps/ 裡那張地圖'],
  objects: ['地圖上有東西沒有圖或沒有話說，或場景物件總表過期', '先執行 bun run objects；還有的話，補圖或改 sprite'],
  packs: ['分包有問題：目錄過期、同一張圖進了兩包，或圖太多', '先執行 bun run content；還有的話，看 scripts/art-packs.ts'],
  faces: ['有人沒有臉、沒有立牌，或用了別人的臉', '在 src/ui/art.ts 的 PEOPLE 把名字對到他自己的代號；圖還沒畫就寫進 docs/npc-list.md'],
  font: ['有字不在字型裡，畫面會缺字或變成別的字體', '執行 python3 scripts/fonts/subset.py；標題、真名、書頁與署名再執行 scripts/fonts/faces.py'],
  reading: ['書庫的文章或題目有問題', '改 src/content/readings/ 裡那一篇'],
  notes: ['手札小註的題目重複，或手稿圖的標示對不上', '改小註，或 assets/notes/marks.json'],
  opening: ['開場動畫的圖或時間對不上', '看 src/ui/Opening.tsx'],
  voice: ['錄音和台詞對不上', '看 assets/voice/register.ts'],
  layout: ['樣式表會讓字被切到', '照下面寫的樣式改'],
  streets: ['街景的房子擋到路、門口或任務', '執行 bun run scripts/streets.ts 重排，或改 src/content/maps/streets/'],
};
const plain = (s: string) => s.replace(/\u001b\[[0-9;]*m/g, '');

/** 把 bun test 的輸出翻成白話：哪一項壞了、實際拿到什麼 */
export function failures(text: string): Finding[] {
  const out: Finding[] = [];
  let file = '', path = '', notes: string[] = [];
  for (const line of plain(text).split('\n')) {
    const head = /^(.*\/)?([\w-]+)\.(smoke|edge)\.ts:$/.exec(line);
    if (head) { file = head[2]!; path = `${head[1] ?? 'tests/'}${file}.${head[3]}.ts`; notes = []; continue; }
    if (/^\(pass\)/.test(line)) { notes = []; continue; }
    const got = /^\+\s+(.*[^\s[\]{},].*)$/.exec(line)?.[1] ?? /^(?:error: (?!expect\()|Received: )(.*)$/.exec(line)?.[1];
    if (got && !/^(\d+|Received\s+\+.*)$/.test(got)) notes.push(got.trim().replace(/,$/, ''));
    // 超時寫在失敗的下一行：是電腦忙，不是遊戲壞
    if (/timed out after/.test(line) && out.length) out.push({ must: false, what: '電腦太忙，這一項沒有檢查完', at: [/（(.*)）$/.exec(out.pop()!.what)?.[1] ?? file], fix: `等一下執行 bun run t ./${path}` });
    const failed = /^\(fail\) (.*?)(?: \[[\d.]+ms\])?$/.exec(line);
    if (!failed) continue;
    const [what, fix] = (path.startsWith('assets/') ? undefined : CHECKS[file]) ?? ['檢查沒有通過', `執行 bun run t ./${path} 看細節`];
    out.push({ must: true, what: `${what}（${failed[1]}）`, at: notes.length ? notes : [path], fix });
    notes = [];
  }
  return out;
}
async function run(cmd: string[]): Promise<{ out: string; text: string; ok: boolean }> {
  const p = Bun.spawn(cmd, { cwd: root, stdout: 'pipe', stderr: 'pipe', env: { ...process.env, NO_COLOR: '1' } });
  const [a, b] = await Promise.all([new Response(p.stdout).text(), new Response(p.stderr).text()]);
  return { out: a, text: `${a}\n${b}`, ok: await p.exited === 0 };
}
/** 每一支測試，只有 --all 才跑。assets/ref 是一次性的稽核，不算 */
export const everything = (): string[] => [...new Bun.Glob('{tests,src,assets}/**/*.{smoke,edge}.ts').scanSync(root)]
  .filter(f => !f.startsWith('assets/ref/')).sort();
/** 任務總檢查那一支：下面的 walked 每次都做，不重跑 */
const WALK = 'tests/check-quests.smoke.ts';
/** 直接查成品的：缺字、缺臉、分包、開場、錄音、小註、版型。不看改了什麼，每次都跑；提交檢查的規則表漏了一條，還有這裡擋著 */
export const ALWAYS = ['font', 'faces', 'packs', 'opening', 'voice', 'notes', 'layout'].map((n) => `tests/${n}.smoke.ts`);
const git = (...a: string[]): string => spawnSync('git', a, { cwd: root, encoding: 'utf-8' }).stdout?.trim() ?? '';
/** 出版紀錄的標題寫著「（來自 xxxxxxxx）」，那就是 main 上的提交 */
export const sourceOf = (title: string): string => /來自 ([0-9a-f]+)/.exec(title)?.[1] ?? '';
/** 這次要跑哪些測試。查不出範圍時要說出來，不可以默默當成沒有 */
export async function chosen(from: string): Promise<{ files: string[]; found: Finding[] }> {
  const none = (must: boolean, what: string, fix: string) => ({ files: ALWAYS, found: [{ must, what, at: [from || '找不到 gh-pages 的出版紀錄'], fix }] });
  if (!from) return none(false, '不知道上次出版的是哪一版，改到的測試沒有跑', '執行 git fetch origin gh-pages 再試一次；真的還沒出版過，問主人要不要加 --all');
  if (!git('rev-parse', '-q', '--verify', `${from}^{commit}`)) return none(true, '上次出版的那個提交不在這臺電腦上，算不出改了哪些', '執行 git fetch --unshallow 或 git fetch origin main，再試一次');
  const { out, text, ok } = await run(['bun', 'scripts/precommit-test.ts', '--due', from]);
  return ok ? { files: [...new Set([...ALWAYS, ...out.split('\n').filter(Boolean).map((f) => f.replace(/^\.\//, ''))])], found: [] } : none(true, '算不出這次要跑哪些測試', text.split('\n').find((l) => /error/i.test(l)) ?? '執行 bun run typecheck');
}
async function tested(all: readonly string[]): Promise<Finding[]> {
  const files = all.filter((f) => f !== WALK);
  if (!files.length) return [];
  // 一支測試一個乾淨的環境：擠在同一個程序裡，前一支留下的替身會讓後一支誤判
  const { text, ok } = await run(['bun', 'test', '--parallel=3', '--timeout', '120000', ...files.map((f) => `./${f}`)]), found = failures(text);
  return ok || found.length ? found : [{ must: true, what: '檢查自己跑不起來，多半是有檔案不見了或寫壞了', at: plain(text).split('\n').filter((l) => /error|Cannot find/i.test(l)).slice(0, 5), fix: '先執行 bun run typecheck' }];
}
/** 走路、擺放、觸發：scripts/check-quests.ts 已經會說人話，也會建議搬到哪裡 */
async function walked(): Promise<Finding[]> {
  const { text, ok } = await run(['bun', 'run', 'scripts/check-quests.ts']), lines = text.split('\n'), out: Finding[] = [];
  lines.forEach((l, i) => { if (l.startsWith('✗ ')) out.push({ must: true, what: '任務或地圖走不通', at: [l.slice(2)], fix: /^\s+→ (.*)/.exec(lines[i + 1] ?? '')?.[1] ?? '照這一行改任務檔' }); });
  return ok || out.length ? out : [{ must: true, what: '任務總檢查跑不起來', at: lines.filter((l) => /error/i.test(l)).slice(0, 5), fix: '執行 bun run quests 看細節' }];
}

/** 檢查做到一半停下來，也印成一條「一定要修」，其他的照樣列出來 */
export function caught(what: string, look: () => Finding[]): Finding[] {
  try { return look(); } catch (e) { return [{ must: true, what: `${what}查到一半停下來了`, at: [(e as Error).message.split('\n')[0]!], fix: '照這一行改；看不懂就執行 bun run content 看細節' }]; }
}

/** 自動產生的清單和資料夾對不上：圖放進來了遊戲不知道，或圖刪了清單還在 */
export function stale(): Finding[] {
  const out: Finding[] = [], read = (f: string) => readFileSync(`${root}/${f}`, 'utf-8');
  const links = (text: string) => new Set([...text.matchAll(/from '\.\.\/\.\.\/([^']+)'/g)].map((m) => m[1]!)), was = links(read('src/ui/art-list.ts')), now = links(artIndex());
  const fresh = [...now].filter((f) => !was.has(f)), gone = [...was].filter((f) => !now.has(f));
  if (fresh.length) out.push({ must: true, what: '圖已經放進資料夾，遊戲還不知道，畫面不會出現', at: fresh, fix: '執行 bun run content' });
  if (gone.length) out.push({ must: true, what: '清單上有這張圖，檔案卻不見了，打包會失敗', at: gone, fix: '檔案是誤刪就救回來；真的不要就執行 bun run content' });
  const lists = [...LISTS.map((d) => [`src/content/${d}/index.ts`, indexOf(d)] as const), ['src/content/banks.ts', bankIndex()] as const, ['src/content/catalog.ts', catalogIndex()] as const, ['assets/maps/station-fit/sizes.ts', sizeIndex()] as const].filter(([f, text]) => read(f) !== text).map(([f]) => f);
  if (lists.length) out.push({ must: true, what: '內容檔有增減，或主景的圖換過，自動產生的清單還是舊的', at: lists, fix: '執行 bun run content' });
  return out;
}
const pages = (dir: string): string[] => [...new Bun.Glob('**/*.{js,css,json}').scanSync(dir)];
/** 首頁、程式分包、劇本與字型要和出版清單對得上。沒打包過的工作樹仍可先查原始碼。 */
export function built(dir = 'dist/web'): Finding[] {
  const base = resolve(root, dir), index = `${base}/index.html`, manifest = `${base}/release.json`;
  if (!existsSync(index) && !existsSync(manifest)) return [];
  const bad = (at: string[]): Finding[] => [{ must: true, what: '打包好的網站缺檔或出版清單與成品不符', at, fix: '重跑 bun run web，還是少就先不要出版' }];
  if (!existsSync(index) || !existsSync(manifest)) return bad(['index.html', 'release.json'].filter(f => !existsSync(`${base}/${f}`)));
  let files: unknown;
  try { files = JSON.parse(readFileSync(manifest, 'utf-8'))?.files; }
  catch { return bad(['release.json 無法讀取']); }
  if (!Array.isArray(files) || !files.length || files.some(f => typeof f !== 'string' || !/^(?:(?:part|game)-[\w-]+\.(?:css|js)|packs\/[\w-]+\.json|img\/[\w-]+\.(?:woff2|ttf))$/.test(f)) || new Set(files).size !== files.length)
    return bad(['release.json 的 files 缺漏、重複或格式不符']);
  const listed = new Set<string>(files), problems: string[] = [];
  for (const f of listed) {
    const stat = statSync(`${base}/${f}`, { throwIfNoEntry: false });
    if (!stat?.isFile() || !stat.size) problems.push(f);
  }
  const html = readFileSync(index, 'utf-8');
  const entries = [...html.matchAll(/\b(?:src|href)=["'](?:\.\/)?(game-[\w-]+\.(?:css|js))["']/g)].map(m => m[1]!);
  for (const ext of ['.js', '.css']) if (!entries.some(f => f.endsWith(ext))) problems.push('index.html 缺少 ' + ext + ' 入口');
  for (const f of entries) if (!listed.has(f)) problems.push('首頁引用了清單以外的 ' + f);
  // 與 build-demo.ts 產生清單時的目錄一致。Bun 的大括號內不能跨目錄。
  for (const pattern of ['{game,part}-*.{js,css}', 'packs/*.json', 'img/*.{woff2,ttf}'])
    for (const f of new Bun.Glob(pattern).scanSync(base)) if (!listed.has(f)) problems.push('release.json 漏列 ' + f);
  const lost = new Map<string, string>();
  for (const f of pages(base)) for (const m of readFileSync(`${base}/${f}`, 'utf-8').matchAll(/["'(](?:\.\/)?(img\/[^"'()?\s]+\.(?:webp|mp3|woff2|ttf))/g)) if (!existsSync(`${base}/${m[1]!}`)) lost.set(m[1]!, f);
  for (const [to, from] of lost) problems.push(`${to}（${from} 要用）`);
  return problems.length ? bad(problems) : [];
}

/** 打開網頁要先下載多少。打包時量好放在 dist/weight.json，沒有打包過就不看 */
export function heavy(file = `${root}/${WEIGHT_FILE}`): { found: Finding[]; lines: string[] } {
  if (!existsSync(file)) return { found: [], lines: [] };
  const w = JSON.parse(readFileSync(file, 'utf-8')) as Weight, lines = said(w);
  return { lines, found: [...(w.stray?.length ? [{ must: true, what: '封面用不到的東西混進主程式了，第一次打開會慢好幾秒', at: w.stray, fix: '有檔案直接引用了它們。改成從 src/ui/world-door.ts、src/ui/inside-door.tsx 拿，只要型別就寫 import type' }] : []), ...(w.first > CEILING ? [{ must: true, what: '打開網頁要下載的東西變大了，超過上限', at: lines, fix: '看最大的幾塊，走到才用得到的就拆出去；真的非變大不可，改 scripts/weight.ts 的 CEILING，並在提交訊息寫原因。不可以降低圖片畫質' }] : [])] };
}

const LIMIT = { ask: 800 * MB, stop: 900 * MB };
/** 會放上網站的部分：接了線的圖音字型，加上程式與內容約 31 MB（docs/audit-assets.md 的量測） */
const CODE = 31 * MB;
/** scan 是 null 表示圖的清冊沒跑成，只看其他的 */
export function ours(scan: Scan | null): { found: Finding[]; site: number; /** 有代號、還在等圖的人，不算問題 */ waiting: string[] } {
  const said = speeches(), { used, broken } = wiring(), rows = registered(), out: Finding[] = [], images = scan?.images ?? [];
  const add = (must: boolean, what: string, at: readonly string[], fix: string) => { if (at.length) out.push({ must, what, at: [...at], fix }); };
  const game = images.filter((a) => !a.file.startsWith('assets/ref/') || used.has(a.file));
  const site = [...used].reduce((n, f) => n + statSync(`${root}/${f}`).size, CODE);

  add(true, '程式要用的檔案不存在', broken.map((b) => `${b.from} 要用 ${b.to}`), '把檔案補回來，或拿掉那一行引用');
  add(true, '檔案壞了，畫面會破圖或沒有聲音', [...[...used].flatMap((f) => { const fault = faultOf(f, readFileSync(`${root}/${f}`)); return fault ? [`${f}：${fault}`] : []; }), ...images.filter((a) => a.alert === '檔頭異常').map((a) => `${a.file}：不是真的 WebP`)], '從交件的分支重新拿一次原檔');
  add(true, '說話的人在畫面上是英文代號，不是名字', unnamed(said).map((l) => `${l.file} 的 ${l.node}：${l.speaker}${l.want ? `，要在 cast 補 "${l.speaker}": "${l.want}"` : ''}`), '在那個檔案的 cast 補上中文名字');
  if (site > LIMIT.stop) add(true, '整站超過 900 MB，publish-web 會停下來', [`${Math.round(site / MB)} MB`], '先問主人怎麼處理，不可以自己縮圖或刪圖');
  else if (site > LIMIT.ask) add(false, '整站超過 800 MB，快到上限', [`${Math.round(site / MB)} MB`], '告訴主人，由主人決定');

  add(false, '同一篇裡，兩個名字用同一張臉', sharedFaces(said).map((f) => `${f.file}：${f.names.join('、')} 都是 ${f.code}`), '是同一個人就不必改；不是的話，在 src/ui/art.ts 的 PEOPLE 分開');
  add(false, '圖和登記的指紋不同，可能換了圖沒有重新登記', game.filter((a) => rows.get(a.file) && rows.get(a.file) !== a.sha).map((a) => a.file), '看過新圖沒問題，就更新 assets/MANIFEST.md 那一列');
  add(false, 'MANIFEST 有登記，檔案不在', [...rows.keys()].filter((f) => !existsSync(`${root}/${f}`)), '檔案搬家就改那一列；誤刪就救回來');
  add(false, '遊戲在用，MANIFEST 沒有登記來源', game.filter((a) => used.has(a.file) && !rows.has(a.file)).map((a) => a.file), '在 assets/MANIFEST.md 補一列，寫清楚來源');
  const lone = idle(said);
  for (const why of new Set(lone.map((i) => i.why))) add(why === '沒有名字對到這張臉', `圖畫好了，遊戲沒有用到：${why}`, lone.filter((i) => i.why === why).map((i) => i.file), '先查是不是忘了接；確定不用再問主人，不要直接刪');
  add(false, '圖放在 assets，沒有接進遊戲', game.filter((a) => !used.has(a.file) && !a.file.startsWith('assets/maps/stamps/')).map((a) => a.file), '還要用就接上；只是參考圖就搬到 assets/ref/');
  add(false, '兩個檔名，內容一模一樣', (scan?.same ?? []).map((v) => v.join(' ＝ ')), '確認是不是交錯圖；故意共用可以不改');
  add(false, '圖的尺寸或容量和規格不同', images.filter((a) => a.alert && a.alert !== '檔頭異常').map((a) => `${a.file}：${Math.round(a.bytes / 1024)} KB`), '看過畫面清楚就不必改；下一次重畫時照規格出圖');
  add(false, '審圖的人說還要再看', images.filter((a) => a.state === 'review').map((a) => `${a.file}：${a.note}`), '照意見改，再重新審一次');
  add(false, '審過以後又換了圖', images.filter((a) => a.state === 'image-changed').map((a) => a.file), '看一次新圖，照 assets/ref/art-review070/README.md 重簽');
  add(false, '審過的圖不見了', scan?.lost ?? [], '誤刪就救回來；真的不要，就拿掉審查紀錄');
  const none = [...faceless(said)];
  add(false, '說話的人沒有代號，圖交來也接不上，現在顯示姓名第一個字', none.filter(([, p]) => !p.code).map(([n, p]) => `${n}（${p.script}）`), '在 src/ui/art.ts 的 PEOPLE 加上代號，並寫進 docs/npc-list.md');
  return { found: out, site, waiting: none.filter(([, p]) => p.code).map(([n, p]) => `${n} ${p.code}`) };
}
/** 圖的清冊與每個場景的擺位：Codex 的 scan.ts，約 9 秒。報表寫在暫存資料夾，看完就刪 */
async function album(): Promise<Scan | string> {
  const dir = mkdtempSync(`${tmpdir()}/doctor-`);
  try {
    const { text, ok } = await run(['bun', 'assets/ref/scene-check071/scan.ts', dir]);
    return ok ? scanned(dir) : text.split('\n').find((l) => /error/i.test(l)) ?? '沒有說原因';
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

const SHOW = 4, SHOW_MUST = 20;
const most = (f: Finding, all: boolean) => (all ? Infinity : f.must ? SHOW_MUST : SHOW);
export function print(found: readonly Finding[], all = false): string {
  const part = (title: string, list: readonly Finding[]) => (list.length ? [`\n${title}（${list.length} 件）`, ...list.flatMap((f, i) => [
    `${i + 1}. ${f.what}${f.at.length > 1 ? `，共 ${f.at.length} 筆` : ''}`,
    ...f.at.slice(0, most(f, all)).map((a) => `     ${a}`), ...(f.at.length > most(f, all) ? [`     ……還有 ${f.at.length - most(f, all)} 筆（加 --list 全部列出）`] : []),
    `   怎麼修：${f.fix}`])] : []);
  return [...part('一定要修', found.filter((f) => f.must)), ...part('要看一下', found.filter((f) => !f.must))].join('\n');
}

if (import.meta.main) {
  // publish-web.sh 會把上次出版的提交放在 PUBLISHED；平常自己看 origin/gh-pages
  const began = performance.now(), full = process.argv.includes('--all'), from = process.env.PUBLISHED ?? sourceOf(git('log', '-1', '--format=%s', 'origin/gh-pages')), pick = full ? { files: everything(), found: [] } : await chosen(from);
  console.log(full ? `測試：全部 ${pick.files.length} 支（--all）` : `測試：查成品的 ${ALWAYS.length} 支，加上上次出版${from ? `（來自 ${from.slice(0, 8)}）` : ''}到現在改到、提交時沒有通過紀錄的 ${pick.files.length - ALWAYS.length} 支`);
  const later = [walked(), tested(pick.files)], scan = await album(), { found, site, waiting } = ours(typeof scan === 'string' ? null : scan);
  if (typeof scan === 'string') found.push({ must: true, what: '圖的清冊跑不起來', at: [scan], fix: '執行 bun assets/ref/scene-check071/scan.ts 看細節' });
  const load = heavy(), all = [...pick.found, ...caught('自動產生的清單', stale), ...caught('文字合約', owed), ...built(), ...load.found, ...found, ...(await Promise.all(later)).flat()], must = all.filter((f) => f.must).length;
  if (all.length) console.log(print(all, process.argv.includes('--list')));
  if (process.argv.includes('--list') && waiting.length) console.log(`\n還在等圖、先顯示姓名第一個字的人（${waiting.length}）\n     ${waiting.join('、')}`);
  if (load.lines.length) console.log(`\n${load.lines.join('\n')}`);
  console.log(`\n${must ? `✗ 有 ${must} 件一定要修` : '✓ 沒有一定要修的'}。還在等臉的有 ${waiting.length} 人，整站約 ${Math.round(site / MB)} MB（上限 900），${Math.round((performance.now() - began) / 1000)} 秒`);
  if (must) process.exitCode = 1;
  // 每一支該跑的都跑完、也通過了才記；有「電腦太忙沒查完」的不算
  else if (from && !all.some((f) => /沒有檢查完|沒有跑/.test(f.what))) vouch();
}
