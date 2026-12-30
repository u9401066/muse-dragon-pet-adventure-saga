import {install} from './render.ts';
Object.assign(globalThis,{readyForTrees:install().then(fn=>{Object.assign(globalThis,{banyanTrial:fn});})});
