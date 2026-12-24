/** 測繪題：由大地圖的真實座標產生自創題（docs/world-map.md「銜接地理任務」） */
import type { Kingdom } from '../content/schema.ts';
import { bearing } from './map.ts';

interface Place { name: string; at: readonly [number, number] }
export interface SurveyQuestion { prompt: string; choices: string[]; answer: number; explanation: string }

const DIRS = ['東', '東南', '南', '西南', '西', '西北', '北', '東北'];

/** 干擾選項取自常見錯誤，去重後打亂 */
function build(prompt: string, right: string, wrong: string[], explanation: string, rnd: () => number): SurveyQuestion {
  const choices = [...new Set([right, ...wrong])].slice(0, 4).map((c) => [rnd(), c] as const).sort((a, b) => a[0] - b[0]).map(([, c]) => c);
  return { prompt, choices, answer: choices.indexOf(right), explanation };
}

/** 3 年級以下問方位，4 年級問比例尺，5 年級以上問時間；沒有年級以外的隱藏條件 */
export function surveyQuestion(k: Pick<Kingdom, 'geo'>, from: Place, to: Place, grade: number, rnd: () => number): SurveyQuestion {
  const { km, dir } = bearing(k.geo, from.at, to.at);
  if (grade <= 3) {
    const i = DIRS.indexOf(dir);
    return build(
      `攤開羊皮地圖，上方是北方。從${from.name}看過去，${to.name}在哪一個方向？`,
      `${dir}方`,
      [4, 2, 6].map((n) => `${DIRS[(i + n) % 8]}方`),
      `地圖上方是北、右方是東。${to.name}在${from.name}的${dir}方。`,
      rnd,
    );
  }
  const near = Math.max(10, Math.round(km / 10) * 10);
  if (grade === 4) {
    const cm = near / 10;
    return build(
      `羊皮地圖上，1 公分代表實際 10 公里。繪圖師量得${from.name}到${to.name}是 ${cm} 公分，實際距離大約是幾公里？`,
      `${near} 公里`,
      [`${cm} 公里`, `${near * 10} 公里`, `${near + 10} 公里`],
      `1 公分代表 10 公里，${cm} 公分就是 ${cm} × 10 ＝ ${near} 公里。`,
      rnd,
    );
  }
  const speed = near % 20 === 0 ? 20 : 10;
  const hours = near / speed;
  return build(
    `${from.name}到${to.name}大約 ${near} 公里。馬車每小時走 ${speed} 公里，途中停下來餵馬 1 小時，一共需要幾小時？`,
    `${hours + 1} 小時`,
    [`${hours} 小時`, `${hours + 2} 小時`, `${hours * 2 + 1} 小時`],
    `行走時間是 ${near} ÷ ${speed} ＝ ${hours} 小時，再加上餵馬 1 小時，共 ${hours + 1} 小時。`,
    rnd,
  );
}
