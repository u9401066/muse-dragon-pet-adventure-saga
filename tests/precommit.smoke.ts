/** 提交檢查自己（scripts/precommit-test.ts）：該跑的有沒有挑到，分成兩條線以後一支都不能少 */
import { expect, test } from 'bun:test';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname } from 'node:path';
import { slower, spentIn, split } from '../scripts/lanes.ts';
import { curfew } from '../scripts/queue.ts';

const pick = (...files: string[]): string[] => Bun.spawnSync([process.execPath, 'scripts/precommit-test.ts', '--pick', ...files], { cwd: `${import.meta.dir}/..` }).stdout.toString().trim().split('\n');

test('只改對手的數值，也會重算打不打得贏、賺多少', () => {
  expect(pick('src/content/foes.json')).toEqual(expect.arrayContaining(['./tests/duel.smoke.ts', './assets/items/economy/economy.smoke.ts']));
});

test('兩條線照上次的秒數分得差不多久，型別算在其中一條；每一支剛好跑一次', () => {
  const seconds = { 型別: 10, 甲: 9, 乙: 8, 丙: 6, 丁: 5, '甲（部分地區）': 1 }, tests = ['丁', '甲', '丙', '乙'], sum = (l: string[]) => l.reduce((n, t) => n + seconds[t as '甲'], 0);
  const [after, beside] = split(tests, '型別', false, seconds);
  expect([...after, ...beside].sort()).toEqual([...tests].sort());
  expect(Math.abs(10 + sum(after) - sum(beside))).toBeLessThan(5);
  // 只看一個地區時，甲只要一秒，不必佔掉一條線
  expect(split(['甲', '乙'], '型別', true, seconds)).toEqual([[], ['乙', '甲']]);
});
test('edge：沒有紀錄也分得出來；太少就不多開一個行程；沒有測試就兩條都空著', () => {
  const many = Array.from({ length: 9 }, (_, i) => `新的${i}`), both = split(many, null, false, {});
  expect(both.flat().sort()).toEqual(many); expect(both.every((l) => l.length >= 4)).toBe(true);
  expect(split(['新的1', '新的2'], null, false, {})).toEqual([[], ['新的1', '新的2']]);
  expect(split([], '型別', false, {})).toEqual([[], []]);
});
test('秒數真的讀得到：一支測試檔一列，裡面的小節不重複算', () => {
  const junit = ['<testsuites time="3">', '  <testsuite name="a" file="tests/a.smoke.ts" tests="2" time="2.0" hostname="vm">', '    <testsuite name="小節" file="tests/a.smoke.ts" time="1.5" hostname="vm">', '  <testsuite name="b" file="tests/b.smoke.ts" tests="1" time="1.0" hostname="vm">'].join('\n');
  expect(spentIn(junit, 1.5, true)).toEqual({ './tests/a.smoke.ts（部分地區）': 1, './tests/b.smoke.ts（部分地區）': .5 });
  expect(spentIn('', 1, false)).toEqual({});
});
test('變慢很多的列得出來：三倍以上又多十秒；機器忙、本來就短的、沒有紀錄的不冤枉', () => {
  const before = { 甲: 3.2, 乙: .1, 丙: 20 };
  expect(slower({ 甲: 55, 乙: 9, 丙: 50, 丁: 99 }, .5, before)).toEqual([['甲', 3.2, 55]]);
  expect(slower({ '甲（部分地區）': 55 }, 1, before)).toEqual([['甲（部分地區）', 3.2, 55]]);
  expect([slower({ 甲: 55 }, 4, before).length, slower({ 甲: 30 }, 4, before).length]).toEqual([1, 0]); // 四件事搶一顆核心
});

