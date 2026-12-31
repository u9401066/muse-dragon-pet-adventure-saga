import{q,ke}from"./game-f9j29231.js";var B2="tip-dodge",T2="牠過來了。想躲就往旁邊走，牠追不快。",r=({progress:{settled:o,flags:e},daily:{wild:t}})=>e.includes(B2)||Object.keys(o).length>0||t.right+t.wins+t.lost>0,Ts=(o)=>{let{progress:e,dragon:t}=o;if(r(o)||ke(e))return null;return!q("sylvie",e)?"sylvie":t.stage!=="egg"&&!q("dragon",e)?"dragon":null};
export{B2,T2,Ts};
