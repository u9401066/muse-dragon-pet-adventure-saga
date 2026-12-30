import{Dt,F,fi,ci,Mr,e,t,mo,g1}from"./game-4h33wwss.js";var Ao=(s)=>mo(s).split(`

`).map((n,i)=>{let a=n.split(`
`),r=a.map(g1);return e("p",{className:a.length>1?"verse":void 0,children:r.some(Boolean)?a.map((p,o)=>t(Mr,{children:[r[o]?e("span",{className:"by",children:r[o]}):p,o<a.length-1&&!r[o]&&!r[o+1]&&`
`]},o)):n},i)});var ti=(s)=>fi.find((n)=>n.id===s),r4=(s)=>Dt.find((n)=>n.id===s)?.title??F.find((n)=>n.questId===s)?.title??ci(s);var Si={3:"地圖上的空白",4:"好心的大人",5:"桌上的五份紀錄",6:"對證",7:"寫回那一頁"};
export{Ao,ti,r4,Si};
