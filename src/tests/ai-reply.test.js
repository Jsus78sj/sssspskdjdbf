/* ═══ ردٌّ غريب الشكل لا يصير خطأ JS خاماً ═══ (2026-12-09)
   بلاغُ الهاتف: «r.items.map is not a function» عند «أرسل». السبب في
   toolsSpec: أربع أدواتٍ (hatch/table/autochain…) قوائمُ خياراتها دالّةٌ
   لا مصفوفة. وهنا: كلُّ شكلٍ شاذٍّ لخيارٍ أو لردّ مزوّدٍ يُنتج نصّاً أو
   خطأً عربياً مقروءاً، لا TypeError.
   التشغيل: node src/tests/ai-reply.test.js */
import {shim,group,ok,eq,throws,summary} from "./harness.js";
shim();
const L=await import("../ai/lang.js");
const N=await import("../ai/net.js");
const sel=items=>({k:"pat",type:"sel",items});
group("optSpec: خياراتٌ شاذّة لا ترمي",()=>{
 eq(L.optSpec(sel([["a","A"],["b","B"]])),"pat=a|b","مصفوفةٌ عاديّة");
 eq(L.optSpec(sel(()=>[["x","X"],["y","Y"]])),"pat=x|y","دالّةٌ حيّة تُستدعى");
 eq(L.optSpec(sel(()=>{throw new Error("boom")})),"pat=اسمٌ من قائمة الأداة","دالّةٌ ترمي");
 for(const bad of [undefined,null,5,"s",{},()=>null,()=>({}),[]]){
  let r=null,e=null; try{r=L.optSpec(sel(bad))}catch(x){e=x}
  ok(!e&&/^pat=/.test(r),`items=${typeof bad}/${bad===null?"null":Array.isArray(bad)?"[]":""} لا يرمي`);
 }
 eq(L.optSpec(sel(["p","q"])),"pat=p|q","عناصرُ نصّيةٌ لا أزواج");
 eq(L.optSpec(null),"","خيارٌ null");
 eq(L.optSpec({k:"c",type:"chk"}),"c=0|1","chk");
 eq(L.optSpec({k:"n",type:"len"}),"n=متر","len");
});
group("toolsSpec كلُّها تُبنى بلا رمي (بأدوات الاختبار)",()=>{
 let e=null; try{L.toolsSpec()}catch(x){e=x}
 ok(!e,"toolsSpec لا ترمي"+(e?" — "+e.message:""));
 /* 2026-12-09: بلغت التعليمات 20244/20000 على الهاتف فمُنع الإرسال.
    هنا النصّ الثابت بلا أدوات (Node لا يسجّلها) — النموّ الثابت
    يُمسَك هنا، والمقاس الكامل بالأدوات الحقيقية في فحص الهاتف
    (input-panel.mjs: ≤19000). */
 const sys=L.SYS();
 ok(sys.length<=N.MAX_CONTEXT/2,
  `القالب الثابت بعيدٌ عن السقف (${sys.length}/${N.MAX_CONTEXT})`);
 ok(!/خطوات \d/.test(L.toolsSpec()),"لا «خطوات N» في سطور الأدوات — محروفةٌ مهدورة");
 ok(/لا كتلةَ فارغةً/.test(sys),"قاعدة منع الكتلة الفارغة باقية");
 ok(/المعرّفات تتسلسل من عدّادٍ واحد/.test(sys),"قاعدة تسلسل المعرّفات في ops باقية");
 ok(/فلا معرّفَ فيها إلّا/.test(sys),"ومنع الإشارة المستقبلية في plan باقٍ");
});
group("parseReply: ردودٌ غريبةٌ ⇒ خطأٌ عربيّ أو نصٌّ، لا TypeError",()=>{
 const good={choices:[{message:{content:"مرحبا"}}],usage:{total_tokens:3}};
 eq(N.parseReply(good,0).txt,"مرحبا","ردٌّ سليم");
 eq(N.parseReply({choices:[{message:{content:[{type:"text",text:"أ"},{text:"ب"},"ج"]}}]},0).txt,"أبج","محتوىً مصفوفة أجزاء");
 for(const [n,bad] of [["null",null],["نص","x"],["رقم",7],["مصفوفة",[]],
   ["{}",{}],["choices نص",{choices:"x"}],["choices فارغة",{choices:[]}],
   ["choices[0] null",{choices:[null]}],["بلا message",{choices:[{}]}],
   ["content كائن",{choices:[{message:{content:{a:1}}}]}],
   ["content null",{choices:[{message:{content:null}}]}],
   ["items بدل choices",{items:{a:1}}]]){
  let e=null; try{N.parseReply(bad,0)}catch(x){e=x}
  ok(e&&!(e instanceof TypeError)&&/[\u0600-\u06FF]/.test(e.message),`${n}: خطأٌ عربيّ لا TypeError`);
 }
 eq(N.parseReply({choices:[{message:{content:"x"}}],usage:"bad"},0).usage,null,"usage غير كائن ⇒ null");
});
process.exit(summary()?1:0);
