/* ═══ خريطة الاختصارات ═══ Ctrl+/
   كانت المفاتيح مبثوثةً في المساعدة الطويلة (F1) وفي الشريط، فلا
   مكانَ واحدٌ يجيب «ما هذا المفتاح؟». هنا جدولٌ واحدٌ مقروء، يُبنى
   من بياناتٍ ثابتة (GROUPS) لا من الشيفرة، فتُقرأ في الاختبار أيضاً.

   تُعرَض في صندوق المساعدة نفسه (#helpBox) بأنماطه القائمة: لا CSS
   جديد ولا عنصرَ جديد — وCSP لا يسمح بأنماطٍ مضمَّنة أصلاً. */
import {escapeHtml as esc} from "../core/escape.js";

const $=s=>document.querySelector(s);

export const GROUPS=[
 {t:"الحافظة والتحديد", rows:[
  ["Ctrl+A","تحديد كل ما هو مرئيّ وقابل للاختيار"],
  ["Ctrl+C","نسخ المحدَّد إلى حافظة البرنامج"],
  ["Ctrl+X","قصّ المحدَّد (نسخٌ ثم حذف)"],
  ["Ctrl+V","لصق بإزاحة نصف متر — يبقى المُلصَق محدَّداً"],
  ["Ctrl+Shift+D","تكرار المحدَّد بإزاحة (لا يمسّ الحافظة)"],
  ["Delete","حذف المحدَّد"],
  ["Esc","إلغاء الأداة أو التحديد"],
 ]},
 {t:"الرسم والتعديل", rows:[
  ["Enter / مسافة","تأكيد، أو إعادة آخر أداة"],
  ["الأسهم","إزاحة المحدَّد خطوةَ الالتقاط (Shift ×10)"],
  ["F3","التقاط الكائنات"],
  ["F8","التعامد · F10 التتبّع القطبي"],
  ["F9","الالتقاط على خطوة الشبكة"],
  ["F11","المقابض · Ctrl+Shift+E علامات الأطراف"],
 ]},
 {t:"العرض والواجهة", rows:[
  ["Ctrl+/","هذه الخريطة"],
  ["F1","المساعدة الكاملة (الأدوات والعقد)"],
  ["Ctrl+K / Shift+P","لوحة الأوامر"],
  ["Ctrl+Shift+H","لوحة السجل (تراجع/إعادة مرئي)"],
  ["Ctrl+Shift+Q","الخصائص السريعة"],
  ["Ctrl+0 / Ctrl+Shift+C","شاشة نظيفة"],
  ["Ctrl+Shift+T / M","تبديل السِّمة (فاتح/داكن)"],
  ["Ctrl+F1","طيّ الشريط"],
  ["F6","الشبكة · Ctrl+D الإدخال الحركي"],
 ]},
 {t:"الملف", rows:[
  ["Ctrl+S","حفظ المشروع"],
  ["Ctrl+Z","تراجع · Ctrl+Shift+Z إعادة"],
  ["F7","الفاحص (يقفز لموضع التحذير)"],
  ["Ctrl+Shift+L","إظهار كل الطبقات"],
 ]},
];

/* يبني HTML الجدول — دالّةٌ خالصةٌ لتُختبر بلا DOM */
export function shortcutsHtml(){
 return GROUPS.map(g=>
  `<h4>${esc(g.t)}</h4>`
  +`<table class="tools"><thead><tr><th>المفتاح</th><th>الفعل</th></tr></thead>`
  +`<tbody>${g.rows.map(r=>`<tr><td class="mono">${esc(r[0])}</td>`
   +`<td>${esc(r[1])}</td></tr>`).join("")}</tbody></table>`).join("");
}

export function showShortcuts(){
 if(typeof document==="undefined")return false;
 const B=$("#helpBox");
 if(!B)return false;
 if(!B.hidden){B.hidden=true; return true}
 B.innerHTML=`
<div class="hd"><b>CivilDraft — الاختصارات</b>
 <button id="helpX">إغلاق</button></div>
<div class="bd">
 ${shortcutsHtml()}
 <p class="hint u-fac15">
  أربعةٌ يحتجزها المتصفّح ولا تُردّ: <b>F12</b> و<b>Ctrl+Shift+I</b>
  و<b>Ctrl+Shift+T</b> (تبويب) و<b>Ctrl+0</b> (تكبير) — ولكلٍّ بديلٌ
  أعلاه، والأصلُ يعمل حيث لا يُحتجَز. و<b>F1</b> يفتح المساعدة الكاملة.
 </p>
</div>`;
 B.hidden=false;
 const x=$("#helpX");
 if(x){x.onclick=()=>{B.hidden=true; const c=$("#clIn"); if(c)c.focus()};
  x.focus()}
 return true;
}
