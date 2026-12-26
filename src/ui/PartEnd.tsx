/** 一部的結尾：自己程度的那幾章主線都走完時，各出現一次（docs/release-0.1.md、docs/release-0.2.md） */
import { finished } from '../engine/library.ts';
import { type Part, evidenceOf, stateOf } from '../engine/quest.ts';
import { STAGE_NAME } from '../engine/growth.ts';
import type { SaveData } from '../save/types.ts';
import { quests, readings, scripts, zones } from './content.ts';

const PAGE: Record<Part['id'], { title: string; text: string[]; meanwhile: string; onward: string }> = {
  one: { title: '第一部完', meanwhile: '還可以做的事', onward: '冬天過去，雪融化了，山路也通了。下一站是', text: [
    '希爾薇把你們走過的地方寫滿了一整本。她把書交給你，說：「從頭翻翻看，好多事情都是你先發現的。」',
    '你翻到最後，幼龍已經靠在書上睡著了。'] },
  two: { title: '第二部完', meanwhile: '還可以做的事', onward: '雨季過去，往高原和海邊的路也開了。下一站是', text: [
    '雨停了，希爾薇把第二本書攤在窗邊晾乾。「比冬天那本還厚，」她說，「你寫的字也變多了。」',
    '最後一頁只寫了一半。幼龍一直朝東邊看，牠也想知道後面的事。'] },
  three: { title: '第三部完', meanwhile: '還可以做的事', onward: '後面的故事寫好以前，還可以去', text: [
    '夏天的最後一個晚上，希爾薇把三本書從頭讀給你聽。讀到幾個地方，她都停了下來。',
    '「這裡、這裡，還有這裡，」她說，「少掉的都是同一個地方的名字。我們還沒有找到它。」'] },
};

/** 每一卷的書名（docs/outline-full.md） */
const VOLUME: Record<number, string> = { 3: '地圖上的空白', 4: '好心的大人', 5: '桌上的五份紀錄', 6: '對證', 7: '寫回那一頁' };

export function PartEnd({ part, next, sequel, save, onClose }: { part: Part; /** 下一卷寫好了 */ sequel: boolean; next: string | undefined; save: SaveData; onClose: () => void }) {
  const page = PAGE[part.id], { progress: p, dragon } = save, done = (main: boolean) => quests.filter((q) => (q.thread === 'main') === main && stateOf(q, p) === 'done').length;
  const rows: [string, string][] = [
    ['走過的故事', `${zones.filter((z) => p.story[z.story]?.ending).length + done(true)} 幕`],
    ['答應過、也做到的事', `${done(false)} 件`],
    ['仔細讀過的文字', `${evidenceOf(scripts, p).length + readings.filter((r) => finished(r, p)).length} 篇`],
    ['想起自己名字的失名者', `${p.restored.length} 位`],
    [dragon.name, STAGE_NAME[dragon.stage]],
  ];
  return (
    <section className="sheet part">
      <h2>{page.title}</h2>
      <p className="soft">〈{VOLUME[part.grade]}〉</p>
      <div className="scroll">
        {page.text.map((x) => <p key={x}>{x}</p>)}
        <ul className="powers">{rows.map(([name, n]) => <li key={name}><span>{name}</span><b>{n}</b></li>)}</ul>
        <h3>{page.meanwhile}</h3>
        <ul>
          <li>走過的地方，還有人想找你幫忙。看到藍灰色的信紙，就去問問看。</li>
          <li>長明塔底的五道門，每一次進去，都會更難一點。</li>
          <li>手札的「見聞」裡，還夾著沒有讀完的紙頁。</li>
        </ul>
        {part.id === 'three' && sequel && <p>下一本是〈{VOLUME[part.grade + 1]}〉。字會多一點，對手也會難一點。</p>}
        <p className="soft">{next ? `${page.onward}${next}。` : '後面的故事還在寫。寫好以後，從這本書接著往下走，你的進度都會留著。'}</p>
      </div>
      <button type="button" className="go" onClick={onClose}>把書闔上</button>
    </section>
  );
}
