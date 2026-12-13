import {ORD} from "./entreg.js";
export function entityIndex(S){
const out=[];
for(const d of ORD){
const list=Array.isArray(S&&S[d.coll])?S[d.coll]:[];
for(const e of list){
if(!e||e.id==null)continue;
out.push({k:d.k,id:e.id,coll:d.coll,
level:Number.isFinite(+e.level)?+e.level:0,
layer:(e.layer==null||e.layer==="")?null:String(e.layer)});
}
}
return out;
}
export function entityCounts(S){
const c={};
entityIndex(S).forEach(r=>{c[r.k]=(c[r.k]||0)+1});
return c;
}
