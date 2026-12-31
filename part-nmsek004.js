import{q,ke}from"./game-e4wtq184.js";var k2="tip-dodge",A2="牠過來了。想躲就往旁邊走，牠追不快。",r=({progress:{settled:o,flags:e},daily:{wild:t}})=>e.includes(k2)||Object.keys(o).length>0||t.right+t.wins+t.lost>0,ks=(o)=>{let{progress:e,dragon:t}=o;if(r(o)||ke(e))return null;return!q("sylvie",e)?"sylvie":t.stage!=="egg"&&!q("dragon",e)?"dragon":null};
export{k2,A2,ks};
