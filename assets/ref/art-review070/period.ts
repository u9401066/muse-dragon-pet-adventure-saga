// 按每張原圖的雜湊與用途核對已做過的人工審查，不能憑檔名或關鍵字判定畫風。
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { strict as assert } from 'node:assert';
const folder = process.argv[2], since = process.argv[3];
if (!folder) throw Error('請先執行 review.ts，傳入報表目錄，另可指定起始提交');
const read = (path: string) => readFileSync(path, 'utf8').trim().split('\n').map(line => JSON.parse(line));
const records = read(join(folder, 'all.jsonl'));
const live = new Map(records.map(r => [r.file, r]));
const dated = new Map<string, string[]>();
const results: string[][] = [];
for (const group of read(join(import.meta.dir, 'period.ndjson'))) {
  assert(['日常', '奇幻', '自然', '圖表', '特例'].includes(group.mode));
  assert(group.basis?.trim() && group.source?.trim() && group.files.length, '請說明工法、地景或特例的依據');
  if (group.mode === '特例') assert(group.reason?.trim(), '特例要記錄出處與適用範圍');
  for (const [file, sha, context] of group.files) {
    const item = live.get(file);
    assert(!dated.has(file), '重複登錄 ' + file);
    assert(item && item.sha === sha && item.context === context && item.state === 'pass',
      '原圖、用途或審查結果改變，請重看 ' + file);
    const row = [file, group.mode, group.basis, group.source, group.reason ?? '', item.note, item.reviewer, sha];
    dated.set(file, row);
    results.push(row);
  }
}
if (since) {
  const changed = execFileSync('git', ['diff', '--name-only', '-z', '--diff-filter=ACMR', '--end-of-options', since, '--', 'assets'], {encoding: 'utf8'}).split('\0');
  const missing = changed.filter(p => live.has(p) && !dated.has(p));
  assert.deepEqual(missing, [], '新增或換過的圖還沒有畫風複核');
}
const quote = (s:string) => '"' + s.replaceAll('"', '""') + '"';
const columns = ['原圖','類別','畫風核對','出處','特例範圍','逐圖觀察','審查者','SHA-256'];
writeFileSync(join(folder,'period.csv'), '\ufeff'+[columns,...results].map(r=>r.map(quote).join(',')).join('\r\n')+'\r\n');
console.log('有年代及畫風專項核對紀錄', dated.size, '張');
