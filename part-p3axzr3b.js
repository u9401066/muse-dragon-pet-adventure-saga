import{Z,ke}from"./game-hbng1w31.js";var x2="tip-dodge",D2="牠過來了。想躲就往旁邊走，牠追不快。",r=({progress:{settled:o,flags:e},daily:{wild:t}})=>e.includes(x2)||Object.keys(o).length>0||t.right+t.wins+t.lost>0,Ds=(o)=>{let{progress:e,dragon:t}=o;if(r(o)||ke(e))return null;return!Z("sylvie",e)?"sylvie":t.stage!=="egg"&&!Z("dragon",e)?"dragon":null};
export{x2,D2,Ds};
