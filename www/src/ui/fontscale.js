import {UIS,saveUI} from "./store.js";
export const FS_STEPS=[90,100,110,125];
const BASE_MD=13.5, BASE_SM=12.5;
export const fsStep=()=>{
const v=+UIS.fs||100;
return FS_STEPS.includes(v)?v:100;
};
export function applyFontScale(pct){
const root=typeof document!=="undefined"&&document.documentElement;
const v=+pct||fsStep();
if(!root)return v;
const k=v/100;
try{
root.style.setProperty("--fs-md",(BASE_MD*k).toFixed(2)+"px");
root.style.setProperty("--fs-sm",(BASE_SM*k).toFixed(2)+"px");
root.dataset.fs=String(v);
}catch(e){ }
return v;
}
export function cycleFontScale(){
const i=FS_STEPS.indexOf(fsStep());
const next=FS_STEPS[(i+1)%FS_STEPS.length];
UIS.fs=next;
saveUI();
applyFontScale(next);
return next;
}
