/* ═══ حزمة التسليم ═══ PDF + DXF + BOQ + تقرير المراجعة في ملفٍ واحد
   بدل أربعة تنزيلاتٍ متفرّقة يضيع أحدُها.

   القرار: التجميعُ هنا (خالصاً بلا DOM ولا قماش) والبناءُ في ui/package.js
   — فتُختبر الحزمة في Node بلا متصفّح، ويبقى الملفُّ نفسه هو ما يُبنى
   في المتصفّح حرفياً.

   وZIP موجودٌ أصلاً (io/zip.js، STORE، أسماء UTF-8) — لا كاتبَ ثانٍ. */
import {createZip} from "./zip.js";

export const MANIFEST="تقرير-التسليم.txt";
export const PKG_EXT="zip";

/* اسمٌ آمنٌ للملفّ: لا مسارات ولا محارفَ تحجبها أنظمةُ الملفّات */
export const safeBase=s=>String(s||"PLAN").replace(/[\\/:*?"<>|\n\r\t]/g,"-")
 .replace(/\s+/g,"_").slice(0,60)||"PLAN";

export function manifestText(meta){
 const M=meta||{};
 const L=[];
 L.push("CivilDraft — حزمة تسليم");
 L.push("المشروع: "+(M.name||"—"));
 L.push("التاريخ: "+(M.date||""));
 L.push("الإصدار: "+(M.version||""));
 L.push("");
 L.push("المحتوى:");
 (M.files||[]).forEach(f=>L.push("  · "+f));
 L.push("");
 L.push("عدّادات المخطط:");
 L.push("  جدران: "+(M.walls??0)+" · فتحات: "+(M.opens??0)
  +" · مناطق: "+(M.areas??0)+" · أعمدة: "+(M.cols??0));
 L.push("");
 L.push("نتيجة الفحص المحلي:");
 L.push("  أخطاء: "+(M.er??0)+" · تنبيهات: "+(M.wr??0)
  +" · ملاحظات: "+(M.in??0));
 if(M.er) L.push("  ⚠ فيها أخطاء — راجعها قبل التسليم.");
 L.push("");
 L.push("ملاحظة: هذه الحزمة أُنتجت محلياً في المتصفّح/التطبيق،");
 L.push("ولا تُرسَل إلى أيّ خادم.");
 return L.join("\n")+"\n";
}

/* entries: [{name, raw:Uint8Array|string}] — وما ليس له اسمٌ أو حمولةٌ
   يُسقَط بصمتٍ لا يُكتَب ملفّاً فارغاً. ويُضاف البيانُ آخراً دائماً. */
export function buildPackage(entries,meta){
 const files=(entries||[]).filter(e=>e&&e.name&&e.raw!=null)
  .map(e=>({name:String(e.name),raw:e.raw}));
 files.push({name:MANIFEST,raw:manifestText(Object.assign({},
  meta||{},{files:files.map(f=>f.name)}))});
 return createZip(files);
}
