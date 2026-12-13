import "../core/state.js";
import * as R from "../tools/registry.js";
import {icon} from "./icons.js";
import {UIS} from "./store.js";
import {HOOK} from "./bus.js";
import {escapeHtml as esc} from "../core/escape.js";
const $=s=>document.querySelector(s);
const ic=(n,s)=>UIS.icons?icon(n,s||15):"";
export const BAR=[
{cmd:"",       label:"تحديد", title:"Esc", ico:"select"},
{cmd:"sel",    label:"تحديد بالمعرّف",title:"SE", ico:"selid"},
{sp:1},
{cmd:"wall",   label:"جدار",   title:"W",  ico:"wall"},
{cmd:"rect",   label:"مستطيل", title:"R",  ico:"rect"},
{cmd:"col",    label:"عمود",   title:"K",  ico:"col"},
{cmd:"gridcols",label:"أعمدة المحاور",title:"GK", ico:"gridcols"},
{sp:1},
{cmd:"door",   label:"باب",    title:"D",  ico:"door"},
{cmd:"win",    label:"شباك",   title:"N",  ico:"window"},
{cmd:"opening",label:"فتحة",   title:"OP", ico:"opening"},
{cmd:"niche",  label:"كوّة",    title:"",   ico:"niche"},
{sp:1},
{cmd:"stair",  label:"درج",    title:"ST", ico:"stair"},
{cmd:"wc",     label:"كرسي",   title:"",   ico:"wc"},
{cmd:"lav",    label:"مغسلة",  title:"",   ico:"lav"},
{cmd:"shower", label:"دُش",     title:"",   ico:"shower"},
{cmd:"sink",   label:"مجلى",   title:"",   ico:"sink"},
{sp:1},
{cmd:"room",   label:"غرفة",  title:"A",  ico:"area"},
{cmd:"arearef",label:"حدّث",    title:"AR", ico:"arearef"},
{sp:1},
{cmd:"move",   label:"نقل",    title:"M",  ico:"move"},
{cmd:"copy",   label:"نسخ",    title:"CP", ico:"copy"},
{cmd:"rotate", label:"دوران",  title:"RO", ico:"rotate"},
{cmd:"mirror", label:"مرآة",   title:"MR", ico:"mirror"},
{cmd:"offset", label:"إزاحة",  title:"OF", ico:"offset"},
{sp:1},
{cmd:"break",  label:"قطع",    title:"BR", ico:"brk"},
{cmd:"divide", label:"قسمة",   title:"DV", ico:"divide"},
{cmd:"trim",   label:"قصّ",     title:"TR", ico:"trim"},
{cmd:"extend", label:"تمديد",  title:"EX", ico:"extend"},
{cmd:"stretch",label:"شدّ",     title:"STR",ico:"stretch"},
{cmd:"weld",   label:"لحم",    title:"WL", ico:"weld"},
{cmd:"match",  label:"مطابقة", title:"MA", ico:"match"},
{sp:1},
{cmd:"dim",    label:"بُعد",    title:"D1", ico:"dim"},
{cmd:"chain",  label:"سلسلة",  title:"CH", ico:"chain"},
{cmd:"text",   label:"نصّ",     title:"T",  ico:"text"},
{cmd:"lead",   label:"قائد",   title:"LE", ico:"lead"},
{cmd:"level",  label:"منسوب",  title:"LV", ico:"level"},
{cmd:"axis",   label:"محور",   title:"AX", ico:"axis"},
{sp:1},
{cmd:"measure",label:"قياس",   title:"MI", ico:"measure"},
{cmd:"@insp",  label:"افحص",   title:"F7", ico:"inspect"}
];
let TBTN=null, lastCur=null;
export function buildTools(){
$("#tools").innerHTML=BAR.map(b=>b.sp?`<span class="sp"></span>`
:`<button data-cmd="${esc(b.cmd)}" title="${esc(b.title||"")}">`
+`${ic(b.ico)}<span>${esc(b.label)}</span></button>`).join("")
+`<span class="gap"></span>`
+`<button id="bLall" title="Ctrl+Shift+L">${ic("layers")}`
+`<span>أظهر الكل</span></button>`
+`<button id="bUndo" title="تراجع · Ctrl+Z" aria-label="تراجع"`
+` class="ico">${ic("undo")||"↶"}</button>`
+`<button id="bRedo" title="إعادة · Ctrl+Shift+Z" aria-label="إعادة"`
+` class="ico">${ic("redo")||"↷"}</button>`
+`<button id="bFit" title="ملاءمة العرض">${ic("fit")}`
+`<span>ملاءمة</span></button>`
+`<button id="bHelp" title="المساعدة · F1" aria-label="المساعدة"`
+` class="ico">${ic("help")||"؟"}</button>`;
TBTN=null; lastCur=null;
}
export function syncTools(){
if(!TBTN)TBTN=[...document.querySelectorAll("#tools [data-cmd]")];
const cur=R.active()?R.T.def.id:"";
if(cur===lastCur)return;
lastCur=cur;
TBTN.forEach(b=>b.classList.toggle("on",b.dataset.cmd===cur));
}
const visFields=d=>{
const o=R.OPT[d.id]||{};
return (d.opts||[]).filter(f=>!f.when||f.when(o));
};
export const OPT_VIS=3;
function unitsOf(d){
const U=[], byGrp=new Map();
for(const f of visFields(d)){
if(!f.grp){U.push({grp:null,label:f.label,fields:[f]}); continue}
let u=byGrp.get(f.grp);
if(!u){u={grp:f.grp,label:f.grpLabel||f.grp,fields:[]};
byGrp.set(f.grp,u); U.push(u)}
u.fields.push(f);
}
return U;
}
export const headUnits=d=>unitsOf(d).slice(0,OPT_VIS);
export const tailUnits=d=>unitsOf(d).slice(OPT_VIS);
const changed=(f,o)=>{
if(f.def===undefined)return false;
const a=o[f.k], b=f.def;
if(f.type==="chk")
return (a===1||a===true||a==="1")!==(b===1||b===true||b==="1");
return String(a==null?"":a)!==String(b==null?"":b);
};
export const tailChanged=d=>{
if(!d)return 0;
const o=R.OPT[d.id]||{};
return tailUnits(d).flatMap(u=>u.fields).filter(f=>changed(f,o)).length;
};
const sigOf=d=>d?(d.id+"|"+visFields(d).map(f=>f.k).join(",")):"";
let barSig=null;
let moreOpen=false;
let fold=true, foldTool=null;
const valTxt=(f,v)=>{
if(v==null||v==="")v=f.def;
if(f.type==="chk")return (v===1||v===true||v==="1")?f.label:"";
if(f.type==="sel"){
const it=itemsOf(f).find(([iv])=>String(iv)===String(v));
return it?String(it[1]):String(v==null?"":v);
}
return String(v==null?"":v);
};
export function foldSummary(d){
if(!d)return "";
const o=R.OPT[d.id]||{};
return headUnits(d).flatMap(u=>u.fields)
.map(f=>valTxt(f,o[f.k])).filter(Boolean).slice(0,3).join(" · ");
}
export const isFolded=()=>fold;
export function setFold(on){
fold=!!on;
const box=$("#optbar");
if(box&&box.childElementCount){
box.dataset.fold=fold?"1":"0";
const b=box.querySelector("#obFold");
if(b)b.setAttribute("aria-expanded",String(!fold));
}
if(fold&&moreOpen)toggleMore(false);
return fold;
}
const itemsOf=f=>{
if(typeof f.items!=="function")return f.items||[];
try{
const r=f.items();
return Array.isArray(r)?r:[];
}catch(e){return []}
};
function ctlOf(f,v){
const tag=`data-ok="${esc(f.k)}"`;
const ky=` data-key="${esc(f.k)}"`;
if(f.type==="sel"&&f.seg)
return `<span class="of"${ky}><span>${esc(f.label)}</span>`
+`<span class="seg" role="radiogroup" aria-label="${esc(f.label)}">`
+itemsOf(f).map(([iv,it])=>{
const on=String(iv)===String(v);
return `<button type="button" role="radio" data-seg="${esc(f.k)}"`
+` data-v="${esc(iv)}" aria-checked="${on}"`
+`${on?' class="on"':""}>${esc(it)}</button>`;
}).join("")+`</span></span>`;
if(f.type==="sel")
return `<span class="of"${ky}><span>${esc(f.label)}</span>`
+`<select ${tag}>`
+itemsOf(f).map(([iv,it])=>`<option value="${esc(iv)}"`
+`${String(iv)===String(v)?" selected":""}>${esc(it)}</option>`)
.join("")+`</select></span>`;
if(f.type==="chk")
return `<label class="chk"${ky}><input type="checkbox" ${tag}`
+`${(v===1||v===true||v==="1")?" checked":""}> `
+`${esc(f.label)}</label>`;
if(f.type==="num")
return `<span class="of"${ky}><span>${esc(f.label)}</span>`
+`<input class="num" type="number" inputmode="decimal" ${tag} `
+`value="${esc(v)}" step="0.1"></span>`;
const numeric=f.type!=="text";
return `<span class="of"${ky}><span>${esc(f.label)}</span>`
+`<input class="num" type="text"`
+(numeric?` inputmode="decimal"`:"")
+` ${tag} value="${esc(v)}"></span>`;
}
function unitOf(u,o){
if(!u.grp)return ctlOf(u.fields[0],o[u.fields[0].k]);
return `<span class="of grp" role="group" aria-label="${esc(u.label)}">`
+`<span>${esc(u.label)}</span>`
+u.fields.map(f=>ctlOf(f,o[f.k])).join("")+`</span>`;
}
export function buildOptbar(){
const box=$("#optbar");
if(!box)return;
const d=R.T.def;
barSig=sigOf(d);
if(!d){
box.innerHTML="";
foldTool=null;
return;
}
if(foldTool!==d.id){fold=true; foldTool=d.id}
const o=R.OPT[d.id]||{};
const tail=tailUnits(d), ch=tailChanged(d);
const sum=foldSummary(d);
box.dataset.fold=fold?"1":"0";
box.innerHTML=`<span class="tl">${esc(d.label)}</span>`
+(visFields(d).length||d.hint
?`<button type="button" id="obFold" aria-expanded="${!fold}"`
+` aria-label="خيارات ${esc(d.label)}">`
+`<span class="sm">${esc(sum||"الخيارات")}</span>`
+`<span class="cv" aria-hidden="true">▾</span></button>`:"")
+headUnits(d).map(u=>unitOf(u,o)).join("")
+(tail.length?`<button type="button" id="okMore"`
+` aria-expanded="${moreOpen}" aria-controls="okPop"`
+` aria-label="المزيد من خيارات ${esc(d.label)}"`
+(ch?' class="chg"':"")
+` title="باقي الخيارات (${tail.length})">${ic("gear")||"⚙"}`
+`<span>المزيد</span>`
+`<span class="n">${tail.length}</span>`
+`<span class="dot" aria-hidden="true"></span>`
+`<span class="u-sr" id="okChg">${ch?ch+" خيارٌ مُغيَّرٌ عن افتراضه":""}</span>`
+`</button>`
+`<div id="okPop" class="okPop${moreOpen?" on":""}" role="group"`
+` aria-label="باقي خيارات ${esc(d.label)}"`
+`${moreOpen?"":" hidden"}>`
+tail.map(u=>unitOf(u,o)).join("")+`</div>`:"")
+(d.hint?`<span class="hint">${esc(d.hint)}</span>`:"");
}
export function syncOptbar(){
const d=R.T.def;
if(sigOf(d)!==barSig){buildOptbar(); return}
if(!d)return;
const box=$("#optbar");
if(!box)return;
const o=R.OPT[d.id]||{};
const A=document.activeElement;
const fb=box.querySelector("#obFold .sm");
if(fb){
const t=foldSummary(d)||"الخيارات";
if(fb.textContent!==t)fb.textContent=t;
}
const mb=box.querySelector("#okMore");
if(mb){
const ch=tailChanged(d);
if(mb.classList.contains("chg")!==(ch>0))mb.classList.toggle("chg",ch>0);
const sr=box.querySelector("#okChg");
const txt=ch?ch+" خيارٌ مُغيَّرٌ عن افتراضه":"";
if(sr&&sr.textContent!==txt)sr.textContent=txt;
}
box.querySelectorAll("[data-seg]").forEach(b=>{
const on=String(o[b.dataset.seg])===b.dataset.v;
if(b.classList.contains("on")!==on){
b.classList.toggle("on",on);
b.setAttribute("aria-checked",String(on));
}
});
box.querySelectorAll("[data-ok]").forEach(el=>{
if(el===A)return;
const v=o[el.dataset.ok];
if(el.type==="checkbox"){
const on=(v===1||v===true||v==="1");
if(el.checked!==on)el.checked=on;
return;
}
const s=String(v==null?"":v);
if(el.value!==s)el.value=s;
});
}
function applyOpt(k,v){
if(!k||!R.T.def)return;
R.setOpt(R.T.def.id,k,v);
syncOptbar();
HOOK.prompt();
HOOK.defs();
}
$("#optbar").addEventListener("change",e=>{
const k=e.target.dataset.ok;
if(!k)return;
applyOpt(k,(e.target.type==="checkbox")?(e.target.checked?1:0)
:e.target.value);
});
$("#optbar").addEventListener("click",e=>{
const b=e.target.closest&&e.target.closest("[data-seg]");
if(!b)return;
applyOpt(b.dataset.seg,b.dataset.v);
});
function toggleMore(on){
const b=$("#okMore"), pop=$("#okPop");
if(!b||!pop)return;
moreOpen=(on===undefined)?!moreOpen:!!on;
b.setAttribute("aria-expanded",String(moreOpen));
pop.classList.toggle("on",moreOpen);
if(moreOpen)pop.removeAttribute("hidden"); else pop.setAttribute("hidden","");
}
$("#optbar").addEventListener("click",e=>{
const b=e.target.closest&&e.target.closest("#okMore");
if(!b)return;
toggleMore();
});
$("#optbar").addEventListener("click",e=>{
const b=e.target.closest&&e.target.closest("#obFold");
if(!b)return;
setFold(!fold);
});
document.addEventListener("pointerdown",e=>{
const t=e.target;
if(!fold&&t&&t.id==="cv")setFold(true);
if(!moreOpen)return;
if(t.closest&&(t.closest("#okPop")||t.closest("#okMore")))return;
toggleMore(false);
},true);
$("#optbar").addEventListener("keydown",e=>{
if(e.key==="Escape"){
if(moreOpen&&e.target.closest&&e.target.closest("#okPop")){
toggleMore(false);
const b=$("#okMore"); if(b)b.focus();
e.stopPropagation();
return;
}
e.target.blur(); return;
}
e.stopPropagation();
});
