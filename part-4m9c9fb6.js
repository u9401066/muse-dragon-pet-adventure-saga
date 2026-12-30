import{Et,S,Ii,Hi,Ur,e,t,Po,L0}from"./game-hbng1w31.js";var qo=(s)=>Po(s).split(`

`).map((n,i)=>{let a=n.split(`
`),r=a.map(L0);return e("p",{className:a.length>1?"verse":void 0,children:r.some(Boolean)?a.map((p,o)=>t(Ur,{children:[r[o]?e("span",{className:"by",children:r[o]}):p,o<a.length-1&&!r[o]&&!r[o+1]&&`
`]},o)):n},i)});var vi=(s)=>Ii.find((n)=>n.id===s),xd=(s)=>Et.find((n)=>n.id===s)?.title??S.find((n)=>n.questId===s)?.title??Hi(s);var Qi={3:"地圖上的空白",4:"好心的大人",5:"桌上的五份紀錄",6:"對證",7:"寫回那一頁"};
export{qo,vi,xd,Qi};
