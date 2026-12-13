/* ═══ المرحلةُ الأولى من الترقيات — حرّاسٌ للمسارات الحرجة ═══
   node src/tests/upgrades-phase1.test.js
   تُفحَص المنطقُ الخالص (حافظة · حزمة تسليم · تقرير · خريطة مفاتيح)
   في Node بلا متصفّح، ويُفحَص الربطُ في الواجهة بقراءة المصدر —
   لأن ما لا يُنفَّذ بلا DOM لا يُدّعى أنّه «مُجرَّب» هنا. */
import {shim,group,ok,eq,deep,summary} from "./harness.js";
shim();
const St=await import("../core/state.js");
const W=await import("../core/walls.js");
const CB=await import("../core/clipboard.js");
const DL=await import("../io/delivery.js");
const RP=await import("../core/review.js");
const SC=await import("../ui/shortcuts.js");
const FS=await import("../ui/fontscale.js");
const LS=await import("../learn/lessons.js");
const await_import_ns=await import("../core/nextstep.js");
const await_import_reg=await import("../tools/registry.js");
for(const f of ["draw","room","openings","annotate","sheet"]){
 await import(`../tools/${f}.js`).catch(()=>{});
}
const {readFileSync}=await import("node:fs");
const {fileURLToPath}=await import("node:url");
const {join}=await import("node:path");
const ROOT=fileURLToPath(new URL("../../",import.meta.url));
const rd=p=>readFileSync(join(ROOT,p),"utf8");

const fresh=()=>{St.newState(); St.edit(()=>{}, "تهيئة")};

group("الحافظة: نسخٌ ولصقٌ وتكرارٌ على مسار copyAll نفسه",()=>{
 fresh();
 let id=null;
 St.edit(()=>{id=W.addWall([0,0],[3000,0],200,"int","c").id},"جدار");
 eq(St.S.walls.length,1,"جدارٌ واحدٌ قبل النسخ");
 eq(CB.cbCount(),0,"الحافظةُ فارغةٌ ابتداءً");
 eq(CB.cbCopy([{k:"wall",id}]),1,"نُسخ جدارٌ واحد");
 eq(CB.cbCount(),1,"عدّادُ الحافظة");
 const r=CB.cbPaste(CB.CB_OFFSET,CB.CB_OFFSET);
 ok(!!r,"اللصقُ أعاد نتيجة");
 eq(St.S.walls.length,2,"صار جداران بعد اللصق");
 ok(r.made.length===1&&r.made[0].id!==id,"المُلصَقُ معرّفٌ جديد لا نسخةُ الأصل");
 const w2=St.S.walls.find(w=>w.id===r.made[0].id);
 deep([w2.a[0],w2.a[1]],[CB.CB_OFFSET,CB.CB_OFFSET],"الإزاحةُ ٥٠٠ مم على المحورين");
});

group("الحافظة: التراجع يمحو اللصق كلّه بخطوةٍ واحدة",()=>{
 const before=St.S.walls.length;
 ok(St.undo(),"التراجعُ نجح");
 eq(St.S.walls.length,before-1,"رجع عددُ الجدران");
});

group("الحافظة: حذفُ الأصل قبل اللصق لا يُنتج معرّفاتٍ معلّقة",()=>{
 fresh();
 let id=null;
 St.edit(()=>{id=W.addWall([0,0],[2000,0],200,"int","c").id},"جدار");
 CB.cbCopy([{k:"wall",id}]);
 St.edit(()=>{W.delWall?W.delWall(id):null},"حذف");
 /* إن لم تُسجَّل delWall تُحذف يدوياً من الحالة */
 if(St.S.walls.some(w=>w.id===id))
  St.edit(()=>{St.S.walls=St.S.walls.filter(w=>w.id!==id)},"حذف");
 eq(St.S.walls.length,0,"لا جدران");
 eq(CB.cbPaste(500,500),null,"اللصقُ رفض بدل إنشاء نسخةٍ من عدم");
 eq(St.S.walls.length,0,"ولم يُضَف شيء");
});

group("الحافظة: التكرار لا يمسّ ما في الحافظة",()=>{
 fresh();
 let a=null,b=null;
 St.edit(()=>{a=W.addWall([0,0],[1000,0],200,"int","c").id;
  b=W.addWall([0,1000],[1000,1000],200,"int","c").id},"جداران");
 CB.cbCopy([{k:"wall",id:a}]);
 const r=CB.cbDup([{k:"wall",id:b}],300,300);
 ok(!!r,"التكرارُ أنتج نسخة");
 eq(St.S.walls.length,3,"٣ جدران");
 eq(CB.cbItems()[0].id,a,"الحافظةُ ما زالت تحمل الجدار الأوّل");
 eq(CB.cbCopy([]),0,"نسخُ قائمةٍ فارغةٍ يُفرغها");
 eq(CB.cbPaste(1,1),null,"ولا شيءَ يُلصَق");
});

