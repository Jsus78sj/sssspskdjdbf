import {defTool,TOOLS} from "../tools/registry.js";
import * as R from "../tools/registry.js";
import {runSpec} from "./ribbon/wire.js";
import {HOOK} from "./bus.js";
import {JR,jrText,jrPlan,jrClear,jrCount,jrTainted,jrMute,jrIgnore}
from "../core/journal.js";
import {recActive} from "../core/macros.js";
import {parsePlan,planReady} from "../ai/plan.js";
import {trial,commit,rollback} from "../ai/run.js";
import {setImage as setUnderlayImage,MAX_SRC as UNDERLAY_MAX_SRC}
from "../core/underlay.js";
import {tourStart} from "./tour.js";
import {showReview,copyReviewText} from "./reviewpanel.js";
import {buildDeliveryPackage} from "./package.js";
import {cycleFontScale,fsStep} from "./fontscale.js";
import {nextStepOf} from "../core/nextstep.js";
import {S} from "../core/state.js";
const FLAGS={own:1,nojr:1,noplan:1,steps:[]};
const mk=d=>defTool(Object.assign({},FLAGS,d));
const IDS=[];
export const ACTOF={};
const act=(id,actId,alias,label,hint)=>{
IDS.push(id);
ACTOF[id]=actId;
return mk({id, alias, label, hint,
start(){runSpec({act:actId}); return false}});
};
act("dxf",     "xDxf",       "dxf DXF",                 "تصدير DXF",     "يصدّر DXF من نطاق الطباعة");
act("svg",     "xSvg",       "svg",                     "تصدير SVG",     "يصدّر SVG متّجهاً");
act("png",     "xPng",       "png",                     "تصدير PNG",     "يصدّر PNG بدقة لوحة التصدير");
act("pdf",     "xPdf",       "pdf PDF",                 "تصدير PDF",     "يصدّر PDF 1.4");
act("save",    "xSave",      "save احفظ حفظ",           "حفظ المشروع",   "ينزّل ملف المشروع (Ctrl+S)");
act("open",    "xOpen",      "open افتح فتح_ملف",       "فتح مشروع",     "يفتح ملف مشروع");
act("new",     "fnew",       "new جديد",                "مشروع جديد",    "يفرّغ المشروع (يسأل إن وُجد رسم)");
act("areacsv", "asCsv",      "areacsv مساحات",          "مساحات CSV",    "يصدّر جدول المساحات CSV");
act("opencsv", "osCsv",      "opencsv فتحات",           "فتحات CSV",     "يصدّر جدول الفتحات CSV");
act("inspect", "inspect",    "inspect check عاين افحص", "افحص المخطط",   "يجمع ملاحظات الفاحص (F7)");
act("cleanup", "cleanupDlg", "cleanup purge تنظيف",     "تنظيف المشروع", "يفتح نافذة التنظيف (تقرير قبل الحذف)");
act("dedup",   "dedupDlg",   "dedup overkill تكرار مسح_التكرار", "مسح التكرار",   "يفتح نافذة كشف المكرّرات");
IDS.push("levelMgr");
act("gate",    "gateDlg",    "gate handover تسليم بوابة بوابة_التسليم", "بوابة التسليم", "يفتح فحص التسليم قبل التصدير");
IDS.push("tour");
mk({id:"tour", alias:"tour جوله جولة", label:"جولة",
hint:"يبدأ جولة أول تشغيل",
start(){tourStart(); return false}});
IDS.push("jrcopy","jrreplay","jrclear");
mk({id:"jrcopy", alias:"انسخ_السجل jrcopy", label:"انسخ سجلّ الأوامر",
hint:"ينسخ أسطر السجلّ نصّاً",
start(){
const n=jrCount();
if(!n){HOOK.report("in","سجلّ الأوامر فارغ"); return false}
const cb=typeof navigator!=="undefined"&&navigator.clipboard;
if(cb&&cb.writeText)
cb.writeText(jrText()).then(
()=>HOOK.report("ok",`نُسخ ${n} سطراً${jrTainted()?" · مشوب":""}`),
()=>HOOK.report("er","تعذّر النسخ — المتصفّح منع الحافظة"));
else HOOK.report("er","الحافظة غير متاحة");
return false;
}});
function replayJournal(){
if(R.active()){HOOK.report("wr","أنهِ الأداة الجارية (Esc) قبل إعادة السجلّ"); return false}
if(recActive()){HOOK.report("wr","أوقف تسجيل الماكرو أولاً"); return false}
const n=jrCount();
if(!n){HOOK.report("in","سجلّ الأوامر فارغ"); return false}
if(jrTainted()&&!confirm(`السجلّ مشوب بـ ${jrTainted()} عملية لا يُعبَّر `
+"عنه بسطر. الإعادة ستختلف. متابعة؟"))return false;
const p=parsePlan(jrPlan(),1,JR.max);
if(!planReady(p)){HOOK.report("er","السجلّ غير قابل للإعادة: "
+(p.errs[0]||"سطر غير مفهوم"));return false}
jrMute(1); let r=null;
try{
try{r=trial(p.lines,{stopOnError:1})}finally{jrMute(0)}
if(!r||r.errs){
if(r)rollback(r);
HOOK.report("er","تعذّرت الإعادة — أُرجِع كل شيء");
HOOK.refresh(1);
return false;
}
const made=commit(r,"إعادة سجلّ الأوامر");
HOOK.report("ok",`أُعيد ${r.ran} سطراً · ${made} كياناً — Ctrl+Z يتراجع عنه كلّه`);
HOOK.refresh(1);
return true;
}catch(e){
try{if(r)rollback(r)}catch(_){}
HOOK.report("er",(e&&e.message)||String(e));
HOOK.refresh(1);
return false;
}
}
mk({id:"jrreplay", alias:"اعد_السجل jrreplay", label:"أعد تشغيل السجلّ",
hint:"يُنفَّذ على الحالة الجارية · كلّه أو لا شيء",
start(){queueMicrotask(replayJournal); return false}});
mk({id:"jrclear", alias:"امسح_السجل jrclear", label:"امسح سجلّ الأوامر",
hint:"يبدأ التسجيل من الآن",
start(){jrClear(); HOOK.report("in","مُسح سجلّ الأوامر"); return false}});
IDS.push("review");
mk({id:"review", alias:"راجع review فحص", label:"راجع مخططي",
hint:"تقريرٌ محليّ: مخالفات الكود والفاحص معاً — انقر سطراً لتنتقل إليه",
start(){
const r=showReview();
if(!r){HOOK.report("er","تعذّر عرض التقرير"); return false}
HOOK.report("in",`${r.counts.er} خطأ · ${r.counts.wr} تنبيه · ${r.counts.in} ملاحظة`);
return false;
}});
IDS.push("nextstep");
mk({id:"nextstep", alias:"الخطوة_التالية nextstep next", label:"ما الخطوة التالية؟",
hint:"يقرأ حالة المخطط ويقترح الخطوةَ التالية وينفّذ أداتها",
start(){
const st=nextStepOf(S);
HOOK.report("in",`${st.label} — ${st.why}`);
if(st.cmd&&R.TOOLS[st.cmd])runSpec({cmd:st.cmd});
return false;
}});
IDS.push("uifont");
mk({id:"uifont", alias:"حجم_الخط uifont font", label:"مقياس نصّ الواجهة",
hint:"يكبّر نصّ الواجهة درجةً (٩٠ · ١٠٠ · ١١٠ · ١٢٥٪) ويُحفظ",
start(){
const v=cycleFontScale();
HOOK.report("ok",`مقياس النصّ: ${v}%`);
return false;
}});
IDS.push("package");
mk({id:"package", alias:"حزمة_تسليم package deliver", label:"حزمة التسليم",
hint:"يجمع PDF وDXF وجدول الكميات وتقرير المراجعة في ملفّ ZIP واحد",
start(){
queueMicrotask(()=>{buildDeliveryPackage().catch(e=>
HOOK.report("er","حزمة التسليم: "+((e&&e.message)||e)))});
return false;
}});
export function chooseUnderlay(){
const i=document.createElement("input");
i.type="file"; i.accept="image/*";
i.onchange=()=>{
const f=i.files&&i.files[0]; if(!f)return;
if(f.size>UNDERLAY_MAX_SRC*0.75){
HOOK.report("er",`الصورة ${(f.size/1e6).toFixed(1)} م.ب — الحدّ `
+`${(UNDERLAY_MAX_SRC/1e6).toFixed(0)} م.ب تقريباً`);
return;
}
const r=new FileReader();
r.onload=()=>{setUnderlayImage(String(r.result||""));
HOOK.status("حُمّلت الصورة المرجعية")};
r.onerror=()=>HOOK.report("er","تعذّرت قراءة الصورة");
r.readAsDataURL(f);
};
i.click();
}
IDS.push("underlay");
mk({id:"underlay", alias:"underlay صورة_مرجعية", label:"صورة مرجعية",
hint:"يختار صورة خلفية للتتبّع والمعايرة",
start(){chooseUnderlay(); return false}});
export function ignoreInJournal(ids){
ids.forEach(id=>{
const d=TOOLS[id]; if(!d)return;
jrIgnore(id);
String(d.alias||"").split(/\s+/).filter(Boolean).forEach(jrIgnore);
});
}
ignoreInJournal(IDS);
