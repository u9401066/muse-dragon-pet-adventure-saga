import { useEffect, useState } from 'react';
import { urlNow, urlOf } from '../../../src/ui/bundle.ts';
import loose from './loose.webp';
import mended from './mended.webp';
import rain0 from './rain0.webp';
import rain1 from './rain1.webp';
import blue0 from './blue0.webp';
import blue1 from './blue1.webp';
import blue2 from './blue2.webp';
import measure1 from './measure1.webp';
import measure2 from './measure2.webp';
import boots0 from './boots0.webp';
import boots2 from './boots2.webp';
import dust0 from './dust0.webp';
import dust1 from './dust1.webp';
import salt1 from './salt1.webp';
import salt2 from './salt2.webp';
import nets0 from './nets0.webp';
import nets2 from './nets2.webp';

// 已逐張檢視安心模式。只畫當時看得見的事，手札以聽過的段落為準。
export const pictures: Readonly<Partial<Record<string, readonly [string, string]>>> = {
  'everlight/rain/0': [rain0, '街道一邊是乾的，另一邊的石板上還積著水。'],
  'everlight/rain/1': [rain1, '屋簷下的靴子一雙挨著一雙，鞋尖都朝著街。'],
  'millstone/wheel/0': [loose, '水車上有一片裂開的木板，轉到水面時，喀的一聲，濺起一大朵水花。'],
  'millstone/wheel/1': [mended, '同一處換上了一片淺色的新木板，水面只剩一圈圈漣漪。'],
  'millstone/blue/0': [blue0, '三隻長尾藍鵲排成一列，飛過溪谷。'],
  'millstone/blue/1': [blue1, '兩隻長尾藍鵲停在矮枝上，其中一隻正餵短尾的小鳥。'],
  'millstone/blue/2': [blue2, '藍鵲歪著頭，長長的尾羽拖過樹枝。'],
  'millstone/measure/1': [measure1, '碗裡的麥子堆得尖尖的，直木條抵著碗口。'],
  'millstone/measure/2': [measure2, '麥子刮得跟碗口一樣平，一隻小手把木條遞給大人。'],
  'silent-granary/boots/0': [boots0, '石門外的兩隻靴子裡，各有一顆圓石頭。'],
  'silent-granary/boots/2': [boots2, '同一雙靴子還在門外，裡面空了。'],
  'silent-granary/dust/0': [dust0, '陽光從門縫照進來，一粒粒灰塵在光裡飄。'],
  'silent-granary/dust/1': [dust1, '門縫還在，光暗了下來，看不見剛才的灰塵了。'],
  'three-lamps-harbor/salt/1': [salt1, '岩石上的小水窪乾了，留下幾圈白邊。'],
  'three-lamps-harbor/salt/2': [salt2, '海水又漫過岩石，白邊不見了。'],
  'three-lamps-harbor/nets/0': [nets0, '一格格網眼中間有幾條斷線，露出一個大洞。'],
  'three-lamps-harbor/nets/2': [nets2, '削好的木片放在漁網旁，寬度剛好是一格。'],
};

export function Picture({ id }: { id: string; book?: boolean }) {
  const picture = pictures[id], src = picture?.[0], [shown, setShown] = useState<{ src: string; url: string | null }>();
  useEffect(() => {
    if (!src) return;
    let live = true;
    // 十七張合成一包；圖沒送到就不放，話照樣讀得到
    urlOf(src).then((url) => { if (live) setShown({ src, url }); }, () => { if (live) setShown({ src, url: null }); });
    return () => { live = false; };
  }, [src]);
  if (!picture || !src) return null;
  const url = shown?.src === src ? shown.url : urlNow(src);
  if (url === null) return null;
  return <div className="talk-picture">
    {url ? <img src={url} width={640} height={320} alt={picture[1]} decoding="async" /> : <div className="wait" style={{ aspectRatio: '2 / 1' }} aria-hidden="true" />}
    {url && id === 'millstone/wheel/0' && <span aria-hidden="true">喀！</span>}
  </div>;
}
