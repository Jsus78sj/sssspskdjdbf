import * as R from "../tools/registry.js";
import {HOOK} from "./bus.js";
import {selList,setSel,draw} from "./canvas.js";
import {moreTabsOpen,toggleMoreTabs} from "./ribbon/render.js";
export function backStep(){
if(R.active()){R.cancel(); HOOK.prompt(); return "tool"}
if(moreTabsOpen()){toggleMoreTabs(false); return "more"}
const hb=document.querySelector(".helpbot:not([hidden]) .hb-close");
if(hb){hb.click(); return "help"}
try{
const A=document.activeElement;
if(A&&A.blur&&/input|textarea|select/i.test(A.tagName||""))A.blur();
const had=selList().length;
const ev=new KeyboardEvent("keydown",{key:"Escape",bubbles:true,cancelable:true});
if(!document.dispatchEvent(ev))return "esc";
if(had&&!selList().length){HOOK.prompt(); draw(); return "sel"}
}catch(_){}
if(selList().length){setSel([],null); HOOK.prompt(); draw(); return "sel"}
return null;
}
