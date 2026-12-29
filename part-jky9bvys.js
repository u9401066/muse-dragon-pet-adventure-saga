import{V,He}from"./game-tzb67ktg.js";var s7="tip-dodge",l7="牠過來了。想躲就往旁邊走，牠追不快。",r=({progress:{settled:o,flags:e},daily:{wild:t}})=>e.includes(s7)||Object.keys(o).length>0||t.right+t.wins+t.lost>0,xo=(o)=>{let{progress:e,dragon:t}=o;if(r(o)||He(e))return null;return!V("sylvie",e)?"sylvie":t.stage!=="egg"&&!V("dragon",e)?"dragon":null};
export{s7,l7,xo};
