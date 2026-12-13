import {S} from "../core/state.js";
import {Mx,Mu,m3,deg,clamp,unitLabel} from "../core/units.js";
import {angOf,lenOf} from "../core/coords.js";
import * as R from "../tools/registry.js";
import {V,W2S,draw} from "./canvas.js";
import {HOOK} from "./bus.js";
import {jrAdd} from "../core/journal.js";
import {escapeHtml as esc} from "../core/escape.js";
const $=s=>document.querySelector(s);
let SIG=null, IDX=0, EDIT=[0,0];
export const dynOn=()=>!!+S.rb.dyn;
export function fieldsOf(st){
if(!st||st.ent||st.text||st.confirm)return null;
if(st.ang)return [{k:"a",n:"الزاوية",u:"°"}];
return R.baseOf()
? [{k:"L",n:"الطول",u:unitLabel()},{k:"a",n:"الزاوية",u:"°"}]
: [{k:"x",n:"س",u:unitLabel()},{k:"y",n:"ص",u:unitLabel()}];
}
function build(F,sig){
const box=$("#dynBox");
box.innerHTML=F.map((f,i)=>
`<span class="dF"><label for="dyn${i}">${esc(f.n)}</label>`
+`<input id="dyn${i}" class="num" type="text" data-df="${i}"`
+` spellcheck="false" autocomplete="off" inputmode="decimal">`
+`<span class="du">${esc(f.u)}</span></span>`).join("")
+`<span class="dK" hidden>⟨مقفل⟩</span>`;
SIG=sig; IDX=0; EDIT=F.map(()=>0);
}
const inp=i=>$(`#dynBox [data-df="${i}"]`);
function place(g){
const box=$("#dynBox");
const s=W2S(g[0],g[1]);
const w=box.offsetWidth||190, h=box.offsetHeight||30;
const x=clamp(s[0]+18,2,Math.max(2,V.w-w-4));
const y=clamp(s[1]+14,2,Math.max(2,V.h-h-4));
box.style.transform=`translate(${Math.round(x)}px,`
+`${Math.round(y)}px)`;
}
function fill(F,g){
const b=R.baseOf();
F.forEach((f,i)=>{
const el=inp(i);
if(!el||el===document.activeElement||EDIT[i])return;
let v="";
if(f.k==="L")v=b?((lenOf(b,g)/1000).toFixed(3)):"";
else if(f.k==="a")v=b?(angOf(b,g).toFixed(1)):"";
else if(f.k==="x")v=(g[0]/1000).toFixed(3);
else if(f.k==="y")v=(g[1]/1000).toFixed(3);
if(el.value!==v)el.value=v;
});
const kk=$("#dynBox .dK");
if(kk){
const L=(R.T.lenLock!=null), A=(R.T.lock!=null);
kk.hidden=!(L||A);
if(!kk.hidden)kk.textContent="⟨"
+(L?`طول ${m3(R.T.lenLock)}`:"")+(L&&A?" · ":"")
+(A?`زاوية ${R.T.lock}°`:"")+"⟩";
}
}
export function hideDyn(){
const box=$("#dynBox");
if(box&&!box.hidden){
box.hidden=true;
EDIT=EDIT.map(()=>0);
}
}
export function syncDyn(){
const box=$("#dynBox");
if(!box)return;
if(!dynOn()||!R.active()){hideDyn(); return}
const F=fieldsOf(R.step());
const g=R.T.ghost;
if(!F||!g){hideDyn(); return}
const sig=F.map(f=>f.k).join(",");
if(sig!==SIG)build(F,sig);
box.hidden=false;
place(g);
fill(F,g);
}
const val=i=>{
const el=inp(i);
return el?String(el.value||"").trim():"";
};
export function composeVals(F,V){
const v=i=>String((V&&V[i])==null?"":V[i]).trim();
if(!F||!F.length)return "";
if(F.length===1&&F[0].k==="a")return v(0);
if(F[0].k==="x"){
const x=v(0), y=v(1);
if(!x&&!y)return "";
return `${x||"0"},${y||"0"}`;
}
const L=v(0), a=v(1);
if(L&&a)return `@${L}<${a}`;
if(L)return L;
if(a)return `<${a}`;
return "";
}
const compose=F=>composeVals(F,F.map((_,i)=>val(i)));
function commit(){
const F=fieldsOf(R.step());
if(!F)return false;
const s=compose(F);
if(!s){jrAdd("enter"); R.enter(); return true}
R.lockLen(null);
R.T.lock=null;
EDIT=EDIT.map(()=>0);
jrAdd(s);
R.feedText(s);
HOOK.prompt(); draw();
return true;
}
function lockField(i){
const F=fieldsOf(R.step());
if(!F||!F[i])return;
const v=val(i);
if(!v)return;
if(F[i].k==="L"){
const mm=Mu(v);
if(mm==null){HOOK.report("wr",`«${v}» دي مش طول مفهوم — اكتب رقم واضح`); return}
R.lockLen(mm);
}
else if(F[i].k==="a")R.lockAng(deg(parseFloat(v)||0));
}
function clearAll(){
const F=fieldsOf(R.step())||[];
F.forEach((f,i)=>{const el=inp(i); if(el)el.value=""});
EDIT=EDIT.map(()=>0);
R.lockLen(null);
R.lockAng(null);
}
export function dynRoute(ch){
if(!dynOn()||!R.active())return false;
const box=$("#dynBox");
if(!box||box.hidden)return false;
if(!/^[0-9.\-٠-٩۰-۹]$/.test(ch))return false;
const el=inp(IDX)||inp(0);
if(!el)return false;
el.focus();
el.value=ch;
EDIT[IDX]=1;
try{el.setSelectionRange(ch.length,ch.length)}catch(e){}
return true;
}
export function wireDyn(){
const box=$("#dynBox");
if(!box)return false;
box.addEventListener("input",e=>{
const i=+e.target.dataset.df;
if(isFinite(i))EDIT[i]=e.target.value?1:0;
});
box.addEventListener("keydown",e=>{
const i=+e.target.dataset.df;
const F=fieldsOf(R.step())||[];
if(e.key==="Enter"){
e.preventDefault(); e.stopPropagation();
commit();
return;
}
if(e.key==="Tab"){
e.preventDefault(); e.stopPropagation();
if(!e.shiftKey)lockField(i);
if(F.length<2)return;
const j=(i+(e.shiftKey?-1:1)+F.length)%F.length;
IDX=j;
const n=inp(j);
if(n){n.focus(); n.select()}
return;
}
if(e.key==="Escape"){
e.stopPropagation();
const dirty=val(0)||val(1)||R.T.lock!=null||R.T.lenLock!=null;
if(dirty){
e.preventDefault();
clearAll();
HOOK.prompt(); draw();
return;
}
const cv=document.getElementById("cv");
if(cv)cv.focus();
return;
}
if(e.key==="ArrowUp"||e.key==="ArrowDown")return;
e.stopPropagation();
});
box.addEventListener("focusin",e=>{
const i=+e.target.dataset.df;
if(isFinite(i))IDX=i;
});
return true;
}
