import {UIS,saveUI} from "./store.js";
import {haptic} from "../platform/index.js";
const root=()=>typeof document!=="undefined"?document.documentElement:null;
export const hcOn=()=>!!+UIS.hc;
export function applyHC(v){
const r=root(); if(!r)return hcOn();
if(v==null)v=hcOn()?1:0;
try{
if(v)r.dataset.hc="1"; else delete r.dataset.hc;
}catch(e){ }
return !!v;
}
export function toggleHC(){
UIS.hc=hcOn()?0:1;
saveUI(); applyHC();
return hcOn();
}
export const haptOn=()=>+UIS.hapt!==0;
export function confirmHaptic(kind){
if(!haptOn())return false;
try{return haptic(kind||"ok")}catch(e){return false}
}
export function toggleHaptics(){
UIS.hapt=haptOn()?0:1;
saveUI();
if(haptOn())confirmHaptic("ok");
return haptOn();
}
export const fastOn=()=>!!+UIS.fast;
export function toggleFast(){
UIS.fast=fastOn()?0:1;
saveUI();
return fastOn();
}
export const skipFill=()=>fastOn();
