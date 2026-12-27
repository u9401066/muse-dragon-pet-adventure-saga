import { gentleText } from '../../assets/gentle/display.ts';
/** 上次說到……：隔了一段時間再打開，先用幾句話接上故事（docs/small-map.md） */
import { lastRead, lastWords } from '../engine/chart.ts';
import { boardOf } from './aims.ts';
import { actNote } from './saga.ts';
import { called } from '../engine/names.ts';
import { retell } from '../engine/retell.ts';
import type { SaveData } from '../save/types.ts';
import { plateOf, quests, scriptOf } from './content.ts';

export function Recap({ save, place, next, onClose }: { save: SaveData; /** 你們現在在哪裡 */ place: string; /** 接下來要做的事 */ next: string; onClose: () => void }) {
  const id = lastRead(quests, save.progress), script = id ? scriptOf(id) : null, state = id ? save.progress.story[id] : undefined;
  const words = script && !state!.ending ? lastWords(retell(script, state)) : null, end = script && state!.ending ? Object.values(script.nodes).find((n) => n.type === 'ending' && n.endingId === state!.ending) : null;
  const now = boardOf(save, '').main, why = now?.next && next.includes(now.next) ? actNote(now.id)?.before : undefined;
  return (
    <section className="sheet low recap">
      <h2>前情提要</h2>
      <div className="scroll">
        <p>你們停在{place}。</p>
        {script && <p>{state!.ending ? `上次完成了〈${gentleText(script.title)}〉${end?.type === 'ending' ? `：${gentleText(end.title)}` : ''}。` : `〈${gentleText(script.title)}〉做到一半。`}</p>}
        {words && !words.text.includes('{name}') && <blockquote>{words.who && <b>{plateOf(words.who, script!, words.id, save.dragon.name)}　</b>}{called(gentleText(words.text), save.dragon.name)}</blockquote>}
        {why && <p className="why">{gentleText(why)}</p>}
        <p><b>接下來：</b>{gentleText(next)}</p>
      </div>
      <button type="button" className="go" onClick={onClose}>接著走</button>
    </section>
  );
}
