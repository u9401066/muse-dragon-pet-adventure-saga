import{Dt,S,di,ui,Ir,e,t,la,a1}from"./game-fvzf1t54.js";var wa=(s)=>la(s).split(`

`).map((n,i)=>{let a=n.split(`
`),r=a.map(a1);return e("p",{className:a.length>1?"verse":void 0,children:r.some(Boolean)?a.map((p,o)=>t(Ir,{children:[r[o]?e("span",{className:"by",children:r[o]}):p,o<a.length-1&&!r[o]&&!r[o+1]&&`
`]},o)):n},i)});var _r=(s)=>di.find((n)=>n.id===s),q5=(s)=>Dt.find((n)=>n.id===s)?.title??S.find((n)=>n.questId===s)?.title??ui(s);var Ci={3:"地圖上的空白",4:"好心的大人",5:"桌上的五份紀錄",6:"對證",7:"寫回那一頁"};
export{wa,_r,q5,Ci};
