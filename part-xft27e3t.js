import{Dt,S,di,ui,Ir,e,t,da,ru}from"./game-a955y2mt.js";var ya=(s)=>da(s).split(`

`).map((n,i)=>{let a=n.split(`
`),r=a.map(ru);return e("p",{className:a.length>1?"verse":void 0,children:r.some(Boolean)?a.map((p,o)=>t(Ir,{children:[r[o]?e("span",{className:"by",children:r[o]}):p,o<a.length-1&&!r[o]&&!r[o+1]&&`
`]},o)):n},i)});var _r=(s)=>di.find((n)=>n.id===s),U5=(s)=>Dt.find((n)=>n.id===s)?.title??S.find((n)=>n.questId===s)?.title??ui(s);var Ci={3:"地圖上的空白",4:"好心的大人",5:"桌上的五份紀錄",6:"對證",7:"寫回那一頁"};
export{ya,_r,U5,Ci};
