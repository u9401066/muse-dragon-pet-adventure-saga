/** 一部的結尾：自己程度的那幾章主線都走完時，各出現一次（docs/release-0.1.md、docs/release-0.2.md） */
import { finished } from '../engine/library.ts';
import { type Part, evidenceOf, stateOf } from '../engine/quest.ts';
import { STAGE_NAME } from '../engine/growth.ts';
import type { SaveData } from '../save/types.ts';
import { quests, readings, scripts, zones } from './content.ts';

const PAGE: Record<Part['id'], { title: string; text: string[]; meanwhile: string; onward: string }> = {
  one: { title: '第一部　冬天的最後一頁', meanwhile: '雪融化以前', onward: '闔上這本書，外面的雪就開始融化了。想繼續走的話，下一站是', text: [
    '希爾薇把墨水瓶的蓋子轉緊，等最後一行字乾。',
    '「這一冊寫滿了。」她把書推到你面前，「從頭翻翻看。有些字，是你先看見的。」',
    '幼龍等不到翻頁，已經把下巴靠在書上睡著了。窗外的雪還很厚，屋簷下卻有一滴水，過了很久，才掉下來。'] },
  two: { title: '第二部　雨停的那個早上', meanwhile: '夏天以前', onward: '闔上這本書，外面的路也乾了。想多走走的話，可以去', text: [
    '雨停了。希爾薇把書攤在窗邊，讓風替她翻頁。紙有點潮，翻得很慢。',
    '「春天寫的，比冬天還厚。」她用手指量了量，又看了看你，「你的字也變多了。」',
    '幼龍把鼻子湊近最後一頁，聞了聞，忽然轉頭看著東邊。那一頁的下半截還是白的。'] },
  three: { title: '第三部　空著的那一格', meanwhile: '下一本書寫好以前', onward: '闔上這本書，風還是從同一個方向吹來。想多走走的話，可以去', text: [
    '夏天的最後一個晚上，希爾薇沒有寫字。她把書翻回第一頁，從頭讀給你聽。',
    '讀到一半，她停下來，用手指按住一個空著的地方。「這裡，」她說，「這裡，還有這裡。我們走過的每一個地方，都替它留了一格。」',
    '幼龍把下巴放在那一格上，不肯讓她闔上書。「先不要寫，」牠說，「等我們知道它叫什麼。」'] },
};

export function PartEnd({ part, next, save, onClose }: { part: Part; next: string | undefined; save: SaveData; onClose: () => void }) {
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
      <div className="scroll">
        {page.text.map((x) => <p key={x}>{x}</p>)}
        <ul className="powers">{rows.map(([name, n]) => <li key={name}><span>{name}</span><b>{n}</b></li>)}</ul>
        <h3>{page.meanwhile}</h3>
        <ul>
          <li>走過的地方，還有人想找你幫忙。看到藍灰色的信紙，就去問問看。</li>
          <li>長明塔底的五道門，每一次進去，都會更難一點。</li>
          <li>手札的「撿到的文字」裡，還夾著沒有讀完的紙頁。</li>
        </ul>
        <p className="soft">{next ? `${page.onward}${next}。` : '後面的故事還在寫。寫好以後，從這本書接著往下走，你的進度都會留著。'}</p>
      </div>
      <button type="button" className="go" onClick={onClose}>把書闔上</button>
    </section>
  );
}
