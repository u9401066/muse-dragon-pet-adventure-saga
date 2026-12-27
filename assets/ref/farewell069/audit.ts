// bun assets/ref/farewell069/audit.ts > assets/ref/farewell069/list.md
import { existsSync } from 'node:fs';
import { SCENE } from '../../../src/ui/art-list.ts';
import { reviewed } from '../../gentle/reviewed.ts';
import { retell } from '../../../src/engine/retell.ts';
import { lay } from '../../../src/engine/novel.ts';
import { strict as assert } from 'node:assert';

const books = await Bun.file('src/content/novel.json').json();
const maps = new Map();
for(const file of new Bun.Glob('src/content/maps/*.json').scanSync()) {
  const zone = await Bun.file(file).json();
  if(zone.story) maps.set(zone.story,zone);
}
const input = await Bun.file('src/ui/art.ts').text();
const other = new Map([...input.matchAll(/'([\w-]+--[\w-]+)': '([\w-]+--[\w-]+)'/g)].map(m=>[m[1],m[2]]));
const art = (key:string) => existsSync('assets/scenes/'+key+'.webp') ? key : other.get(key);
const edges = new Set<string>(), final = [], seen = new Set<string>();
const lines = [];
for(const book of books) for(const group of book.main) {
  const leaf=group.leaves.at(-1), id=leaf.id, map=maps.get(id);
  const s=await Bun.file('src/content/'+(map?'story':'quests')+'/'+id+'.json').json();
  const beats=s.beats??map.beats;
  const told=retell({nodes:s.nodes,beats},{beat:beats.length,at:null,ending:leaf.ending,turns:leaf.turns});
  const last=lay(told).at(-1);
  assert(last?.kind==='diary', id);
  const ends=[];
  for (const [k,n] of Object.entries(s.nodes) as [string,{type:string}][]) {
    if(n.type!=='ending') continue;
    const key=id+'--'+k, image=art(key);
    assert(image && SCENE[image] && existsSync('assets/scenes/'+image+'.webp') && reviewed.has(image),key);
    edges.add(key);seen.add(image);ends.push(k);
  }
  assert(ends.includes(last.id),id);
  final.push([book.volume,group.sub,id,ends.join('、'),last.id].join(' | '));
  if(id==='m3-empty-bowl') {
    const wanted=['d03','d11','d12a','d13','d14','z01'];
    assert.deepEqual(lay(told).filter(p=>wanted.includes(p.id)).map(p=>p.id),wanted);
    for(const k of wanted) assert(SCENE[id+'--'+k] && reviewed.has(id+'--'+k) && art(id+'--'+k));
  }
}
const cue=/送到橋|送到門|送你們|送行|送別|揮手|上路|道別|告別|再見|啟程|臨走|臨行|離開.{0,7}(?:前|時|那天)|回頭看|動身|明天.{0,3}出發/;
let count=0;
for(const dir of ['story','quests','roads']) {
  for (const file of [...new Bun.Glob('src/content/'+dir+'/*.json').scanSync()].sort()) {
    const s=await Bun.file(file).json();
    if(!s.nodes || s.status!=='published') continue;
    count++;
    const id=s.questId??s.chapterId??s.taleId;
    for (const [k,n] of Object.entries(s.nodes) as [string,{type:string;text?:string}][]) {
      if(!['line','narration'].includes(n.type) || !n.text || !cue.test(n.text)) continue;
      lines.push([s.zone??maps.get(id)?.id??s.station??s.region??'',id+'--'+k,art(id+'--'+k)?'有圖':'待判讀',n.text.slice(0,36).replaceAll('\n',' ')].join(' | '));
    }
  }
}
console.log('# 離別分鏡盤點\n');
console.log('依小說目錄列 '+final.length+' 個章末，含序章。核對 '+edges.size+' 個結局節點，共用後有 '+seen.size+' 張收尾圖。最後一欄為小說預設路線。遊戲與重讀依玩家選擇。\n');
console.log('卷 | 地點 | 篇名代號 | 結局 | 小說\n---|---|---|---|---\n'+final.join('\n'));
console.log('\n## 正文中可能送別的地方\n\n另查 '+count+' 篇已公開故事的對話與旁白。'+lines.length+' 段命中離別用語，包含回頭看、揮手等日常動作，也可能漏掉沒有說出口的道別。這是供逐幕複核的索引，不能當成缺圖張數。\n');
console.log('地點 | 節點 | 現況 | 片段\n---|---|---|---\n'+lines.join('\n'));
