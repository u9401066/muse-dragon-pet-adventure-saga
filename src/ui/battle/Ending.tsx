/** 結算：贏了念出整句真名、寫下得到什麼；輸了回營火邊。路上的影子另有一頁短的 */
import { gentleText } from '../../../assets/gentle/display.ts';
import { BERRY } from '../../save/actions.ts';
import { rowsOf } from '../../engine/duel.ts';
import { airText } from '../flow.ts';
import { DragonXP, Grown, Loot } from '../Reward.tsx';
import type { Bout } from './useBout.ts';
import { companionOf } from './words.ts';

const Whole = ({ name }: { name: string }) => <p className="whole">{rowsOf(name).map((r) => <span key={r}>{r}</span>)}</p>;

/** 路上的影子：不掉東西，也不寫進圖鑑 */
export function RoadEnding({ bout: { props: { foe, growth, onEnd }, round: { duel, over }, turn: { got, missed } } }: { bout: Bout }) {
  const won = over === 'won', pet = growth.name;
  return (
    <>
      <h2>{won ? '影子想起了名字' : '影子退回霧裡'}</h2>
      {won && <Whole name={foe.inscription} />}
      <p>{won ? `路又亮了。${pet}拍了拍翅膀，等你跟上來。` : duel.team.solo ? `你拉著${pet}退開，喘了好幾口氣。下次再試一次。`
        : '希爾薇收劍，帶著龍回到你身邊。「先喘口氣。下次遇到牠，我們再一起念。」'}</p>
      <p className="soft">練習 {duel.answered} 題，答對 {duel.correct} 題{got.xp > 0 && `　經驗 +${got.xp}`}{got.air && `　${airText(got.air)}`}</p>
      <button type="button" className="go" onClick={() => onEnd(won, 0, missed.current)}>{won ? '繼續趕路' : '回城鎮休息'}</button>
    </>
  );
}

export function Ending({ bout: { props, round: { duel, over, known }, turn: { got, missed, named } } }: { bout: Bout }) {
  const { foe, team, growth, rite, regalia, part, onEnd } = props, won = over === 'won', pet = growth.name;
  const title = !won ? '先回營火邊' : regalia ? '禮甲想起了自己的名字' : rite === 'heart' ? '這一層過關了' : rite ? '詛咒解開了'
    : known ? '練習完成' : part ? '只念回了一部分' : '牠想起自己的名字了';
  const stays = rite === 'heart' ? '門還開著' : rite ? '那些字不會跑掉' : '牠的名字還在那裡';
  return (
    <>
      <div className="after"><h2>{title}</h2>
        {won && <Whole name={foe.inscription} />}
        <p>{won ? (known ? `${companionOf(foe)}高興地繞著你走了一圈。` : gentleText(part ?? foe.restored))
          : duel.team.solo ? `你拉著${pet}退開，喘了好幾口氣。${stays}，下次再來。你的東西一樣都沒有少。`
          : `希爾薇收劍，帶著龍回到你身邊。「先休息一下，${stays}。」你的東西一樣都沒有少。`}</p>
        {named && <p className="note">你想出了剩下的字，大聲喊出牠的真名，牠立刻停了下來。</p>}
        <p className="soft">作答 {duel.answered} 題，答對 {duel.correct} 題</p>
        <p className="got">經驗 +{got.xp}{got.air && `　${airText(got.air)}`}{got.coins > 0 && `　金幣 +${got.coins}`}{got.level > 0 && `　${pet}升到 ${got.level} 級`}</p>
        {got.level > 0 && <Grown name={pet} stage={team.stage} level={got.level} />}
        <DragonXP size="result" xp={growth.xp} before={growth.xp - got.xp} />
        <Loot items={[...Array.from({ length: got.berries }, () => BERRY), ...got.items]} /></div>
      <button type="button" className="go" onClick={() => onEnd(won, 1 - duel.foeHp / foe.hp, missed.current)}>{won ? '繼續' : '在火邊坐下'}</button>
    </>
  );
}
