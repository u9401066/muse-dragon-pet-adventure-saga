import{Ht,S,Ni,Oi,jr,e,t,Go,X0}from"./game-f9j29231.js";var t6=(s)=>Go(s).split(`

`).map((n,i)=>{let a=n.split(`
`),r=a.map(X0);return e("p",{className:a.length>1?"verse":void 0,children:r.some(Boolean)?a.map((p,o)=>t(jr,{children:[r[o]?e("span",{className:"by",children:r[o]}):p,o<a.length-1&&!r[o]&&!r[o+1]&&`
`]},o)):n},i)});var Ei=(s)=>Ni.find((n)=>n.id===s),Bd=(s)=>Ht.find((n)=>n.id===s)?.title??S.find((n)=>n.questId===s)?.title??Oi(s);var aa={3:"地圖上的空白",4:"好心的大人",5:"桌上的五份紀錄",6:"對證",7:"寫回那一頁"};
export{t6,Ei,Bd,aa};
