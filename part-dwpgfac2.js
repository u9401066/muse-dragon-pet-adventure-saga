import{Bt,S,Mi,Si,qr,e,t,Oo,W0}from"./game-e4wtq184.js";var Jo=(s)=>Oo(s).split(`

`).map((n,i)=>{let a=n.split(`
`),r=a.map(W0);return e("p",{className:a.length>1?"verse":void 0,children:r.some(Boolean)?a.map((p,o)=>t(qr,{children:[r[o]?e("span",{className:"by",children:r[o]}):p,o<a.length-1&&!r[o]&&!r[o+1]&&`
`]},o)):n},i)});var yi=(s)=>Mi.find((n)=>n.id===s),kd=(s)=>Bt.find((n)=>n.id===s)?.title??S.find((n)=>n.questId===s)?.title??Si(s);var ea={3:"地圖上的空白",4:"好心的大人",5:"桌上的五份紀錄",6:"對證",7:"寫回那一頁"};
export{Jo,yi,kd,ea};
