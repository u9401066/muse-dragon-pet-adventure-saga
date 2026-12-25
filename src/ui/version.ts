/** 版號：封面、設定、出錯畫面與畫面右下角都顯示同一個，回報問題時照抄就找得到是哪一版 */
import { version } from '../../package.json';

/** 打包時由 scripts/build-demo.ts 填入「月/日 時:分・提交代號」；在 space 或測試裡沒有這個值 */
declare const __BUILD__: string;
export const VERSION = version;
export const BUILD = typeof __BUILD__ === 'string' ? __BUILD__ : '開發中';
export const STAMP = `版本 ${VERSION}（${BUILD}）`;