test('刪掉沒有人用的程式，不必重走每張地圖；還有人用的、資料檔、一起刪掉卻漏了一個的，照樣全部查', () => {
  const dir = mkdtempSync(`${tmpdir()}/precommit-`), env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GIT_')));
  const sh = (...cmd: string[]): string => { const p = Bun.spawnSync(cmd, { cwd: dir, env }); if (!p.success) throw new Error(`${cmd.join(' ')}：${p.stderr}`); return p.stdout.toString(); };
  const files = { 'assets/map/changed.ts': 'export {};', 'src/engine/map.ts': 'export {};', 'src/engine/a.ts': "import './map.ts';", 'tests/old.smoke.ts': "import '../assets/old/plan.ts';", 'assets/old/plan.ts': 'export {};', 'src/content/quests/q1.json': '{}' };
  try {
    for (const [f, text] of Object.entries(files)) { mkdirSync(dirname(`${dir}/${f}`), { recursive: true }); writeFileSync(`${dir}/${f}`, text); }
    sh('git', 'init', '-q'); sh('git', 'add', '-A'); sh('git', '-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null', 'commit', '-qm', '底');
    const zones = (...gone: string[]) => { for (const f of gone) rmSync(`${dir}/${f}`); const out = JSON.parse(sh(process.execPath, '-e', `import { zonesOf } from '${import.meta.dir}/../scripts/scope.ts'; console.log(JSON.stringify(zonesOf(${JSON.stringify(gone)})))`)) as unknown; sh('git', 'checkout', '-q', '.'); return out; };
    expect([zones('assets/map/changed.ts'), zones('tests/old.smoke.ts', 'assets/old/plan.ts')]).toEqual([[], []]);
    expect([zones('src/engine/map.ts'), zones('assets/old/plan.ts'), zones('src/content/quests/q1.json')]).toEqual([null, null, null]);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

/** 等它說出這句話：不看過了多久，說了才往下。沒給話，就聽到管子斷為止 */
const hears = (kid: { stdout: ReadableStream<Uint8Array> }) => { const from = kid.stdout.getReader(), read = new TextDecoder(); let said = ''; return async (word?: string) => { while (!word || !said.includes(word)) { const { done, value } = await from.read(); if (done && word) throw new Error(`結束了還沒說「${word}」：${said}`); if (done) break; said += read.decode(value); } return said.trim(); }; };
test('排隊：同時最多兩個人，第三個印出在等誰；坐著的人當掉，位子馬上空出來', async () => {
  const dir = mkdtempSync(`${tmpdir()}/line-`), kids: ReturnType<typeof come>[] = [];
  const come = (who: string) => Bun.spawn([process.execPath, '-e', `import { seat } from '${import.meta.dir}/../scripts/queue.ts'; await seat('${dir}/隊', '${who}', console.log); console.log('輪到${who}'); await new Promise(() => setInterval(() => {}, 1000));`], { stdout: 'pipe', stderr: 'inherit' });
  try {
    for (const who of ['甲', '乙']) { const kid = come(who); kids.push(kid); await hears(kid)(`輪到${who}`); }
    const third = come('丙'), says = hears(third); kids.push(third);
    const said = await says('排隊中'); expect(said).toMatch(/甲、乙|乙、甲/); expect(said).not.toContain('輪到丙');
    kids[0]!.kill('SIGKILL'); await kids[0]!.exited;
    expect(existsSync(`${dir}/隊/1`)).toBe(true); // 檔案還在，鎖已經放開
    await says('輪到丙');
  } finally { for (const kid of kids) kid.kill('SIGKILL'); await Promise.all(kids.map((k) => k.exited)); rmSync(dir, { recursive: true, force: true }); }
});
/** 一條線：自己轉不完，又再開一個也轉不完的小程式。兩個都停了，管子才會斷；沒有人來停，30 秒後自己說出來 */
const SPIN = "process.on('SIGTERM', () => {}); for (const t = Date.now(); Date.now() - t < 30_000;) {} console.log('沒有停')", LANE = `Bun.spawn([process.execPath, '-e', ${JSON.stringify(SPIN)}], { stdout: 'inherit', stderr: 'inherit' }); console.log('開了'); ${SPIN}`;
test('edge：轉不完的測試，時間到了停得掉，它再開的小程式也一起停；做完了就不會響', async () => {
  let late = 0;
  const stuck = Bun.spawn([process.execPath, '-e', LANE], { detached: true, stdout: 'pipe' }), says = hears(stuck);
  await says('開了'); const clock = curfew(() => { late++; }, 20); clock.watch(stuck);
  expect(await says()).toBe('開了'); await stuck.exited; clock.done(); expect([late, stuck.signalCode]).toEqual([1, 'SIGKILL']);
  const quick = curfew(() => { late++; }, 1); quick.done(); await Bun.sleep(5); expect(late).toBe(1);
});
test('edge：提交檢查自己被強制關掉，正在跑的測試、它再開的小程式、暫存的資料夾都不會留下來', async () => {
  const junk = mkdtempSync(`${tmpdir()}/junk-`);
  const boss = Bun.spawn([process.execPath, '-e', `import { curfew } from '${import.meta.dir}/../scripts/queue.ts'; curfew(() => {}, 60_000, '${junk}').watch(Bun.spawn([process.execPath, '-e', ${JSON.stringify(LANE)}], { detached: true, stdout: 'inherit' })); await new Promise(() => {});`], { stdout: 'pipe' });
  const says = hears(boss); await says('開了'); boss.kill('SIGKILL');
  expect(await says()).toBe('開了');
  while (existsSync(junk)) await new Promise((ok) => { setImmediate(ok); });
});
