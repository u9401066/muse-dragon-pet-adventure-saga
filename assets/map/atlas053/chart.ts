/** 海圖的量距尺、羅盤與海上圖記。與王國共用同一座標系，放大時等比伸縮。 */
import kingdom from '../../../src/content/maps/kingdom.json';

const repeat = (n: number, draw: (i: number) => string) => Array.from({ length: n }, (_, i) => draw(i)).join('');
const ink = '#432c1d', ivory = '#fff0c9', red = '#973621';
const defs = `<defs>
<linearGradient id="chBrass" x1="0" y1="0" x2=".68" y2=".9">
  <stop stop-color="#663a1b"/><stop offset=".16" stop-color="#e4b666"/><stop offset=".28" stop-color="#fff0b0"/><stop offset=".4" stop-color="#c08640"/><stop offset=".72" stop-color="#7e4c28"/><stop offset=".91" stop-color="#edbd69"/><stop offset="1" stop-color="#9f642b"/>
</linearGradient>
<radialGradient id="chPaper" cx=".48" cy=".45" r=".64">
  <stop stop-color="#fff7da"/><stop offset=".68" stop-color="#f1e0b4"/><stop offset="1" stop-color="#c89459"/>
</radialGradient>
<linearGradient id="chWave" x2="0" y2="1">
  <stop stop-color="#2c4347"/><stop offset=".54" stop-color="#43616a"/><stop offset=".7" stop-color="#7c968f"/><stop offset="1" stop-color="#e2d6ae"/>
</linearGradient>
<radialGradient id="chPin" cx=".25" cy=".3" r=".8">
  <stop stop-color="#fffabc"/><stop offset=".33" stop-color="#e69d42"/><stop offset="1" stop-color="#712818"/>
</radialGradient>
</defs>`;

function text(x: number, y: number, value: string, size: number, color = ink) {
  return `<text x="${x}" y="${y}" font-size="${size}" font-weight="700" fill="${color}" text-anchor="middle" stroke="${ivory}" paint-order="stroke" stroke-width="3" stroke-linejoin="round">${value}</text>`;
}

function compass() {
  const ticks = repeat(72, i => `<path transform="rotate(${i*5})" d="M0-83v${i%3 ? 4 : 9}" stroke-width="${i%3 ? .8 : 1.5}"/>`);
  const needles = repeat(16, i => {
    const long = i%4 === 0, length = long ? 92 : i%2 ? 42 : 67, shoulder = long ? 15 : i%2 ? 6 : 10;
    return `<g transform="rotate(${i*22.5})">
      <path fill="${i === 0 ? red : i%2 ? '#947143' : '#29474b'}" d="M0 -${length}L${shoulder} -17 0 0Z"/>
      <path fill="${i === 0 ? '#e78450' : i%2 ? '#e9ba76' : ivory}" d="M0 -${length}L-${shoulder} -17 0 0Z"/>
      <path fill="none" stroke="${i===0?'#ffe5ae':'#b59053'}" stroke-width=".9" d="M1 -${length*.75}L${shoulder*.69} -18 1 -9"/>
    </g>`;
  });
  return `<g transform="translate(1015 1490)" stroke="${ink}" stroke-width="1.1">
    <circle cy="4" cx="3" r="94" fill="#18393a" opacity=".34" stroke="none"/>
    <circle r="94" fill="url(#chBrass)" stroke-width="2"/>
    <circle r="90.8" fill="none" stroke="#fee5a3" stroke-width=".8"/>
    <circle r="86" fill="url(#chPaper)" stroke-width="1.8"/>
    <circle r="83" fill="none" stroke-width=".65"/>${ticks}
    <circle r="71" fill="#356062"/><circle r="66" fill="url(#chPaper)"/>
    ${repeat(32,i=>`<g transform="rotate(${i*11.25})"><circle cy="-68.5" r="1.36" stroke="none" fill="#edca7e"/><path d="M0-65V-9" stroke-width=".65" opacity=".45"/></g>`)}
    <circle r="54" stroke="#976531" stroke-width=".75" fill="none"/>
    <circle r="50" stroke="#976531" stroke-width=".6" fill="none"/>
    ${needles}<circle r="16" fill="url(#chBrass)"/><circle r="12" fill="#344849"/>
    <circle r="8.5" fill="url(#chPin)" stroke="#fbd085" stroke-width="1.5"/>
    ${text(0,-101,'北',27,red)}${text(0,120,'南',23)}${text(-111,8,'西',23)}${text(111,8,'東',23)}
  </g>`;
}

function ruler() {
  const interval = 25/kingdom.geo.kmPerUnit;
  return `<g transform="translate(91 1594)">
    <path d="M-7 0H${4*interval+7}v12H-7Z" fill="url(#chBrass)" stroke="${ink}" stroke-width="1.5"/>
    ${repeat(4,i=>`<rect x="${i*interval}" y="2" width="${interval}" height="8" fill="${i%2?ivory:ink}" stroke="${ink}" stroke-width="1"/>`)}
    ${repeat(5,i=>text(i*interval,-8,i===4?'100 公里':String(25*i),19) +
      `<path d="M${i*interval} -4v17" stroke="${ink}" stroke-width="1.5"/>`)}
  </g>`;
}

