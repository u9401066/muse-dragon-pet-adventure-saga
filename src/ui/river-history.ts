import type { Pt } from '../engine/realm.ts';
import type { SaveData } from '../save/types.ts';
import { stopNamed } from './content.ts';
import { realm } from './realm.ts';

export const riverCaption = '實線是今天的灰河，虛線是舊河床。沿著兩條線往下游找，在哪裡開始分開？';
const grey = 1; // kingdom-shape 水系依序是墨水河、灰河、王城河、入湖支流
const near = ([x,y]: Pt, [a,b]: Pt, range: number) => Math.hypot(x-a, y-b) <= range;

/** 地形與行走共用同一條細折線。遇霧斷筆，不能把前後的可見段接成穿霧的直線。 */
function trace(line: readonly Pt[]) {
  const r = realm();
  let d = '', pen = false;
  for (const [x,y] of line) {
    // 留出 4 格給最寬 7 格的描邊與座標取整誤差。
    if (r.fade(x,y) || r.fade(x-4,y-4) || r.fade(x-4,y+4) || r.fade(x+4,y-4) || r.fade(x+4,y+4)) { pen = false; continue; }
    d += (pen ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1);
    pen = true;
  }
  return d;
}

/** 座標單位同 kingdom.size。今河用實線、故道用虛線；標記不含未發現的地名。 */
export function riverHistory() {
  const r = realm(), current = r.rivers.lines[grey]!, old = r.dry.lines[0]!;
  const marks: {at: Pt; label: string}[] = [];
  for (const [line, y, label] of [[current, 781, '灰河'], [old, 1126, '故道']] as const) {
    const at = line.find(p => p[1] >= y);
    if (at && !r.fade(...at)) marks.push({at, label});
  }
  return {
    current: trace(current), old: trace(old), marks,
    caption: riverCaption,
  };
}

/** 河岸讀圖不代答後面的謎題。橋與渡口的證物各自等讀完對應章節才提示。 */
export function riverHint(at: Pt, progress: Pick<SaveData['progress'], 'story'>): string | undefined {
  const r = realm();
  if (r.fade(...at) > 0) return;
  if (near(at, stopNamed('舊渡口').at, 10)) {
    // 舊圖用大路為準。畫面上的今日河線不能代替 413 年草稿。
    const boat = progress.story['ch-g4-grass-boat']?.ending;
    if (progress.story['m4-two-maps']?.ending) {
      const maps = '舊圖上，393 年冬天河在大路東邊 1 公里，413 年春天在東邊 6 公里。';
      return boat ? '舊渡口的乾河床寬約 60 公尺。' + maps : maps;
    }
    if (boat) return '埃德的船停在草地上。你走了 120 步，每步 50 公分，量出舊渡口的乾河床寬約 60 公尺。';
  }
  if (progress.story['ch-g5-river-moved']?.ending && near(at, stopNamed('東橋遺址').at, 10))
    return '羅恩家的門板記著，393 年有人來畫渡口，407 年才蓋橋。413 年 1 月 8 日，橋已經斷了。';
  const old = r.dry.near(...at, 8), now = r.rivers.near(...at, 8);
  if (old && now?.line === grey)
    return '兩條線在這裡靠得很近。沿著實線和虛線各走一段，它們還在一起嗎？';
  if (old && at[1] > 1200)
    return '臺灣也有船開過的地方，現在成了陸地。國立臺灣歷史博物館所在的位置，從前就在臺江內海裡。';
  if (old && progress.story['ch-g5-river-moved']?.ending)
    return '從門走到水邊，393 年到 399 年少走了 300 步。402 年那場大水，只花一晚就少了 300 步。';
  if (old) return '沿著彎彎的淺溝找。就算水改走別條路，泥沙和磨圓的石頭還會留在原地。';
  if (now?.line === grey)
    return '河水拐彎時，外側的岸容易被沖刷，內側常有沙子堆起來。找一個河彎，猜猜沙洲會在哪一側。';
}