group("حزمة التسليم: ZIP فيه البيانُ وملفّاتُه",()=>{
 const zip=DL.buildPackage([
  {name:"مخطط.pdf",raw:new Uint8Array([37,80,68,70])},
  {name:"مخطط.dxf",raw:"0\nSECTION\n"},
  {name:"بلا-حمولة",raw:null},
 ],{name:"فيلا",date:"2026-12-13",version:"2.0.0",walls:3,opens:2,
    areas:1,cols:0,er:1,wr:2,in:0});
 ok(zip instanceof Uint8Array,"الناتج بايتات");
 ok(zip.length>100,"حجمٌ معقول: "+zip.length);
 /* التوقيعُ المحلّيّ لـZIP ووجودُ الأسماء في الدليل */
 const sig=new DataView(zip.buffer,zip.byteOffset,4).getUint32(0,true);
 eq(sig,0x04034b50,"توقيع ZIP المحلّي");
 const txt=new TextDecoder("utf-8").decode(zip);
 ok(txt.includes(DL.MANIFEST),"البيانُ داخل الحزمة");
 ok(txt.includes("مخطط.pdf")&&txt.includes("مخطط.dxf"),"المخرجان داخل الحزمة");
 ok(!txt.includes("بلا-حمولة"),"ما لا حمولةَ له لا يُكتَب");
 ok(txt.includes("أخطاء: 1"),"العدّاداتُ في البيان");
 ok(txt.includes("⚠"),"تنبيهُ وجود أخطاءٍ قبل التسليم");
});

group("حزمة التسليم: البيانُ واسمُ الحزمة",()=>{
 ok(DL.PKG_EXT==="zip","الامتدادُ zip");
 const m=DL.manifestText({name:"فيلا",walls:2,opens:1,areas:0,cols:0,er:0,wr:1,in:0,
  files:["a.pdf"]});
 ok(m.includes("فيلا")&&m.includes("a.pdf"),"البيانُ يذكر المشروعَ وملفّاته");
 ok(!m.includes("⚠"),"لا تحذيرَ بلا أخطاء");
});

group("حزمة التسليم: اسمُ الملفّ آمن",()=>{
 eq(DL.safeBase("فيلا/العميل:١"),"فيلا-العميل-١","المحارفُ الممنوعة تُستبدَل");
 eq(DL.safeBase(""),"PLAN","الفراغُ يعود إلى PLAN");
 ok(DL.safeBase("x".repeat(200)).length<=60,"الطولُ محدود");
});

group("راجع مخططي: العدّاداتُ والتهريب",()=>{
 fresh();
 const emptyC=RP.reviewCounts(RP.reviewFindings());
 ok(emptyC.er===0&&emptyC.wr===0,
  `مشروعٌ فارغٌ بلا أخطاءٍ ولا تنبيهات (${emptyC.er}/${emptyC.wr})`);
 const F=[{sev:"er",code:"c-dw",msg:"<b>خطر</b>",k:"open",id:"O1"},
  {sev:"wr",code:"end",msg:"طرف",k:"wall",id:"W1"},
  {sev:"wr",code:"end",msg:"طرف٢",k:"wall",id:"W2"},
  {sev:"in",code:"x",msg:"ملاحظة"}];
 const c=RP.reviewCounts(F);
 deep([c.er,c.wr,c.in],[1,2,1],"العدّادات");
 const h=RP.reviewHtml(F);
 ok(!h.includes("<b>خطر</b>"),"رسالةُ الخطأ مُهرَّبة");
 ok(h.includes("&lt;b&gt;خطر"),"وظهرت كنصّ");
 ok(h.includes('data-k="wall"'),"السطرُ يحمل كيانه لينتقل إليه");
 ok(RP.reviewHtml([]).includes("الفحصُ نظيف"),"الفراغُ يُقال صراحةً");
});

group("خريطة الاختصارات: المفاتيحُ الجديدة موثَّقة",()=>{
 const all=SC.GROUPS.flatMap(g=>g.rows.map(r=>r[0])).join(" | ");
 ["Ctrl+C","Ctrl+X","Ctrl+V","Ctrl+Shift+D","Ctrl+/"].forEach(k=>
  ok(all.includes(k),"موثَّق: "+k));
 ok(SC.GROUPS.length>=4,"مجموعاتٌ مفصولة");
 ok(SC.shortcutsHtml().includes("<table"),"يُبنى جدولاً");
});

