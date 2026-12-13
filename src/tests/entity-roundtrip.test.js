/* ═══ شريحة التنظيم ٥: الصيغة لا تتغيّر · الفهرس الموحَّد صحيح ═══
   ١) ذهابٌ وعودة: كلُّ قالبٍ مبنيّ → snapshot → JSON → loadState → snapshot
      يعطي المحتوى نفسَه، والدورة الثانية ثابتة (idempotent).
   ٢) فهرس الكيانات (قراءةٌ فقط) يغطّي كلَّ مجموعةٍ في الجدول بعددها.
   التشغيل: node src/tests/entity-roundtrip.test.js */
import {shim,shimCanvas,shimDOM,toolRig,group,ok,eq,summary} from "./harness.js";
import {readdirSync} from "node:fs";
import {fileURLToPath} from "node:url";
shim(); shimCanvas(); shimDOM();
const HERE=fileURLToPath(new URL(".",import.meta.url));
const ST=await import("../core/state.js");
for(const f of readdirSync(HERE+"../tools").filter(f=>f.endsWith(".js")))await import(`../tools/${f}`);
const R=await import("../tools/registry.js");
const EN=await import("../core/ents.js");
const RN=await import("../core/render.js");
const TP=await import("../core/templates.js");
await import("../tools/showcase.js");
await import("../tools/tplscript.js");
const rig=toolRig(R,{hit:(x,y,k)=>EN.hitTest(x,y,250,k),invalidate:()=>RN.invalidate()});
const EI=await import("../core/entity-index.js");
const ER=await import("../core/entreg.js");
const S=ST.S;
const strip=o=>JSON.parse(JSON.stringify(o));
const fresh=()=>{ST.newState(); ST.ensureShape(); ST.clearHistory(); TP.installDefaults(); rig.clear()};

const names=TP.templateList().map(t=>t.name);
group("القوالب موجودة للاختبار",()=>{ok(names.length>=1,`قوالب: ${names.join("،")}`)});

for(const name of names){
 group(`ذهابٌ وعودة: ${name}`,()=>{
  fresh();
  let built=true;
  try{const r=TP.apply(name); built=!(r&&r.ok===false)}catch(e){built=false}
  ok(built,"بُني");
  const A=strip(ST.snapshot());
  const json=JSON.stringify(A);
  ST.loadState(JSON.parse(json),true);
  const B=strip(ST.snapshot());
  eq(JSON.stringify(B),json,"الحفظ بعد التحميل يطابق الأصل حرفياً");
  ST.loadState(JSON.parse(JSON.stringify(B)),true);
  eq(JSON.stringify(strip(ST.snapshot())),json,"والدورة الثانية ثابتة");
  const idx=EI.entityIndex(S);
  const total=ER.ORD.reduce((a,d)=>a+((S[d.coll]||[]).length),0);
  eq(idx.length,total,"الفهرس يغطّي كلَّ كيانات الجدول");
  ok(idx.every(r=>r.k&&r.id!=null),"لكل سطرٍ نوعٌ ومعرّف");
  eq(new Set(idx.map(r=>r.k+":"+r.id)).size,idx.length,"لا معرّفٌ مكرّرٌ ضمن النوع");
 });
}
group("الفهرس لا يكتب",()=>{
 fresh();
 const before=JSON.stringify(strip(ST.snapshot()));
 EI.entityIndex(S); EI.entityCounts(S);
 eq(JSON.stringify(strip(ST.snapshot())),before,"الحالة كما هي");
 eq(EI.entityIndex(null).length,0,"حالةٌ فارغة آمنة");
});
summary();
