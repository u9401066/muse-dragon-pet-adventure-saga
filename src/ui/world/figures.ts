/** 人物與失銘者的墨線小人（暫用；正式立繪由 docs/art-tasks.md 提供） */
import { INK } from './ink.ts';

const svg = (w: number, h: number, body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w * 4}" height="${h * 4}" viewBox="0 0 ${w} ${h}"><g stroke="${INK}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`;
const shade = (d: string, a = 0.18) => `<path d="${d}" fill="${INK}" opacity="${a}" stroke="none"/>`;
/** 正面、朝右的側面、背面 */
type View = 'front' | 'side' | 'back';
const eyes = (y: number, dx = 0) => `<g stroke="none" fill="${INK}"><ellipse cx="${26 + dx}" cy="${y}" rx="1.7" ry="2.4"/><ellipse cx="${35 + dx * 0.7}" cy="${y}" rx="${dx ? 1.4 : 1.7}" ry="2.4"/></g>`;

interface Look { hair: string; hairPath: string; skin?: string; coat: string; under: string; legs: string; extra?: string; back?: string; /** 背面看到的背包或圍裙帶 */ rear?: string }
const person = (o: Look, view: View = 'front') => svg(60, 92, `
  <ellipse cx="30" cy="87" rx="17" ry="4" fill="${INK}" opacity=".18" stroke="none"/>${view === 'back' ? '' : o.back ?? ''}
  <path d="M23 66v18h6l1-14 1 14h6V66z" fill="${o.legs}"/>
  <path d="M19 40q11-7 22 0l4 28q-15 6-30 0z" fill="${o.coat}"/>${view === 'back' ? '<path d="M30 40v30" stroke-width="1.2" opacity=".6"/>' : `<path d="M${view === 'side' ? '33 38h7l1 30h-6z' : '26 38h9l-1 30h-7z'}" fill="${o.under}" stroke-width="1.2"/>`}
  <path d="M19 41q-7 9-6 20l5 1 4-14zM41 41q7 9 6 20l-5 1-4-14z" fill="${o.coat}"/>${shade('M35 38l6 2 4 28-9 3z')}
  <path d="M20 23q0 15 10.500 15T41 23q0-12-10.500-12T20 23z" fill="${o.skin ?? '#f1d2ae'}"/>${view === 'back' ? '' : `${eyes(26, view === 'side' ? 5 : 0)}
  <path d="M${view === 'side' ? '33.500' : '28.500'} 32.500q2 1.300 4 0" fill="none" stroke-width="1.200"/>`}
  ${view === 'back' ? `<path d="M19 22q0 14 11.500 14T42 22q0-13-11.500-13T19 22z" fill="${o.hair}"/>` : ''}<path d="${o.hairPath}" fill="${o.hair}"/>${view === 'back' ? `<path d="M24 14q-2 8 0 17M31 12v21M37 14q2 8 0 17" fill="none" stroke-width="1" opacity=".5"/>${o.rear ?? ''}` : o.extra ?? ''}`);

const short = 'M18 26q-3-18 13-18t12 18q-3-3-4-8-7 4-15 1-4 2-6 7z';
/** 會走動、需要側面與背面的人 */
const LOOKS: Record<string, Look> = {
  player: { hair: '#2c241f', hairPath: short, coat: '#d59a3a', under: '#f4ead2', legs: '#43546b', back: '<path d="M14 42h9v24h-9q-4-12 0-24z" fill="#7a4a34"/>', rear: '<path d="M20 43q10-4 21 0l2 21q-12 4-25 0z" fill="#7a4a34"/><path d="M20 48q10 5 22 0M31 51v5" fill="none" stroke-width="1.400"/><path d="M21 39q10-4 19 0v4q-10-3-19 0z" fill="#a7663f"/>', extra: '<path d="M34 54l12-4 5 10-12 4z" fill="#f7efd9"/><path d="M36 56l4 8" stroke-width="1"/>' },
  rose: { hair: '#7a4a2c', hairPath: 'M18 26q-3-18 13-18t12 18l1 12q-5-4-5-18-9 3-15-1-1 12-6 19z', coat: '#7f8f62', under: '#f0e3c0', legs: '#6a4a38', extra: '<path d="M18 62q12 5 25 0l3 14q-15 6-31 0z" fill="#a5674a"/>' },
  boy: { hair: '#8a5a30', hairPath: short, coat: '#6f8794', under: '#eadbb5', legs: '#5a4736' },
  glenn: { hair: '#b9b4aa', hairPath: 'M18 26q-3-18 13-18t12 18q-2-9-7-11-7 3-13 0-4 4-5 11z', skin: '#e8c7a2', coat: '#3f4a5e', under: '#d8d2c2', legs: '#2f3542', extra: '<path d="M15 42q15 8 30 0l2 5q-17 8-34 0z" fill="#8d95a5"/><path d="M36 60v8M36 68l3 2M36 65l3 1" stroke="#b78b32" stroke-width="2"/><path d="M24 24h5M32 24h5" stroke-width="1.200"/>' },
  mira: { hair: '#3b2a20', hairPath: 'M18 26q-3-18 13-18t12 18l4 12q-7 0-7-12-9 3-15-1 0 12-9 13z', coat: '#b8674a', under: '#f0e3c0', legs: '#6a4a38', extra: '<path d="M17 19q13-7 27 0" stroke="#e2b84f" stroke-width="3" fill="none"/>' },
};
export const FIGURES: Record<string, string> = {
  ...Object.fromEntries(Object.entries(LOOKS).flatMap(([id, l]) => [[id, person(l)], [`${id}-side`, person(l, 'side')], [`${id}-back`, person(l, 'back')]])),
  sylvie: person({ hair: '#eceaf0', hairPath: 'M18 24q-1-17 13-17t13 17l4 30q-6-2-8-12l-1-18q-8-1-11-6-3 6-7 7l-1 18q-3 9-8 11z', coat: '#c3c9d3', under: '#dfe3ea', legs: '#aab2c0',
    back: '<path d="M16 40q-12 22-10 42 14 5 24-2 12 7 25 1 0-22-11-41z" fill="#9c2b26"/>' + shade('M42 42q12 18 13 39-8 3-14 1z', 0.22),
    extra: '<path d="M21 62q9 5 19 0l3 9q-13 5-25 0z" fill="#2f4674"/><path d="M43 12l8-5 1 9zM44 14l9 5-7 4z" fill="#a83a2e" stroke-width="1.400"/><path d="M47 58l3 26 2-26z" fill="#eef1f5" stroke-width="1.300"/><path d="M43 58h13" stroke="#b78b32" stroke-width="3"/><path d="M27 46h8M31 42v8" stroke="#b78b32" stroke-width="1.600"/>' }),
  thomas: person({ hair: '#d9d5ca', hairPath: 'M18 28q-3-19 12.500-19T43 28q-1-3-4-5 0-6-3-7-5 2-11 0-3 1-3 7-3 2-4 5z', skin: '#e5bf98', coat: '#7d6a4f', under: '#d9c9a0', legs: '#564635', extra: '<path d="M22 31q8 2 17 0-1 13-8.500 14Q23 44 22 31z" fill="#e6e2d6"/><path d="M12 62l2 14h10l2-14z" fill="#8c7a5c"/><path d="M13 65h12" stroke="#1d130a" stroke-width="3"/>' }),
  dragon: svg(72, 64, `<ellipse cx="38" cy="60" rx="18" ry="3.500" fill="${INK}" opacity=".16" stroke="none"/>
    <path d="M42 30q16-24 27-20-3 6 0 10-6 1-7 8-6 0-9 7z" fill="#cfd8e6"/><path d="M44 30l22-18M48 32l14-5" stroke-width="1.200"/>
    <path d="M50 44q16 4 18-8-1 18-18 18z" fill="#e8ebf1"/><path d="M28 34q18-7 24 8 3 14-8 15H28q-8-9 0-23z" fill="#f1f3f7"/>${shade('M44 34q10 4 9 13-1 9-9 10 4-12 0-23z')}
    <path d="M30 33q10 5 18-1l4 12q-12 4-22 0z" fill="#a8332a"/>
    <path d="M10 24q2-15 17-14 14 1 13 15-1 12-13 12-9 0-12-5-6-2-5-8z" fill="#f6f7fa"/><path d="M24 11l3-10 5 11zM34 14l8-7-1 12z" fill="#d8bd76"/>
    <ellipse cx="22" cy="23" rx="3.200" ry="4" fill="#3b6fb0" stroke-width="1.400"/><circle cx="21" cy="21.500" r="1.200" fill="#fff" stroke="none"/><path d="M12 30q5 3 9 1" fill="none" stroke-width="1.300"/>
    <path d="M30 56v4M42 56v4" stroke-width="5"/>`),
  bart: person({ hair: '#d9d5ca', hairPath: 'M19 20q-2-12 11-12t12 12q-12-6-23 0z', skin: '#e0b48c', coat: '#a06a45', under: '#f4ead2', legs: '#5a4736', extra: '<path d="M22 32q8 5 17 0-2 7-8.500 7T22 32z" fill="#e6e2d6"/><path d="M20 46h22l3 24q-14 4-28 0z" fill="#f4ead2"/><path d="M50 50v18" stroke="#8a5f35" stroke-width="2.600"/><ellipse cx="50" cy="72" rx="4" ry="5" fill="#8a5f35"/>' }),
  finn: person({ hair: '#c98f45', hairPath: short, skin: '#d9a57c', coat: '#3f7180', under: '#f0e3c0', legs: '#4c3a2c', back: '<path d="M8 38h20v32H8z" fill="#a87c4a"/><path d="M8 48h20M14 38v32" stroke-width="1.200"/>', extra: '<path d="M17 18q13-10 27 0l-2-6q-11-9-23 0z" fill="#8f2d1b"/><path d="M22 40q8 5 17 0l2 5q-10 5-21 0z" fill="#e2b84f"/>' }),
  clerk: person({ hair: '#4a3628', hairPath: 'M18 26q-3-18 13-18t12 18l-2 4q-3-6-3-12-8 3-15-1-1 8-3 13z', coat: '#6d7a55', under: '#f4ead2', legs: '#564635', extra: '<path d="M20 48h22l2 22q-13 3-26 0z" fill="#d9bb83"/>' }),
  boat: svg(72, 64, '<path d="M10 40h52l-9 15H19z" fill="#a87c4a"/><path d="M36 40V6" stroke-width="3"/><path d="M39 8q18 12 0 28z" fill="#f3e8c8"/><path d="M33 12Q20 24 33 36z" fill="#e6d3a2"/><path d="M4 58q8-5 16 0t16 0 16 0 16 0" fill="none"/>'),
};

const ox = (restored: boolean) => svg(170, 124, `
  <ellipse cx="86" cy="116" rx="66" ry="7" fill="${INK}" opacity=".18" stroke="none"/>
  <path d="M104 78v36h15V76zM136 72v42h14V66z" fill="${restored ? '#a89b80' : '#f7eed6'}" ${restored ? '' : 'stroke-dasharray="4 5" opacity=".8"'}/>
  <path d="M44 80v34h16V82zM68 82v32h14V80z" fill="#a89b80"/>
  <path d="M34 42q26-22 58-15v58q-34 6-52-8-10-12-6-35z" fill="#b8ab8e"/><path d="M92 27q48-6 60 22 4 22-6 32-26 8-54 4z" fill="${restored ? '#b8ab8e' : '#f7eed6'}" ${restored ? '' : 'stroke-dasharray="5 5"'}/>
  ${shade('M40 70q20 12 52 9v6q-34 6-52-8z', 0.26)}${restored ? shade('M92 78q30 5 56-2l-2 6q-26 7-54 3zM128 34q22 8 22 32l-10 12q4-30-12-44z', 0.22) : ''}
  <path d="M8 44q0-20 20-20 20 0 20 22 0 24-18 26-20 0-22-28z" fill="#c2b598"/><path d="M12 28Q-2 22 2 6q8 12 18 16zM40 26q16-4 14-20-8 10-20 14z" fill="#ddd2b6"/>
  <path d="M12 58q8 8 24 4l-2 10q-12 6-20-4z" fill="#a89b80"/><circle cx="19" cy="64" r="1.600" fill="${INK}"/><circle cx="29" cy="65" r="1.600" fill="${INK}"/>
  ${restored ? '<path d="M15 44h8M31 45h8" stroke-width="2.600"/>' : '<circle cx="19" cy="44" r="4" fill="#fdf8e8"/><circle cx="35" cy="45" r="4" fill="#fdf8e8"/><circle cx="19" cy="44" r="1.300" fill="#3a2817"/><circle cx="35" cy="45" r="1.300" fill="#3a2817"/>'}
  <path d="M48 24q12 20 4 54" fill="none" stroke="#6b4a2a" stroke-width="6"/><path d="M60 46l12 2M62 54l9 1M60 62l14 1" stroke-width="1.500" opacity=".7"/><path d="M52 34l10 8-6 8 9 9" fill="none" stroke-width="1.300" opacity=".7"/>`);
const wyvern = (restored: boolean) => svg(150, 112, `<ellipse cx="74" cy="106" rx="34" ry="4" fill="${INK}" opacity=".16" stroke="none"/>
  <path d="M70 50Q50 8 10 6l8 14-10 6 14 8-6 10 20 2-2 10z" fill="#efe2bd"/><path d="M82 50Q104 8 142 10l-10 12 10 8-14 6 6 10-20 2 2 10z" fill="${restored ? '#efe2bd' : '#fbf6e6'}" ${restored ? '' : 'stroke-dasharray="4 4"'}/>
  <g stroke-width="1.200" opacity=".8"><path d="M24 16l34 28M26 32l30 14M128 18l-32 28M128 36l-28 12"/><path d="M36 20l12 5M34 26l14 6M112 22l-10 6" stroke="#8f2d1b"/></g>
  <path d="M64 46q12-8 24 0l4 26q8 14 28 14-22 14-40 0-16-14-16-40z" fill="#e2cf9c"/><path d="M118 82l14-6-4 14z" fill="#8f2d1b"/>
  <path d="M66 50q-14-4-20-16-8 2-16 10 4 8 16 10 6 8 18 8z" fill="#efe2bd"/><path d="M46 34l-2-10 8 7M54 38l2-9 6 9" fill="#c9a24a"/><circle cx="42" cy="43" r="3" fill="#8f2d1b" stroke-width="1.200"/><path d="M32 47l8 2" stroke-width="1.200"/>
  <path d="M72 58h10M71 64h12M74 70h10" stroke-width="1.200"/>`);
const gargoyle = (restored: boolean) => svg(140, 132, `<ellipse cx="70" cy="126" rx="44" ry="5" fill="${INK}" opacity=".18" stroke="none"/>
  <path d="M26 108h88l-6 18H32z" fill="#9a9384"/><path d="M34 108l8-8h56l8 8" fill="#b8b09c"/><path d="M58 126l5-9 6 4 4-13" stroke-width="1.400"/>
  <path d="M50 54Q22 20 6 34l8 8-8 10 14 4-4 14 16-4 4 14 18-16z" fill="#8e887a"/><path d="M90 54q28-34 44-20l-8 8 8 10-14 4 4 14-16-4-4 14-18-16z" fill="${restored ? '#8e887a' : '#f3ead2'}" ${restored ? '' : 'stroke-dasharray="5 4"'}/><path d="M48 56L14 42M50 62L20 56M92 56l34-14M90 62l30-6" stroke-width="1.200"/>
  <path d="M48 100q-8-34 8-48h28q16 14 8 48z" fill="#a8a190"/>${shade('M76 52h8q16 14 8 48H76z', 0.22)}<path d="M52 104l-10-20 14-8 8 28zM88 104l10-20-14-8-8 28z" fill="#a8a190"/><path d="M50 104l-6 4M56 104l-2 5M90 104l6 4M84 104l2 5" stroke-width="2.400"/>
  <path d="M52 36q0-16 18-16t18 16q0 22-18 24-18-2-18-24z" fill="#b2ab99"/><path d="M54 26Q44 20 46 6q12 4 14 16zM86 26q10-6 8-20-12 4-14 16z" fill="#8e887a"/><path d="M52 36l-10-6 6 14zM88 36l10-6-6 14z" fill="#b2ab99"/>
  ${restored ? '<path d="M58 37h8M74 37h8" stroke-width="2.600"/><path d="M63 49q7 4 14 0" fill="none"/>' : '<path d="M56 32l11 6M84 32l-11 6"/><circle cx="62" cy="39" r="3" fill="#fdf8e8" stroke-width="1.400"/><circle cx="78" cy="39" r="3" fill="#fdf8e8" stroke-width="1.400"/><path d="M60 50q10-5 20 0l-3 4-3-3-4 4-4-4-3 3z" fill="#4a3824" stroke-width="1.400"/>'}`);
const guard = (restored: boolean) => svg(120, 124, `<ellipse cx="60" cy="118" rx="34" ry="5" fill="${INK}" opacity=".18" stroke="none"/>
  <path d="M96 10v106" stroke="#7a5a35" stroke-width="5"/><path d="M96 2l7 16H89z" fill="#dfe3ea"/>
  <path d="M44 84l-4 32h14l5-26 6 26h14l-5-32z" fill="#dcc27a"/><path d="M42 100l-6 16M50 98v18M70 98l2 18" stroke-width="1.200"/>
  <path d="M36 48q24-8 48 0l6 42q-30 8-60 0z" fill="${restored ? '#4c5f80' : '#8d95a5'}" ${restored ? '' : 'stroke-dasharray="5 4"'}/><path d="M60 46v46M44 62h8M44 72h8" stroke-width="1.400"/>
  <path d="M36 50Q18 62 22 84l8 2 10-20zM84 50q16 4 14 20l-10 2-8-12z" fill="${restored ? '#4c5f80' : '#8d95a5'}"/><path d="M20 84l-5 8M25 86l-2 9M30 86l1 8" stroke="#b8923f"/>
  <path d="M40 26q0-18 20-18t20 18-20 20-20-20z" fill="#e6cf8a"/><path d="M34 18h52l-8-12H42z" fill="#5a4a38"/><path d="M46 38l-6 8M54 42l-3 7M68 42l4 7" stroke="#b8923f"/>
  ${restored ? '<path d="M48 28h7M65 28h7" stroke-width="2.600"/>' : '<circle cx="52" cy="28" r="3.500" fill="#fdf8e8"/><circle cx="68" cy="28" r="3.500" fill="#fdf8e8"/>'}
  <path d="M46 74h28v12H46z" fill="#f3e9cd"/><path d="M50 80h${restored ? 20 : 8}" stroke-width="2"/>`);
const measure = (restored: boolean) => svg(120, 100, `<ellipse cx="60" cy="94" rx="42" ry="5" fill="${INK}" opacity=".18" stroke="none"/>
  <path d="M16 26h88L92 90H28z" fill="#b8ab8e"/><path d="M8 14h104v14H8z" fill="#cfc4a8"/>${shade('M80 28h22L92 90H74z', 0.24)}
  <path d="M28 44h14M30 58h10M31 72h12" stroke-width="2"/><path d="M${restored ? '34 8q26-8 52 0' : '24 10q20-14 40-2t34-6'}" fill="none" stroke="#dcc27a" stroke-width="6"/>
  ${restored ? '<path d="M50 48h9M69 48h9" stroke-width="2.800"/>' : '<circle cx="54" cy="48" r="5" fill="#fdf8e8"/><circle cx="74" cy="48" r="5" fill="#fdf8e8"/><circle cx="55" cy="46" r="1.500" fill="#3a2817"/><circle cx="72" cy="50" r="1.500" fill="#3a2817"/><path d="M96 30l-8 14 8 8-7 12" stroke-width="1.600"/>'}<path d="M58 ${restored ? '60q6 4 12 0' : '64q6-5 12 0'}" fill="none"/>`);
const page = (restored: boolean) => svg(120, 104, restored
  ? `<ellipse cx="60" cy="96" rx="36" ry="5" fill="${INK}" opacity=".18" stroke="none"/><path d="M26 84V34l60-8v50z" fill="#efe2bd"/><path d="M26 84l60-8 6 6-60 9z" fill="#d9c69a"/><g stroke-width="1.300"><path d="M36 46l40-5M36 56l40-5M36 66l28-4"/></g>`
  : `<path d="M34 40l44-12 10 40-44 12z" fill="#efe2bd"/><path d="M14 18l28-6 4 26-26 6z" fill="#f3e9cd"/><path d="M80 8l28 10-10 28-26-12z" fill="#f3e9cd"/><path d="M16 70l24 4-6 24-22-8z" fill="#fbf6e6" stroke-dasharray="4 4"/><path d="M84 74l26-6 2 24-24 6z" fill="#fbf6e6" stroke-dasharray="4 4"/>
  <g stroke-width="1.300" opacity=".8"><path d="M44 46l30-8M46 54l30-8M50 70l18-5M20 24l18-4M22 32l14-3M84 18l16 6M80 28l14 5"/></g><circle cx="56" cy="58" r="3.500" fill="#fdf8e8"/><circle cx="70" cy="54" r="3.500" fill="#fdf8e8"/>`);
export const FOE_ART: Record<string, { blank: string; restored: string }> = {
  'stone-ox': { blank: ox(false), restored: ox(true) },
  'parchment-wyvern': { blank: wyvern(false), restored: wyvern(true) },
  'gate-gargoyle': { blank: gargoyle(false), restored: gargoyle(true) },
  'straw-guard': { blank: guard(false), restored: guard(true) },
  'grain-measure': { blank: measure(false), restored: measure(true) },
  'loose-page': { blank: page(false), restored: page(true) },
};

export const dataUri = (s: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(s)}`;
export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((ok, fail) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => fail(new Error('圖片載入失敗')); i.src = src; });
}
