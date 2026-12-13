/* ═══ ترجمة نصوص المرجع (الشريحة ٨) ═══
   دون اتصال، غير مُتلِفة، حذِرة مع الأرقام والمجهول.
   التشغيل: node src/tests/reftrans.test.js */
import {shim,group,ok,eq,summary} from "./harness.js";
shim();

const ST=await import("../core/state.js");
const {S,DEF,loadState,clearHistory,ensureShape,edit,undo,editFailed}=ST;
const T=await import("../core/reftrans.js");
const R=await import("../core/ref.js");

const reset=()=>{loadState(DEF(),true); clearHistory(); ensureShape()};
const mk=strs=>R.setRef({ents:strs.map((s,i)=>({t:"t",p:[i*1000,0],s,h:200,sl:"0"})),
 units:{name:"mm",f:1}},"t.dxf");

group("قاموس: كلمات وعبارات",()=>{
 eq(T.translateText("KITCHEN","ar"),"مطبخ","حروفٌ كبيرة");
 eq(T.translateText("Living Room","ar"),"غرفة المعيشة","عبارةٌ من كلمتين تسبق الكلمة");
 eq(T.translateText("Master Bedroom 2","ar"),"غرفة النوم الرئيسية 2","الرقم يمرّ");
 eq(T.translateText("Doors","ar"),"أبواب","جمعٌ مباشر");
 eq(T.translateText("bedrooms","ar"),"غرفة نوم","جمعٌ بالـs");
});
group("حذر",()=>{
 eq(T.translateText("DN100","ar"),"DN100","رمزٌ فنّيّ لا يُمسّ");
 eq(T.translateText("12x30 +3.20","ar"),"12x30 +3.20","أبعادٌ وأرقام");
 eq(T.translateText("Zorblax","ar"),"Zorblax","مجهولٌ يبقى");
 eq(T.translateText("","ar"),"","فارغ");
 eq(T.translateText("ROOM","xx"),"ROOM","لغةٌ مجهولة: بلا ترجمة");
 eq(T.translateText("ROOM 1 / Zorblax","ar"),"غرفة 1 / Zorblax","مختلط: المعروف يُترجَم وغيره يبقى");
});
group("عربي إلى إنجليزي",()=>{
 eq(T.translateText("مطبخ","en"),"Kitchen","كلمة");
 eq(T.translateText("الحمّام","en"),"Bathroom","أل التعريف والتشكيل");
 eq(T.translateText("غرفة نوم 3","en"),"Bedroom 3","عبارة ورقم");
 eq(T.translateText("الدور الأول","en"),"First floor","دور");
});
group("عرض غير مُتلِف وقاموس المستخدم",()=>{
 reset(); mk(["KITCHEN","Hall","DN100"]);
 eq(T.refLang(),"","الأصل افتراضياً");
 eq(R.refPrims().filter(p=>p.t==="text").map(p=>p.s).join("|"),"KITCHEN|Hall|DN100","بلا ترجمة");
 edit(()=>T.setRefLang("ar"));
 ok(!editFailed(),"التغيير يمرّ");
 eq(R.refPrims().filter(p=>p.t==="text").map(p=>p.s).join("|"),"مطبخ|صالة|DN100","مترجَم");
 eq(S.ref.ents[0].s,"KITCHEN","الأصل لم يتغيّر");
 edit(()=>T.setGloss("DN100","أنبوب 100"));
 eq(R.refPrims().filter(p=>p.t==="text")[2].s,"أنبوب 100","قاموس المستخدم");
 edit(()=>T.setGloss("kitchen","مطبخ كبير"));
 eq(R.refPrims().filter(p=>p.t==="text")[0].s,"مطبخ كبير","المستخدم يعلو المصنعيّ");
 const st=T.transStats();
 eq(st.texts,3,"ثلاثة نصوص"); eq(st.translated,3,"كلها مترجمة الآن");
 edit(()=>T.setRefLang(""));
 eq(R.refPrims().filter(p=>p.t==="text")[0].s,"KITCHEN","عودة الأصل");
});
group("حفظ وتراجع وتنظيف",()=>{
 reset(); mk(["ROOM"]);
 edit(()=>T.setRefLang("ar"));
 eq(S.ref.lang,"ar","في الحالة");
 undo();
 eq(T.refLang(),"","التراجع يعيد الأصل");
 S.ref.lang="fr"; S.ref.gloss={"ok":"نعم","bad":5,"x":""};
 ensureShape();
 eq(T.refLang(),"","لغةٌ غير مسموحة تُنظَّف");
 eq(JSON.stringify(S.ref.gloss),'{"ok":"نعم"}',"قاموسٌ نظيف");
 S.ref.gloss=[1,2]; ensureShape();
 ok(S.ref.gloss===undefined,"مصفوفةٌ لا تُقبل قاموساً");
});
group("واجهة العرض",()=>{
 reset(); mk(["Hall"]);
 eq(T.shownText("Hall"),"Hall","بلا لغة: الأصل");
 edit(()=>T.setRefLang("ar"));
 eq(T.shownText("Hall"),"صالة","باللغة العربية");
 eq(Object.keys(T.LANGS).join(","),",ar,en","القائمة المغلقة للغات");
});
summary();
