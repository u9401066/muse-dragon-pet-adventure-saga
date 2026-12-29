/** 劇情裡可數、可讀的物證，以插圖原尺寸 1080 × 720 定位。 */
export function evidence(src: string, prompt?: string) {
  if (src === 'm3-four-small-things--p02.webp') {
    // 每欄 135、每列 120。以第七欄第五列的交會點和兩端的斜率對照手札。
    const threads = [
      { color: '#ae1621', from: 4, dy: 120 },
      { color: '#ffcf29', from: 4, dy: 26 },
      { color: '#077538', from: 5, dy: 162 },
      { color: '#174dbc', from: 4, dy: -30 },
    ];
    const folds = Array.from({ length: 7 }, (_, i) => `M${135 * (i + 1)} 0v720`).join(' ') +
      Array.from({ length: 5 }, (_, i) => `M0 ${120 * (i + 1)}h1080`).join(' ');
    return {
      alt: '地圖的摺痕分出八欄六列。紅、黃、藍線從第四欄起，綠線從第五欄起，四條棉線在第七欄第五列相交。',
      ink: <g fill="none">
        <path d={folds} stroke="#382110" strokeWidth="12" opacity=".22" />
        <path d={folds} stroke="#3d2314" strokeWidth="5" opacity=".65" />
        <path d={folds} transform="translate(3 3)" stroke="#fff4ce" strokeWidth="4" opacity=".84" />
        {threads.map(({ color, from, dy }) => {
          const x = (from - .5) * 135, y = 535 + (from - 7) * dy;
          const d = `M${x} ${y}L1012.5 ${535 + dy}`;
          return <g key={color} strokeLinecap="round">
            <path d={d} stroke="#27130a" strokeWidth="16" opacity=".66" transform="translate(0 2)" />
            <path d={d} stroke={color} strokeWidth="11" />
            <path d={d} stroke="#fff4cf" strokeWidth="2" strokeDasharray="4 6" opacity=".54" transform="translate(0 -2)" />
            <circle cx={x} cy={y} r="12" fill={color} stroke="#351d0d" strokeWidth="3" />
            <path d={`M${x - 5} ${y}q3 -7 10 -5`} stroke="#ffebc9" strokeWidth="3" opacity=".77" />
          </g>;
        })}
      </g>,
    };
  }

  const separate = src === 'm5-thirty-seventh--c02.webp';
  if (separate || src === 'm5-thirty-seventh--c03.webp') {
    // 分開時與合攏時共用同一組蠟痕，讓學生能把九對半圓逐一對上。
    const centers = [172, 247, 322, 397, 469, 602, 700, 789, 886];
    const edge = separate ? 305 : 409;
    const lower = separate ? 378 : edge;
    return {
      alt: separate ? '兩張桌子的內緣各有九個舊蠟半圓，缺口兩兩相對。' : '桌縫正好穿過九個蠟圈的圓心，兩邊的半圓都合起來了。',
      ink: <g fill="none">
        {centers.map((center, i) => {
          const r = (separate ? 35 : 29) + (i % 3) - 1;
          const x = separate ? 540 + (center - 540) * 1.21 : center;
          const d = `M${x - r} ${edge}a${r} ${r} 0 0 1 ${2 * r} 0 M${x - r} ${lower}a${r} ${r} 0 0 0 ${2 * r} 0`;
          return <g key={center}>
            <path d={d} stroke="#361c0c" strokeWidth="14" opacity=".58" transform="translate(1 3)" />
            <path d={d} stroke="#d9ac65" strokeWidth="11" />
            <path d={d} stroke="#ffe9bb" strokeWidth="7" transform="translate(-1 -1)" />
            <path d={d} stroke="#fff8dd" strokeWidth="3" strokeDasharray="13 4 20 8 31 12" opacity=".85" transform="translate(-1 -2)" />
          </g>;
        })}
      </g>,
    };
  }

  if (src === 'm5-thirty-seventh--p02.webp') {
    // 用同一筆勢對照開口和半開口，免得替代字型把兩字排成一樣。
    return {
      alt: '鑰匙旁寫著「己」和「已」。己的左豎從中橫起筆，已的左豎往上多出半截。',
      ink: <g fill="none" stroke="#382017" strokeLinecap="round" strokeLinejoin="round" opacity=".92" transform="matrix(1 -.035 -.13 .94 413 285)">
        {[0, 278].map((x) => <g key={x} transform={`translate(${x} 0)`}>
          <path d="M19 7Q95 3 166 2L158 92 M18 87Q87 82 158 84" strokeWidth="15" />
          <path d={`M21 ${x ? 44 : 88}L20 162Q19 182 54 184Q118 188 167 181Q184 179 187 142`} strokeWidth="17" />
        </g>)}
      </g>,
    };
  }
  const pointing = src === 'm6-bread-first--t02.webp';
  if (pointing || src === 'm6-bread-first--p02.webp') {
    // 先在圓上按袋數取角度，再順著石板上的透視縮短縱軸。
    const x = pointing ? 520 : 517, y = pointing ? 490 : 455;
    const rx = pointing ? 242 : 371, ry = pointing ? 142 : 164;
    const point = (bags: number, scale: number) => {
      const angle = 2 * Math.PI * (bags / 1200 + .04);
      return [x + rx * scale * Math.cos(angle), y + ry * scale * Math.sin(angle)];
    };
    const spokes = [0, 504, 864].map((n) => `M${x} ${y}L${point(n, 1).join(' ')}`).join('');
    const ring = pointing ? `M${x - rx} ${y}a${rx} ${ry} 0 1 1 ${rx * 2} 0a${rx} ${ry} 0 1 1 -${rx * 2} 0` : '';
    return {
      alt: '麵粉圈按一千二百袋糧分為五百零四袋、三百六十袋和三百三十六袋。' + (pointing ? '葛蘭用沾著粉的手指著第三塊。' : ''),
      ink: <g>
        <g strokeLinecap="round" fill="none" stroke="#fff6e3">
          {[spokes, ring].map((d) => d && <g key={d}>
            <path d={d} stroke="#331d0e" strokeWidth="15" opacity=".52" transform="translate(1 3)" />
            <path d={d} strokeWidth="12" opacity=".62" />
            <path d={d} strokeWidth="8" opacity=".86" strokeDasharray="5 5 8 6 1 4 2 6 15 5" />
            <path d={d} strokeWidth="4" strokeDasharray="1 13 3 7 1 6 2 5 1 17" transform="translate(4 -6)" />
            <path d={d} strokeWidth="3" strokeDasharray="2 6 3 7 1 23 1 6 2 9" transform="translate(-6 5)" />
          </g>)}
        </g>
        <g fill="#fff9e8" fontSize={pointing ? 47 : 56} textAnchor="middle" fontWeight="bold"
          style={{ fontFamily: 'var(--kai)', textShadow: '0 2px 4px #291b0a, 0 0 8px #42260f' }}>
          {[504, 360, 336].map((amount, i) => {
            const [tx, ty] = point([252, 684, 1032][i]!, .59);
            return <text key={amount} x={tx} y={ty! + 14}>{amount}</text>;
          })}
        </g>
      </g>,
    };
  }
  if (src === 'm7-lamp-log--b03.webp') {
    return {
      alt: '左邊的舊燈語表用一、三、七個圓點分別標出字母、字和句子之間要停多久。右邊的新表刪掉圓點，改成一次只說一句話。',
      ink: <g fill="#331d12" textAnchor="middle" fontSize="34" fontWeight="bold" style={{ fontFamily: 'var(--kai)' }}>
        {['字母和字母中間', '字和字中間', '一句話說完'].map((line, i) => {
          const count = [1, 3, 7][i]!;
          return <g key={line} transform={`translate(337 ${172 + i * 135})`}>
            <text y="0">{line}</text>
            {Array.from({ length: count }, (_, j) => <circle key={j} cx={34 * (j - (count - 1) / 2)} cy="42" r="11" />)}
          </g>;
        })}
        <text x="337" y="564" fill="#962714" fontSize="31">一定要停</text>
        <g transform="translate(647 0)">
          <text y="166" fontSize="31">四百零七年冬天</text>
          <text y="217">潮塔重編</text>
          <text y="330">一次只說一句話</text>
          <text y="429">等對方回答</text>
          <text y="489">再說下一句</text>
        </g>
      </g>,
    };
  }

  if (src === 'm7-lamp-log--c03t.webp') {
    return {
      alt: '尼可在玻璃上點出相距很遠的六盞船燈。紙上四格依序記下八日二十盞、九日十二盞、十日九盞、十一日六盞。',
      ink: <g>
        {[[404, 90], [532, 119], [582, 216], [677, 165], [729, 83], [820, 99]].map(([x, y]) =>
          <circle key={x} cx={x} cy={y} r="11" fill="#293649" stroke="#faf9ed" strokeWidth="3" opacity=".91" />)}
        <g transform="matrix(1 0 .12 1 489 521)" fill="#46271a" fontWeight="bold" style={{ fontFamily: 'var(--kai)' }}>
          <path d="M0 0H148V164H0Z M74 0V164 M0 82H148" stroke="#714324" strokeWidth="3" fill="none" />
          {[20, 12, 9, 6].map((value, i) => <g key={value} textAnchor="middle" transform={`translate(${37 + i % 2 * 74} ${i < 2 ? 0 : 82})`}>
            <text y="29" fontSize="26">{8 + i}日</text>
            <text y="70" fontSize="39">{value}</text>
          </g>)}
        </g>
      </g>,
    };
  }
  if (src === 'm7-read-the-road--t02.webp') {
    return {
      alt: '孩子的手按著木樁，掌心上方的「三日路」底下刻著「灰渡」兩字。',
      ink: <g fill="#321707" textAnchor="middle" fontWeight="bold" style={{ fontFamily: 'var(--kai)', textShadow: '1px 2px 1px #ffe1ae' }}>
        <text x="1000" y="139" fontSize="36">三日路</text>
        <text x="1000" y="212" fontSize="74">灰</text>
        <text x="1000" y="287" fontSize="74">渡</text>
      </g>,
    };
  }

  if (src === 'm7-wrong-word--a16.webp') {
    // 引用本篇 c1 的題句。第七個字刻意保留口旁，和學生抄下來的相同。
    const line = prompt?.match(/「([^」]+)」/)?.[1];
    if (!line) return;
    return {
      alt: `黑板擦停在這一句旁邊：「${line}」第七個字左邊的日少了中間一橫。`,
      ink: <text transform="matrix(1 -.062 0 1 590 144)" fill="#fffced" fontSize="50" fontWeight="bold"
        stroke="#463a30" strokeWidth="2.5" paintOrder="stroke" textLength="480" lengthAdjust="spacingAndGlyphs"
        style={{ fontFamily: 'var(--kai), var(--sans)', textShadow: '0 1px 3px #312822' }}>{line}</text>,
    };
  }
}
