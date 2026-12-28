/** 結算：贏了念出整句真名、寫下得到什麼；輸了回營火邊。野外碰到的另有一頁短的 */
import { gentleText } from '../../../assets/gentle/display.ts';
import { BERRY } from '../../save/actions.ts';
import { rowsOf } from '../../engine/duel.ts';
import { airText } from '../flow.ts';
import { DragonXP, Grown, Loot } from '../Reward.tsx';
import type { Bout } from './useBout.ts';
import { companionOf } from './words.ts';

const Whole = ({ name }: { name: string }) => <p className="whole">{rowsOf(name).map((r) => <span key={r}>{r}</span>)}</p>;

/** 這一種第一次在野外喚回名字：牠留下來，地圖上也找得到（RealmMap.tsx） */
const STAY = '打開地圖，就找得到牠。';

/** 野外碰到的：只給氣息，不掉東西 */
export function RoadEnding({ bout: { props: { foe, growth, onEnd }, round: { duel, over, visitor }, turn: { got, missed } } }: { bout: Bout }) {
  const won = over === 'won', pet = growth.name;
  const bye = visitor === 'stay' ? `牠向你們點點頭。牠想在這裡住下來，以後可以來找牠練習。${STAY}`
    : visitor === 'other' ? '這是另一隻。牠向你們點點頭，要回自己的家了。' : `牠向你們點點頭。${pet}拍了拍翅膀，等你跟上來。`;
  return (
    <>
      <h2>{won ? '牠想起自己的名字了' : '牠退回霧裡了'}</h2>
      {won && <Whole name={foe.inscription} />}
      <p>{won ? bye : duel.team.solo ? `你拉著${pet}退開，喘了好幾口氣。下次再試一次。`
        : '希爾薇收劍，帶著龍回到你身邊。「先坐一下，東西都在。」'}</p>
      <p className="soft">練習 {duel.answered} 題，答對 {duel.correct} 題{got.xp > 0 && `　經驗 +${got.xp}`}{got.air && `　${airText(got.air)}`}</p>
      <button type="button" className="go" onClick={() => onEnd(won, 0, missed.current)}>{won ? '繼續走' : '坐一下'}</button>
    </>
  );
}

export function Ending({ bout: { props, round: { duel, over, known, visitor }, turn: { got, missed, named } } }: { bout: Bout }) {
  const { foe, team, growth, rite, regalia, part, mate, onEnd } = props, won = over === 'won', pet = growth.name;
  const title = !won ? (mate ? '今天先練到這裡' : '先回營火邊') : regalia ? '禮甲想起了自己的名字' : rite === 'heart' ? '這一層過關了' : rite ? '詛咒解開了'
    : known ? '練習完成' : part ? '只念回了一部分' : '牠想起自己的名字了';
  const stays = mate ? '牠就住在這裡' : rite === 'heart' ? '門還開著' : rite ? '那些字不會跑掉' : '牠的名字還在那裡';
  return (
    <>
      <div className="after"><h2>{title}</h2>
        {won && <Whole name={foe.inscription} />}
        <p>{won ? (known ? `${companionOf(foe)}高興地繞著你走了一圈。` : gentleText(part ?? foe.restored))
          : duel.team.solo ? `你拉著${pet}退開，喘了好幾口氣。${stays}，下次再來。你的東西一樣都沒有少。`
          : `希爾薇收劍，帶著龍回到你身邊。「先休息一下，${stays}。」你的東西一樣都沒有少。`}</p>
        {won && visitor === 'stay' && <p>牠想在這裡住下來。{STAY}</p>}
        {named && <p className="note">你想出了剩下的字，大聲喊出牠的真名，牠立刻停了下來。</p>}
        <p className="soft">作答 {duel.answered} 題，答對 {duel.correct} 題</p>
        <p className="got">經驗 +{got.xp}{got.air && `　${airText(got.air)}`}{got.coins > 0 && `　銅幣 +${got.coins}`}{got.level > 0 && `　${pet}升到 ${got.level} 級`}</p>
        {got.level > 0 && <Grown name={pet} stage={team.stage} level={got.level} />}
        <DragonXP size="result" xp={growth.xp} before={growth.xp - got.xp} />
        <Loot items={[...Array.from({ length: got.berries }, () => BERRY), ...got.items]} /></div>
      <button type="button" className="go" onClick={() => onEnd(won, 1 - duel.foeHp / foe.hp, missed.current)}>{won || mate ? '繼續' : '在火邊坐下'}</button>
    </>
  );
}
