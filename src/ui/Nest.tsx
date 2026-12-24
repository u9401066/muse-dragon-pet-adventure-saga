/** 龍巢：餵食、陪伴、成長條件、和復原的夥伴練習（SPEC §2.1、§2.2） */
import { useState } from 'react';
import berryImage from '../../assets/items/item-star-berry.webp';
import type { Foe } from '../content/schema.ts';
import { levelOf, nextStage, STAGE_NAME, xpAt } from '../engine/growth.ts';
import { berries, type GameAction, type Result } from '../save/actions.ts';
import type { BookState } from '../save/book.ts';
import type { DragonNeeds, DragonStage, SaveData } from '../save/types.ts';
import { portraitOf } from './art.ts';
import { ACTOR_ART, dragonActor } from './battle-art.ts';
import { TimeChoice } from './Title.tsx';

export const dragonImage = (stage: DragonStage, expr = 'neutral'): string =>
  (dragonActor(stage) === 'dragon' ? portraitOf('dragon', expr) : undefined) ?? ACTOR_ART[dragonActor(stage)]!.poses.idle;

const CALM = ['牠把下巴擱在你的書上。', '牠追著一粒灰塵，撲了個空。', '牠聞了聞你的袖子，打了個噴嚏。', '牠蜷在希爾薇的披風邊，一隻眼睛還看著你。'];
const mood = (n: DragonNeeds): [string, string] =>
  n.hunger < 30 ? ['hungry', '牠聞了聞你的口袋，又坐回去。'] : n.mood < 30 ? ['sad', '牠把頭埋在翅膀底下。'] : ['neutral', CALM[Math.floor(n.bond + n.hunger) % CALM.length]!];
const STATE: Record<BookState, string> = { saved: '進度已保存', saving: '正在保存…', failed: '還沒存好，會自動再試', conflict: '別的裝置有新進度' };

function Bar({ label, value, max = 100, text, warn = false }: { label: string; value: number; max?: number; text?: string; warn?: boolean }) {
  return <div className="need"><span>{label}</span><i role="meter" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={max}><b className={warn && value < 30 ? 'low' : ''} style={{ width: `${Math.min(100, (value / max) * 100)}%` }} /></i><span>{text ?? Math.round(value)}</span></div>;
}

export function Nest({ save, state, friends, act, onPractice, onEvolve, onClose }: {
  save: SaveData; state: BookState; friends: Foe[]; act: (a: GameAction) => Result; onPractice: (f: Foe) => void; onEvolve: () => void; onClose: () => void;
}) {
  const [say, setSay] = useState<[string, string] | null>(null);
  const [n, setN] = useState(0);
  const { dragon } = save, level = levelOf(dragon.xp), next = nextStage(save), food = berries(save);
  const [expr, line] = say ?? mood(dragon.needs);
  const feed = () => {
    const r = act({ type: 'feed' });
    setSay(r.refused === 'full' ? ['neutral', '牠搖搖頭，把星莓推回你手裡。'] : ['excited', '牠小口小口地吃，把籽留給你。']);
    setN((v) => v + 1);
  };
  const pet = () => { act({ type: 'pet' }); setSay(['excited', '牠閉上眼睛，尾巴輕輕拍著地。']); setN((v) => v + 1); };
  return (
    <section className="sheet nest">
      <div className="scroll">
        <div className="den"><img key={n} className={n ? 'hop' : ''} src={dragonImage(dragon.stage, expr)} alt={STAGE_NAME[dragon.stage]} /><p role="status">{line}</p></div>
        <h2>{STAGE_NAME[dragon.stage]}<small>{level} 級</small></h2>
        <Bar label="經驗" value={dragon.xp - xpAt(level)} max={xpAt(level + 1) - xpAt(level)} text={`還差 ${xpAt(level + 1) - dragon.xp}`} />
        <Bar label="飽食" value={dragon.needs.hunger} warn /><Bar label="心情" value={dragon.needs.mood} warn /><Bar label="親密" value={dragon.needs.bond} />
        {dragon.needs.hunger < 50 && <p className="note">牠餓著肚子，龍息會變弱。</p>}
        <div className="row">
          <button type="button" className="quiet feed" disabled={food < 1} onClick={feed}><img src={berryImage} alt="" />餵星莓<small>剩 {food} 顆</small></button>
          <button type="button" className="quiet" onClick={pet}>摸摸牠</button>
        </div>
        {food < 1 && <p className="soft">星莓吃完了。替失銘者校銘、測繪新地方，都能找到星莓。</p>}
        {next && <div className="grow"><h3>{next.ready ? `牠準備好長成${STAGE_NAME[next.stage]}了` : `長成${STAGE_NAME[next.stage]}需要`}</h3>
          <ul>{next.needs.map((r) => <li key={r.label} className={r.ok ? 'ok' : ''}><span>{r.label}</span><b>{r.have} / {r.want}</b></li>)}</ul>
          {next.ready && <button type="button" className="go" onClick={onEvolve}>陪牠長大</button>}</div>}
        {friends.length > 0 && <div className="grow"><h3>找夥伴練習</h3>
          <p className="soft">每位夥伴每天第一次練習贏了，會送你 1 顆星莓。</p>
          <div className="friends">{friends.map((f) => <button key={f.id} type="button" className="quiet" onClick={() => onPractice(f)}>{f.friend}{save.daily.practiced.includes(f.id) && <small>今天練過了</small>}</button>)}</div></div>}
        <TimeChoice value={save.settings.time} onChange={(mode) => act({ type: 'time', mode })} />
        <p className="soft" role="status">{STATE[state]}</p>
      </div>
      <button type="button" className="go" onClick={onClose}>繼續旅程</button>
    </section>
  );
}

export function Evolve({ from, to, onDone }: { from: DragonStage; to: DragonStage; onDone: () => void }) {
  return (
    <section className="evolve">
      <div className="shift"><img className="old" src={dragonImage(from, 'excited')} alt="" /><img className="new" src={dragonImage(to)} alt={STAGE_NAME[to]} /></div>
      <h2>{STAGE_NAME[to]}</h2>
      <p><b>希爾薇</b>「昨天過橋的時候，牠還要我抱著。」</p>
      <button type="button" className="go" onClick={onDone}>走吧</button>
    </section>
  );
}
