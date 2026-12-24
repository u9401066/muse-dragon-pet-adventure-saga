/** 人物與失銘者的墨線小人（暫用；正式立繪由 docs/art-tasks.md 提供） */
import { INK } from './ink.ts';

const svg = (w: number, h: number, body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w * 4}" height="${h * 4}" viewBox="0 0 ${w} ${h}"><g stroke="${INK}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`;
const shade = (d: string, a = 0.18) => `<path d="${d}" fill="${INK}" opacity="${a}" stroke="none"/>`;
const eyes = (y: number, c = INK) => `<g stroke="none" fill="${c}"><ellipse cx="26" cy="${y}" rx="1.7" ry="2.4"/><ellipse cx="35" cy="${y}" rx="1.7" ry="2.4"/></g>`;

interface Look { hair: string; hairPath: string; skin?: string; coat: string; under: string; legs: string; extra?: string; back?: string }
const person = (o: Look) => svg(60, 92, `
  <ellipse cx="30" cy="87" rx="17" ry="4" fill="${INK}" opacity=".18" stroke="none"/>${o.back ?? ''}
  <path d="M23 66v18h6l1-14 1 14h6V66z" fill="${o.legs}"/>
  <path d="M19 40q11-7 22 0l4 28q-15 6-30 0z" fill="${o.coat}"/><path d="M26 38h9l-1 30h-7z" fill="${o.under}" stroke-width="1.2"/>
  <path d="M19 41q-7 9-6 20l5 1 4-14zM41 41q7 9 6 20l-5 1-4-14z" fill="${o.coat}"/>${shade('M35 38l6 2 4 28-9 3z')}
  <path d="M20 23q0 15 10.500 15T41 23q0-12-10.500-12T20 23z" fill="${o.skin ?? '#f1d2ae'}"/>${eyes(26)}
  <path d="M28.500 32.500q2 1.300 4 0" fill="none" stroke-width="1.200"/>
  <path d="${o.hairPath}" fill="${o.hair}"/>${o.extra ?? ''}`);

const short = 'M18 26q-3-18 13-18t12 18q-3-3-4-8-7 4-15 1-4 2-6 7z';
export const FIGURES: Record<string, string> = {
  player: person({ hair: '#2c241f', hairPath: short, coat: '#d59a3a', under: '#f4ead2', legs: '#43546b', back: '<path d="M14 42h9v24h-9q-4-12 0-24z" fill="#7a4a34"/>', extra: '<path d="M34 54l12-4 5 10-12 4z" fill="#f7efd9"/><path d="M36 56l4 8" stroke-width="1"/>' }),
  sylvie: person({ hair: '#eceaf0', hairPath: 'M18 24q-1-17 13-17t13 17l4 30q-6-2-8-12l-1-18q-8-1-11-6-3 6-7 7l-1 18q-3 9-8 11z', coat: '#c3c9d3', under: '#dfe3ea', legs: '#aab2c0',
    back: '<path d="M16 40q-12 22-10 42 14 5 24-2 12 7 25 1 0-22-11-41z" fill="#9c2b26"/>' + shade('M42 42q12 18 13 39-8 3-14 1z', 0.22),
    extra: '<path d="M21 62q9 5 19 0l3 9q-13 5-25 0z" fill="#2f4674"/><path d="M43 12l8-5 1 9zM44 14l9 5-7 4z" fill="#a83a2e" stroke-width="1.400"/><path d="M47 58l3 26 2-26z" fill="#eef1f5" stroke-width="1.300"/><path d="M43 58h13" stroke="#b78b32" stroke-width="3"/><path d="M27 46h8M31 42v8" stroke="#b78b32" stroke-width="1.600"/>' }),
  thomas: person({ hair: '#d9d5ca', hairPath: 'M19 27q-3-12 3-16-1 7 1 8 8-3 16 0 2-3 1-8 5 5 2 16l-2-6h-19z', skin: '#e5bf98', coat: '#7d6a4f', under: '#d9c9a0', legs: '#564635', extra: '<path d="M22 31q8 2 17 0-1 13-8.500 14Q23 44 22 31z" fill="#e6e2d6"/><path d="M12 62l2 14h10l2-14z" fill="#8c7a5c"/><path d="M13 65h12" stroke="#1d130a" stroke-width="3"/>' }),
  rose: person({ hair: '#7a4a2c', hairPath: 'M18 26q-3-18 13-18t12 18l1 12q-5-4-5-18-9 3-15-1-1 12-6 19z', coat: '#7f8f62', under: '#f0e3c0', legs: '#6a4a38', extra: '<path d="M18 62q12 5 25 0l3 14q-15 6-31 0z" fill="#a5674a"/>' }),
  boy: person({ hair: '#8a5a30', hairPath: short, coat: '#6f8794', under: '#eadbb5', legs: '#5a4736' }),
  dragon: svg(72, 64, `<ellipse cx="38" cy="60" rx="18" ry="3.500" fill="${INK}" opacity=".16" stroke="none"/>
    <path d="M42 30q16-24 27-20-3 6 0 10-6 1-7 8-6 0-9 7z" fill="#cfd8e6"/><path d="M44 30l22-18M48 32l14-5" stroke-width="1.200"/>
    <path d="M50 44q16 4 18-8-1 18-18 18z" fill="#e8ebf1"/><path d="M28 34q18-7 24 8 3 14-8 15H28q-8-9 0-23z" fill="#f1f3f7"/>${shade('M44 34q10 4 9 13-1 9-9 10 4-12 0-23z')}
    <path d="M30 33q10 5 18-1l4 12q-12 4-22 0z" fill="#a8332a"/>
    <path d="M10 24q2-15 17-14 14 1 13 15-1 12-13 12-9 0-12-5-6-2-5-8z" fill="#f6f7fa"/><path d="M24 11l3-10 5 11zM34 14l8-7-1 12z" fill="#d8bd76"/>
    <ellipse cx="22" cy="23" rx="3.200" ry="4" fill="#3b6fb0" stroke-width="1.400"/><circle cx="21" cy="21.500" r="1.200" fill="#fff" stroke="none"/><path d="M12 30q5 3 9 1" fill="none" stroke-width="1.300"/>
    <path d="M30 56v4M42 56v4" stroke-width="5"/>`),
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
const kite = (restored: boolean) => svg(120, 104, `
  <path d="M60 40L8 14l22 40z" fill="#f3e9cd"/><path d="M60 40l52-30-24 46z" fill="${restored ? '#f3e9cd' : '#fbf6e6'}" ${restored ? '' : 'stroke-dasharray="4 4"'}/>
  <path d="M60 34L40 62l20 30 20-30z" fill="#efe2bd"/><path d="M60 34v58" stroke-width="1.200"/>${shade('M60 34l20 28-20 30z', 0.16)}
  <g stroke-width="1.300" opacity=".75"><path d="M22 24l24 12M26 34l20 6M32 43l14 1M48 56h8M46 62h10M50 70h7"/></g>
  <path d="M52 36L42 22l16 8z" fill="#efe2bd"/><circle cx="50" cy="29" r="1.700" fill="${INK}"/><path d="M60 92q-8 6 0 10 8 2 12-3" fill="none" stroke="#a83a2e" stroke-width="2.400"/>`);
const lion = svg(120, 124, `<ellipse cx="60" cy="117" rx="42" ry="6" fill="${INK}" opacity=".18" stroke="none"/>
  <path d="M30 116V72q-4-20 18-26h30q18 10 16 40v30z" fill="#a9a08a"/>${shade('M74 46q20 6 20 40v30H78q6-40-4-70z')}
  <path d="M34 116v-26h14v26zM66 116v-26h14v26z" fill="#b9b099"/><path d="M22 34q0-28 34-28t36 28q2 32-36 32T22 34z" fill="#c4bba2"/>
  <g fill="#b0a68c"><circle cx="26" cy="22" r="8"/><circle cx="22" cy="40" r="8"/><circle cx="32" cy="56" r="8"/><circle cx="86" cy="22" r="8"/><circle cx="91" cy="40" r="8"/><circle cx="82" cy="56" r="8"/><circle cx="44" cy="10" r="7"/><circle cx="68" cy="10" r="7"/></g>
  <ellipse cx="56" cy="38" rx="24" ry="22" fill="#d2c9b0"/><path d="M40 28l12 5M72 28l-12 5" stroke-width="3"/><circle cx="47" cy="36" r="3" fill="#fdf8e8"/><circle cx="65" cy="36" r="3" fill="#fdf8e8"/><path d="M52 42h8l-4 5zM44 52q12 7 24 0" fill="none"/>`);
export const FOE_ART: Record<string, { blank: string; restored: string }> = {
  'stone-ox': { blank: ox(false), restored: ox(true) },
  'paper-kite': { blank: kite(false), restored: kite(true) },
  'gate-lion': { blank: lion, restored: lion },
};

export const dataUri = (s: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(s)}`;
export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((ok, fail) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => fail(new Error('圖片載入失敗')); i.src = src; });
}
