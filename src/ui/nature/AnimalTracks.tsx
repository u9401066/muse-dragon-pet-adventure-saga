import { petName } from '../../engine/names.ts';
import { useContext, useRef } from 'react';
import { plateOf } from '../content.ts';
import { DeskContext } from '../desk.ts';
import type { SaveData } from '../../save/types.ts';
import { dragonSpeaks } from '../../engine/ponder.ts';
import { Face } from '../Face.tsx';
import { Plate } from '../Plate.tsx';
import { entries } from './entries.ts';
import { more } from './more.ts';
import { pictures } from './pictures.ts';
import { animals } from './sightings.ts';
import { notes } from './wild-notes.ts';
import { trails, riddles, riddleById } from './clues.ts';

// 藍鵲在地圖和圖鑑的代號不同。沿用有出處的圖鑑條目，其餘四種用目擊手札的解說。
const species = new Map([...entries, ...more].filter(e => e.kind === '動物').map(e => [
  e.id === 'blue-magpie' ? 'magpie' : e.id, { name: e.name, image: pictures[e.id]!, fact: e.fact, habitat: e.habitat },
]));
const birds = { egret: '淺灘與水田', dipper: '山間急流', kingfisher: '溪流與池塘', 'night-heron': '林下草地' } as const;
for (const key of Object.keys(birds) as (keyof typeof birds)[]) {
  species.set(key, { name: animals[key], ...notes[key], habitat: birds[key] });
}

export type Companion = { dragon: Pick<SaveData['dragon'], 'name'|'named'>; progress: Pick<SaveData['progress'], 'story'> };
export type Round = { index: number; hints: number; guess?: string };
export const start = (index: number): Round => ({ index, hints: 0 });

/** 紙上推理只在這次翻閱圖鑑時保留；不寫目擊、走訪或答題紀錄。 */
export function AnimalTracks({ round, change, companion }: { round: Round; change: (r: Round) => void; companion?: Companion | undefined }) {
  const picker = useRef<HTMLSelectElement>(null), feedback = useRef<HTMLDivElement>(null);
  // 名牌和對話裡同一套：孩子替牠取過名字就寫那個名字
  const desk=useContext(DeskContext);
  const dragon = companion && dragonSpeaks(companion.progress) ? petName(companion.dragon) || plateOf('dragon',undefined,undefined,desk.dragon) : null;
  const { index, hints, guess } = round;
  const r = riddles[index]!, animal = species.get(r.id)!;
  const solved = guess === r.id;
  const choices = [...r.others];
  choices.splice((index + Math.floor(index / 3) + 1) % 3, 0, r.id);
  function turn(next: number) {
    change(start((next + riddles.length) % riddles.length));
    requestAnimationFrame(() => {
      picker.current?.focus({ preventScroll: true });
      picker.current?.scrollIntoView({ block: 'nearest' });
    });
  }
  function compare(id: string) {
    change({ ...round, guess: id });
    requestAnimationFrame(() => {
      if (id === r.id) feedback.current?.focus({ preventScroll: true });
      feedback.current?.scrollIntoView({ block: 'nearest' });
    });
  }
  return <section className="tracks" aria-label={dragon ? '和'+dragon+'猜動物' : '猜動物'}>
    <div className="track-turn">
      <select ref={picker} aria-label="依棲地選線索" value={index} onChange={e => turn(Number(e.target.value))}>
        {trails.map(t => <optgroup key={t.name} label={t.name}>
          {t.riddles.map(item => <option key={item.id} value={riddles.indexOf(item)}>{t.name}・{item.trace}</option>)}
        </optgroup>)}
      </select>
      <span className="soft">{index + 1}／{riddles.length}</span>
    </div>
    <div className="track-dialogue">
      {dragon && <Face code="dragon" name={dragon} expr={solved ? 'excited' : 'neutral'} />}
      <div aria-live="polite" aria-atomic="true">
        <b>{solved ? '核對線索' : dragon ? dragon+'發現了什麼？' : '這是誰留下的？'}</b>
        <p>{r.first}</p>
        {(solved || hints >= 1) && <p>{r.more}</p>}
        {!solved && hints >= 2 && <p>{r.mark}</p>}
      </div>
    </div>
    {!solved && <>
      <button type="button" className="track-help" onClick={() => hints < 2
        ? change({ index, hints: hints + 1 }) : compare(r.id)}>
        {hints >= 2 ? '翻圖鑑看答案' : !dragon ? '再看一條線索' : hints === 0 ? '請'+dragon+'幫忙' : '再找一條線索'}
      </button>
      <h3>誰最符合這些線索？</h3>
      <div className="track-choices">
        {choices.map(id => <button key={id} type="button" aria-pressed={guess === id}
          onClick={() => compare(id)}>{species.get(id)!.name}</button>)}
      </div>
    </>}
    <div ref={feedback} role="status" tabIndex={-1}>
      {solved ? <div className="track-found">
        <figure><Plate src={animal.image} /></figure>
        <h3>{animal.name}<small>臺灣・{animal.habitat}</small></h3>
        <p>{r.mark}</p>
        <p className="soft">{animal.fact}</p>
      </div> : guess && <p className="ask-field"><b>比一比{species.get(guess)!.name}</b>　{riddleById.get(guess)!.mark}把這個特徵跟上面的線索比一比，哪裡不一樣？</p>}
    </div>
    <div className="track-pages">
      <button type="button" className="quiet" onClick={() => turn(index - 1)}>上一則</button>
      <button type="button" className="go" onClick={() => turn(index + 1)}>下一則</button>
    </div>
    <p className="soft">這是紙上推理。只有在王國野外遇見動物，才會記下目擊。</p>
  </section>;
}
