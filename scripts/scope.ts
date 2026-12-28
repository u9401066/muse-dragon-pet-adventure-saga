/**
 * 提交檢查時，跟地區走的檢查只看這次會受影響的地區。
 * scripts/precommit-test.ts 算好以後放進環境變數 PRECOMMIT_ZONES；沒有設（bun run test、單獨跑測試檔）就是全部都查。
 * 只給「一個地區一個地區各查各的」檢查用。代號、標題重複，同地點同時幾條這類全書性質的，一律看全部。
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { graph, reach } from './modules.ts';

const picked = process.env.PRECOMMIT_ZONES;
const zones = picked === undefined ? null : new Set(picked.split(',').filter(Boolean));
/** 這個地區這次要不要查 */
export const touched = (zone: string): boolean => !zones || zones.has(zone);

const PLACED = /^src\/content\/(maps\/(streets\/)?(?!kingdom)|quests\/|story\/|traces\/)[^/]+\.json$/;
/** 一個檔寫好幾個地區的：小田、名字石、一起蓋。改到哪一個地區的那一筆，就只查那裡 */
const LISTED = /^src\/content\/(plots|stones|mends)\.json$/;
/**
 * 地圖、任務、痕跡擺得好不好，和這些檔無關：文件（含錄音清單）、題庫與校閱資料、字型與字表、圖與聲音、
 * 不是 TypeScript 的工具、產生的清單，以及 src/content 裡上面兩種以外的 JSON（對手、裝備、物品、大道……）
 */
const APART = /^(docs|data|src\/ui\/fonts)\/|\.(md|webp|png|jpe?g|svg|mp3|ogg|opus|m4a|py|sh|cjs)$|^src\/content\/(.+\/index\.ts|catalog\.ts|.+\.json)$|^src\/ui\/art-list\.ts$/;

/** 自動產生的載入清單匯出的都是 unknown[]，knowledge.ts 一拿到就交給 zod；它們帶進來的 JSON 長什麼樣子不影響型別 */
export const LIST = /^src\/content\/(?:.+\/index|banks|knowledge)\.ts$/;

/** 引用到這裡就停：streets.smoke.ts 只在不分地區的項目用它們，那些項目每次都全查 */
const WHOLE = ['assets/map/millstone/scenery.ts', 'assets/map/streets/index.ts'];
/** 排街景只向 content.ts 拿地圖、任務、痕跡、小田和一起蓋；它另外引用的出題、戰鬥、裝備程式，怎麼改都不影響擺設 */
const TAKES: Record<string, string[]> = { 'src/ui/content.ts': ['src/content/schema.ts', 'src/engine/plots.ts'], 'src/ui/packs-all.ts': ['src/ui/content.ts'] };
let used: { all: ReadonlySet<string>; placing: ReadonlySet<string> } | undefined;
/** 這個程式檔和擺設無關：用到 touched 的測試，一路引用都碰不到它。算地區的程式自己、刪掉的檔不算無關 */
function idle(file: string): boolean {
  if (!/\.(tsx?|css)$/.test(file) || /^scripts\/(modules|scope)\b/.test(file) || !existsSync(file)) return false;
  if (!used) {
    const g = new Map(graph());
    for (const f of WHOLE) g.delete(f);
    for (const [f, to] of Object.entries(TAKES)) g.set(f, to);
    used = { all: new Set([...g.keys(), ...WHOLE]), placing: reach(g, [...g].filter(([f, to]) => /\.smoke\.ts$/.test(f) && to.includes('scripts/scope.ts')).map(([f]) => f)) };
  }
  return used.all.has(file) && !used.placing.has(file);
}

/** 套件和指令都沒動，只改版號或說明文字 */
export function onlyVersion(file: string): boolean {
  if (file !== 'package.json' || !existsSync(file)) return false;
  const plain = (s: string): string => JSON.stringify({ ...JSON.parse(s) as object, version: '', description: '' });
  try { return plain(readFileSync(file, 'utf-8')) === plain(shown(file)); } catch { return false; }
}

/** 刪掉的程式：上一版沒有別的檔寫到它的檔名（一起刪掉的不算），就不可能影響擺設。測試檔也照這條 */
function orphan(file: string, files: readonly string[]): boolean {
  if (!/\.tsx?$/.test(file)) return false;
  try { return execFileSync('git', ['grep', '-lF', '-e', basename(file), 'HEAD', '--', '*.ts', '*.tsx', '*.json', ':!scripts/precommit-test.ts'], { encoding: 'utf-8' }).split('\n').filter(Boolean).map((l) => l.slice(5)).every((f) => f === file || (files.includes(f) && !existsSync(f))); }
  catch (e) { return (e as { status?: number }).status === 1; } // 一個都沒有
}

