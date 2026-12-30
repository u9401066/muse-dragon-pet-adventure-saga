import { hasScript, scriptOf } from './content.ts';
/** 劇情插圖：分包版要等圖包下載，先留好位置，文字不會跳動 */
import { SCENE } from './art-list.ts';
import { sceneInk } from './scene-ink.ts';
import { useEffect, useMemo, useState } from 'react';
import { urlNow, urlOf } from './bundle.ts';

type PictureProps = { src:string; crop?:readonly number[] | undefined; alt?:string | undefined };
export function Plate({src,crop,alt}:PictureProps) {
  // 換圖時連同前一張和刻字一起卸下，安心顯示或慢連線都不閃過前一頁。
  return <PageImage key={src} src={src} crop={crop} alt={alt} />;
}

function PageImage({src,crop,alt}: PictureProps) {
  const [url, setUrl] = useState(() => urlNow(src)), [gone, setGone] = useState(false);
  useEffect(() => {
    if (url) return;
    let live = true;
    // 圖沒送到就不放，故事照樣能讀
    urlOf(src).then((u) => { if (live) setUrl(u); }, () => { if (live) setGone(true); });
    return () => { live = false; };
  }, [src, url]);
  // 單檔版只剩 data URL，依原圖找回節點。安心版的替代遠景不在此表內。
  const plate = useMemo(() => {
    if (!src.startsWith('data:')) return inscription(src);
    const key = Object.keys(SCENE).find(k => SCENE[k] === src);
    return key ? inscription(key + '.webp') : undefined;
  }, [src]);
  if (gone) return null;
  if (!url) return <div className="plate wait" aria-hidden="true" />;
  if (crop) return <svg className="plate" role="img" aria-label={alt} viewBox={crop.slice(0,4).join(' ')} style={{display:'block'}}>
    <image href={url} width={crop[4]} height={crop[5]} onError={()=>setGone(true)} />
  </svg>;
  // 直接網址版也先排好插圖高度。小物、圖鑑和安心遠景仍依各自比例排版。
  const webScene = !src.startsWith('data:') && src.includes('/scenes/');
  const image = <img className="plate" decoding="async" loading={webScene ? 'lazy' : 'eager'} src={url}
    onError={() => setGone(true)} alt={plate?.alt ?? ''}
    style={{ aspectRatio: webScene || src.startsWith('pack:scene-') ? '3 / 2' : undefined, marginBottom: plate ? 0 : undefined }} />;
  // 只在指定圖面落字，跟圖一起縮放。安心模式換成遠景時不疊字。
  if (plate) {
    return <span style={{ display: 'block', position: 'relative', marginBottom: 14 }}>
      {image}
      <svg viewBox="0 0 1080 720" aria-hidden="true" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
        {plate.ink}
      </svg>
    </span>;
  }
  return image;
}

function inscription(src: string) {
  if (src.includes('m6-beside-the-gate--a13.')) {
    const strokes = 'M735 205 Q729 321 662 375 M725 270 Q744 337 785 355';
    return { alt: '雨水沖開墨，石碑上露出刻著的「人」字。', ink:
      <g strokeLinecap="round" fill="none">
        <path d={strokes} transform="translate(2 4)" stroke="#ffe6ba" strokeWidth="13" opacity=".5" />
        <path d={strokes} stroke="#251d19" strokeWidth="13" opacity=".88" />
      </g> };
  }
  if (src.includes('q4-master-lost-voice--d06.')) return {
    alt: '墨跡在草地上聚成一個金色的「問」字。',
    ink: <text x="527" y="440" textAnchor="middle" fill="#ffe5a0" fontSize="280" style={{ fontFamily: 'var(--brush)', textShadow: '0 0 18px #ffc55a' }}>問</text>,
  };
  if (src.includes('q4-missing-dictionary--d07.')) return {
    alt: '妮可摸著椅背補板上刻得很深的「妮可」兩字。',
    ink: <text transform="matrix(1 -.09 -.2 1.35 693 372)" textAnchor="middle" fontSize="44" fontWeight="bold"
      fill="#402016" style={{ fontFamily: 'var(--kai)', textShadow: '1px 2px 1px #ffda9a' }}>妮可</text>,
  };
  if (src.includes('q4-thirty-seven-names--d02.')) return {
    alt: '戴夫歪著頭看車篷，整面只寫著「戴夫」兩字。',
    ink: <text x="540" y="273" textAnchor="middle" fill="#36241c" opacity=".9" fontSize="226" fontWeight="bold"
      style={{ fontFamily: 'var(--sign)' }}>戴夫</text>,
  };
  if (src.includes('q5-upside-down-boat--e05.')) {
    // 只在排完句子、船靠近以後顯示。文字取自同篇 m01 的六張紙條。
    const lines = ['SAM! My half of the boat is finished.', 'First, please stop the ship for one hour.', 'Then Hella and I will come out to you.'];
    return { alt: '撐起的帆布上寫著「' + lines.join(' ') + '」', ink:
      <g fill="#352119" textAnchor="middle" fontSize="46" fontWeight="bold" style={{ fontFamily: 'var(--learner)' }}>
        {lines.map((line, i) => <text key={line} x="539" y={378 + 88 * i} textLength={line.length * 20} lengthAdjust="spacingAndGlyphs">{line}</text>)}
      </g> };
  }
  if (src.includes('q6-spare-board--t02.')) return {
    alt: '母雞伸頭啄了一下「大姊」的木牌。姊字的一撇刻得太長，末端翹起來，像雞尾巴。',
    // 刻痕是這篇故事的線索，與字型分開，讓長撇一直滑到木牌邊。
    ink: <g fill="none" stroke="#512c19" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" opacity=".94">
      <path d="M407 263L507 260 M457 225C458 281 446 309 402 332 M459 264Q473 311 510 330" />
      <path d="M553 225L536 290Q558 299 570 315 M531 251L570 249Q566 309 527 330" />
      <path d="M632 238L588 251L583 282L636 280Q634 317 627 317L617 313 M608 224L607 332" />
      <path fill="#512c19" stroke="none" d="M598 280Q591 307 557 329Q525 349 484 335C504 362 553 354 577 325Q603 305 607 281Z" />
    </g>,
  };
  return sceneInk(src, (id, at) => {
    const node = hasScript(id) ? scriptOf(id).nodes[at] : undefined;
    return node?.type === 'choice' ? node.prompt : node?.type === 'passage' ? node.text : undefined;
  });
}
