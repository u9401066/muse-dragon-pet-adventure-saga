/** 路砧：用材料加強裝備（docs/forge.md）。規則在 engine/gear.ts 與 save/actions.ts，這裡只負責選東西 */
import { useState } from 'react';
import type { Gear } from '../content/schema.ts';
import { perksOf, cursed, FORGE, forgeable, forgeMax, forgeNext, forgeWorth, forged, perkText } from '../engine/gear.ts';
import type { GameAction, Result } from '../save/actions.ts';
import type { SaveData } from '../save/types.ts';
import { itemById, sets } from './content.ts';
import { ItemIcon } from '../../assets/items/icons/ItemIcon.tsx';
import { AnvilWork, ItemFrame } from '../../assets/ui/kit.tsx';
import { urlNow } from './bundle.ts';
import { SHEETS } from './world/props.ts';
import { memory } from './knight.ts';

/** 外框看得出做到哪一步：平常方框、打磨削角、刻銘盾尖、鑲邊多一圈寬金邊 */
export const FINISH = ['plain', 'polished', 'engraved', 'edged'] as const;
/** 剛打完第幾次，鐵砧就演哪一種 */
export const WORK = ['polish', 'engrave', 'edge'] as const;
/** 這一件打到哪裡了，還能不能再打 */
export const standing = (g: Gear, times: number): string =>
  times === 0 ? '還沒有打磨過。' : times === 1 ? '打磨過一次，還可以刻銘。' : forgeNext(g, times) ? '刻過銘了。這件的料子厚，還可以鑲一道邊。' : times === 3 ? '邊也鑲好了。已經是最好的樣子了。' : '刻過銘了。已經是最好的樣子了。';

