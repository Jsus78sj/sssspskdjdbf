import {edit} from './state.js';
export function strictEdit(fn,label,opt){
let err=null;
const out=edit(()=>{
try{return fn()}catch(e){err=e; throw e}
},label,opt);
if(err)throw err;
return out;
}
