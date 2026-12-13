import {grab,copyAll} from "./modify.js";
export const CB_OFFSET=500;
let CB=[];
export const cbCopy=list=>{
CB=(list||[]).filter(s=>s&&s.k&&s.k!=="open"&&s.id!=null)
.map(s=>({k:s.k,id:s.id}));
return CB.length;
};
export const cbCount=()=>CB.length;
export const cbItems=()=>CB.map(s=>({k:s.k,id:s.id}));
export function cbPaste(dx,dy,withOpens=1){
if(!CB.length)return null;
const G=grab(CB);
if(!G.length)return null;
const r=copyAll(G,dx,dy,1,withOpens);
return (r&&r.made&&r.made.length)?r:null;
}
export function cbDup(list,dx,dy,withOpens=1){
const keep=CB;
try{
if(!cbCopy(list))return null;
return cbPaste(dx,dy,withOpens);
}finally{CB=keep}
}
