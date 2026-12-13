import {haptic} from "../platform/index.js";
let pad=null, target=null, onApply=null, open=false;
export const kpCoarse=()=>typeof matchMedia!=="undefined"
&&matchMedia("(pointer:coarse)").matches;
const isField=el=>!!(el&&el.dataset&&el.dataset.tm!==undefined);
export const kpTarget=()=>target;
export const kpOpen=()=>open;
const KEYS=[
["7","٧"],["8","٨"],["9","٩"],["BS","⌫"],
["4","٤"],["5","٥"],["6","٦"],["CL","مسح"],
["1","١"],["2","٢"],["3","٣"],["-","−"],
["0","٠"],[".","."],["GO","طبّق"],
];
function build(){
pad=document.createElement("div");
pad.className="tbPad"; pad.setAttribute("role","group");
pad.setAttribute("aria-label","لوحة الأرقام");
pad.dir="ltr";
pad.innerHTML=KEYS.map(([v,n])=>{
const cls=v==="GO"?"kp-go":(v==="BS"||v==="CL"||v==="-")?"kp-fn":"";
return `<button type="button" data-kp="${v}" class="${cls}"`
+` aria-label="${v==="BS"?"مسح آخر رقم":v==="CL"?"مسح الحقل":v==="GO"?"طبّق القياس":n}">${n}</button>`;
}).join("");
pad.addEventListener("pointerdown",e=>{
if(e.target.closest&&e.target.closest("[data-kp]"))e.preventDefault();
});
pad.addEventListener("click",e=>{
const b=e.target.closest&&e.target.closest("[data-kp]");
if(!b)return;
e.preventDefault();
press(b.dataset.kp);
});
return pad;
}
function press(k){
if(k==="GO"){ try{haptic("tap")}catch(_){}
if(onApply)onApply(); return }
if(!isField(target))return;
const el=target;
if(k==="BS")el.value=el.value.slice(0,-1);
else if(k==="CL")el.value="";
else if(k==="-")el.value=el.value.startsWith("-")
?el.value.slice(1):"-"+el.value;
else if(k==="."){ if(!el.value.includes("."))el.value+="." }
else el.value+=k;
el.dispatchEvent(new Event("input",{bubbles:true}));
try{haptic("tap")}catch(_){}
}
export function kpFocus(el){
if(!kpCoarse()||!isField(el))return false;
target=el; open=true;
return true;
}
export function kpSeat(box){
if(!box)return false;
box.querySelectorAll("[data-tm]").forEach(el=>{
el.setAttribute("inputmode",kpCoarse()?"none":"decimal");
});
if(!open)return false;
if(!pad)build();
const tbB=box.querySelector(".tbB");
if(pad.parentNode!==box)box.insertBefore(pad,tbB||null);
return true;
}
export function kpBlur(el){
if(el&&el===target)target=null;
}
export function kpHide(){
open=false; target=null;
if(pad&&pad.parentNode)pad.parentNode.removeChild(pad);
return true;
}
export function initKeypad(hooks){
onApply=hooks&&hooks.onApply||null;
return true;
}
