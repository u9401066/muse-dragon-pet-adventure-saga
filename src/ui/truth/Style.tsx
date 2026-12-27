/** 樣式跟著這一包一起下載。另外下載的 .css 打包時不會自己載入，所以當成文字帶著，React 會放進網頁開頭，而且只放一次 */
import css from './truth.css' with { type: 'text' };

export const Style = () => <style href="truth" precedence="default">{css}</style>;
