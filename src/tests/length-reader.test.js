/* ═══ شريحة القياس ٨أ · قارئٌ ومنسِّقٌ واحدان للأطوال ═══
   التشغيل: node src/tests/length-reader.test.js */
import {readFileSync,readdirSync} from "node:fs";
import {join,dirname} from "node:path";
import {fileURLToPath} from "node:url";
import {shim,group,ok,eq,summary} from "./harness.js";
shim();
const ROOT=join(dirname(fileURLToPath(import.meta.url)),"..","..");
const rd=p=>readFileSync(join(ROOT,p),"utf8");
const U=await import("../core/units.js");
const DI=await import("../core/dimension-input.js");
const C=await import("../core/coords.js");

group("الرقم العاري = متر في كلّ القارئات",()=>{
 eq(U.Mx("5"),5000,"Mx"); eq(U.M("5"),5000,"M"); eq(U.Mu("5"),5000,"Mu");
 eq(DI.normalizeDimension("5"),5000,"normalizeDimension");
 eq(C.parsePt("5,3").p.join(),"5000,3000","parsePt");
 eq(C.parsePt("5ملم,3").p.join(),"5,3000","parsePt بوحدة ملم");
});
group("الوحدات نفسُها في كلّ مكان",()=>{
 for(const [t,v] of [["5mm",5],["5ملم",5],["5مم",5],["5cm",50],["5سم",50],["5m",5000],["5م",5000],["5متر",5000],["٥ سم",50],["٢٫٥م",2500]]){
  eq(U.Mx(t),v,"Mx "+t); eq(DI.normalizeDimension(t),v,"DI "+t);
  ok(U.isLen(t),"isLen "+t);
 }
 eq(U.Mx("5yd"),null,"وحدةٌ مجهولة"); eq(U.Mx(""),null,"فارغ");
});
group("وحدة المشروع تغيّر معنى الرقم العاري فقط",()=>{
 U.setProjectUnit("cm");
 eq(U.Mu("5"),50,"Mu يتبع الوحدة"); eq(U.Mx("5"),5000,"Mx يبقى بالمتر للذكاء والدفعات"); eq(U.M("5"),5000,"M للنماذج بالمتر"); eq(U.Mu("5m"),5000,"الصريحة تغلب");
 eq(C.parsePt("5,3").p.join(),"50,30","النقطة المكتوبة تتبع الوحدة");
 eq(U.unitLabel(),"سم","التسمية");
 U.setProjectUnit("mm"); eq(DI.normalizeDimension("5"),5,"mm");
 U.setProjectUnit("bogus"); eq(U.projectUnit(),"m","غير صالح يرجع إلى المتر");
 U.setProjectUnit("m");
});
group("المنسِّق الواحد",()=>{
 eq(U.fmtLength(2500),"2.50","م"); eq(U.fmtLength(2500,{unit:"cm"}),"250.0","سم");
 eq(U.fmtLength(2500,{unit:"mm"}),"2500","مم"); eq(U.fmtLength(2500,{dec:3}),"2.500","دقة");
 eq(U.fmtLength(2500,{label:1}),"2.50 م","مع التسمية");
});
group("حارس: لا قارئَ ثانٍ للوحدات خارج units.js",()=>{
 const bad=[];
 for(const d of ["src/core","src/tools","src/ui","src/ai","src/io","src/guide","src/learn"])
  for(const f of readdirSync(join(ROOT,d)).filter(x=>x.endsWith(".js"))){
   const p=d+"/"+f; if(p==="src/core/units.js")continue;
   if(/\(mm\|cm\||mm\|cm\|m\b/.test(rd(p)))bad.push(p);
  }
 eq(bad.join("،"),"","المخالفات");
});
const O=await import("../core/osnap.js");
const ST=await import("../core/state.js");
group("٨ب: وصفٌ واحد للالتقاط والقيود",()=>{
 ST.newState(); ST.ensureShape();
 ST.S.rb.gsnap=1; ST.S.meta.snap=50; ST.S.rb.ortho=1; ST.S.rb.polar=0; ST.S.rb.snap=0;
 eq(O.gridStepText(),"5 سم","خطوة 50مم");
 eq(O.snapLine(),"خطوة 5 سم · تعامد","السطر");
 ST.S.meta.snap=1000; eq(O.gridStepText(),"1 م","متر");
 ST.S.meta.snap=250; eq(O.gridStepText(),"25 سم","25");
 ST.S.rb.gsnap=0; ST.S.rb.ortho=0; eq(O.snapLine(),"بلا التقاط","لا شيء");
 ST.S.rb.polar=1; ST.S.pol.inc=15; eq(O.snapLine(),"قطبي 15°","قطبي");
});
group("٨ج: القراءة الحيّة",()=>{
 eq(C.liveMeasure("l",[0,0],[3000,4000]),U.ltr("5.00 م ∠ 53.1°"),"خط");
 eq(C.liveMeasure("r",[0,0],[5000,4000]),U.ltr("5.00 × 4.00 م = 20.00 م²"),"مستطيل");
 U.setProjectUnit("cm"); eq(C.liveMeasure("l",[0,0],[3000,0]),U.ltr("300.0 سم ∠ 0.0°"),"وحدة المشروع"); U.setProjectUnit("m");
});
summary();
