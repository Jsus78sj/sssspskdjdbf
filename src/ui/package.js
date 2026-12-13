/* ═══ أمر «حزمة تسليم» ═══ يجمع المخرجات في ZIP واحد
   PDF + DXF + جدول الكميات + تقرير المراجعة + بيانٌ بالعدّادات.

   كلُّ مخرجٍ يُبنى بالمسار الموجود نفسه (io/export.js للـPDF وDXF،
   io/boqcsv للكميات، ai/review للتقrير) — لا مُصدِّرَ ثانٍ ينحرف عن
   الأوّل. وفشلُ مخرجٍ واحدٍ لا يُسقِط الحزمة: يُذكر في البيان ويُكمَل
   الباقي، لأن نصفَ تسليمٍ مع سببٍ أوضحُ من رسالةِ خطأٍ واحدة. */
import * as EX from "../io/export.js";
import {boqToCSV} from "../io/boqcsv.js";
import {buildPackage,safeBase,PKG_EXT} from "../io/delivery.js";
import {reviewFindings,reviewCounts} from "./reviewpanel.js";
import {dl} from "../io/project.js";
import {S} from "../core/state.js";
import {VERSION} from "../core/version.js";
import {HOOK} from "./bus.js";

const bytesOf=async blob=>{
 if(!blob)return null;
 if(blob instanceof Uint8Array)return blob;
 if(blob instanceof ArrayBuffer)return new Uint8Array(blob);
 if(typeof blob.arrayBuffer==="function")
  return new Uint8Array(await blob.arrayBuffer());
 return null;
};

/* جدولُ الكميات: يُبنى من core/boq ثم يُصاغ CSV — ويسقط بهدوء إن لم
   يكن هناك ما يُقاس (مشروعٌ فارغ) بدل حزمةٍ فيها ملفٌّ فارغ. */
async function boqCsv(){
 try{
  const B=await import("../core/boq.js");
  const T=await import("../tools/boq.js");
  const P=await import("../core/pricing.js");
  const priced=P.price(T.pricingItems(B.boq()));
  if(!priced||!priced.rows||!priced.rows.length)return null;
  return {name:"جدول-الكميات.csv",raw:boqToCSV(priced)};
 }catch(e){ return null }
}

export async function buildDeliveryPackage(){
 const name=safeBase(S.meta&&S.meta.name);
 const out=[];
 const why=[];

 for(const fmt of ["pdf","dxf"]){
  try{
   const r=await EX.run(fmt,{});
   if(r&&r.ok){
    const raw=r.raw||await bytesOf(r.blob);
    if(raw)out.push({name:`${name}.${EX.FMT[fmt].ext}`,raw});
    else why.push(`${EX.FMT[fmt].n}: بلا حمولة`);
   }else why.push(`${EX.FMT[fmt].n}: لم يُبنَ`);
  }catch(e){ why.push(`${EX.FMT[fmt].n}: ${(e&&e.message)||e}`) }
 }

 const csv=await boqCsv();
 if(csv)out.push(csv); else why.push("جدول الكميات: لا بنود");

 /* تقريرُ المراجعة نصّاً — يُقرأ بلا فتح التطبيق */
 let rev="";
 try{
  const F=reviewFindings();
  const c=reviewCounts(F);
  rev=`CivilDraft — تقرير المراجعة\n`
   +`المشروع: ${S.meta&&S.meta.name||"—"}\n`
   +`أخطاء: ${c.er} · تنبيهات: ${c.wr} · ملاحظات: ${c.in}\n\n`
   +F.map(f=>`[${f.sev}] ${f.code}: ${f.msg}`).join("\n")+"\n";
  out.push({name:"تقرير-المراجعة.txt",raw:rev});
 }catch(e){ why.push("تقرير المراجعة: "+(e&&e.message||e)) }

 if(!out.length){
  HOOK.report("er","لم يُبنَ شيءٌ للحزمة — تحقّق من وجود رسم");
  return null;
 }

 const c=reviewCounts(reviewFindings());
 const zip=buildPackage(out,{
  name:S.meta&&S.meta.name, date:new Date().toISOString().slice(0,10),
  version:VERSION,
  walls:S.walls.length, opens:S.opens.length, areas:S.areas.length,
  cols:(S.cols||[]).length, er:c.er, wr:c.wr, in:c.in,
 });
 const file=`${name}-تسليم.${PKG_EXT}`;
 dl(file,zip,"application/zip");
 HOOK.report(why.length?"wr":"ok",
  `حزمة التسليم: ${out.length} ملفاً${why.length?" · "+why.join(" · "):""}`);
 return {name:file,count:out.length,skipped:why};
}
