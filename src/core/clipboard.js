/* ═══ حافظةُ الكيانات ═══
   نسخٌ ولصقٌ وتكرارٌ داخل المشروع (Ctrl+C / X / V / Ctrl+Shift+D).

   القرار: لا تُخزَّن الكياناتُ نفسُها بل معرّفاتُها. والنسخُ الفعليّ
   يمرّ من copyAll في core/modify.js — نفسُ المسار الذي تستعمله أداةُ
   «نسخ» والمصفوفات، فلا قاعدةَ ثانية لإعادة الترقيم وربط الفتحات
   بجدرانها تنحرف عن الأولى.

   ولأنّ المخزونَ معرّفاتٌ لا نسخٌ حيّة، فإن حُذف الأصلُ بين النسخ
   واللصق لم يُلصَق شيء (grab يُصفّي ما لم يبقَ) — وهو السلوكُ الصحيح:
   لصقُ كياناتٍ لم تعد موجودة يعني معرّفاتٍ معلّقة في المشروع.

   لا DOM هنا: الواجهةُ تنادي، وهذا يُقرِّر. */
import {grab,copyAll} from "./modify.js";

/* إزاحةُ اللصق الافتراضية (مم) — نصفُ مترٍ قُطرياً: النسخةُ ظاهرةٌ
   فوراً ولا تنطبق على الأصل فيبدو أنّ شيئاً لم يحدث. */
export const CB_OFFSET=500;

let CB=[];

/* الفتحةُ لا تُنسَخ وحدها: s نسبيٌّ يتبع جدارَه، ونسخُها منفردةً
   يخلق فتحةً بلا جدار. تُنسَخ مع جدارها عبر withOpens. */
export const cbCopy=list=>{
 CB=(list||[]).filter(s=>s&&s.k&&s.k!=="open"&&s.id!=null)
  .map(s=>({k:s.k,id:s.id}));
 return CB.length;
};
export const cbCount=()=>CB.length;
export const cbItems=()=>CB.map(s=>({k:s.k,id:s.id}));

/* اللصقُ يُعيد {walls,opens,made} كما يعيدها copyAll، أو null إن لم
   يبقَ شيءٌ يُلصَق (حافظةٌ فارغة أو أصلٌ محذوف). */
export function cbPaste(dx,dy,withOpens=1){
 if(!CB.length)return null;
 const G=grab(CB);
 if(!G.length)return null;
 const r=copyAll(G,dx,dy,1,withOpens);
 return (r&&r.made&&r.made.length)?r:null;
}

/* التكرارُ الفوريّ: لا يمسّ الحافظةَ المحفوظة — من ضغط Ctrl+Shift+D
   وهو حافظٌ شيئاً آخر لا يفقد حافظته. */
export function cbDup(list,dx,dy,withOpens=1){
 const keep=CB;
 try{
  if(!cbCopy(list))return null;
  return cbPaste(dx,dy,withOpens);
 }finally{CB=keep}
}