function legend() {
  return `<g transform="translate(972 117)" stroke="${ink}" stroke-width="1.25">
    <path d="M-105-51H105q0 11 12 11V78q-12 0-12 11H-105q0-11-12-11V-40q12 0 12-11Z" fill="url(#chBrass)" stroke-width="2"/>
    <path d="M-101-46H101q0 9 11 10V74q-11 1-11 10H-101q0-9-11-10V-36q11-1 11-10Z" fill="url(#chPaper)"/>
    <path d="M-97 0H97" stroke-width=".65" stroke="#a67946"/>
    <path d="M-93-20H-21" stroke="#67412a" stroke-width="10"/>
    <path d="M-93-20H-21" stroke="#ffe5aa" stroke-width="6"/>
    <rect x="-98" y="9" width="82" height="23" rx="4" fill="#457a7b"/>
    <path d="M-92 20H-21" stroke-width="3" stroke="#fff6cf" stroke-dasharray="7 6"/>
    <path d="M-97 40H97" stroke-width=".65" stroke="#a67946"/>
    <path d="M-93 60H-21" stroke="#874127" stroke-width="4"/>
    ${text(45,68,'聯絡道',22)}${text(45,-12,'王國大道',22)}${text(45,28,'海上航線',22)}
  </g>`;
}

// 東部外海的飛魚，胸鰭伸展時可見一根根的鰭條。
function fish(x: number, y: number, size: number) {
  return `<g transform="translate(${x} ${y}) scale(${size}) rotate(-14)" stroke="#273d40" stroke-width="1">
    <path d="M11-3Q-3-26-28-32L-14-9 5-3" fill="#6f8881"/>
    <path d="M-1-5L-11-13 -22-12 -19-3 M-13 1L-32 10 -5 4" fill="#455f63"/>
    <path d="M43 0Q33-10 9-7L-31-2Q-42-11-48-11L-39-1Q-41 9-53 19Q-36 15-31 3L2 7Q29 11 43 0Z" fill="url(#chWave)"/>
    <path d="M-31 1Q16-1 41 0Q25 12-8 5Z" fill="#ece6c8" stroke="none"/>
    <path d="M44 0Q38 2 34 1M26-6Q20 0 24 6M27 5L30 2" fill="none"/>
    <path d="M19 0Q-16-35-45-30Q-33-8-18-4L14 2Z" fill="#9db7a7"/>
    ${repeat(6,i=>`<path d="M14 0Q-15 ${-22+i*4} ${-43+i*4} ${-29+i*4.5}" fill="none" stroke-width=".65"/>`)}
    <path d="M18 2Q0 23-36 28Q-26 5-9 4Z" fill="#a7bdab"/>
    ${repeat(6,i=>`<path d="M14 3Q-5 ${19-i*3} ${-34+i*4.4} ${27-i*4.2}" fill="none" stroke-width=".7"/>`)}
    <circle cx="33" cy="-2" r="2.4" fill="#152d34" stroke="#e8d8ac"/><circle cx="33.4" cy="-2.6" r=".62" fill="#fff" stroke="none"/>
  </g>`;
}

// 長吻、深色背脊與淺色體側，依臺灣東岸的飛旋海豚繪製。
function dolphin(x: number, y: number, size: number) {
  return `<g transform="translate(${x} ${y}) scale(${size})" stroke="#273c3d" stroke-width="1.3">
    <path d="M-77 22Q-85 13-97 14Q-88 21-87 27Q-83 29-77 27Q-72 35-55 31Q-68 27-72 21Z" fill="#456066"/>
    <path d="M-77 25C-65 2-40-26-27-27Q-25-40-32-51Q-18-51-6-34Q41-43 58-16L75-7Q76-2 53-6C26-1 5-9-20-6Q-50-3-74 26Z" fill="url(#chWave)"/>
    <path d="M-65 11Q-18-45 48-16L57-9 72-6Q57-6 52-7C24-3 4-11-18-7Q-42-7-65 11Z" fill="#a3b2a3" stroke="none"/>
    <path d="M-25-7Q-4-13 15-10T47-12L54-7Q33-3 4-8T-25-7Z" stroke="none" fill="#f7eccf"/>
    <path d="M7-12Q-1 0-16 9Q-3 10 19-9" fill="#38555b"/>
    <path d="M74-6Q55-8 49-12M31-10Q44-15 49-12" stroke-width=".9" fill="none"/>
    <path d="M-5-31Q23-38 44-27" stroke="#9eb8b0" stroke-width="1.3" fill="none"/>
    <circle cx="42" cy="-13" r="1.6" fill="#172b34"/>
  </g>`;
}

function spray(x: number, y: number, k: number) {
  return `<g transform="translate(${x} ${y}) scale(${k})" fill="none" stroke="#fff7d8" opacity=".73">
    <path d="M-53 1q19-3 29-1l8-4 6 4 8-1 7-5 1 4 11-2 5 2 8-1 12 1M-44 6q15-3 26 0t23 0 33-1M-18 12q10-2 25-1M-9-5Q-15-15-20-14M-17-7L-21-8M12-5Q18-13 25-11" stroke-width="1.3"/>
    <path d="M-49 4h15M-7 3l11 1M18 8h17M41 2l12 1" stroke="#2e4c4f"/>
    <path d="M-27-11h1M-14-17h.4M21-16h.3M34-8h1" stroke-width="2"/>
  </g>`;
}

export function chart(): string {
  return defs + `<g stroke-linejoin="round" stroke-linecap="round">
    ${dolphin(253,1385,1.07)}${spray(173,1411,1.24)}
    ${dolphin(353,1417,.66)}${spray(302,1434,.83)}
    ${fish(981,239,1.08)}${fish(870,235,.65)}${spray(878,275,.89)}${spray(976,292,.65)}
    ${spray(134,251,.74)}${spray(183,270,.49)}${spray(916,1371,.66)}
    ${legend()}${ruler()}${compass()}
  </g>`;
}
