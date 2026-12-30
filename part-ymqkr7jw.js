import{j,Se}from"./game-fvzf1t54.js";var E7="tip-dodge",B7="牠過來了。想躲就往旁邊走，牠追不快。",r=({progress:{settled:o,flags:e},daily:{wild:t}})=>e.includes(E7)||Object.keys(o).length>0||t.right+t.wins+t.lost>0,Lo=(o)=>{let{progress:e,dragon:t}=o;if(r(o)||Se(e))return null;return!j("sylvie",e)?"sylvie":t.stage!=="egg"&&!j("dragon",e)?"dragon":null};
export{E7,B7,Lo};
