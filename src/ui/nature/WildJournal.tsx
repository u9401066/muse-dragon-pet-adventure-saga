import { useState } from 'react';
import { seasons, type Term } from '../../../assets/map/daylight/calendar.ts';
import { sun } from '../../../assets/map/daylight/sun.ts';
import { PART_NAME } from '../../engine/heavens.ts';
import { bearing } from '../../engine/map.ts';
import { habitatAt, habitatElevation } from '../../engine/landform/ecology.ts';
import { kingdom, places } from '../content.ts';
import { realm } from '../realm.ts';
import { Plate } from '../Plate.tsx';
import { notes } from './wild-notes.ts';
import { riddleById } from './clues.ts';
import { animals, type Animal, type Sighting } from './sightings.ts';

const waters: Record<Term, string> = {
  first: '秋水漸退，看看河心露出了幾塊石頭。',
  winter: '冬天水淺，橋下的石灘露得更寬了。',
  second: '春天溪水回升，留意橋墩上的水痕。',
  summer: '夏天水量豐沛，山雨停了，溪水還可能繼續漲。',
};

function location(at: Sighting['at']) {
  const distance = (p: typeof places[number]) => Math.hypot(at[0] - p.at[0], at[1] - p.at[1]);
  const nearest = places.reduce((a, b) => distance(a) <= distance(b) ? a : b);
  const { km, dir } = bearing(kingdom.geo, nearest.at, at);
  return nearest.name + (km ? `往${dir}約 ${km} 公里` : '附近');
}

export function WildJournal({ records }: { records: Sighting[] }) {
  const [selected, select] = useState<Animal | undefined>(records[0]?.key);
  const term = sun.term;
  return <section className="wild-journal" aria-label="生態觀察手札">
    <p className="soft" role="status">洛恩王國・已目擊 {records.length}／{Object.keys(animals).length} 種</p>
    {!records.length && <>
      <h3>第一筆要記下誰呢？</h3>
      <p>白天沿著林緣走，留意枝間的長尾巴。走到溪邊，找找石頭上有沒有鳥影。</p>
      <p className="ask-field">在王國大地圖上遇見鳥獸，手札會自動記下初見的時節和地點。讀觀察牌另算走訪線索。</p>
    </>}
    {records.map(({ key, season, part, at }) => {
      const open = selected === key, note = notes[key], clue = riddleById.get(key);
      return <article key={key}>
        <button className="field-index" type="button" aria-expanded={open} onClick={() => select(open ? undefined : key)}>
          <span className="wild-picture"><Plate src={note.image} /></span>
          <span className="wild-entry"><b>{animals[key]}</b>
            <small>初見・{seasons[season].name}{PART_NAME[part]}</small>
            <small>{location(at)}</small>
          </span>
          <span aria-hidden="true">{open ? '－' : '＋'}</span>
        </button>
        {open && <div>
          <p className="soft">王國地形・{habitatAt(realm(), ...at).name}，海拔約 {Math.max(0, Math.round(habitatElevation(...at) / 10) * 10)} 公尺</p>
          <h3>臺灣野外觀察・{animals[key]}</h3>
          <p>{note.fact}</p>
          {clue && <details><summary>辨認線索・{clue.trace}</summary>
            <p>{clue.first}{clue.more}</p><p>{clue.mark}</p>
          </details>}
          <p className="ask-field">{note.ask}</p>
        </div>}
      </article>;
    })}
    {term && <><h3>王國四季・{seasons[term].name}</h3><p>{waters[term]}</p></>}
    <p className="soft">在臺灣觀察野生動物時，留在步道上，遠遠看，不追逐、不餵食。</p>
  </section>;
}
