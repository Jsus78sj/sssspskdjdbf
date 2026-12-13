import {resize} from "./canvas.js";
import {keepObserver} from "../core/delegate.js";
export function isDesktopSiteOnPhone(w=innerWidth,h=innerHeight,sc=screen,coarse=matchMedia("(pointer:coarse)").matches){
const lo=Math.min(sc.width||9999,sc.height||9999), hi=Math.max(sc.width||0,sc.height||0)||lo;
const cur=(h>=w)?lo:hi;
return !!coarse&&lo<=600&&w>768&&w>cur*1.15;
}
function sync(){
document.documentElement.classList.toggle("dsk-on-phone",isDesktopSiteOnPhone());
}
function stageBot(){
const st=document.getElementById("stage");
if(!st||!st.getBoundingClientRect)return;
const h=(window.innerHeight||0)-st.getBoundingClientRect().bottom;
try{document.documentElement.style.setProperty("--stageBot",Math.max(0,Math.round(h))+"px")}catch(e){}
}
const SHORT="(max-height:500px) and (orientation:landscape) and (pointer:coarse)";
export function peekFor(t){
if(!t||!t.closest)return null;
if(t.closest(".rbTab"))return true;
if(t.closest("#rbPanes [data-cmd],#rbPanes [data-act],#rbPanes [data-tool]"))return false;
if(t.closest("#ribbon"))return null;
return false;
}
function wirePeek(){
if(typeof document==="undefined"||!document.addEventListener)return;
document.addEventListener("click",e=>{
if(!matchMedia(SHORT).matches)return;
const v=peekFor(e.target);
if(v===null)return;
setTimeout(()=>document.documentElement.classList.toggle("rbPeek",v),0);
},true);
}
export function initViewport(){
sync(); stageBot(); wirePeek();
addEventListener("resize",()=>{sync(); stageBot()});
addEventListener("orientationchange",()=>setTimeout(()=>{sync();resize()},200));
const st=document.getElementById("stage");
if(st&&typeof ResizeObserver!=="undefined"){
let raf=0;
keepObserver("stage",new ResizeObserver(()=>{
if(raf)return;
raf=requestAnimationFrame(()=>{raf=0; resize(); stageBot()});
})).observe(st);
}
if(window.visualViewport)
visualViewport.addEventListener("resize",()=>resize());
}
