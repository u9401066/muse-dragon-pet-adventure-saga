/** 人物與失名者的墨線小人（暫用；正式立繪由 docs/art-tasks.md 提供） */
import { urlOf } from '../bundle.ts';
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
  // 通用鎮民：章節的 cast 可以直接使用這些代號，或以 look 借用外貌
  innkeeper: { hair: '#6b4630', hairPath: 'M18 26q-3-18 13-18t12 18l1 8q-5-4-5-14-9 3-15-1-1 9-6 15zM25 8q6-8 12 0-6 5-12 0z', coat: '#8c5a4a', under: '#f0e3c0', legs: '#5a4238', extra: '<path d="M18 50q12 5 25 0l3 24q-15 6-31 0z" fill="#efe2bd"/>' },
  shipwright: { hair: '#8d8478', hairPath: short, skin: '#d2a27a', coat: '#5b6a5a', under: '#d9c9a0', legs: '#4c3a2c', extra: '<path d="M22 32q8 5 17 0-1 10-8.500 11Q23 42 22 32z" fill="#a89f92"/><path d="M50 48v20" stroke="#8a5f35" stroke-width="3"/><path d="M45 44h11v7H45z" fill="#8d95a5"/>' },
  sailor: { hair: '#2c241f', hairPath: short, skin: '#c98f68', coat: '#3a6472', under: '#efe2bd', legs: '#43546b', extra: '<path d="M17 19q13-9 27 0l-1-6q-12-8-25 0z" fill="#d9a441"/><path d="M22 40q8 5 17 0l1 4q-9 5-19 0z" fill="#8f2d1b"/>' },
  shepherd: { hair: '#c9c3b6', hairPath: short, skin: '#dcae86', coat: '#a89572', under: '#e6d9b6', legs: '#6a5a45', extra: '<path d="M14 19q17-10 34 0l-5 1q-12-6-24 0z" fill="#6f5a3e"/><path d="M18 14q13-10 26 0l-1 5q-12-5-24 0z" fill="#7f6848"/><path d="M51 30v52M51 30q0-8-7-7" stroke="#7a5230" stroke-width="2.600" fill="none"/>' },
  elder: { hair: '#e2ded3', hairPath: 'M18 28q-3-20 13-20t12 20l2 6q-6-1-7-11-8 2-14-1-1 8-7 12z', skin: '#e5c3a0', coat: '#6b5570', under: '#e8dcc0', legs: '#4c4052', extra: '<path d="M15 42q15 9 30 0l4 14q-19 9-38 0z" fill="#9a8a9e"/>' },
  man: { hair: '#4a3628', hairPath: short, coat: '#70604a', under: '#e6d9b6', legs: '#4a4038' },
  woman: { hair: '#a5703e', hairPath: 'M18 26q-3-18 13-18t12 18l1 12q-5-4-5-18-9 3-15-1-1 12-6 19z', coat: '#5f7a86', under: '#f0e3c0', legs: '#4a4652' },
  girl: { hair: '#5a3a28', hairPath: 'M18 26q-3-18 13-18t12 18l5 10q-7 1-8-10-9 3-15-1 0 11-10 11z', coat: '#a88a4a', under: '#f4ead2', legs: '#6a4a38' },
  messenger: { hair: '#3a2a22', hairPath: short, coat: '#7a3a30', under: '#e8dcc0', legs: '#3e3a38', extra: '<path d="M19 42l24 24" stroke="#4a2f1a" stroke-width="3"/><path d="M38 60h12v11H38z" fill="#a87c4a"/>' },
  hunter: { hair: '#8d8478', hairPath: short, skin: '#c99a74', coat: '#6b7a48', under: '#d9c9a0', legs: '#4f4a35', extra: '<path d="M14 21q3-17 17-17t17 17q-4-7-17-7t-17 7z" fill="#59683b"/><path d="M15 42q15 8 30 0l5 34q-6 4-9 3l-3-26q-7 3-14 0l-4 26q-6 0-9-4z" fill="#7d8c55"/><path d="M23 33q7 4 15 0 0 8-7.500 9Q23 41 23 33z" fill="#a89f92"/>' },
  // 雷痕崖；葛妲用通用的 shepherd
  copyist: { hair: '#5b4632', hairPath: short, coat: '#4a5a78', under: '#e8dcc0', legs: '#3c4252', extra: '<path d="M15 42q15 7 30 0l2 5q-17 7-34 0z" fill="#7f8ca6"/><path d="M36 52l10-3 4 12-10 3z" fill="#efe2bd" stroke-width="1.400"/><path d="M39 55l7-2M40 59l7-2" stroke-width="1"/>' },
  ruben: { hair: '#a49a8a', hairPath: short, skin: '#d9ae84', coat: '#7d6a4f', under: '#e6d9b6', legs: '#564635', extra: '<path d="M21 31q9 3 19 0 0 13-9.500 14Q21 44 21 31z" fill="#b5ab9b"/><path d="M12 64l3 9 9-1 2-8z" fill="#a9a08d"/>' },
  ike: { hair: '#7a5a3a', hairPath: short, skin: '#d9ae84', coat: '#6d7a55', under: '#e6d9b6', legs: '#564635', extra: '<path d="M22 32q8 4 17 0-1 7-8.500 7Q23 39 22 32z" fill="#8a6a48"/><path d="M12 64l3 9 9-1 2-8z" fill="#a9a08d"/>' },
  nisha: { hair: '#2f241d', hairPath: 'M18 26q-3-18 13-18t12 18l4 14q-6-1-8-19-9 4-15 0-1 14-9 18z', skin: '#dcae86', coat: '#a5574a', under: '#f4ead2', legs: '#5a4238', extra: '<circle cx="46" cy="66" r="6" fill="#b23a2e"/><path d="M41 64q5 3 10 0M42 69q5-1 8-6M46 72q6 6 0 12" fill="none" stroke="#7a241c" stroke-width="1.200"/>' },
  'cairn-man': { hair: '#5a5148', hairPath: 'M18 28q-3-20 13-20t12 20l1 5q-5-1-6-10-8 2-14-1-1 7-6 10z', coat: '#8a8577', under: '#cfc4aa', legs: '#4f4a42', extra: '<path d="M22 32q8 4 17 0-1 9-8.500 10Q23 41 22 32z" fill="#6f665b"/><path d="M19 42l23 22" stroke="#4a2f1a" stroke-width="3"/><path d="M22 66q8-5 17 0l-2 7H24z" fill="#b1a78f"/>' },
  // 封印書庫；其他人用通用小人
  apprentice: { hair: '#1f1b1d', hairPath: 'M18 26q-3-18 13-18t12 18l3 16q-6-2-7-22-9 3-15-1 0 16-9 21z', coat: '#2f5a44', under: '#f0e3c0', legs: '#3e3a38', extra: '<path d="M41 23L54 6q3 6-2 11l-9 8z" fill="#f3f0e6" stroke-width="1.400"/><circle cx="31" cy="29" r="1.700" fill="#2f4674" stroke="none"/><path d="M35 53l11-3 4 14-7 1-1-4-4 1z" fill="#efe2bd" stroke-width="1.400"/><path d="M39 55l6-2M40 59l6-2" stroke-width="1"/>' },
  cyrus: { hair: '#f1efe8', hairPath: 'M18 24q-2-16 13-16t13 16l3 20q-5-1-6-16-1-5-3-9-8 3-14 0-3 5-3 10-1 13-6 15z', skin: '#e8c7a2', coat: '#2f3144', under: '#e6e2d6', legs: '#26283a', extra: '<path d="M17 44q14 8 28 0l1 5q-15 8-30 0z" fill="#b9bfca"/><path d="M27 52l-2 34M36 52l2 34" stroke="#b9bfca" stroke-width="1.800"/><path d="M45 62l9-17q3 7-2 12l-5 7z" fill="#f3f0e6" stroke-width="1.400"/>' },
  mira: { hair: '#3b2a20', hairPath: 'M18 26q-3-18 13-18t12 18l4 12q-7 0-7-12-9 3-15-1 0 12-9 13z', coat: '#b8674a', under: '#f0e3c0', legs: '#6a4a38', extra: '<path d="M17 19q13-7 27 0" stroke="#e2b84f" stroke-width="3" fill="none"/>' },
  // 岔路旅店：哈洛的紅背心與鑰匙、老信使的白髮與信袋、釘馬蹄的羅文
  harold: { hair: '#6b4630', hairPath: short, coat: '#a8432f', under: '#f0e3c0', legs: '#4c3a2c', extra: '<path d="M23 31q7.500-4 15 0-3 3.500-7.500 1.500Q26 34.500 23 31z" fill="#6b4630" stroke-width="1.200"/><circle cx="43" cy="66" r="5.500" fill="none" stroke="#b78b32" stroke-width="2"/><path d="M40 71l-2 8M44 72v8M47 70l3 7" stroke="#b78b32" stroke-width="2.200"/>' },
  'old-courier': { hair: '#eceae2', hairPath: short, skin: '#d9ae84', coat: '#8a7a66', under: '#e8dcc0', legs: '#4f463c', extra: '<path d="M15 42q15 8 30 0l3 13q-18 8-36 0z" fill="#7b8a95"/><path d="M19 44l22 20" stroke="#5a3a20" stroke-width="2.600"/><path d="M36 60h14v12H36z" fill="#a0713f"/><path d="M36 64h14" stroke-width="1.200"/>' },
  smith: { hair: '#7c3f22', hairPath: short, skin: '#d9a57c', coat: '#8c8d86', under: '#e6d9b6', legs: '#43382e', extra: '<path d="M22 44h18l3 28q-12 4-24 0z" fill="#6a452c"/><path d="M50 56v18" stroke="#8a5f35" stroke-width="2.600"/><path d="M44 52h12v6H44z" fill="#838b99"/>' },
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
/** 失名的部分只剩虛線與空白的羊皮紙 */
const faded = (restored: boolean, color: string) => (restored ? `fill="${color}"` : 'fill="#f7eed6" stroke-dasharray="5 4"');
const glow = (...at: [number, number][]) => at.map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="2.600" ry="2.200" fill="#fdf3c8" stroke="none"/>`).join('');
/** 沿橢圓弧排列的鐵鏈，角度為度 */
const chain = (cx: number, cy: number, rx: number, ry: number, from: number, to: number, n: number) => Array.from({ length: n }, (_, i) => {
  const a = ((from + ((to - from) * i) / (n - 1)) * Math.PI) / 180, x = cx + rx * Math.cos(a), y = cy + ry * Math.sin(a);
  const turn = (Math.atan2(ry * Math.cos(a), -rx * Math.sin(a)) * 180) / Math.PI;
  return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="5" ry="${i % 2 ? 1.2 : 3}" transform="rotate(${turn.toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})" fill="${i % 2 ? '#8d95a5' : 'none'}" stroke-width="1.800"/>`;
}).join('');
/** 復名後兩半合而為一：蓋掉中間的接縫 */
const seam = (restored: boolean, d: string, color: string) => (restored ? `<path d="${d}" stroke="${color}" stroke-width="3.500" fill="none"/>` : '');
/** 以某一點為準縮放，調整身材比例 */
const fit = (x: number, y: number, sx: number, sy: number, body: string) => `<g transform="translate(${x} ${y}) scale(${sx} ${sy}) translate(${-x} ${-y})">${body}</g>`;
const ground = (cx: number, cy: number, rx: number) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="5" fill="${INK}" opacity=".18" stroke="none"/>`;

/** 稻草騎士：鐵桶盔、褪色罩袍、長矛，胸前掛木牌 */
const guard = (restored: boolean) => svg(116, 164, `${ground(62, 158, 38)}
  ${fit(66, 96, 1, 1.55, `<path d="M50 96l-5 34h15l5-28 6 28h15l-4-34z" fill="#d6bb74"/><path d="M51 104l-2 24M57 104l-3 26M76 104l3 26M82 106l1 22" stroke-width="1.100"/><path d="M48 112l13 2M74 114l12-2" stroke="#7a5a35" stroke-width="3"/><path d="M45 130l-5 4M52 131l-1 5M80 131l2 5M86 130l5 4" stroke="#b8923f"/>`)}
  ${fit(66, 50, 1, 1.2, `<path d="M66 50L44 55q-2 26-9 52l8-4 5 7 8-6 10 6z" fill="${restored ? '#4a5d80' : '#7d8799'}"/><path d="M66 50l24 5q2 26 9 52l-8-3-6 6-9-6-10 6z" ${faded(restored, '#4a5d80')}/>
  <path d="M52 66q-2 20-7 34M59 84l-3 20M78 84l3 18M84 66q2 18 6 32" stroke-width="1.100" opacity=".7" fill="none"/>${seam(restored, 'M66 54v42', '#4a5d80')}${shade('M82 56l8-1q2 26 9 52l-8-3z')}`)}
  <path d="M41 88q24 7 51 0v7q-25 7-52 0z" fill="#7a5a35"/><path d="M60 91h9v7h-9z" fill="#c9a24a" stroke-width="1.400"/>
  <path d="M47 53q-13 2-18 14l-3 14 9 4 12-15z" fill="${restored ? '#4a5d80' : '#7d8799'}"/><path d="M86 53q14 3 17 17l3 18-9 2-12-18z" ${faded(restored, '#4a5d80')}/><path d="M97 90l-3 9M101 91v10M105 89l4 8" stroke="#b8923f"/>
  <path d="M42 52q8-6 15-3l-3 12q-10 1-15 3zM89 52q-8-6-14-3l3 12q10 1 14 3z" fill="#9aa1ad"/>
  <path d="M55 46l-6 9M60 48l-3 9M66 48v9M72 48l3 9M77 46l6 9" stroke="#b8923f"/>
  ${fit(66, 50, 0.78, 0.8, `<path d="M48 16q18-8 36 0l1 25-8 7q-11 4-22 0l-8-7z" fill="#a9b0bb"/>${shade('M72 11l12 5 1 25-8 7-5 1z', 0.2)}
  <path d="M61 11l1 11M62 34l1 13" stroke-width="1.400"/><path d="M47 28h38" stroke="#b78b32" stroke-width="4.500"/><path d="M50 28h33" stroke-width="3.400"/>${restored ? '' : glow([55, 28], [71, 28])}<path d="M52 36h.1M56 38h.1M52 41h.1M68 37h.1M73 36h.1M71 41h.1" stroke-width="2.200"/>`)}
  <path d="M24 12v146" stroke="#6b4a2a" stroke-width="4.500"/><path d="M24 1q7 9 0 19-7-10 0-19z" fill="#dfe3ea"/><path d="M25 24l19 4-7 5 6 6-18 1z" fill="#8f2d1b"/><path d="M18 78h12v11H18z" fill="#9aa1ad"/><path d="M19 82h10M19 86h10" stroke-width="1.100"/>
  <path d="M57 54l-2 8M75 54l2 8" stroke-width="1.300"/><path d="M52 61h28v15H52z" fill="#b98f5a"/><path d="M56 66h${restored ? 20 : 6}M56 71h${restored ? 16 : 3}" stroke-width="1.600"/>`);
/** 量麥斗：鑿石為桶、鐵箍為骨，桶身刻著一張老面孔 */
const measure = (restored: boolean) => svg(132, 124, `${ground(66, 116, 48)}
  <path d="M28 98l-6 18h20l5-14zM86 102l5 14h20l-7-18z" fill="#92876f"/><path d="M56 104l-3 14h26l-4-14z" fill="#a3977c"/>
  <path d="M20 30l7 68q18 9 39 9V42Q34 42 20 30z" fill="#b8ab8e"/><path d="M112 30l-7 68q-18 9-39 9V42q32 0 46-12z" ${faded(restored, '#b8ab8e')}/>${seam(restored, 'M66 43v62', '#b8ab8e')}
  ${shade('M96 38l16-8-7 68-14 6z', restored ? 0.24 : 0.08)}<path d="M30 60l7 4M34 88l8 3M50 98l7-2M88 96l8-3M94 58l7-3" stroke-width="1.200" opacity=".7"/>
  <path d="M21 40q14 11 45 11t45-11l-1 9q-14 10-44 10T22 49zM26 88q14 9 40 9t40-9l-1 9q-14 9-39 9t-39-9z" fill="#6e7480"/><g fill="#d4d8df" stroke-width="1"><circle cx="34" cy="52" r="1.800"/><circle cx="56" cy="56" r="1.800"/><circle cx="78" cy="56" r="1.800"/><circle cx="99" cy="52" r="1.800"/><circle cx="37" cy="98" r="1.800"/><circle cx="66" cy="101" r="1.800"/><circle cx="95" cy="98" r="1.800"/></g>
  <ellipse cx="66" cy="28" rx="48" ry="14" fill="#cfc4a8"/><ellipse cx="66" cy="28" rx="40" ry="10" fill="${restored ? '#d9b865' : '#5a4630'}"/>
  ${restored ? '<path d="M34 27h.1M44 31h.1M54 26h.1M66 32h.1M76 25h.1M86 30h.1M96 27h.1M62 22h.1" stroke="#8a6a2a" stroke-width="3"/><path d="M20 22l92 8v5l-92-8z" fill="#b98f5a"/>'
    : '<path d="M30 31q10-22 30-17 10-8 20 5-6 12-18 18-20 2-32-6z" fill="#d9b865"/><path d="M42 24h.1M52 20h.1M50 30h.1M62 22h.1M68 28h.1" stroke="#8a6a2a" stroke-width="3"/>'}
  <path d="M42 64l14 4M90 64l-14 4" stroke-width="3"/><path d="M62 66l-3 12h14l-3-12" fill="#a3977c" stroke-width="1.500"/>
  ${restored ? '<path d="M43 72q6 4 12 0M77 72q6 4 12 0M54 85h24" fill="none" stroke-width="2.200"/><path d="M50 82q-4 3-3 7M82 82q4 3 3 7" fill="none" stroke-width="1.200"/>'
    : `<path d="M42 69l14 3-2 6-9-1zM90 69l-14 3 2 6 9-1z" fill="#3a2817"/>${glow([50, 74], [82, 74])}<path d="M50 85l9-2 14 1 9 2-1 9-30-1z" fill="#3a2817"/><path d="M54 92l-3 14 6 8M58 96v4M50 102v.1M54 108v.1M60 114v.1M48 114v.1" stroke="#c99a3c" stroke-width="3.400" fill="none"/><path d="M108 46l-10 14 7 9-9 13" fill="none" stroke-width="1.800"/>`}`);
const leaf = (x: number, y: number, turn: number, gone = false) => `<g transform="translate(${x} ${y}) rotate(${turn})"><path d="M-16-20Q-2-25 14-20l2 34q-4 7-10 8-12-4-22 0z" ${gone ? 'fill="#fbf6e6" stroke-dasharray="4 4"' : 'fill="#efe2bd"'}/>${gone ? '' : `<path d="M16 14l-10 8 0-8z" fill="#d9c69a" stroke-width="1.200"/><path d="M-12-16h8v9h-8z" fill="#8f2d1b" stroke-width="1"/>`}<path d="M0-14h11M0-8h10${gone ? '' : 'M-12-1h23M-12 5h23M-12 11h14'}" stroke-width="1.200" opacity=".8"/></g>`;
/** 魔導書頁：書頁繞著斷鏈打轉；復名後合成一本上鎖的書 */
const page = (restored: boolean) => svg(140, 128, restored ? `${ground(70, 121, 44)}
  <path d="M34 20l58-8 12 8v88l-58 9-12-9z" fill="#d9c69a"/><path d="M96 16v94M100 18v92" stroke-width="1"/><path d="M34 20l58-8v92l-58 9z" fill="#6b3a2a"/><path d="M41 28l44-6v75l-44 7z" fill="none" stroke="#c9a24a" stroke-width="1.600"/>
  <path d="M34 20l10-1-10 13zM92 12l-10 1 10 11zM34 113l10-2-10-11zM92 104l-10 2 10-13z" fill="#c9a24a"/><path d="M63 42l13 19-13 23-13-19z" fill="#2f4674"/><path d="M63 48l3 11 6 2-6 3-3 12-3-11-6-2 6-4z" fill="#e7c676" stroke-width="1.200"/>
  <path d="M86 52l19-2v14l-19 2z" fill="#8d95a5"/><circle cx="94" cy="58" r="2" fill="${INK}"/>${chain(66, 84, 48, 24, 8, 172, 19)}`
  : `${ground(70, 121, 34)}<path d="M30 100Q8 58 44 28q38-22 72 14" fill="none" stroke-width="1.200" opacity=".35"/>${leaf(36, 86, -24)}${leaf(112, 80, 26, true)}${leaf(104, 30, 38, true)}${leaf(38, 32, -34)}
  ${chain(70, 64, 56, 27, 195, 330, 14)}${leaf(72, 60, 7)}${chain(70, 64, 56, 27, 20, 150, 15)}
  <path d="M121 80q5 7-1 12M16 80q-7 5-3 12 3 4 7 2" fill="none" stroke-width="2.600"/><path d="M64 112l8-3 5 7-9 2zM20 58l5-3 2 6zM86 10l6 2-4 5z" fill="#efe2bd" stroke-width="1.200"/>`);
/** 霧鐘：青銅裡結著海鹽，鐘舌不見了 */
const bell = (restored: boolean) => svg(124, 132, `${ground(62, 126, 30)}
  <path d="M38 22Q30 12 36 0M86 22q8-10 2-22" fill="none" stroke="#a88a55" stroke-width="4"/><path d="M38 22Q30 12 36 0M86 22q8-10 2-22" fill="none" stroke-width="1" stroke-dasharray="2 4"/>
  <path d="M20 20h84l-5 13H25z" fill="#8a6338"/><path d="M28 25h22M58 28h30" stroke-width="1.100"/><path d="M34 19h8v15h-8zM82 19h8v15h-8z" fill="#6e7480"/><path d="M53 42q-2-10 9-10t9 10" fill="none" stroke="#7b6a3a" stroke-width="5"/>
  <path d="M62 38q-22 0-25 24-2 24-19 36 18 9 44 9z" fill="${restored ? '#b08f4a' : '#8f8a62'}"/><path d="M62 38q22 0 25 24 2 24 19 36-18 9-44 9z" ${faded(restored, '#b08f4a')}/>${seam(restored, 'M62 41v63', '#b08f4a')}${restored ? shade('M74 41q12 5 13 21 2 24 19 36-9 5-22 7-6-30-10-64z', 0.24) : ''}
  <path d="M37 60q25 8 50 0M36 66q26 8 52 0M27 90q35 11 70 0" fill="none" stroke-width="1.300"/><path d="M48 76q5-6 9 0t9 0 9 0" fill="none" stroke="#e7d9a0" stroke-width="2"/>
  <path d="M31 81q8 1 6 9-2 8 4 13M42 50q-6 4-4 10" fill="none" stroke="#5f7a4a" stroke-width="3"/><g fill="#e4dcc4" stroke-width="1.100"><circle cx="35" cy="98" r="3.500"/><circle cx="42" cy="101" r="2.600"/><circle cx="46" cy="55" r="2.600"/></g><circle cx="35" cy="98" r="1" fill="${INK}"/>
  ${restored ? `<ellipse cx="62" cy="99" rx="42" ry="9" fill="#4a3824"/><path d="M62 98v10" stroke="#6e7480" stroke-width="4"/><circle cx="62" cy="112" r="6" fill="#8d95a5"/>`
    : `<ellipse cx="62" cy="99" rx="43" ry="10" fill="#33261a"/>${glow([50, 100], [68, 100])}<path d="M66 42l-6 12 8 7-7 12 5 8" fill="none" stroke-width="1.800"/><path d="M4 112q12-8 24-2t24 0 24 0 24 0 18-1M18 120q14-6 26 0t26-1 28-1" fill="none" stroke="#9fb0a2" stroke-width="3" opacity=".8"/>`}`);
/** 寶箱怪：箱蓋咬著一道黑暗，襯布垂在外面 */
const chest = (restored: boolean) => svg(140, 120, `<g transform="translate(0 4)">${ground(70, 109, 54)}
  <path d="M14 96l-6 12h16l5-10zM84 98l4 11h16l-4-13zM112 92l8 9h10l-6-14z" fill="#6e7480"/>
  <path d="M12 58h84v42H12z" fill="#9c6f3f"/><path d="M96 58l30-8v40l-30 10z" ${faded(restored, '#7e5730')}/><path d="M12 72h84M12 86h84" stroke-width="1.200"/><path d="M34 65h14M20 79h18M60 79h16M30 93h20M66 93h14" stroke-width=".9" opacity=".6"/>
  ${restored ? `<path d="M12 56q0-30 18-32h62l28-6q10 6 6 32l-30 8H12z" fill="#7e5730"/><path d="M12 56q0-32 20-32h60q-10 6-10 32z" fill="#a87a48"/><path d="M82 56q0-26 12-32 12 4 12 32z" fill="none" stroke="none"/><path d="M17 38h66M13 48h69" stroke-width="1.200"/><path d="M26 24q-8 8-7 33h11q-1-25 6-33zM68 24q-7 8-7 33h11q0-25 7-33z" fill="#6e7480"/><path d="M12 54h84v7H12zM96 54l30-8v7l-30 8z" fill="#8d95a5"/>`
    : `<path d="M12 58l9-22h72l33 14-30 8z" fill="#2a1f16"/>${glow([44, 48], [62, 48])}
  <path d="M18 34q-8-28 14-32h56q-10 10-4 32z" fill="#a87a48"/><path d="M88 2l24 2q16 10 10 38l-38-8q-6-22 4-32z" ${faded(false, '')}/><path d="M17 14h66M16 24h66" stroke-width="1.200"/><path d="M34 2q-8 8-5 33h11q-3-24 5-33zM70 2q-7 8-3 33h10q-3-24 5-33z" fill="#6e7480"/>
  <path d="M18 34h66l38 8-1 5-6-2-3 7-6-9-5 7-5-9-6 6-4-8-5 8-6-8-6 9-6-9-6 8-6-8-6 9-6-9-6 8-6-8z" fill="#d9c39a"/>
  <path d="M12 58l5-7 5 7 6-8 5 8 6-7 5 7 6-8 5 8 6-7 5 7 6-8 5 8 6-7 5 7z" fill="#d9c39a"/><path d="M48 57q8 4 16 0l2 26-5-4-5 7-5-6-5 4z" fill="#8f2d1b"/><path d="M53 60l1 16M60 60v14" stroke-width="1" opacity=".6"/>`}
  <path d="M22 60h10v40H22zM74 60h10v40H74z" fill="#6e7480"/><path d="M27 66h.1M27 80h.1M27 94h.1M79 66h.1M79 80h.1M79 94h.1" stroke="#d4d8df" stroke-width="2.800"/>
  ${restored ? '<path d="M46 58h18v18q-9 7-18 0z" fill="#c9a24a"/><path d="M55 64v6" stroke-width="3.400"/><path d="M64 70q12 2 10 12" fill="none" stroke="#a88a55"/><circle cx="74" cy="85" r="4" fill="none" stroke="#c9a24a" stroke-width="2.400"/><path d="M74 89v10h4M74 95h3" stroke="#c9a24a" stroke-width="2.400" fill="none"/>' : '<path d="M36 100l5-9h12v9z" fill="#c9a24a"/><path d="M41 91q-3-9 4-10" fill="none" stroke-width="2.600"/><path d="M120 60l-8 10 7 6-8 10" fill="none" stroke-width="1.400"/>'}</g>`);
const tuft = (x: number, y: number, r: number, c: string) => `<path d="M${x - r} ${y}q-${r * 0.3} -${r * 0.8} ${r * 0.5} -${r * 0.7}q${r * 0.3} -${r * 0.8} ${r} -${r * 0.2}q${r * 0.7} 0 ${r * 0.5} ${r * 0.8}q-${r * 0.1} ${r * 0.8} -${r} ${r * 0.5}q-${r * 0.9} ${r * 0.2} -${r} -${r * 0.4}z" fill="${c}" stroke-width="1.500"/>`;
/** 老樹人：樹洞是眼睛，根是腳 */
const treant = (restored: boolean) => svg(168, 194, `<g transform="translate(0 18)">${ground(84, 169, 60)}
  ${restored ? tuft(48, 30, 24, '#8b9a55') + tuft(120, 32, 24, '#7f8f4e') + tuft(84, 20, 26, '#97a660') : ''}
  <path d="M92 66q10-22 8-46l6-10 1 14 12-14-4 18 20-8-20 18q-6 12-7 34z" ${faded(restored, '#8a6a48')}/><path d="M74 64q-6-20-20-32L32 24l16-2-6-14 14 14 2-16 8 18q12 14 18 40z" fill="#8a6a48"/>
  <path d="M112 78q18-2 24-18l12-10-4 12 14-2-12 8 8 8-14-2q-8 20-30 24z" ${faded(restored, '#8a6a48')}/>
  <path d="M58 78q-20 2-26 24l-14 14 8 1-5 12 11-8 3 13 5-17q2-16 20-18z" fill="#8a6a48"/>
  <path d="M84 52q-22 2-28 18-4 28-3 52-2 22-20 36l-13 8 20 1 10-7-2 11 14-12 8 11 6-12 8 8z" fill="#96754f"/><path d="M84 52q26 2 32 20 2 28 0 48 2 22 18 36l14 9-20 2-10-7v11l-14-12-8 11-6-11-6 7z" ${faded(restored, '#96754f')}/>${seam(restored, 'M84 55v98', '#96754f')}
  <path d="M62 116q0 22-10 36M72 124q2 20-6 38M66 62q-4 10-4 22" stroke-width="1.300" fill="none" opacity=".8"/>${restored ? shade('M104 58q10 6 12 14 2 28 0 48 2 22 18 36l14 9-20 2q-26-28-24-109z', 0.22) + '<path d="M98 122q0 20 8 34M108 112q0 22 12 40" stroke-width="1.300" fill="none" opacity=".8"/>' : ''}
  <path d="M55 84q8-4 6 6t4 12-8 12l-4 2zM40 158q8-6 16-4l-8 10z" fill="#7f8f4e" stroke-width="1.200"/>
  <path d="M60 80q9-7 18-1M90 79q9-6 18 1" fill="none" stroke-width="3.400"/><path d="M82 82l-5 18 7 3 6-3-4-18" fill="#7d5f3f" stroke-width="1.500"/>
  ${restored ? '<path d="M63 89q7 5 13 0M93 89q7 5 13 0" fill="none" stroke-width="2.400"/><path d="M68 112q15 7 31-1" fill="none" stroke-width="2.200"/><path d="M69 116q-3 14 6 26 3-10 9-10t8 10q8-12 6-27-14 6-29 1z" fill="#7f8f4e" stroke-width="1.400"/><path d="M126 58q-8 0-10-6h20q-2 6-10 6z" fill="#a88a55" stroke-width="1.400"/><path d="M121 51q1-5 5-5t5 5z" fill="#6f8794" stroke-width="1.200"/>'
    : `<path d="M61 86q8-6 16 1-2 10-9 9-6-1-7-10zM92 87q8-7 16-1-1 9-7 10-7 1-9-9z" fill="#33261a"/>${glow([69, 90], [99, 90])}<path d="M75 108q9-6 18 0 4 13-6 22-15-6-12-22z" fill="#33261a"/><path d="M71 104q-5 12 3 24M97 104q4 12-3 24" fill="none" stroke-width="1.200"/><path d="M104 60l-6 10 8 8M110 104l-8 10 6 12" fill="none" stroke-width="1.300"/><path d="M36 60l5 3-3 5zM22 78l4 5-6 1z" fill="#c98f45" stroke-width="1.200"/>`}</g>`);
/** 船首塞壬像：木雕的歌者，從折斷的船首探出身子 */
const siren = (restored: boolean) => svg(168, 148, `${ground(100, 142, 44)}
  <path d="M78 96l66-26-3 9 13-1-8 11 14 3-12 8 10 9-14 4-46 24q-20 6-32-8z" ${faded(restored, '#8a6338')}/><path d="M92 104l52-20M94 116l54-20M92 128l50-20" fill="none" stroke-width="1.300" opacity=".7"/><path d="M108 85l10-4 10 40-10 5z" fill="#6e7480"/><path d="M115 90h.1M119 105h.1M121 117h.1" stroke="#d4d8df" stroke-width="2.800"/>
  <path d="M74 60Q104 26 148 24l-12 12 16 2-16 10 12 6-18 6 8 9q-24 10-54 4z" ${faded(restored, '#b7a98a')}/><path d="M84 62q24-20 50-26M88 66q22-10 46-14M92 70q18-6 34-6" fill="none" stroke-width="1.200" opacity=".7"/>
  <path d="M48 58q14-8 26-2 20 16 24 42 2 24-16 32-22 8-32-8-4-12 8-14 10 0 8 10-14-12-16-30-6-14-2-30z" fill="${restored ? '#4d7a80' : '#8a9a8e'}"/>
  <path d="M56 72q18 6 30-4M54 84q20 8 38-2M58 98q18 6 38 0" fill="none" stroke="#c9a24a" stroke-width="2"/>${shade('M74 56q20 16 24 42 2 24-16 32-6 2-12 2 22-24 4-76z', 0.2)}
  <path d="M50 60q-12 4-20 16L12 84l-4 5 7 1 20-4q12-4 20-12z" fill="#c9a77a"/><path d="M8 84l-5-3M7 88H2M10 91l-5 3" stroke-width="1.800"/>
  <path d="M34 18Q48 2 66 12q14 10 18 28 6 16 22 18-14 8-26 0 0 12 12 16-20 2-28-16l-6-26z" fill="${restored ? '#7a4a2c' : '#8a6a48'}"/><path d="M58 14q12 12 14 28 4 14 14 18M50 14q14 10 16 30" fill="none" stroke-width="1.200" opacity=".7"/>
  <path d="M34 22q14-4 24 4 2 20-4 28l-10 6q-6-4-8-12-6-12-2-26z" fill="#d9bb8a"/><path d="M46 56l12-8 4 12-14 6z" fill="#c9a77a"/><path d="M33 22q12-10 28 0" fill="none" stroke="#c9a24a" stroke-width="4"/><path d="M42 13l3 6 4-7 3 7 6-4" fill="none" stroke="#c9a24a" stroke-width="2"/>
  ${restored ? '<path d="M36 34q3 2 6 0M48 35q4 2 7 0M41 47q4 2 8-1" fill="none" stroke-width="1.800"/><path d="M43 34l-2 8 4 1" fill="none" stroke-width="1.200"/>' : `<path d="M36 34l6-3 1 5-5 2zM55 35l-7-3-1 5 6 2z" fill="#33261a" stroke-width="1"/><path d="M43 36l-2 6 4 1" fill="none" stroke-width="1.200"/><ellipse cx="43" cy="50" rx="3.500" ry="4.500" fill="#33261a" stroke-width="1.200"/><path d="M54 26l-3 8 4 6-3 8" fill="none" stroke-width="1.300"/><path d="M26 44q-10-4-18 2M28 52q-8 0-14 6M27 36q-9-8-19-6" fill="none" stroke="#7d93a0" stroke-width="2.200" opacity=".8"/>`}`);
/** 空盔甲：頭盔與護頸之間什麼也沒有 */
const armor = (restored: boolean) => { const up = restored ? 5 : -2; return svg(136, 184, `${ground(70, 177, 42)}
  ${fit(70, 56, 1, 1.24, `<path d="M44 56q-14 40-22 84l12-6 6 10 10-8 40 2 10 8 6-9 12 4q-8-46-22-86z" fill="#7d2a22"/><path d="M34 96l-6 36M104 96l8 34" stroke-width="1.200" opacity=".6"/>`)}
  ${fit(70, 100, 0.94, 1.48, `<path d="M52 100l-6 34-6 16h22l4-46z" fill="#9aa1ad"/><path d="M72 100l2 50h22l-6-16-4-36z" ${faded(restored, '#9aa1ad')}/><path d="M44 126q8-6 17 0M46 134l14 1M74 126q8-6 17 0M75 134l15 0" fill="none" stroke-width="1.600"/>`)}
  <path d="M42 88q28 10 54 0l6 20-14 3-6-6-6 8h-12l-6-8-6 6-14-3z" fill="#838b99"/><path d="M69 58l-26 2q-6 18 2 32 12 6 24 6z" fill="#b1b8c4"/><path d="M69 58l26 2q6 18-2 32-12 6-24 6z" ${faded(restored, '#b1b8c4')}/>${seam(restored, 'M69 61v34', '#b1b8c4')}${restored ? shade('M82 59l13 1q6 18-2 32l-10 4q6-18-1-37z', 0.22) : ''}
  <path d="M69 58v40M46 80q22 8 46 0" stroke-width="1.300" fill="none"/><path d="M42 88q28 10 54 0v6q-26 9-54 0z" fill="#7a5a35"/>
  <path d="M46 56q-16-2-20 14 8 6 18 4zM92 56q16-2 20 14-8 6-18 4z" fill="#a4abb8"/><path d="M29 74q-6 14 4 24l14 8 6-8-12-10 2-14z" fill="#9aa1ad"/><path d="M109 74q6 14-4 24l-14 8-6-8 12-10-2-14z" ${faded(restored, '#9aa1ad')}/>
  <path d="M50 58q19-14 38 0-19 8-38 0z" fill="#2a1f16"/><path d="M48 58q21 10 42 0l-3 7q-18 8-36 0z" fill="#a4abb8"/>
  <g transform="translate(0 ${up})">${fit(68, 54, 0.78, 0.8, `<path d="M46 44q-2-32 24-40 22 6 21 40-4 6-10 7H56q-8-1-10-7z" fill="#b1b8c4"/>${shade('M76 7q16 10 15 37-4 6-10 7h-5q8-22 0-44z', 0.22)}<path d="M70 4v18" stroke="#b78b32" stroke-width="3"/><path d="M36 34l14-14h38l4 4-4 20-22 6z" fill="#9aa1ad"/><path d="M42 31q22-5 46-3" stroke-width="4.500" fill="none"/>${restored ? '' : glow([52, 30], [70, 28])}<path d="M52 40h.1M58 39h.1M64 38h.1M56 44h.1M62 43h.1" stroke-width="2.200"/><circle cx="86" cy="24" r="3" fill="#b78b32" stroke-width="1.300"/>
  <path d="M70 5q10-8 24 2 8 10 6 24-6-12-14-16-6-6-16-10z" fill="${restored ? '#a83a2e' : '#cbb9a0'}"/>`)}</g>
  <path d="M66 112l4 62 5-62z" fill="#eef1f5"/><path d="M70 114v50" stroke-width="1"/><path d="M52 109h36v5H52z" fill="#b78b32"/><path d="M67 86h7v23h-7z" fill="#5a3a26"/><circle cx="70.500" cy="83" r="4.500" fill="#b78b32"/><path d="M58 92l16-2v7l-15 3zM84 98l-17 1v7l17-1z" fill="#8d95a5"/><path d="M62 92v7M67 91v7M73 99v7M78 98v7" stroke-width="1"/>`); };
/** 雷鳥：張開雙翼站在焦黑的斷樹上。左翼管光，右翼管雷聲；失名時右半邊只剩墨線 */
const thunderbird = (restored: boolean) => {
  const wing = '<path d="M78 66Q62 28 30 12 18 7 8 16l9 3L2 32l12 2L1 48l13 1L4 64l14-1-6 15 15-5-2 14 14-8 2 13 11-10 6 10 9-11 4 7 8-8z" FILL/>';
  const quills = '<path d="M72 62Q48 40 17 19M72 66Q42 50 14 34M71 70Q42 60 14 49M71 74Q44 70 18 63M71 78Q48 78 27 73M71 82Q56 84 39 79M71 85Q62 88 52 82" fill="none" stroke-width="1.200" opacity=".7"/><path d="M74 60q-14-20-34-32 4 12 12 18-10-3-16-1 8 9 19 13-9 0-14 4 12 8 31 10z" FILL stroke-width="1.500"/>';
  const bolt = '<path d="M20 10l13 14-7 2 17 14-8 3 19 15-6 2 15 12" fill="none" stroke="#e2b84f" stroke-width="5"/><path d="M20 10l13 14-7 2 17 14-8 3 19 15-6 2 15 12" fill="none" stroke="#fdf3c8" stroke-width="2.200"/><path d="M4 28l-3-7M1 52l-1 8M16 82l-6 5" stroke="#e2b84f" stroke-width="2.200"/>';
  const paint = (body: string, color: string, on: boolean) => body.replace('FILL', faded(on, color));
  return svg(192, 164, `<g transform="translate(8 0)">${ground(88, 158, 48)}
  <path d="M62 158q6-8 4-18l-5-8 11 3 6-9 7 8 12-6 1 9 11-1-7 9q0 8 6 13z" fill="#4a3a2c"/><path d="M74 140l-2 16M84 138l1 18M95 140l2 16" stroke-width="1.200" opacity=".7"/><path d="M61 132l-14-6M108 135l13-9 6 2" fill="none" stroke-width="5"/>
  <path d="M80 112l-14 28 9-3 3 9 9-8 1-24z" fill="#53647c"/><path d="M96 112l14 28-9-3-3 9-10-8v-24z" ${faded(restored, '#53647c')}/><path d="M80 118l-6 19M86 118l-2 22M96 118l6 19M90 118l2 22" stroke-width="1.200" opacity=".7"/>
  ${paint(wing, '#5d708b', true)}${paint(quills, '#8496ad', true)}${bolt}
  <g transform="translate(176 0) scale(-1 1)">${paint(wing, '#46566f', restored)}${paint(quills, '#6d7f98', restored)}</g>
  ${restored ? '<path d="M150 88q9-3 13-12M154 97q14-4 19-18M144 80q5-2 7-7" fill="none" stroke="#e2b84f" stroke-width="2.400"/>' : '<path d="M138 30l-7 9 9 6-6 9M152 54l-9 6 4 9M122 62l-5 8 7 6" fill="none" stroke-width="1.300"/><path d="M164 92l5 6-3 5M148 98l3 7M172 76l4 3" fill="none" stroke-width="1.200" opacity=".6"/>'}
  <path d="M88 54q-20 2-24 24-1 26 12 42 6 6 12 6z" fill="#7d8fa6"/><path d="M88 54q20 2 24 24 1 26-12 42-6 6-12 6z" ${faded(restored, '#7d8fa6')}/>${seam(restored, 'M88 58v64', '#7d8fa6')}
  <path d="M70 76q5 6 9 0 4 6 9 0M68 88q5 6 10 0 5 6 10 0M71 100q4 6 8 0 5 6 9 0M75 111q3 5 6 0 4 5 7 0" fill="none" stroke-width="1.400"/>${restored ? '<path d="M88 76q5 6 9 0 4 6 9 0M88 88q5 6 10 0 5 6 10 0M88 100q4 6 9 0 4 6 8 0M88 111q3 5 7 0 3 5 6 0" fill="none" stroke-width="1.400"/>' + shade('M100 58q10 6 12 20 1 26-12 42l-6 5q12-30 6-67z', 0.2) : ''}
  <path d="M76 122l-3 11-6 3M76 122l0 13M76 122l4 12" stroke="#c98f3a" stroke-width="3.400" fill="none"/><path d="M98 122l3 11 6 3M98 122v13M98 122l-4 12" stroke="${restored ? '#c98f3a' : INK}" stroke-width="${restored ? 3.4 : 1.3}" fill="none"/>
  <path d="M92 28l22-16-5 12 17-4-11 10 14 3-16 6 8 8-20-2z" ${faded(restored, '#46566f')}/><path d="M88 58q-20-2-20-20 1-17 20-19 20 2 20 19-1 18-20 20z" fill="#7d8fa6"/>${restored ? shade('M96 21q12 5 12 17-1 18-20 20 14-12 8-37z', 0.2) : '<path d="M90 19q18 3 18 19-1 18-18 20 7-10 5-19t-5-20z" fill="#f7eed6" stroke-dasharray="5 4"/>'}
  <path d="M78 20q-4-9 4-16 0 8 6 12 0-9 8-13-2 10 0 17-10-4-18 0z" fill="#53647c" stroke-width="1.500"/>
  ${restored ? '<path d="M70 32q-18-2-26 8-3 5 0 11 5-8 13-7 9 1 14-1 3-6-1-11z" fill="#d9a441"/><path d="M48 44q12-5 22-3" fill="none" stroke-width="1.300"/><path d="M57 36h.1" stroke-width="2.400"/><path d="M72 28q8-4 15 1" fill="none" stroke-width="3"/><circle cx="80" cy="35" r="4.200" fill="#f3cf5a" stroke-width="1.500"/><circle cx="79" cy="35" r="1.700" fill="#1d130a" stroke="none"/>'
    : '<path d="M70 30q-18-5-27 4-4 5-2 12 6-8 13-6l17 2z" fill="#d9a441"/><path d="M71 43q-9 1-16 9 7 5 17-2z" fill="#c98f3a"/><path d="M71 40l-17 2 1 9 16-6z" fill="#33261a" stroke-width="1.200"/><path d="M57 34h.1" stroke-width="2.400"/><path d="M73 26q8-1 13 5" fill="none" stroke-width="3"/><circle cx="80" cy="35" r="5" fill="#33261a" stroke-width="1.500"/>' + glow([79, 34])}
  <path d="M74 52q6 8 14 7M88 59q9 0 13-7" fill="none" stroke-width="1.300" opacity=".7"/></g>`);
};
/** 墨漬鬼影：從一格塗壞的字裡站起來；復名後是一枚工整的花飾字 */
const wraith = (restored: boolean) => svg(140, 148, restored ? `${ground(70, 142, 42)}
  <path d="M22 12q46-6 94 0l3 122q-12-5-24 0-24-5-48 0-14 2-28-1z" fill="#efe2bd"/><path d="M116 134l-16-2 14-14z" fill="#d9c69a"/><path d="M32 22h50v56H32z" fill="#2f4674"/><path d="M36 26h42v48H36z" fill="none" stroke="#c9a24a"/>
  <path d="M44 66q10 4 26-2M57 32q-3 16 0 33M57 34q-14 0-13 11 7 6 13 0M57 48q13-8 14 6-4 8-14 4" fill="none" stroke="#e7c676" stroke-width="4.500"/><path d="M44 66q10 4 26-2M57 32q-3 16 0 33M57 34q-14 0-13 11 7 6 13 0M57 48q13-8 14 6-4 8-14 4" fill="none" stroke="#1f1b22" stroke-width="2.400"/><path d="M42 32h.1M72 32h.1M72 70h.1M42 58h.1" stroke="#e7c676" stroke-width="3"/>
  <path d="M26 82q-4 14 4 20t-2 16 8 10 18-2" fill="none" stroke="#6f7f45" stroke-width="2.400"/><path d="M30 94q8-2 8 5-6 2-8-5zM28 112q-8-2-8 4 5 3 8-4z" fill="#8b9a55" stroke-width="1.200"/><circle cx="52" cy="126" r="3" fill="#8f2d1b" stroke-width="1.200"/>
  <path d="M90 28h18M90 38h16M90 48h18M90 58h14M90 68h18M46 88h60M46 98h56M46 108h60M62 118h38" stroke-width="1.600" opacity=".8"/>`
  : `<path d="M14 132l22-14 78 2 16 12-26 10H34z" fill="#efe2bd"/><path d="M104 122l22 1M98 130l24 1M30 131l14 0" stroke-width="1.300" opacity=".6"/><path d="M34 132q10-12 24-8 18-8 40 2 6 6-8 9-32 6-56-3z" fill="#1f1b22"/>
  <path d="M72 14Q50 12 48 38q-4 10-14 16Q18 62 6 54q6 10 2 18 8-4 8 6 8-8 14 0 4-10 14-10-2 20-8 34-4 14 6 24l5-9 5 12 5-14 6 12 6-9q-4-50 3-104z" fill="#2b2733"/>
  <path d="M72 14q22 0 22 26 4 10 16 12 14 4 24-6-4 12 2 18-10-2-8 8-10-6-14 2-6-10-14-6 4 20 10 34 2 14-6 24l-6-9-6 11-5-13-8 11-10-8q-4-50 3-104z" fill="#c9bfa8" fill-opacity=".55" stroke-dasharray="5 4"/>
  <path d="M72 24q-15 2-15 20 2 12 15 14 14-2 15-14 0-18-15-20z" fill="#100d14" stroke-width="1.400"/><ellipse cx="65" cy="42" rx="4" ry="3" fill="#fdf3c8" stroke="none"/><ellipse cx="79" cy="42" rx="4" ry="3" fill="#fdf3c8" stroke="none"/>
  <path d="M54 74l10-2M50 84h8M52 92l12-3M56 102l8 1M60 78v8" stroke="#cbbf9e" stroke-width="1.800" opacity=".75"/><path d="M84 76l8 3M86 88l10-1M84 98l6 3" stroke-width="1.400" opacity=".6"/>
  <g fill="#2b2733"><path d="M18 88q-4 7 0 9 4-2 0-9zM12 100q-2 5 0 6 3-1 0-6zM30 80q-3 6 0 8 3-2 0-8z"/><circle cx="24" cy="118" r="2.500"/><circle cx="112" cy="112" r="2"/></g>
  <path d="M94 4Q82 10 76 24l2 2Q92 20 98 8z" fill="#f3f0e6" stroke-width="1.500"/><path d="M96 6L76 27" stroke-width="1.200"/>`);
/** 書蠹：披著裂開的書皮，肚裡浮著光點，尾段只剩墨線；復名後像一條書籤帶子，趴在闔起來的書上 */
const worm = (restored: boolean) => svg(156, 140, restored ? `${ground(78, 134, 62)}
  <path d="M22 108l100-6 14 6v18l-14 5-100 2q-9-12 0-25z" fill="#6b3a2a"/><path d="M26 112l106-4v15l-106 5q-5-8 0-16z" fill="#efe2bd"/><path d="M30 117l100-4M30 122l100-4" stroke-width="1" opacity=".6"/><path d="M22 108l100-6 14 6-108 5z" fill="#8c4a36"/>
  <path d="M130 106q12 8 6 24l-7-5-6 6q4-14-3-22z" fill="#a8332a"/>
  <path d="M46 104q-22-4-18-24 5-19 27-17 14 2 20 13 10 14 28 8 14-5 22 5 8 12-4 18-12 5-28 4z" fill="#ead9b0"/>${shade('M46 104q-8-8 2-14 20 10 40 6 24-4 36 4-6 8-22 7z')}
  <path d="M58 70q-7 14 2 26M75 78q-6 12 0 24M92 86q-4 8 0 18M108 85q-3 9 1 17" fill="none" stroke-width="1.300" opacity=".6"/>
  <path d="M34 80q5 4 10 0" fill="none" stroke-width="2"/><path d="M30 90q5 4 10 1" fill="none" stroke-width="1.400"/><path d="M42 64q-2-11-10-13M52 63q2-10 10-12" fill="none" stroke-width="1.600"/><circle cx="31" cy="50" r="2.400" fill="#d9a441"/><circle cx="63" cy="50" r="2.400" fill="#d9a441"/>
  <circle cx="88" cy="94" r="3" fill="#ffe08a" stroke-width="1"/>`
  : `${ground(74, 134, 56)}
  <path d="M112 118q26 4 32-16 4-18-12-24-6-3-10 2 8 6 6 14-4 10-18 8z" fill="#f7efd8" fill-opacity=".5" stroke-dasharray="5 4"/><path d="M126 116l-3-13M138 104l-11-7M139 88l-12 3" stroke-width="1.200" stroke-dasharray="3 3"/>
  <path d="M46 62q-14 22 2 44 14 20 42 21 28 1 32-14 0-12-22-13-20 0-26-15-4-12 4-24z" fill="#ecd9a6"/>
  <path d="M52 78q-4 18 8 30 14 13 36 12" fill="none" stroke="#fbe7a4" stroke-width="11" opacity=".75"/>
  <g fill="#ffd95e" stroke-width="1"><circle cx="54" cy="84" r="3.200"/><circle cx="62" cy="96" r="2.600"/><circle cx="58" cy="106" r="3"/><circle cx="74" cy="108" r="3.400"/><circle cx="84" cy="118" r="2.600"/><circle cx="98" cy="112" r="3"/><circle cx="70" cy="118" r="2"/></g>
  <path d="M44 66q-18 6-19 22l16 5q0-14 12-20zM40 95q-14 4-13 15l17 6 6-14zM48 117q-8 8-2 16l19 1 2-13zM72 124l-2 10 22 1 2-9z" fill="#7a4230"/><path d="M30 86l9 3M32 108l10 4M50 129l12 1M74 131l14 1" stroke="#c9a24a" stroke-width="1.800"/><path d="M36 74l5 8-3 5M37 98l4 6" fill="none" stroke-width="1.200"/>
  <path d="M34 42q-2-24 24-27 27-2 32 20 3 21-17 28-34 6-39-21z" fill="#ead9b0"/>${shade('M78 20q14 6 12 21-4 18-20 22 14-18 8-43z')}
  <path d="M34 36q0-20 24-22 18-1 27 10l-11 5q-22-8-40 7z" fill="#7a4230"/><path d="M40 28q16-10 36-3" fill="none" stroke="#c9a24a" stroke-width="1.800"/><path d="M80 18l8-3 3 10-7 1z" fill="#d9a441"/>
  <circle cx="49" cy="43" r="4.600" fill="#fff8de"/><circle cx="68" cy="42" r="4.600" fill="#fff8de"/><circle cx="48" cy="43.500" r="2" fill="${INK}"/><circle cx="67" cy="42.500" r="2" fill="${INK}"/><path d="M50 55q9 6 18-1l-4 6-9 1z" fill="#4a2f1a" stroke-width="1.400"/>
  <path d="M46 15Q42 4 32 4M64 13q4-10 14-10" fill="none" stroke-width="1.700"/><circle cx="31" cy="4.500" r="2.400" fill="#d9a441"/><circle cx="79" cy="4" r="2.400" fill="#d9a441"/>`);
/** 忘記路的信使馬：鞍上長出會轉的路標。復名後木牌停住，低頭站好 */
const horse = (restored: boolean) => { const c = '#9a5a34', head = restored ? 'translate(0 12)' : ''; return svg(176, 168, `${ground(90, 161, 62)}
  <path d="M116 104l4 28-4 26h11l6-26 2-30zM134 100l10 28 2 30h11l-2-32-8-32z" ${faded(restored, c)}/><path d="M54 104l-4 28 2 26h11l2-28 6-24zM74 106l2 26-4 26h11l6-28-2-24z" fill="${c}"/>
  <path d="M46 78q20-14 50-10v44q-30 6-44-6-12-12-6-28z" fill="${c}"/><path d="M95 68q34-6 56 6 8 16-2 32-24 8-54 6z" ${faded(restored, c)}/>
  <path d="M150 76q18 6 16 44l-6 8q2-26-13-38z" ${faded(restored, '#4a2c1c')}/>${restored ? shade('M95 100q30 6 58-4-2 8-6 10-24 8-52 6z', 0.22) : shade('M48 98q20 12 46 8v6q-30 6-42-6z', 0.22)}
  <g transform="${head}"><path d="M46 104q-6-24 0-46L30 34q-4-10 6-12l22 10q14 16 14 42z" fill="${c}"/><path d="M36 24L16 42q-8 8-4 16 6 6 14 2l18-12q8-14 0-22z" fill="${c}"/><path d="M34 24l-2-13 9 9M42 24l4-12 5 13" fill="${c}"/>
  <path d="M40 20q14 4 22 22 6 14 8 32l-8-2q-2-24-18-42z" fill="#4a2c1c"/><path d="M30 24q4 10 0 20" stroke="#f1e3c4" stroke-width="3.400"/>${restored ? '<path d="M31 37q3 3 6 0" stroke-width="2.200" fill="none"/>' : '<circle cx="34" cy="36" r="2.600" fill="#2c1a10"/>'}<circle cx="13" cy="51" r="1.400" fill="${INK}"/>
  <path d="M18 42l12 14M24 34l14 16" stroke="#5a3a20" stroke-width="2.400"/></g>
  <path d="${restored ? 'M28 68q18 26 44 16' : 'M26 56q-2 60 10 98 12 4 22 2'}" fill="none" stroke="#5a3a20" stroke-width="2.600"/>
  <path d="M76 66q18-10 38 0l2 14q-20 8-42 0z" fill="#7a4a28"/><path d="M80 82h26v24q-13 6-26 0z" fill="#a0713f"/><path d="M80 90h26M93 90v7" stroke-width="1.600"/>
  <path d="M91 66V6h8v60z" fill="#8a6a48"/>${restored ? '<path d="M99 20h42l10 8-10 8H99z" fill="#d9bb83"/><path d="M128 32q3-3 6 0t6 0" fill="none" stroke-width="1.300"/>' : `<g fill="#f7eed6" stroke-dasharray="5 4"><path d="M99 8h38l9 7-9 7H99zM91 22H56l-9 6 9 7h35zM99 37h30l8 6-8 7H99zM91 46H66l-7 5 7 6h25z"/></g>`}`); };
/** 數不清帳的酒杯小妖：三隻錫杯疊成的小人，杯裡冒著蘋果汁的熱氣 */
const tankards = (restored: boolean) => { const t = restored ? 0 : 1, cup = (y: number, w: number, tilt: number, body: string) => `<g transform="rotate(${tilt * t} 60 ${y + 34})"><path d="M${60 - w} ${y}h${w * 2}l-3 34q-${w - 3} 6-${w * 2 - 6} 0z" ${body}/><path d="M${60 - w + 1} ${y + 7}h${w * 2 - 2}M${60 - w + 3} ${y + 29}h${w * 2 - 6}" stroke-width="1.300"/><ellipse cx="60" cy="${y}" rx="${w}" ry="5" fill="#c9824a"/>`;
  const tin = 'fill="#b1b8c4"', arm = (y: number, w: number) => restored ? `<path d="M${60 - w} ${y + 9}q-18 0-14 12 4 8 15 2M${60 + w} ${y + 9}q18 0 14 12-4 8-15 2" fill="none" stroke-width="5" stroke="#838b99"/>` : `<path d="M${60 - w} ${y + 9}q-20-14-26-4M${60 + w} ${y + 9}q18 8 24-6" fill="none" stroke-width="5" stroke="#838b99"/>`;
  return svg(120, 150, `${ground(60, 143, 34)}<path d="M50 128l-3 12h-9M70 128l3 12h9" fill="none" stroke="#838b99" stroke-width="4.500"/>
  ${cup(94, 27, -4, tin)}</g>${cup(60, 24, 7, tin)}${arm(60, 24)}</g>${cup(26, 21, -11, faded(restored, '#c3c9d2'))}${restored ? '<path d="M51 42q3-3 6 0M65 42q3-3 6 0" fill="none" stroke-width="2.200"/><path d="M55 50q6 5 12 0" fill="none" stroke-width="1.800"/>' : '<circle cx="53" cy="43" r="3.600" fill="#fff"/><circle cx="68" cy="43" r="3.600" fill="#fff"/><circle cx="54" cy="44" r="1.300" fill="#2c1a10"/><circle cx="67" cy="42" r="1.300" fill="#2c1a10"/><path d="M57 52q4-3 8 1" fill="none" stroke-width="1.800"/>'}</g>
  <path d="M52 16q-5-6 0-11M66 15q5-6 0-12" fill="none" stroke-width="1.500" opacity=".6"/>${restored ? shade('M72 60h12l-3 34-9 3zM76 94h11l-3 33-10 3z', 0.18) : ''}`); };
export const FOE_ART: Record<string, { blank: string; restored: string }> = {
  'stone-ox': { blank: ox(false), restored: ox(true) },
  'parchment-wyvern': { blank: wyvern(false), restored: wyvern(true) },
  'gate-gargoyle': { blank: gargoyle(false), restored: gargoyle(true) },
  'straw-guard': { blank: guard(false), restored: guard(true) },
  'grain-measure': { blank: measure(false), restored: measure(true) },
  'loose-page': { blank: page(false), restored: page(true) },
  'fog-bell': { blank: bell(false), restored: bell(true) },
  'chest-mimic': { blank: chest(false), restored: chest(true) },
  'old-treant': { blank: treant(false), restored: treant(true) },
  'prow-siren': { blank: siren(false), restored: siren(true) },
  'hollow-armor': { blank: armor(false), restored: armor(true) },
  'ink-wraith': { blank: wraith(false), restored: wraith(true) },
  'half-thunderbird': { blank: thunderbird(false), restored: thunderbird(true) },
  bookworm: { blank: worm(false), restored: worm(true) },
  // 還沒有專屬的圖，先借魔導書頁的
  'chained-tome': { blank: page(false), restored: page(true) },
  // 還沒有專屬的圖，先借空盔甲的
  'barnacle-knight': { blank: armor(false), restored: armor(true) },
  // 還沒有專屬的圖，先借石像鬼的
  'bridge-colossus': { blank: gargoyle(false), restored: gargoyle(true) },
  // 還沒有專屬的圖，先借雷鳥的
  'windless-griffin': { blank: thunderbird(false), restored: thunderbird(true) },
  'torn-banner': { blank: armor(false), restored: armor(true) },
  'lost-courier-horse': { blank: horse(false), restored: horse(true) },
  'tankard-imp': { blank: tankards(false), restored: tankards(true) },
};

export const dataUri = (s: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(s)}`;
/** 另外放的圖先整份下載再解碼：沙盒網頁裡直接用網址，畫布會被視為跨來源而不能用 */
export async function loadImage(from: string): Promise<HTMLImageElement> {
  const src = await urlOf(from);
  if (/^(data|blob):/.test(src)) return decode(src);
  const res = await fetch(src);
  if (!res.ok) throw new Error(`圖片下載失敗：${res.status}`);
  const url = URL.createObjectURL(await res.blob());
  try { return await decode(url); } finally { URL.revokeObjectURL(url); }
}
function decode(src: string): Promise<HTMLImageElement> {
  return new Promise((ok, fail) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => fail(new Error('圖片載入失敗')); i.src = src; });
}
