import { useState } from 'react';
import { seasons, type Term } from '../../../assets/map/daylight/calendar.ts';
import { sun } from '../../../assets/map/daylight/sun.ts';
import { PART_NAME } from '../../engine/heavens.ts';
import { bearing } from '../../engine/map.ts';
import { habitatAt, habitats, type Habitat } from '../../engine/landform/ecology.ts';
import { heights } from '../../engine/landform/index.ts';
import { kingdom, places } from '../content.ts';
import { realm } from '../realm.ts';
import { Plate } from '../Plate.tsx';
import { notes } from './wild-notes.ts';
import { riddleById } from './clues.ts';
import { animalName, animals, type Animal, type Sighting } from './sightings.ts';

const waters: Record<Term, string> = {
  first: '秋水漸退，看看河心露出了幾塊石頭。',
  winter: '冬天水淺，橋下的石灘露得更寬了。',
  second: '春天溪水回升，留意橋墩上的水痕。',
  summer: '夏天山雨停了，溪水還可能繼續漲。在臺灣的溪邊玩，看見上游天黑、溪水變濁，就馬上離開水邊。',
};

const hints:Record<Animal,string>={
  'black-bear':'天亮時走進北邊山林，留意樹下那道白月牙。',
  'sika':'清早或傍晚，在草坡跟林子交接的地方找白斑。',
  'civet':'晚上走過淺山的林子，找找尾巴很長的小獸。',
  'farmland-frog':'春夏入夜，沿百塘的田間路找找水圳旁的一團嫩綠。',
  'salamander':'夏夜在冰斗湖外的溼石邊找找，別翻動石頭。',
  'fish-owl':'天黑後到山溪旁，留意那雙盯著水面的眼睛。',
  'grey-faced-buzzard':'春秋白天到山稜上，看誰展開翅膀繞圈子。',
  'nightjar':'日落後往河岸找，碎石裡有一雙亮亮的眼睛。',
  'swallow':'春夏白天走出城，在田野上找剪刀似的尾巴。',
  'tea-leafhopper':'春夏白天，看看茶叢裡有沒有會跳的嫩葉。',
  'honeybees':'暖和的白天，野花邊有幾位穿著條紋衣的小客人。',
  'dwarf-crow':'白天到山腳的林緣，找拍著紫色翅膀的小蝶。',
  'aquatic-firefly':'春夏入夜，留心緩流邊閃著黃光的小燈。',
  'black-winged-firefly':'春夏入夜，低地林子裡哪裡亮起黃綠色的微光？',
  'spoonbill':'秋冬白天，沿灰河往出海口找嘴像長匙的白鳥。',
  'fiddler':'白天退潮時，灰河口的泥灘上有誰在揮手？',
  'hermit-crabs':'趁潮水退去，在南邊的岩岸找一找會走路的螺殼。',
  'oyster':'退潮後，沿著南岸尋找一層疊一層的硬殼。',
  'anemones':'趁潮水退去，到南邊的潮池找長在岩縫裡的小紅花。',
  'milkfish':'白天在近岸的海水裡找一尾銀亮的魚。',
  'green-turtle':'天亮後乘船往南，看看海裡有沒有一雙大槳。',
  'humpback-dolphin':'白天搭船離岸不遠，看看船邊有沒有一道粉白的背。',
  muntjac:'清早的山路邊，找找會汪汪叫的小鹿。',
  mikado:'到山上起霧的林子邊找長尾巴的大鳥。',
  magpie:'白天到樹林邊，看長尾巴的鳥一隻跟著一隻跳。',
  egret:'沿著大河往下游走，淺灘上有沒有白色的長腿鳥？',
  dipper:'山溪的橋邊，有隻褐色小鳥在石頭上一蹲一站。',
  kingfisher:'過小溪時，留意石頭上有沒有一抹亮藍色。',
  'night-heron':'白天到樹蔭下，找找站得像木頭一樣的鳥。',
  'leopard-cat':'到山腳下的田邊，把天色調成夜晚，就能找牠。',
};
const kinds=Object.keys(animals) as Animal[];

function setting(key:Animal, at:Sighting['at']){
  if(key==='oyster'||key==='anemones'||key==='hermit-crabs')return '這裡是潮間帶，退潮後才看得清楚。';
  if(key==='milkfish'||key==='green-turtle'||key==='humpback-dolphin')return '這裡是近岸的海面。';
  return '這裡是'+habitatAt(realm(), ...at).name+'，'+aboveSea(at);
}

function location(at: Sighting['at']) {
  const distance = (p: typeof places[number]) => Math.hypot(at[0] - p.at[0], at[1] - p.at[1]);
  const nearest = places.reduce((a, b) => distance(a) <= distance(b) ? a : b);
  const { km, dir } = bearing(kingdom.geo, nearest.at, at);
  return nearest.name + (km ? `往${dir}約 ${km} 公里` : '附近');
}

/** 比海面高多少。平常認棲地用的底圖一公里一格，海邊會變成零；這裡翻開才算準的 */
export function aboveSea(at: Sighting['at']) {
  const z = heights().elevation(...at);
  return z <= 0 ? '這裡是海面。' : `比海面高 ${z < 20 ? Math.max(1, Math.round(z)) : Math.round(z / 10) * 10} 公尺左右。`;
}

