import { existsSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';

/** 不下載或執行遊戲。瀏覽器選配用和 scripts/play 相同的 Node 解析位置。 */
export function environment() {
  const checks: { name: string; required: boolean; ok: boolean; detail: string }[] = [];
  const add = (name: string, required: boolean, ok: boolean, detail: string) => checks.push({ name, required, ok, detail });
  add('Bun', true, true, Bun.version);
  const git = spawnSync('git', ['--version'], { encoding: 'utf8' });
  add('Git', true, git.status === 0, git.stdout?.trim() || '未安裝');
  const pkg = JSON.parse(readFileSync('package.json','utf8'));
  const dependencies = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies });
  const missing = dependencies.filter(name => !existsSync('node_modules/' + name + '/package.json'));
  add('專案依賴', true, !missing.length, missing.length ? '請用 bun install 補齊 ' + missing.join('、') : dependencies.length + ' 個套件可讀');
  const hook = spawnSync('git', ['rev-parse','--git-path','hooks/pre-commit'], { encoding: 'utf8' }).stdout?.trim();
  const active = !!hook && existsSync(hook) && readFileSync(hook, 'utf8').includes('scripts/precommit-test.ts');
  add('提交前檢查', true, active, active ? '已找到專案掛鉤' : '請核對 Git hooks 與 bun run prepare');
  const node = spawnSync('node', ['-e', 'const c=require("playwright").chromium;console.log(require("node:fs").existsSync(process.env.CHROMIUM||c.executablePath())?"可找到 Chromium":"另需 Chromium")'],
    { cwd: resolve('scripts/play'), encoding: 'utf8' });
  add('自動試玩', false, node.status === 0 && node.stdout?.trim() === '可找到 Chromium',
    node.status === 0 ? node.stdout.trim() + '，尚未啟動瀏覽器' : '另需 Node 與 Playwright，見 scripts/play/README.md');
  return checks;
}
