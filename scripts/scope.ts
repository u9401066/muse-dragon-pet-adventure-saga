/**
 * 提交檢查時，跟地區走的檢查只看這次會受影響的地區。
 * scripts/precommit-test.ts 算好以後放進環境變數 PRECOMMIT_ZONES；沒有設（bun run test、單獨跑測試檔）就是全部都查。
 * 只給「一個地區一個地區各查各的」檢查用。代號、標題重複，同地點同時幾條這類全書性質的，一律看全部。
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { graph, reach } from './modules.ts';

const picked = process.env.PRECOMMIT_ZONES;
const zones = picked === undefined ? null : new Set(picked.split(',').filter(Boolean));
/** 這個地區這次要不要查 */
export const touched = (zone: string): boolean => !zones || zones.has(zone);

const PLACED = /^src\/content\/(maps\/(?!kingdom)|quests\/|story\/|traces\/)[^/]+\.json$/;
/** 地圖、任務、痕跡擺得好不好，和這些檔無關：文件（含錄音清單）、字型與字表、圖與聲音、產生的清單，以及不擺東西的文字 */
const APART = /^(docs|src\/ui\/fonts)\/|\.(md|webp|png|jpe?g|svg|mp3|ogg|opus|m4a)$|^src\/content\/(.+\/index\.ts|catalog\.ts|plan\.json|novel\.json|(heard|readings|narration|clues|goods|ponder|roads|folk)\/[^/]+\.json)$|^src\/ui\/art-list\.ts$/;

/** 自動產生的載入清單匯出的都是 unknown[]，knowledge.ts 一拿到就交給 zod；它們帶進來的 JSON 長什麼樣子不影響型別 */
export const LIST = /^src\/content\/(?:.+\/index|banks|knowledge)\.ts$/;

/** 引用到這裡就停：streets.smoke.ts 只在不分地區的項目用它們，那些項目每次都全查 */
const WHOLE = ['assets/map/millstone/scenery.ts', 'assets/map/streets/index.ts'];
let used: { all: ReadonlySet<string>; placing: ReadonlySet<string> } | undefined;
/** 這個程式檔和擺設無關：用到 touched 的測試，一路引用都碰不到它。提交檢查自己的程式、刪掉的檔不算無關 */
function idle(file: string): boolean {
  if (!/\.(tsx?|css)$/.test(file) || /^scripts\/(precommit-test|typecheck|modules|scope)\b/.test(file) || !existsSync(file)) return false;
  if (!used) {
    const g = new Map(graph());
    for (const f of WHOLE) g.delete(f);
    used = { all: new Set([...g.keys(), ...WHOLE]), placing: reach(g, [...g].filter(([f, to]) => f.startsWith('tests/') && to.includes('scripts/scope.ts')).map(([f]) => f)) };
  }
  return used.all.has(file) && !used.placing.has(file);
}

type Script = { questId?: string; chapterId?: string; zone?: string; id?: string; story?: string; needs?: string[]; nodes?: Record<string, { type: string; endingId?: string }> };
const parse = (text: string): Script | null => { try { return JSON.parse(text) as Script; } catch { return null; } };
const before = (file: string): Script | null => { try { return parse(execFileSync('git', ['show', `HEAD:${file}`], { encoding: 'utf-8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 26 })); } catch { return null; } };
const nameOf = (s: Script | null): string => s?.questId ?? s?.chapterId ?? '';
/** 別的地區看得到這份劇本的哪些事：代號、在哪裡、先決條件、有哪些結局。臺詞怎麼改都不影響別處的擺設 */
const outside = (s: Script | null): string => (s ? JSON.stringify([nameOf(s), s.zone, s.needs, Object.values(s.nodes ?? {}).flatMap((n) => (n.type === 'ending' ? [n.endingId] : []))]) : '');
const flagsOf = (s: Script | null): string => (s?.needs ?? []).filter((f) => !f.startsWith('done:')).sort().join();

/** 這些檔改了，哪些地區要重查；回傳 null 是全部（改到擺設用的程式、共用資料，或刪了檔） */
export function zonesOf(files: readonly string[]): string[] | null {
  const out = new Set<string>(), told = new Set<string>(), names = new Set<string>();
  for (const file of files) {
    if (APART.test(file) || idle(file)) continue;
    if (!PLACED.test(file) || !existsSync(file)) return null;
    const now = parse(readFileSync(file, 'utf-8')), was = before(file), isMap = file.startsWith('src/content/maps/');
    // 旗標是全書共用的，先決條件換了旗標就全部重查
    if (!now || flagsOf(now) !== flagsOf(was)) return null;
    for (const s of [now, was]) { const id = isMap ? s?.id : s?.zone; if (id) out.add(id); }
    if (isMap || file.startsWith('src/content/traces/')) continue;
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
