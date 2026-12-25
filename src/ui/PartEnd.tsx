/** 第一部結尾：自己程度的上學期與寒假主線都走完時出現一次（docs/release-0.1.md） */
import { finished } from '../engine/library.ts';
import { evidenceOf, stateOf } from '../engine/quest.ts';
import { STAGE_NAME } from '../engine/growth.ts';
import type { SaveData } from '../save/types.ts';
import { quests, readings, scripts, zones } from './content.ts';

export function PartEnd({ save, onClose }: { save: SaveData; onClose: () => void }) {
  const { progress: p, dragon } = save, done = (main: boolean) => quests.filter((q) => (q.thread === 'main') === main && stateOf(q, p) === 'done').length;
  const rows: [string, string][] = [
    ['走過的故事', `${zones.filter((z) => p.story[z.story]?.ending).length + done(true)} 幕`],
    ['答應過、也做到的事', `${done(false)} 件`],
    ['仔細讀過的文字', `${evidenceOf(scripts, p).length + readings.filter((r) => finished(r, p)).length} 篇`],
    ['想起自己名字的失名者', `${p.restored.length} 位`],
    [dragon.name, STAGE_NAME[dragon.stage]],
  ];
  return (
    <section className="sheet part">
      <h2>第一部　冬天的最後一頁</h2>
      <div className="scroll">
        <p>希爾薇把墨水瓶的蓋子轉緊，等最後一行字乾。</p>
        <p>「這一冊寫滿了。」她把書推到你面前，「從頭翻翻看。有些字，是你先看見的。」</p>
        <p>幼龍等不到翻頁，已經把下巴擱在書上睡著了。窗外的雪還很厚，屋簷下卻有一滴水，過了很久，才掉下來。</p>
        <ul className="powers">{rows.map(([name, n]) => <li key={name}><span>{name}</span><b>{n}</b></li>)}</ul>
        <h3>雪化以前</h3>
        <ul>
          <li>走過的地方，還有人想找你幫忙。看到藍灰色的信紙，就去問一聲。</li>
          <li>長明塔底的五道門，每一次進去，都會更難一點。</li>
          <li>手札的「拾來的文字」裡，還夾著沒讀完的紙頁。</li>
        </ul>
        <p className="soft">春天的故事還在寫。寫好以後，從這本書接著往下走，你的進度都會留著。</p>
      </div>
      <button type="button" className="go" onClick={onClose}>把書闔上</button>
    </section>
  );
}
