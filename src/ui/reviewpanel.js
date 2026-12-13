/* ═══ «راجع مخططي» — الواجهة ═══
   المنطقُ في core/review.js (يُختبر بلا متصفح)، وهنا النقرُ والانتقال
   وحفظُ النصّ فقط.

   لماذا لوحةٌ لا نافذةُ ذكاءٍ اصطناعيّ: هذه الفحوصُ تعمل بلا إنترنتٍ
   ولا مفتاح — فحين لا يوجد مزوّد (أو رفض المستخدمُ إرسالَ مشروعه)
   يبقى للمستخدم تقريرٌ حقيقيّ بدل طريقٍ مسدود. ونصُّ `buildReviewDigest`
   يُعرَض للنسخ ليُرسَل يدوياً إن أراد.

   تُعرَض في صندوق المساعدة نفسه (#helpBox) بأنماطه القائمة — لا CSS
   جديد ولا سمةَ style (CSP يحجبها). */
import {reviewFindings,reviewCounts,reviewHtml} from "../core/review.js";
import {buildReviewDigest} from "../ai/review.js";
import {setSel,fitBox,draw} from "./canvas.js";
import {HOOK} from "./bus.js";

const $=s=>document.querySelector(s);

export {reviewFindings,reviewCounts,reviewHtml};

export function showReview(){
 if(typeof document==="undefined")return false;
 const B=$("#helpBox");
 if(!B)return false;
 const F=reviewFindings();
 B.innerHTML=reviewHtml(F);
 B.hidden=false;

 /* النقرُ على سطرٍ يحدّد كيانه ويوسّع عليه */
 B.querySelectorAll("tbody tr[data-k]").forEach(tr=>{
  tr.onclick=()=>{
   const s={k:tr.dataset.k,id:tr.dataset.id};
   setSel([s],s);
   const f=F[+tr.dataset.i];
   if(f&&f.p)fitBox({x0:f.p[0]-1500,y0:f.p[1]-1500,
    x1:f.p[0]+1500,y1:f.p[1]+1500},0.25);
   else draw();
   HOOK.report("in",`${s.id} — ${f?f.msg:""}`);
  };
 });
 B.querySelectorAll("tbody tr[data-x]").forEach(tr=>{
  tr.onclick=()=>{
   const x=+tr.dataset.x, y=+tr.dataset.y;
   fitBox({x0:x-1500,y0:y-1500,x1:x+1500,y1:y+1500},0.25);
  };
 });

 const cp=B.querySelector('[data-act="rcopy"]');
 if(cp)cp.onclick=()=>copyReviewText();

 const x=$("#helpX");
 if(x){x.onclick=()=>{B.hidden=true; const c=$("#clIn"); if(c)c.focus()};
  x.focus()}
 return {findings:F.length,counts:reviewCounts(F)};
}

/* نسخُ التقرير نصّاً — حافظةٌ محروسة كما في jrcopy */
export function copyReviewText(){
 let text="";
 try{ text=buildReviewDigest({inspect:1}) }catch(e){ text="" }
 if(!text)return false;
 const cb=typeof navigator!=="undefined"&&navigator.clipboard;
 if(cb&&cb.writeText){
  cb.writeText(text).then(
   ()=>HOOK.report("ok","نُسخ تقرير المراجعة"),
   ()=>HOOK.report("er","تعذّر النسخ — المتصفّح منع الحافظة"));
  return true;
 }
 HOOK.report("er","الحافظة غير متاحة");
 return false;
}
