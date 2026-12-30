#!/usr/bin/env bun
/** 開發入口。查詢只讀，明確指定一個模組才執行它的相關測試。 */
import { graph } from '../modules.ts';
import { catalog, impact, inspect } from './catalog.ts';
import { environment } from './environment.ts';
import { artDelta } from './art-delta.ts';

const usage = `bun run kit                 列出模組與查核摘要
bun run kit <代號>          看入口、測試、工具和待驗項目
bun run kit --file <路徑>   從程式反查最近的管理模組
bun run kit --test <代號>   只跑該模組登錄的測試
bun run kit --check         查引用、登錄與本機工具
bun run kit --habitats      依見聞圖腳核對棲地，列出待複驗的項目
bun run kit --art <提交>    核對該版後換圖的原畫與年代專項簽核
bun run kit --json          匯出五類模組清冊
bun run kit --html          匯出離線查詢頁，請把標準輸出存成 HTML`;
function mainArgs() {
  const [action, arg, ...rest] = process.argv.slice(2);
  const wants = ['--test', '--file', '--art'].includes(action ?? '');
  if (rest.length || wants !== !!arg) throw Error(usage);
  return { action, arg };
}
async function main() {
  const { action, arg } = mainArgs();
  if (action === '--help') return console.log(usage);
  if (action === '--art') {
    const rows = artDelta(arg!);
    console.log('異動原圖 ' + rows.length + ' 張，原畫指紋與通過紀錄相符 ' + rows.filter(r => r.original).length +
      ' 張，年代專項相符 ' + rows.filter(r => r.period).length + ' 張。未重算使用情境。');
    for (const r of rows) if (!r.period) console.log((r.original ? '待核年代' : '待核原畫') + '\t' + r.file);
    return;
  }
  if (action === '--habitats') {
    const all = (await import('./habitats.ts')).habitats(), review = all.filter(r => r.review);
    console.log('生態見聞 ' + all.length + ' 處，待實景複查 ' + review.length + ' 處');
    for (const r of review) console.log([r.id, r.name, r.need, r.actual].join('\t'));
    return;
  }
  if (action === '--file') {
    const file = arg!.replace(/^\.\//, ''), found = impact(graph(), file);
    if (!found.length) throw Error('找不到已登記的入口。圖片和 JSON 請改查製作清冊與 bun run precommit --pick。');
    for (const {id,path} of found) console.log(id + '\t' + path.join(' → '));
    return;
  }
  if (action && !['--check', '--json', '--html'].includes(action)) {
    const row = catalog.find(r => r.id === (action === '--test' ? arg : action));
    if (!row) throw Error('找不到此模組。\n' + usage);
    if (action === '--test') {
      const result = Bun.spawnSync([process.execPath, 'test', '--timeout', '120000', ...row.checks.map(f => './' + f)], { stdout: 'inherit', stderr: 'inherit' });
      if (!result.success) process.exitCode = result.exitCode || 1;
      return;
    }
    console.log(row.name + '　' + row.role);
    for (const [kind, files] of Object.entries({ 入口: row.entries, 測試: row.checks, 工具: row.tools }))
      for (const file of files) console.log(kind + '\t' + file);
    console.log('待驗　' + row.next + '\n執行　bun run kit --test ' + row.id);
    return;
  }
  const report = inspect(), { stats, problems, rows } = report;
  if (problems.length) process.exitCode = 1;
  if (action === '--json') return console.log(JSON.stringify(report, null, 2));
  if (action === '--html') return console.log((await import('./report.ts')).render(report, (await import('./habitats.ts')).habitats()));
  console.log(stats.modules + ' 組職責，' + stats.entries + ' 個登錄入口，' + stats.checks + ' 份相關測試，' + stats.tools + ' 支工具');
  console.log('掃描 ' + stats.files + ' 檔，遊戲可達 ' + stats.game + ' 檔，執行期引用 ' + stats.links + ' 組。清冊和分層問題 ' + problems.length + ' 項。');
  for (const problem of problems) console.error(problem);
  if (action === '--check') {
    for (const c of environment()) {
      console.log([c.ok ? '找到' : c.required ? '缺少' : '選配', c.name, c.detail].join('\t'));
      if (c.required && !c.ok) process.exitCode = 1;
    }
    return;
  }
  for (const row of rows) console.log(row.group + '\t' + row.id.padEnd(16) + row.name);
  console.log('執行 bun run kit --help 查看用法。列入清冊不代表驗收通過。');
}
main().catch(e => { console.error(e.message); process.exitCode = 1; });
