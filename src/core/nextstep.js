/* ═══ «الخطوة التالية» ═══
   سؤالٌ واحدٌ يتكرّر على كل مبتدئ: «رسمت غرفة… وبعد؟». الترتيبُ هنا
   مشتقٌّ من الحالة نفسها لا من قائمةٍ ثابتة: أوّلُ نقصٍ في دورة العمل
   هو الاقتراح. وكلُّ اقتراحٍ يحمل معرّفَ الأداة التي تُنجزه، فينفّذه
   المستخدمُ بنقرةٍ لا بحثاً في الشريط.

   خالصٌ بلا DOM: يُختبر على Node، والواجهةُ (appcmds) تنادي وتنفّذ. */

const NEED=(key,label,cmd,why)=>({key,label,cmd,why});

export function nextStepOf(S){
 const n={
  walls:(S.walls||[]).length, opens:(S.opens||[]).length,
  areas:(S.areas||[]).length, dims:(S.dims||[]).length,
  cols:(S.cols||[]).length, sheets:(S.sheets||[]).length,
 };
 if(!n.walls) return NEED("room","ارسم أوّل غرفة","room",
  "لا جدرانَ بعد — «غرفة» ترسم أربعةَ جدرانٍ بنقرتين");
 if(!n.opens) return NEED("open","أضف باباً أو شباكاً","door",
  `${n.walls} جداراً بلا فتحة — الفتحةُ تُنشأ على جدارٍ موجود`);
 if(!n.dims) return NEED("dim","أضف أبعاداً","dim",
  "بلا أبعادٍ لا يصلح المخطط للتسليم");
 if(!n.sheets) return NEED("sheet","أنشئ ورقة طباعة","addsheet",
  "الورقةُ ما يُصدَّر PDF");
 return NEED("review","راجع ثم صدّر","review",
  "المخططُ مكتملٌ للدورة الأساسية — الفحصُ يقول ما بقي");
}
