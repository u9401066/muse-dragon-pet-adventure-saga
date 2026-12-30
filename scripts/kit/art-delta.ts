import { execFileSync } from 'node:child_process';
import { lstatSync, readFileSync } from 'node:fs';
import type { Mark } from '../../assets/ref/art-review070/record.ts';

const folder = 'assets/ref/art-review070';
type Period = { files: [file: string, sha: string, context: string][] };
function rows<T>(path: string): T[] {
  return readFileSync(path, 'utf8').split(/\r?\n/).filter(Boolean).map(line => JSON.parse(line) as T);
}

/** 只讀取相對基準有變更的已追蹤圖檔。用途沿用原畫清冊，劇本或比例變更仍須跑 review.ts。 */
export function artDelta(base: string): { file: string; original: boolean; period: boolean }[] {
  if (!base || base.startsWith('-') || /[\s\0]/.test(base)) throw Error('請指定一個提交或分支名稱');
  const git = (...args: string[]) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024, stdio: 'pipe' });
  let commit: string;
  try {
    commit = git('rev-parse', '--quiet', '--verify', '--end-of-options', base + '^{commit}').trim();
  } catch {
    throw Error('找不到指定的基準提交 ' + base);
  }
  if (!/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(commit)) throw Error('找不到唯一的基準提交');
  // 與 review.ts 相同的圖檔範圍。改名後用途可能不同，按新路徑核對。
  const files = git('diff', '--no-renames', '--name-only', '-z', '--diff-filter=AMT', commit, '--', 'assets/')
    .split('\0').filter(f => /\.(webp|png|jpe?g|avif)$/i.test(f) && (!f.startsWith('assets/ref/') || f.startsWith('assets/ref/cast070/')));
  if (!files.length) return [];

  const changed = new Set(files), marks = new Map<string, Mark>(), periods = new Map<string, Period['files'][number]>();
  for (const path of new Bun.Glob(folder + '/records/*.jsonl').scanSync('.')) {
    for (const mark of rows<Mark>(path)) {
      if (!changed.has(mark.file)) continue;
      if (marks.has(mark.file)) throw Error('原畫重複登錄 ' + mark.file);
      marks.set(mark.file, mark);
    }
  }
  for (const group of rows<Period>(folder + '/period.ndjson')) {
    for (const row of group.files) {
      const file = row[0];
      if (!changed.has(file)) continue;
      if (periods.has(file)) throw Error('年代專項重複登錄 ' + file);
      periods.set(file, row);
    }
  }
  return files.map(file => {
    const mark = marks.get(file), dated = periods.get(file);
    const original = mark?.status === 'pass' && lstatSync(file).isFile() && mark.sha === Bun.SHA256.hash(readFileSync(file), 'hex');
    const period = original && !!dated && dated[1] === mark.sha && !!mark.context && dated[2] === mark.context;
    return { file, original, period };
  });
}
