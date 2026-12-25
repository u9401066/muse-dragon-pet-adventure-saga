/** 供美術交班使用。bun assets/artbook/build.ts → dist/artbook.html。含劇情，不匯入玩家程式。 */
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const read = (file: string) => readFileSync(file, 'utf8');
const items = new Map<string, {name: string; text: string; kind: string}>();
for (const f of ['gear.json', 'items.json', ...readdirSync('src/content/goods').filter(f => f.endsWith('.json')).map(f => 'goods/' + f)]) {
  for (const item of JSON.parse(read('src/content/' + f)).items) items.set(item.id, item);
}
const names = new Map<string,string>([
  ['gate-lion','石獅'], ['paper-kite','紙鳶'], ['oak-1','闊葉樹叢'], ['mountain-1','主脊高峰'], ['castle','長明城'], ['millstone','石磨鎮'],
  ['teacher','老師'], ['pip','皮普'], ['book-girl','抱著書的女孩'], ['window-boy','坐窗邊的男孩'], ['braid-girl','綁辮子的女孩'],
  ['bram','小布'], ['sylvie','希爾薇'], ['dragon','幼龍'], ['juvenile','少年龍'], ['flame','赤焰'], ['frost','霜晶'],
  ['cloud','流雲'], ['branch','森枝'], ['rock','磐岩'], ['millstone-dawn','石磨鎮'],
]);
names.set('tower-deep', '長明塔底');
for (const h of JSON.parse(read('src/content/hearts.json')).hearts) {
  names.set('door-' + h.breath, h.door);
  names.set('stone-' + h.breath, h.stone);
}
for (const list of ['npc-list','monster-list']) {
  for (const m of read('docs/' + list + '.md').matchAll(/^### (.+?) `([\w-]+)`/gm)) names.set(m[2]!,m[1]!);
}
for (const row of read('docs/scene-list.md').split('\n')) {
  const cells = row.split('|').map(s => s.trim());
  if (cells[1]?.includes('--')) names.set(cells[1].replaceAll('`',''), cells[3]!);
  else if (cells[2]?.startsWith('`')) names.set(cells[2].replaceAll('`',''), cells[3]!.split('（')[0]!);
}
for (const f of JSON.parse(read('src/content/foes.json')).foes) names.set(f.id, f.friend);
const poses: Record<string,string> = {
  stand:'端著湯', yield:'交出帳本', idle:'站立', guard:'守護', windup:'起手', attack:'出劍', breath:'吐息', hurt:'受擊',
  blank:'失名', charge:'蓄力', restored:'復名', neutral:'平常', gentle:'溫和', sad:'難過', smile:'微笑', surprised:'吃驚',
  excited:'興奮', hungry:'肚子餓', moved:'感動', determined:'決心', weary:'疲倦', exposed:'被問倒',
};
// 地圖各類會重複使用相同代號，名稱分開查，例如城鎮與戰場都有 millstone。
const mapNames = new Map<string, string>();
for (const row of read('docs/map-art-list.md').split('## C.')[0]!.split('\n')) {
  const [, keys, spec, desc, scene] = row.split('|').map(s => s.trim());
  if (!keys?.startsWith('`') || !spec || !desc) continue;
  const ids = [...keys.matchAll(/`([\w-]+)`/g)].map(match => match[1]!);
  const title = (/^\d/.test(spec) ? scene || desc : spec).split(/[：，。（]/)[0]!.replaceAll('**', '');
  for (const id of ids) mapNames.set(id, title + (ids.length > 1 ? ' · ' + id.split('-').at(-1) : ''));
}
for (const [id, title] of Object.entries({
  'boat-side':'渡船 · 側面', 'boat-front':'渡船 · 正面', 'boat-back':'渡船 · 背面',
  'gull-1':'海鷗 · 展翅', 'gull-2':'海鷗 · 下拍', 'crow-1':'烏鴉 · 展翅', 'crow-2':'烏鴉 · 下拍',
})) mapNames.set(id, title);
const pictures = [];
for (const [dir,section] of [['scenes','插圖'],['battle','場景'],['ref','人物'],['portraits','立繪'],['avatars','頭像'],['battle/masters','塔主'],
  ['hearts','心石與塔門'],['battle/looks','龍'],['battle/actors','戰鬥'],['foes','失名者'],['items','物品'],['maps/stamps','圖章'],
  ['icons','圖示'],['maps/life','地圖動態'],['map','立牌']] as const) {
  const path = join('assets',dir);
  if (!existsSync(path)) continue;
  for (const name of readdirSync(path).sort()) {
    if (!name.endsWith('.webp') || ((dir === 'ref' || dir === 'map') && !name.startsWith('npc-'))) continue;
    const id = name.slice(0,-5).replace(/^(npc|item)-/, '');
    const suffix = id.split('-').at(-1)!;
    const pose = dir === 'map' ? ({ back: '背面', side: '側面' } as Record<string,string>)[suffix] : poses[suffix];
    const key = pose ? id.slice(0,-suffix.length-1) : id;
    const item = dir === 'items' ? items.get(id) : undefined;
    const mapName = dir === 'icons' || dir.startsWith('maps/') ? mapNames.get(id) : undefined;
    const title = item?.name ?? mapName ?? (names.get(key) ?? key) + (pose ? ' · ' + pose : dir === 'map' ? ' · 正面' : '');
    const category = item?.kind === 'gear' ? '裝備' : section;
    pictures.push({ category, title, text:item?.text, name, image:readFileSync(join(path,name)).toString('base64') });
  }
}
mkdirSync('dist',{recursive:true});
const template = read(join(import.meta.dir,'viewer.html'));
writeFileSync('dist/artbook.html',template.replace('/*PICTURES*/', () => JSON.stringify(pictures).replaceAll('<','\\u003c')));
console.log('圖冊共', pictures.length, '張');
