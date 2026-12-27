declare module '*.webp' {
  const url: string;
  export default url;
}
declare module '*.ttf' {
  const url: string;
  export default url;
}
declare module '*.woff2' {
  const url: string;
  export default url;
}
/** 以文字帶著的樣式：import css from './x.css' with { type: 'text' } */
declare module '*.css' {
  const text: string;
  export default text;
}