const fieldSigns = {
  sea:'看船邊那一小彎白光。風起的時候，浪頭也跟著寬了。',
  shore:'潮水退了，岩縫裡還留著一點亮光。等一等，看寄居蟹會不會動。',
  stream:'在岸上找一隻白鳥。水漲得急，牠還會常常把嘴探進水裡嗎？',
  ravine:'山雨過後，石灘邊還在滴水。留在高處聽，別走進溪裡。',
  marsh:'天快黑了，草間還有水珠。聽見蛙聲，先把腳步放輕。',
  mudflat:'等水退了，看看小蟹伸出來的大螯。走近幾步，牠還忙著嗎？',
  silt:'雨停了，舊河道上有些地方還會反光。隔一陣子回來看看。',
  badland:'天晴時細土貼地飛，雨一落，泥岩坡上就多了幾道水痕。',
  dune:'看細沙往哪邊跑。天黑了，仔細找找沙地上的夜鷹。',
  scrub:'看矮樹叢邊飄下來的葉子。秋天風一吹，葉背會閃出什麼顏色？',
  alpine:'沿著碎石坡往上走，風把草籽吹過腳邊。下雪時，還分得出草籽和雪嗎？',
  frost:'在山口停一會兒。岩面上的碎雪往哪一側飛？',
  fir:'在冷杉腳下等一等。飄下來的是葉子，還是雪？',
  cloud:'走到霧裡，留意從頭頂掉下來的水珠。樹下有時比路上還溼。',
  pasture:'順著草穗看過去。天快黑時，草叢裡還有誰在低頭吃草？',
  dry:'石坡背著風。下過一場雨，再看那些細土還飛得起來嗎？',
  grove:'看落葉怎麼在林下打轉。秋天走同一條路，找找金褐色的葉子。',
  meadow:'草籽乘風，蟲影穿過花間。等天暖了，傍晚再去聽田埂的蛙聲。',
} satisfies Record<Habitat['id'],string>;

export function WildJournal({ records }: { records: Sighting[] }) {
  const [selected, select] = useState<Animal | undefined>(records[0]?.key);
  const term = sun.term;
  const missing=kinds.filter(k=>!records.some(r=>r.key===k));
  return <section className="wild-journal" aria-label="生態觀察手札">
    <p className="soft" role="status">看過 {records.length} 種，還有 {missing.length} 種</p>
    {!records.length && <>
      <h3>第一筆要記下誰呢？</h3>
      <p>白天沿著林緣走，留意枝間的長尾巴。走到溪邊，找找石頭上有沒有鳥影。</p>
      <p className="ask-field">手札會記下你頭一次遇到牠的時節和地點。讀木牌不算看見動物，要自己遇到才會記下來。</p>
    </>}
    {records.map(({ key, season, part, at }) => {
      const open = selected === key, note = notes[key], clue = riddleById.get(key);
      return <article key={key}>
        <button className="field-index" type="button" aria-expanded={open} onClick={() => select(open ? undefined : key)}>
          <span className="wild-picture"><Plate src={note.image} /></span>
          <span className="wild-entry"><b>{animalName(key)}</b>
            <small>初見・{seasons[season].name}{PART_NAME[part]}</small>
            <small>{location(at)}</small>
          </span>
          <span aria-hidden="true">{open ? '－' : '＋'}</span>
        </button>
        {open && <div>
          <p className="soft">{setting(key,at)}</p>
          {key==='farmland-frog' && <p>在百塘，傍晚放水灌田。聽見田埂邊忽然安靜下來，試試停步等一會兒，看看哪一邊先有動靜。</p>}
          {key==='milkfish' && <p>三燈灣的白背豚一靠近，留意銀梭魚往哪一邊閃。水紋散了，牠們還游在一起嗎？</p>}
          <h3>在臺灣，牠叫{animals[key]}</h3>
          <p>{note.fact}</p>
          {clue && <details><summary>辨認線索・{clue.trace}</summary>
            <p>{clue.first}{clue.more}</p><p>{clue.mark}</p>
          </details>}
          <p className="ask-field">{note.ask}</p>
          {note.reference && <a href={note.reference.source} rel="noopener noreferrer" target="_blank">{note.reference.publisher}（另開網頁）</a>}
        </div>}
      </article>;
    })}
    {!!missing.length && <details>
      <summary>還能去哪裡找？</summary>
      {missing.map(k=><p key={k}><b>{animalName(k)}</b>　{hints[k]}</p>)}
    </details>}
    <details>
      <summary>到十八種棲地找線索</summary>
      {Object.values(habitats).map(({id,name})=><p key={id}><b>{name}</b>　{fieldSigns[id]}</p>)}
    </details>
    {term && <><h3>王國四季・{seasons[term].name}</h3><p>{waters[term]}</p></>}
    <p className="soft">在臺灣觀察野生動物時，留在步道上，遠遠看，不追逐、不餵食。</p>
  </section>;
}
