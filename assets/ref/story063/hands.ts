/** 從 story056 的閱讀頁清單回查正文，供編輯逐頁判斷。絕不直接寫回 hand 或修改考題。 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const folder = process.argv[2];
if (!folder) throw Error('請指定 check.ts 產出的資料夾');
const rows = readFileSync(join(folder, 'reading.tsv'), 'utf8').trimEnd().split('\n').slice(1);
const hints = [
  ['文書', /派遣單|公文|契約|判決書|證明書|請柬|收據|借據|字據|規章|規約|通行證|呈報單|申請書|協議書/],
  ['帳簿', /帳本|帳簿|帳冊|帳單|總帳|明細|收支|清冊|[一-龥]簿|[一-龥]表格|登記表|紀錄表|價目表/],
  ['信件', /一封信|封來信|封回信|家書|信封|回信|寫給|寄給|來信|的信(?!號|用|心|鴿)|親愛的/],
  ['碑刻', /石碑|碑文|碑上|石刻|石板上刻|刻在石|墓誌|銘文|石頭上刻/],
  ['告示', /告示|布告|佈告|公告|招牌|告示牌|匾額/],
  ['木牌與刻痕', /木牌|木板上刻|刻穿|刻的。|刻在木|刻在門|刻在柱/],
  ['書頁', /書頁|第[一二三四五六七八九十百零〇0-9]+頁|印刷|書裡的|課本|書上的/],
  ['便條', /紙條|字條|便條|留言/],
] as const;
const output = [['圖鍵','篇名','頁名','年級','載體候選','原文線索','寫字人提示','建議正文','另核對','首段摘錄']];
const keys = new Set<string>();
for (const row of rows) {
  const [, id, title, k] = row.split('\t');
  if (!id || !k || !title) throw Error(row);
  const dir = id.startsWith('ch-') ? 'story' : /^[sw]/.test(id) ? 'roads' : 'quests';
  const script = JSON.parse(readFileSync(`src/content/${dir}/${id}.json`, 'utf8'));
  const node = script.nodes[k], key = id + '--' + k;
  if (node.type !== 'passage' || keys.has(key)) throw Error(key);
  keys.add(key);
  const grade = Number(script.grade ?? id.match(/^ch-g(\d+)/)?.[1]);
  const start = node.text.replace(/\s+/g, ' ').slice(0, 72);
  const header = node.title + ' ' + start;
  const found = hints.flatMap(([tag, re]) => {
    const match = header.match(re);
    return match ? [{tag, word:match[0]}] : [];
  });
  const tag = found.length === 1 ? found[0]!.tag : '';
  const who = header.match(/(?:[一-龥、]{1,8}(?:寫的|口述|抄的|代筆)|[一二三四五六七八九十]+種筆跡|字有[一二三四五六七八九十]+種|孩子寫|小孩寫)/)?.[0];
  const printed = grade >= 5 && (tag === '帳簿' || tag === '書頁') && !who;
  const checks = [
    !tag && (found.length ? '分辨原件與抄本' : '查前後文'),
    tag === '信件' && '確認年齡與署名',
    tag === '碑刻' && '確認年代、提供白話字',
    tag === '木牌與刻痕' && '核對刻痕位置',
    /[A-Za-z]{2,}/.test(node.text) && '核對海語',
    /[□■＿]/.test(node.text) && '保留缺字',
  ].filter(Boolean).join('、');
  output.push([key, title, node.title, grade ? String(grade) : '序章', found.map(f => f.tag).join('、') || '未判定',
    found.map(f => f.word).join('、'), who || '', printed ? '思源宋體候選' : '芫荽', checks, start]);
}
writeFileSync(join(folder, 'hands.tsv'), output.map(r => r.map(s => String(s).replace(/\s+/g,' ').trim()).join('\t')).join('\n')+'\n');
console.log('閱讀頁',keys.size,'思源宋體候選',output.filter(r => r[7] === '思源宋體候選').length);
