import { gentleText } from '../../assets/gentle/display.ts';
/** 上次說到……：隔了一段時間再打開，先用幾句話接上故事（docs/small-map.md） */
import { lastRead, lastWords } from '../engine/chart.ts';
import { boardOf } from './aims.ts';
import { actNote } from './saga.ts';
import { called, petName } from '../engine/names.ts';
import { unmet } from '../engine/quest.ts';
import { retell } from '../engine/retell.ts';
import type { SaveData } from '../save/types.ts';
import { homeZone, plateOf, quests, scriptOf, zones } from './content.ts';
import { afterNext, passingBy } from './welcome.ts';

export function Recap({ save, hello, place, here, next, onClose }: { save: SaveData; /** 隔天回來，小龍跑過來 */ hello?: string | undefined; /** 在哪個地方裡；路上是 null */ here: string | null; /** 你們現在在哪裡 */ place: string; /** 接下來要做的事 */ next: string; onClose: () => void }) {
  const id = lastRead(quests, save.progress), script = id ? scriptOf(id) : null, state = id ? save.progress.story[id] : undefined;
  const words = script && !state!.ending ? lastWords(retell(script, state)) : null, end = script && state!.ending ? Object.values(script.nodes).find((n) => n.type === 'ending' && n.endingId === state!.ending) : null;
  const now = boardOf(save, '').main, why = now?.next && next.includes(now.next) ? actNote(now.id)?.before : undefined;
  const alone = unmet(homeZone, save.progress, zones), news = passingBy(save, here, new Date());
  return (
    <section className="sheet low recap">
      <h2>前情提要</h2>
      <div className="scroll">
        {hello && <p>{hello}</p>}
        <p>{alone ? '你' : '你們'}停在{place}。</p>
        {script && <p>{state!.ending ? `上次完成了〈${gentleText(script.title)}〉${end?.type === 'ending' ? `：${gentleText(end.title)}` : ''}。` : `〈${gentleText(script.title)}〉做到一半。`}</p>}
        {words && !words.text.includes('{name}') && <blockquote>{words.who && <b>{plateOf(words.who, script!, words.id, petName(save.dragon))}　</b>}{called(gentleText(words.text), petName(save.dragon))}</blockquote>}
        {why && <p className="why">{gentleText(why)}</p>}
        {next && <p><b>接下來：</b>{gentleText(afterNext(next))}</p>}
        {news.length > 0 && <div className="passing"><b>路過可以看看</b>{news.map((n) => <p key={n}>{n}</p>)}</div>}
      </div>
      <button type="button" data-back className="go" onClick={onClose}>接著走</button>
    </section>
  );
}