group("مقياس النصّ: الدرجات والافتراضي",()=>{
 eq(typeof St.lastSaveAt(),"number","وقتُ آخر حفظٍ رقمٌ يُقرأ");
 deep(FS.FS_STEPS,[90,100,110,125],"الدرجات");
 eq(FS.fsStep(),100,"الافتراضي ١٠٠٪ بلا إعداد");
 ok(typeof FS.cycleFontScale==="function","الدورةُ موجودة");
});

group("الخطوة التالية: دورةُ العمل من الحالة",()=>{
 const NS=await_import_ns;
 const empty=NS.nextStepOf({walls:[],opens:[],areas:[],dims:[],sheets:[]});
 eq(empty.cmd,"room","مشروعٌ فارغ ⇒ غرفة");
 const w=NS.nextStepOf({walls:[{}],opens:[],areas:[],dims:[],sheets:[]});
 eq(w.cmd,"door","جدرانٌ بلا فتحات ⇒ باب");
 const o=NS.nextStepOf({walls:[{}],opens:[{}],areas:[{}],dims:[],sheets:[]});
 eq(o.cmd,"dim","فتحاتٌ بلا أبعاد ⇒ بُعد");
 const dm=NS.nextStepOf({walls:[{}],opens:[{}],areas:[{}],dims:[{}],sheets:[]});
 eq(dm.cmd,"addsheet","أبعادٌ بلا ورقة ⇒ ورقة");
 const full=NS.nextStepOf({walls:[{}],opens:[{}],areas:[{}],dims:[{}],sheets:[{}]});
 eq(full.cmd,"review","مكتمل ⇒ مراجعة");
 ok(empty.why&&empty.label,"لكلِّ اقتراحٍ تسميةٌ وسبب");
 /* كلُّ اقتراحٍ يشير إلى أداةٍ موجودة فعلاً — الوثيقةُ المولَّدة من
    السجلّ هي المرجعُ هنا، فـappcmds (فيها review) يحتاج DOM. */
 const cmds=rd("src/ui/appcmds.js");
 [empty,w,o,dm,full].forEach(x=>
  ok(!!await_import_reg.TOOLS[x.cmd]||cmds.includes(`id:"${x.cmd}"`),
   `الأداةُ «${x.cmd}» مسجَّلة`));
});

group("الربط في الواجهة (بلا DOM لا يُنفَّذ — يُقرأ المصدر)",()=>{
 const km=rd("src/ui/keymap.js");
 ok(/cbCopy\(selList\(\)\)/.test(km),"Ctrl+C ينسخ المحدَّد");
 ok(/cbPaste\(CB_OFFSET,CB_OFFSET\)/.test(km),"Ctrl+V يلصق بإزاحة");
 ok(/cbDup\(L,CB_OFFSET,CB_OFFSET\)/.test(km),"Ctrl+Shift+D يكرّر");
 ok(/showShortcuts\(\)/.test(km),"Ctrl+/ يفتح الخريطة");
 const cmds=rd("src/ui/appcmds.js");
 ok(/id:"review"/.test(cmds)&&/id:"package"/.test(cmds)&&/id:"uifont"/.test(cmds),
  "أوامر: راجع · حزمة تسليم · مقياس النصّ");
 ok(/buildDeliveryPackage/.test(cmds),"الحزمةُ مربوطةٌ بأمر");
 const sb=rd("src/ui/statusbar.js");
 ok(/stSaved/.test(sb),"شريطُ الحالة فيه مؤشّر آخر حفظ");
 const ap=rd("src/app.js");
 ok(/applyFontScale\(\)/.test(ap),"المقياسُ يُطبَّق في الإقلاع");
 const ls=rd("src/learn/lessons.js");
 ok(/export const PATH=/.test(ls),"مسارُ التعلّم معرَّف");
 const pal=rd("src/ui/palette.js");
 ok(/LESSONS\./.test(pal)||/Object\.keys\(LESSONS\)/.test(pal),"البحثُ الموحَّد يشمل الدروس");
 ok(/S\.sheets/.test(pal),"ويشمل أوراق المشروع");
 ok(/openLessonById/.test(rd("src/ui/learn.js")),"ويمكن فتحُ درسٍ بالمعرّف");
 ok(/الخطوة تنتظر/.test(rd("src/ui/learn.js")),"وفشلُ التمرين يشرح ما تنتظره الخطوة");
 ok(Array.isArray(LS.PATH)&&LS.PATH.length>=5,"المسارُ ستّةُ دروسٍ على الأقل");
 ok(LS.PATH.every(id=>!!LS.LESSONS[id]),"وكلُّ درسٍ فيه موجود");
});

summary();