export function Forge({ save, act, onClose }: { save: SaveData; act: (a: GameAction) => Result; onClose: () => void }) {
  const [id, setId] = useState<string | null>(null);
  const [tray, setTray] = useState<string[]>([]);
  const [done, setDone] = useState<string | null>(null);
  const { tempered, lifted } = save.progress;
  const own = save.inventory.flatMap(({ item, count }) => { const i = itemById(item); return i && count > 0 ? [{ i, count }] : []; });
  const gear = own.flatMap(({ i }) => (forgeable(i) && !cursed(i, lifted) ? [i] : [])), stuff = own.filter(({ i }) => i.kind === 'material');
  const total = stuff.reduce((n, s) => n + s.count, 0), nameOf = (g: Gear) => (g.curse ? g.curse.trueName : g.name);
  const one = gear.find((g) => g.id === id), times = one ? tempered[one.id] ?? 0 : 0, need = one && forgeNext(one, times);
  // 穿上這件以後，全身加起來是多少；n 是這件打過幾次
  const whole = (n: number) => one ? perksOf({ ...save.equipment, [one.slot]: one.id }, (key) => forged(itemById(key), key === one.id ? { [key]: n } : tempered), lifted, sets, save.sylvie)[one.perk.kind] : 0;
  const before = whole(times), after = need ? whole(times + 1) : before, worth = one && need ? forgeWorth(one, times, before, after) : undefined, cap = worth?.kind === 'none', share = (n: number) => `${Math.round(n * 100)}%`;
  const lack = need && !done ? [total < need.materials && `材料還不夠，還差 ${need.materials - total} 份。`, save.player.coins < need.coins && `還差 ${need.coins - save.player.coins} 枚銅幣。`].filter((x) => x !== false) : [];
  // 鐵砧還沒下載好就直接顯示成品。沿用本件裝備的圖和分包處理。
  const anvil = done ? urlNow(SHEETS['detail-road-anvil']!.url) : undefined;
  const back = () => { setId(null); setTray([]); setDone(null); };

  if (one) return (
    <section className="sheet bag forge">
      <div className="top"><h2>{nameOf(one)}</h2><span className="coins">{save.player.coins} 銅幣</span></div>
      <div className="scroll">
        {done && <p className="hammer"><AnvilWork action={WORK[times - 1]!} anvil={anvil}><ItemIcon item={one} /></AnvilWork></p>}
        <article className="item"><ItemFrame state={FINISH[times]!} name={nameOf(one)}><ItemIcon item={one} /></ItemFrame><div><b>{perkText(forged(one, tempered))}</b>
          {done && <p className="soft">{done}</p>}<p className="soft">{standing(one, times)}</p></div></article>
        {need && !done && <>
          {cap && <p className="warn">搭配現在這身裝備，這項能力已達上限。換掉其他裝備後，強化才會有差別，可以先把材料留著。</p>}
          {one.perk.kind === 'time' && save.settings.time === 'off' && <p>開啟計時後才會多出作答時間。</p>}
          <p>{need.name}之後：<b>{perkText(forged(one, { [one.id]: times + 1 }))}</b></p>
          {!cap && <p className="soft">穿上這件，全身加起來會從 {share(before)} 變成 {share(after)}。</p>}
          {worth?.kind === 'little' && <p className="warn">快到上限了：這件寫著多 {worth.written}%，全身只會多{worth.gain > 0 ? ` ${worth.gain}%` : '不到 1%'}。可以先打別件，或把材料留著。</p>}
          <p className="soft">挑 {need.materials} 份材料放上鐵砧（{tray.length}／{need.materials}），另外要 {need.coins} 銅幣。用掉的材料拿不回來。</p>
          {stuff.map(({ i, count }) => { const used = tray.filter((x) => x === i.id).length; return (
            <article className="item" key={i.id}><ItemIcon item={i} alt="" /><div><b>{i.name}<small>還有 {count - used} 份</small></b><p className="soft">{i.text}</p></div>
              <div className="do"><button type="button" className="quiet" aria-label={`放上${i.name}`} disabled={used >= count || tray.length >= need.materials} onClick={() => setTray([...tray, i.id])}>放上{used > 0 && ` ×${used}`}</button>
                {used > 0 && <button type="button" className="quiet" aria-label={`拿回${i.name}`} onClick={() => { const n = tray.lastIndexOf(i.id); setTray(tray.filter((_, k) => k !== n)); }}>拿回</button>}</div></article>); })}
          {total < need.materials && <p className="soft">想起名字的對手會留下一份材料，每天第一次找牠練習，也會再給一份。</p>}
        </>}
      </div>
      {/* 為什麼還不能開始：放在按鈕上面，不用捲就看得到 */}
      {lack.length > 0 && <p className="note lack" role="status">{lack.map((t) => <span key={t}>{t}</span>)}</p>}
      <div className="row"><button type="button" data-back className="quiet" onClick={back}>看別件</button>
        {need && !done ? <button type="button" className="go" disabled={tray.length < need.materials || save.player.coins < need.coins}
          onClick={() => { if (act({ type: 'temper', item: one.id, with: tray }).refused) return; setTray([]); setDone(times === 0 ? memory.away ? '叮、叮、叮。你把它舉起來對著光看，亮得照出了你的臉。' : '叮、叮、叮。希爾薇把它舉起來對著光看，亮得照出了你的臉。' : times === 2 ? memory.away ? '你沿著邊緣，一小段一小段敲上銅邊。最後一段接回第一段，剛剛好。' : '希爾薇沿著邊緣，一小段一小段敲上銅邊。最後一段接回第一段，剛剛好。她自己也嚇了一跳。' : memory.away ? '你在不顯眼的地方刻下一個小小的記號。這樣就算弄丟了，它也認得回家的路。' : '希爾薇在不顯眼的地方刻下一個小小的記號。「這樣就算弄丟了，它也認得回家的路。」'); }}>開始{need.name}</button>
          : <button type="button" className="go" data-linger onClick={onClose}>收工</button>}</div>
    </section>
  );
  return (
    <section className="sheet bag forge">
      <div className="top"><h2>路砧</h2><span className="coins">{save.player.coins} 銅幣</span></div>
      <p>選一件裝備。每件可以打磨一次，再刻銘一次，料子厚的還能鑲邊。不會失敗，也不會弄壞。手上有 {total} 份材料。</p>
      <div className="scroll">
        {gear.length === 0 && <p className="soft">行囊裡還沒有可以打磨的裝備。</p>}
        {gear.map((g) => { const n = tempered[g.id] ?? 0, next = forgeNext(g, n)?.name, label = next ?? `已${FORGE[forgeMax(g) - 1]!.name}`; return (
          <article className="item" key={g.id}><ItemFrame state={FINISH[n]!} name={nameOf(g)}><ItemIcon item={g} /></ItemFrame><div><b>{nameOf(g)}{Object.values(save.equipment).includes(g.id) && <small>穿戴中</small>}</b><p>{perkText(forged(g, tempered))}</p></div>
            <div className="do"><button type="button" className="quiet" aria-label={`${nameOf(g)}，${label}`} disabled={!next} onClick={() => setId(g.id)}>{label}</button></div></article>); })}
      </div>
      <button type="button" data-back className="go" onClick={onClose}>離開</button>
    </section>
  );
}
