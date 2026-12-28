import { useState } from 'react';
import { seasons, type Term } from '../../../assets/map/daylight/calendar.ts';
import { sun } from '../../../assets/map/daylight/sun.ts';
import egret from '../../../assets/map/fauna083/egret.webp';
import kingfisher from '../../../assets/map/fauna083/kingfisher.webp';
import dipper from '../../../assets/map/fauna083/dipper.webp';
import heron from '../../../assets/map/millstone/night-heron.webp';
import { PART_NAME } from '../../engine/heavens.ts';
import { bearing } from '../../engine/map.ts';
import { habitatAt, habitatElevation } from '../../engine/landform/ecology.ts';
import { kingdom, places } from '../content.ts';
import { realm } from '../realm.ts';
import { Plate } from '../Plate.tsx';
import { pictures } from './pictures.ts';
import { animals, type Animal, type Sighting } from './sightings.ts';

const waters: Record<Term, string> = {
  first: '秋水漸退，看看河心露出了幾塊石頭。',
  winter: '冬天水淺，橋下的石灘露得更寬了。',
  second: '春天溪水回升，留意橋墩上的水痕。',
  summer: '夏天水量豐沛，山雨停了，溪水還可能繼續漲。',
};

const notes: Record<Animal, { image: string; fact: string; ask: string }> = {
  muntjac: {
    image: pictures.muntjac!,
    fact: '山羌又叫「吠鹿」，叫聲很像狗吠。牠頭上的小角是辨認公山羌的線索。',
    ask: '只聽見林子裡傳來一聲「汪」，能確定是哪種動物嗎？',
  },
  mikado: {
    image: pictures.mikado!,
    fact: '帝雉是臺灣特有種，住在中、高海拔的山林。雄鳥拖著長長的尾羽，上頭有一道道白色橫紋。',
    ask: '找找千元鈔票背面的一對帝雉。你能指出哪隻是雄鳥嗎？',
  },
  magpie: {
    image: pictures['blue-magpie']!,
    fact: '臺灣藍鵲常成群活動。到了育雛期，有些長大的孩子也會幫忙餵弟弟妹妹。',
    ask: '在遠處看見三隻鳥輪流送食物進巢，牠們可能是什麼關係？',
  },
  egret: {
    image: egret,
    fact: '小白鷺常在淺水裡找魚蝦。牠有黑色的腿和黃色的腳趾，腳趾泡在水裡時很難看清楚。',
    ask: '等牠抬腳或飛起來，還能看見哪些站著時看不見的顏色？',
  },
  dipper: {
    image: dipper,
    fact: '河烏全身深褐色，常停在急流間的石頭上。牠會潛進水裡，尋找水生昆蟲。',
    ask: '從岸上挑一塊大石頭當記號，看看牠從哪裡入水，又在哪裡冒出來？',
  },
  kingfisher: {
    image: kingfisher,
    fact: '翠鳥常停在水邊的枝頭，發現小魚就一頭扎進水裡。牠的背是亮藍色，肚子是橘褐色。',
    ask: '從橋上往下看，和從對岸平看，哪裡比較容易看見牠的藍背？',
  },
  'night-heron': {
    image: heron,
    fact: '黑冠麻鷺常在校園或公園的樹蔭下慢慢走。牠會停下來盯著草地，忽然伸長脖子啄蚯蚓。',
    ask: '下過雨的草地和乾草地，哪裡比較常看見牠？試著在同一時段觀察。',
  },
  'leopard-cat': {
    image: pictures['leopard-cat']!,
    fact: '石虎住在淺山和農田周邊，多在夜間活動。牠的耳背有白斑，額頭上也有白色條紋。',
    ask: '只看有斑點的背影，能分清石虎和家貓嗎？用照片比一比就好。',
  },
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
      const open = selected === key, note = notes[key];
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
          <p className="ask-field">{note.ask}</p>
        </div>}
      </article>;
    })}
    {term && <><h3>王國四季・{seasons[term].name}</h3><p>{waters[term]}</p></>}
    <p className="soft">在臺灣觀察野生動物時，留在步道上，遠遠看，不追逐、不餵食。</p>
  </section>;
}