type Script = { questId?: string; chapterId?: string; zone?: string; id?: string; story?: string; needs?: string[]; nodes?: Record<string, { type: string; endingId?: string }> };
const parse = (text: string): Script | null => { try { return JSON.parse(text) as Script; } catch { return null; } };
const shown = (file: string): string => execFileSync('git', ['show', `HEAD:${file}`], { encoding: 'utf-8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 26 });
const before = (file: string): Script | null => { try { return parse(shown(file)); } catch { return null; } };
/** 只換了給人讀的字：擺了什麼、擺在哪裡、先決條件和結局都沒動，那裡的擺設就不必重走。名字會動到「同一個人出現兩次」，所以算有動 */
const WORDS = new Set(['text', 'en', 'talk', 'objective', 'note', 'remark', 'expr', 'explanation']);
const shape = (s: Script | null): string => (s ? JSON.stringify({ ...s, nodes: outside(s) }, (k, v) => (WORDS.has(k) ? undefined : v)) : '');
const reworded = (now: Script | null, was: Script | null): boolean => !!now && !!was && JSON.stringify(now) !== JSON.stringify(was) && shape(now) === shape(was);
/** 小田、名字石、一起蓋：每個地區各寫了什麼 */
const entries = (s: object | null): Map<string, string> => new Map(Object.values(s ?? {}).flatMap((v) => (Array.isArray(v) ? v as Script[] : [])).flatMap((e) => (e.zone ? [[e.zone, JSON.stringify(e)] as const] : [])));
const nameOf = (s: Script | null): string => s?.questId ?? s?.chapterId ?? '';
/** 別的地區看得到這份劇本的哪些事：代號、在哪裡、先決條件、有哪些結局。臺詞怎麼改都不影響別處的擺設 */
const outside = (s: Script | null): string => (s ? JSON.stringify([nameOf(s), s.zone, s.needs, Object.values(s.nodes ?? {}).flatMap((n) => (n.type === 'ending' ? [n.endingId] : []))]) : '');
const flagsOf = (s: Script | null): string => (s?.needs ?? []).filter((f) => !f.startsWith('done:')).sort().join();

/** 這些檔改了，哪些地區要重查；回傳 null 是全部（改到擺設用的程式、共用資料，或刪了還有人用的檔） */
export function zonesOf(files: readonly string[]): string[] | null {
  const out = new Set<string>(), told = new Set<string>(), names = new Set<string>();
  for (const file of files) {
    const placed = PLACED.test(file), listed = LISTED.test(file);
    if ((!placed && !listed && APART.test(file)) || idle(file) || onlyVersion(file)) continue;
    if (!existsSync(file) && orphan(file, files)) continue;
    if ((!placed && !listed) || !existsSync(file)) return null;
    const now = parse(readFileSync(file, 'utf-8')), was = before(file), isMap = /^src\/content\/maps\/[^/]+$/.test(file);
    if (listed) {
      const a = entries(now), b = entries(was);
      if (!a.size || !b.size) return null;
      for (const z of new Set([...a.keys(), ...b.keys()])) if (a.get(z) !== b.get(z)) out.add(z);
      continue;
    }
    // 旗標是全書共用的，先決條件換了旗標就全部重查
    if (!now || flagsOf(now) !== flagsOf(was)) return null;
    if (reworded(now, was)) continue;
    for (const s of [now, was]) { const id = isMap ? s?.id : s?.zone; if (id) out.add(id); }
    if (isMap || /^src\/content\/(traces|maps)\//.test(file)) continue;
    // 主線章節沒有寫地區，看哪張地圖演它；代號、結局或先決條件變了，提到它們的地區也要查
    const moved = outside(now) !== outside(was);
    for (const s of [now, was]) { told.add(nameOf(s)); if (moved) for (const n of [nameOf(s), ...(s?.needs ?? []).map((f) => f.split(':')[1] ?? '')]) names.add(n); }
  }
  names.delete('');
  if (told.size) for (const dir of ['maps', 'quests', 'traces']) for (const f of readdirSync(`src/content/${dir}`)) {
    if (!PLACED.test(`src/content/${dir}/${f}`) || (dir !== 'maps' && !names.size)) continue;
    const text = readFileSync(`src/content/${dir}/${f}`, 'utf-8'), s = parse(text), id = dir === 'maps' ? s?.id : s?.zone;
    if (id && ((s?.story && told.has(s.story)) || [...names].some((n) => text.includes(n)))) out.add(id);
  }
  return [...out].sort();
}
