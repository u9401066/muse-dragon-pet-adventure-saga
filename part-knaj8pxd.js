import{yt,S,si,li,Cr,e,t,aa,Vd}from"./game-87shg48r.js";var $a=(s)=>aa(s).split(`

`).map((n,i)=>{let a=n.split(`
`),r=a.map(Vd);return e("p",{className:a.length>1?"verse":void 0,children:r.some(Boolean)?a.map((p,o)=>t(Cr,{children:[r[o]?e("span",{className:"by",children:r[o]}):p,o<a.length-1&&!r[o]&&!r[o+1]&&`
`]},o)):n},i)});var Jr=(s)=>si.find((n)=>n.id===s),R3=(s)=>yt.find((n)=>n.id===s)?.title??S.find((n)=>n.questId===s)?.title??li(s);var Ti={3:"地圖上的空白",4:"好心的大人",5:"桌上的五份紀錄",6:"對證",7:"寫回那一頁"};
export{$a,Jr,R3,Ti};
