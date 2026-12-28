/** 提交檢查的通過紀錄（scripts/passed.ts）：合併與出版前靠它略過查過的，所以不能把沒查過的當成查過 */
import { afterAll, expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';

const dir = mkdtempSync(`${tmpdir()}/passed-`), env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GIT_')));
afterAll(() => rmSync(dir, { recursive: true, force: true }));
const sh = (...cmd: string[]): string => { const p = Bun.spawnSync(cmd, { cwd: dir, env }); if (!p.success) throw new Error(`${cmd.join(' ')}：${p.stderr}`); return p.stdout.toString().trim(); };
const git = (...a: string[]) => sh('git', '-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null', ...a);
const ask = (code: string): string => sh(process.execPath, '-e', `import { remember, unproven, vouch } from '${import.meta.dir}/../scripts/passed.ts'; ${code}`);
/** 從第一筆到現在，沒有證明的提交各改了哪些檔 */
const debt = () => JSON.parse(ask("console.log(JSON.stringify(unproven('start', 'HEAD')))")) as string[][][];
const save = (file: string, text: string) => writeFileSync(`${dir}/${file}`, text);

test('檢查過的提交才算數；跳過檢查、事後改過、當時資料夾裡還有別的改動的，都要重查', () => {
  git('init', '-q'); save('a', '1'); git('add', '-A'); git('commit', '-qm', '1'); git('tag', 'start');
  save('b', '1'); git('add', '-A'); ask('remember(null)'); git('commit', '-qm', '2');
  expect(debt()).toEqual([]);
  save('c', '1'); git('add', '-A'); git('commit', '-qm', '跳過檢查');
  expect(debt()).toEqual([[['c']]]);
  save('d', '1'); git('add', '-A'); save('b', '還沒加入'); ask('remember(null)'); git('commit', '-qm', '資料夾不乾淨'); git('checkout', '-q', 'b');
  expect(debt()).toEqual([[['d']], [['c']]]);
  ask('vouch()'); // 出版前的檢查全部通過
  expect(debt()).toEqual([]);
  save('e', '1'); git('add', '-A'); ask('remember(null)'); git('commit', '-qm', '3');
  expect(debt()).toEqual([]);
  save('e', '事後改的'); git('commit', '-qa', '--amend', '-m', '3');
  expect(debt()).toEqual([[['e']]]);
});
test('合併：一邊刪了圖，另一邊剛開始用那張圖，不管站在哪一邊合併都擋下', () => {
  git('checkout', '-qB', 'base'); for (const d of ['tests', 'src/ui', 'assets/battle']) mkdirSync(`${dir}/${d}`, { recursive: true });
  save('tests/a', ''); save('src/ui/Settings.tsx', 'export {};\n'); save('assets/battle/bell.webp', '圖'); git('add', '-A'); git('commit', '-qm', '底');
  git('checkout', '-qb', 'drops'); rmSync(`${dir}/assets/battle/bell.webp`); git('commit', '-qam', '刪圖');
  git('checkout', '-qb', 'uses', 'base'); save('src/ui/Settings.tsx', "import bell from '../../assets/battle/bell.webp';\nexport { bell };\n"); git('commit', '-qam', '用圖');
  for (const [mine, other] of [['drops', 'uses'], ['uses', 'drops']] as const) {
    git('checkout', '-q', mine); git('merge', '-q', '--no-commit', '--no-ff', other);
    const p = Bun.spawnSync([process.execPath, `${import.meta.dir}/../scripts/precommit-test.ts`], { cwd: dir, env });
    expect(p.exitCode, mine).toBe(1); expect(p.stderr.toString(), mine).toContain('src/ui/Settings.tsx 還在用 assets/battle/bell.webp');
    git('merge', '--abort');
  }
});
