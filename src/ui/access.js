/* ═══ الوصولُ والأداءُ: تباينٌ عالٍ · اهتزازُ التأكيد · رسمٌ سريع ═══
   ثلاثةُ مفاتيحَ كانت في الخطّة ولم تكن في البرنامج، وكلُّها من مكانٍ
   واحدٍ: الحالةُ في UIS (فيُحفَظ ويعود)، والتطبيقُ هنا.

   ولا سمةَ style تُكتَب في HTML — CSP يحجبها. التباينُ يُبدَّل بسمة
   `data-hc` على الجذر، والرسمُ السريعُ بعلامةٍ يقرؤها الرسّام. */
import {UIS,saveUI} from "./store.js";
import {haptic} from "../platform/index.js";

const root=()=>typeof document!=="undefined"?document.documentElement:null;

export const hcOn=()=>!!+UIS.hc;
export function applyHC(v){
 const r=root(); if(!r)return hcOn();
 if(v==null)v=hcOn()?1:0;
 try{
  if(v)r.dataset.hc="1"; else delete r.dataset.hc;
 }catch(e){/* بيئةٌ بلا DOM: لا شيءَ يُضبَط */}
 return !!v;
}
export function toggleHC(){
 UIS.hc=hcOn()?0:1;
 saveUI(); applyHC();
 return hcOn();
}

/* ═══ اهتزازُ التأكيد ═══
   على الهاتف لا مؤشّرَ بصريٌّ موثوق (شمسُ الموقع، قفّاز) — فالحفظُ
   والتصديرُ يُقالان باليد. والافتراضي مُشغَّل، ويُطفَأ من الإعداد. */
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

/* ═══ وضعُ الرسم السريع ═══
   التهشيرُ والتعبئةُ أغلى ما في الإطار، ولا يُقرأ في لمحة. حين يُشغَّل
   الوضعُ يُسقَط الاثنان من الرسم (البياناتُ كما هي — عرضٌ لا تعديل)،
   فتُسلَّس الحركةُ على المخطّطات الثقيلة. والتصديرُ لا يتأثّر: مسارُه
   يقرأ الحالةَ لا هذه العلامة. */
export const fastOn=()=>!!+UIS.fast;
export function toggleFast(){
 UIS.fast=fastOn()?0:1;
 saveUI();
 return fastOn();
}
/* يقرؤها الرسّام قبل كلّ إطار */
export const skipFill=()=>fastOn();
