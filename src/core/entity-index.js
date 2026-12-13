/* ═══ فهرس الكيانات — محوّلُ قراءةٍ فقط ═══ شريحة التنظيم ٥
   نموذجُ الكيانات موجودٌ أصلاً: entreg.js جدولُ الأنواع وents.js سياستُها.
   هذا الملف يضيف **منظوراً موحَّداً** فوقه بلا لمس الحالة ولا صيغة الحفظ:
   كلُّ كيانٍ سطرٌ {k,id,coll,level,layer}. لا يكتب شيئاً، ولا يُغيّر ما
   يُحفَظ — فصيغة civildraft.v1 تبقى كما هي حرفياً. */
import {ORD} from "./entreg.js";

export function entityIndex(S){
 const out=[];
 for(const d of ORD){
  const list=Array.isArray(S&&S[d.coll])?S[d.coll]:[];
  for(const e of list){
   if(!e||e.id==null)continue;
   out.push({k:d.k,id:e.id,coll:d.coll,
    level:Number.isFinite(+e.level)?+e.level:0,
    layer:(e.layer==null||e.layer==="")?null:String(e.layer)});
  }
 }
 return out;
}
/* مجاميع الأنواع — ما يقابل عدّاد الحصر */
export function entityCounts(S){
 const c={};
 entityIndex(S).forEach(r=>{c[r.k]=(c[r.k]||0)+1});
 return c;
}
