/**
 * 提交檢查通過的紀錄，用來證明「這裡已經查過，不必重跑」。
 * 每次提交檢查通過，就在 .git/precommit-passed 記一行：這份內容的代號（tree），和它接在哪幾個提交後面。不進 git，同一臺電腦的工作樹共用。
 *
 * 合併時怎麼用：一支測試要重跑，是因為它看的檔「和我們這邊不同」而且「和對方那邊也不同」。
 * 只和我們不同，表示它看的檔和對方一模一樣，對方提交時已經跑過；反過來也一樣。
 * 出版前的健康檢查全部通過，也記一行「HEAD <提交>」：到那個提交為止都查過了。
 * 對方的提交裡查不到紀錄的（別臺電腦做的、自動合併沒有跑測試的、當時資料夾裡還有沒提交的檔），那幾筆改到的照樣跑。
 */
import { execFileSync } from 'node:child_process';
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const git = (...a: string[]): string => execFileSync('git', a, { encoding: 'utf-8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 28 }).trim();
const list = (...a: string[]): string[] => git(...a).split('\0').filter(Boolean);
const book = (): string => `${resolve(git('rev-parse', '--git-common-dir'))}/precommit-passed`;
/** 正在合併的另一邊；沒有在合併，或一次併好幾個分支，就是 null */
export function otherSide(): string | null {
  const file = resolve(git('rev-parse', '--git-path', 'MERGE_HEAD')), heads = existsSync(file) ? readFileSync(file, 'utf-8').trim().split('\n') : [];
  return heads.length === 1 ? heads[0]! : null;
}
/** 準備提交的內容，和某個提交比，有哪些檔不同 */
export const stagedAgainst = (commit: string): string[] => list('diff', '--cached', '--name-only', '--no-renames', '-z', commit);
/** 資料夾裡還沒提交的：改過的、刪掉的、新加的 */
export const unsaved = (): string[] => [...new Set([...list('diff', '--name-only', '--no-renames', '-z', 'HEAD'), ...list('ls-files', '-o', '--exclude-standard', '-z')])];

/** 通過了，記一行。測試讀的是資料夾，不是準備提交的那一份；兩者不同就不算數，不記 */
export function remember(other: string | null): void {
  if (list('ls-files', '-m', '-o', '-d', '--exclude-standard', '-z').length) return;
  appendFileSync(book(), `${[git('write-tree'), git('rev-parse', 'HEAD'), ...(other ? [other] : [])].join(' ')}\n`);
}
/** 健康檢查通過了：到現在這個提交為止，都不必再查一次 */
export function vouch(): void {
  if (!unsaved().length) appendFileSync(book(), `HEAD ${git('rev-parse', 'HEAD')}\n`);
}
const exists = (commit: string): boolean => { try { git('cat-file', '-e', `${commit}^{commit}`); return true; } catch { return false; } };
/**
 * to 有、from 沒有的提交裡，查不到通過紀錄的。每一筆提交回傳「和每一個上層各差哪些檔」：
 * 一般的提交只有一份；合併有兩份，兩份都碰得到的測試才需要跑
 */
export function unproven(from: string, to: string): string[][][] {
  const file = book(), known = new Set(existsSync(file) ? readFileSync(file, 'utf-8').split('\n') : []);
  const vouched = [...known].filter((l) => l.startsWith('HEAD ')).map((l) => l.slice(5)).slice(-20).filter(exists).map((c) => `^${c}`);
  return git('log', '--format=%H %T %P', to, `^${from}`, ...vouched).split('\n').filter(Boolean).map((l) => l.split(' ') as [string, string, ...string[]])
    .filter(([, tree, ...parents]) => !known.has([tree, ...parents].join(' ')))
    .map(([id, , ...parents]) => (parents.length ? parents.map((p) => list('diff', '--name-only', '--no-renames', '-z', p, id)) : [list('ls-tree', '-r', '--name-only', '-z', id)]));
}
