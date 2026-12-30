import{J,De}from"./game-4h33wwss.js";var S7="tip-dodge",F7="牠過來了。想躲就往旁邊走，牠追不快。",r=({progress:{settled:o,flags:e},daily:{wild:t}})=>e.includes(S7)||Object.keys(o).length>0||t.right+t.wins+t.lost>0,z6=(o)=>{let{progress:e,dragon:t}=o;if(r(o)||De(e))return null;return!J("sylvie",e)?"sylvie":t.stage!=="egg"&&!J("dragon",e)?"dragon":null};
export{S7,F7,z6};
