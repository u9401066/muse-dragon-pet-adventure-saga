/** 製作美術集。兩個入口共用，只在翻到那一幅時才載圖。 */
import { urlOf, urlNow } from './bundle.ts';
import { useEffect, useState } from 'react';
import creek from '../../assets/studies/creek.webp';
import lake from '../../assets/studies/lake.webp';

const studies = [
  { src: creek, height: 1672, title: '溪橋前的腳步', kind: '林間行旅', alt: '穿黃斗篷的孩子和希爾薇、小龍站在通往木橋的車轍上。山羌站在蕨葉底下，兩隻臺灣藍鵲停在橋頭的樹上。',
    note: '孩子抬起頭，看著橋邊的藍鵲。你看見左邊那隻山羌了嗎？這幅畫把視線放低了一點，好讓人看清楚蕨葉底下的動靜。' },
  { src: lake, height: 1671, title: '鏡湖水下的門', kind: '古文明與遺跡構想', alt: '孩子和希爾薇、小龍站在鏡湖邊的燈旁，魚群穿過水下的石門，門楣上刻著一條有翅膀的龍。',
    note: '魚游過門楣，才看出那條龍有多大。我們想試試看，能不能讓人先看見對岸的倒影，再發現水底還有一條路。這座門還在構想中。' },
];

export function Studies() {
  const [page, setPage] = useState(-1);
  const [big, setBig] = useState(false);

  const turn = (i: number) => { setBig(false); setPage(i); };
  const art = studies[page];
  return <section className="grow studies" aria-label="製作美術集">
    <h3>製作美術集</h3>
    {!art ? <>
      <p className="soft">翻翻畫師的構想圖。畫裡有些景色，還沒出現在遊戲裡。</p>
      <button type="button" className="quiet" onClick={() => turn(0)}>翻開美術集</button>
    </> : <>
      <div className="row">
        <button type="button" className="quiet" onClick={() => turn(-1)}>收起畫冊</button>
        <button type="button" className="quiet" onClick={() => turn((page + 1) % studies.length)}>{page + 1 === studies.length ? '回第一幅' : '下一幅'}</button>
      </div>
      <div aria-live="polite">
        <p className="soft">{page + 1} / {studies.length}　{art.kind}・概念原畫</p>
        <h3>{art.title}</h3>
      </div>
      <Study key={art.src} art={art} big={big} toggle={() => setBig(!big)} />
      <p className="soft">{art.note}</p>
      <button type="button" className="quiet" onClick={() => turn(-1)}>闔上美術集</button>
    </>}
  </section>;
}

function Study({ art, big, toggle }: { art: typeof studies[number]; big: boolean; toggle: () => void }) {
  const [url, setUrl] = useState(() => urlNow(art.src));
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (url || failed) return;
    let live = true;
    void urlOf(art.src).then(u => { if (live) setUrl(u); }, () => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [art, url, failed]);
  if (failed) return <button type="button" className="quiet" onClick={() => { setUrl(undefined); setFailed(false); }}>圖片沒載入，再試一次</button>;
  if (!url) return <p role="status">正在取畫……</p>;
  return <>
    <div className="study-view" data-zoom={big} tabIndex={0} aria-label={art.title}>
      <img alt={art.alt} src={url} width={941} height={art.height} decoding="async" onError={() => setFailed(true)} style={{ width: big ? '200%' : '100%' }} />
    </div>
    <button type="button" className="quiet" aria-pressed={big} onClick={toggle}>{big ? '看整幅' : '放大看細節'}</button>
  </>;
}
