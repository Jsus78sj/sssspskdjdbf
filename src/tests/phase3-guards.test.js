/* ═══ حرّاسُ المرحلة الثالثة ═══
   node src/tests/phase3-guards.test.js
   ثلاثةُ عقودٍ كانت مُدَّعاةً بلا حارس:
   ١) قوسٌ داخل تعريف كتلةٍ في DXF يُستورَد قوساً حقيقياً (لا نقاطاً) —
      وهذا ما كان مكتوباً في KNOWN-DEFECTS كقيدٍ، فالحارسُ يُثبِّت
      الحدَّ الفعليّ: التحويلُ المتساوي المحورين يحفظ القوس.
   ٢) PDF: النصُّ اللاتينيّ والأرقامُ نصٌّ حقيقيّ قابلٌ للبحث (Tj)،
      والعربيُّ قناعُ صورةٍ (Do) — العقدُ الذي يفرضه غيابُ خطٍّ عربيٍّ
      قياسيٍّ في PDF، وموثَّقٌ في لوحة المساعدة.
   ٣) android-patch: هدفُ API 36 ولازمُه (AGP · Gradle · كتمُ التحذير)
      يُطبَّق على قالب Capacitor الافتراضي، وآمنٌ للتكرار. */
import {shim,shimCanvas,group,ok,eq,deep,summary} from "./harness.js";
shim(); shimCanvas();

const DXI=await import("../io/dxfin.js");
const PDF=await import("../io/pdf.js");
const AP=await import("../../scripts/android-patch.js");

/* ═══ ١ · DXF: قوسٌ داخل بلوك ═══ */
const dxf=(pairs)=>pairs.map(([c,v])=>`${c}\n${v}`).join("\n")+"\n";
const BLOCK_DXF=dxf([
 [0,"SECTION"],[2,"HEADER"],[9,"$INSUNITS"],[70,4],[0,"ENDSEC"],
 [0,"SECTION"],[2,"BLOCKS"],
  [0,"BLOCK"],[2,"DOOR"],[70,0],[10,0],[20,0],
   [0,"ARC"],[8,"0"],[10,1000],[20,0],[40,900],[50,0],[51,90],
   [0,"LINE"],[8,"0"],[10,0],[20,0],[11,0],[21,900],
  [0,"ENDBLK"],
 [0,"ENDSEC"],
 [0,"SECTION"],[2,"ENTITIES"],
  [0,"INSERT"],[2,"DOOR"],[10,5000],[20,0],
 [0,"ENDSEC"],[0,"EOF"],
]);

group("DXF: القوسُ داخل تعريف الكتلة يبقى قوساً",()=>{
 const r=DXI.parseDXF(BLOCK_DXF);
 eq(r.blocks,1,"كتلةٌ واحدةٌ قُرئت");
 const arcs=r.ents.filter(e=>e.t==="a");
 ok(arcs.length===1,`قوسٌ واحدٌ في المخرَج (${arcs.length})`);
 if(arcs.length){
  const a=arcs[0];
  eq(Math.round(a.r),900,"نصفُ القطر محفوظ");
  /* الإدراجُ أزاح المركزَ ٥٠٠٠ مم على x ولم يمسّ y */
  eq(Math.round(a.c[0]),6000,"المركزُ مُزاحٌ بالإدراج");
  eq(Math.round(a.c[1]),0,"ولا انزياحَ في y");
  ok(Math.abs(a.a1-a.a0)>1,"الاجتياحُ محفوظ");
 }
 ok(!r.approx||!r.approx.arc,"لا تقطيعَ: التحويلُ متساوٍ");
});

/* ═══ ٢ · PDF: نصٌّ حقيقيٌّ للاتينيّ وقناعٌ للعربيّ ═══ */
/* المسارُ الحقيقيّ: نصٌّ يُضاف إلى الحالة ثم يُصدَّر من المشهد نفسه —
   لا أوليّاتٌ مصنوعةٌ بيدٍ تختلف عن التي ينتجها الرسّام. */
const {S,newState}=await import("../core/state.js");
const D=await import("../core/dims.js");
const RN=await import("../core/render.js");
newState();
D.addText([0,0],"A-101",1,0,"bl");
D.addText([0,-500],"1200",1,0,"bl");
D.addText([0,-1000],"صالة",1,0,"bl");
/* scene().P هي قائمةُ الأوليّات التي يستهلكها كلُّ مُصدِّرٍ (PDF · DXF · SVG) */
const prims=RN.scene().P||[];

group("PDF: أرقامٌ وأسماءٌ لاتينيةٌ نصٌّ حقيقيّ، والعربيُّ قناع",()=>{
 const r=PDF.toPDF(prims,{x0:-500,y0:-2000,x1:3000,y1:1000},
  {sheet:{size:"A4",land:"p"}});
 ok(r.bytes instanceof Uint8Array,"الناتجُ بايتات");
 /* مجرى المحتوى بايتاتٌ (UTF-8/ASCII) قبل الضغط — تُفكّ لتُفحَص */
 const txt=r.stream
  ?new TextDecoder("latin1").decode(r.stream)
  :"";
 ok(txt.includes("(A-101) Tj"),"الاسمُ اللاتينيُّ نصٌّ في PDF");
 ok(txt.includes("(1200) Tj"),"والرقمُ نصٌّ كذلك — فالأبعادُ قابلةٌ للبحث");
 ok(r.images>=1,`والعربيُّ قناعُ صورة (${r.images})`);
 ok(/\bDo\b/.test(txt),"ويُرسَم بالأمر Do من موارده");
 ok(txt.includes("/F1"),"وخطٌّ قياسيٌّ مُعلَنٌ للموارد");
});

/* ═══ ٢ب · طبقةُ النصّ العربيّ غيرُ المرئيّة ═══ */
group("PDF: العربيُّ صار قابلاً للبحث والنسخ (طبقةُ نصٍّ غيرُ مرئيّة)",()=>{
 newState();
 D.addText([0,0],"صالة",1,0,"bl");
 const r=PDF.toPDF(RN.scene().P,{x0:-500,y0:-1000,x1:3000,y1:1000},{});
 const txt=new TextDecoder("latin1").decode(r.stream);
 ok(/3 Tr/.test(txt),"نصٌّ غيرُ مرئيّ (وضعُ الرسم ٣) فوق القناع");
 ok(/<[0-9a-f]{8}> Tj/.test(txt),"ومقطعُ رموزٍ سداسيّ (٤ محارف)");
 /* الكائنات: خطُّ Type3 + ToUnicode */
 const all=Buffer.from(r.bytes).toString("latin1");
 ok(/\/Subtype \/Type3/.test(all),"خطُّ Type3 بلا ملفٍّ مضمَّن");
 ok(/\/FT3 /.test(all),"ومُعلَنٌ في موارد الصفحة");
 ok(/beginbfchar/.test(all),"و/ToUnicode لخريطة الاستخراج");
 /* «صالة» = ص ا ل ة ⇒ أولُ رمزٍ يُكتَسَب لآخِرِ محرفٍ (ة = 0629)،
    لأنّ المستخرِج يعكس السطرَ العربيّ إلى ترتيبه المنطقيّ. */
 ok(/<01> <0629>/.test(all),"والترتيبُ معكوسٌ ليخرج النصُّ صحيحاً عند النسخ");
});

group("PDF: بلا عربيّةٍ لا كائناتِ خطٍّ زائدة",()=>{
 newState();
 D.addText([0,0],"A-101",1,0,"bl");
 const r=PDF.toPDF(RN.scene().P,{x0:-500,y0:-1000,x1:3000,y1:1000},{});
 const all=Buffer.from(r.bytes).toString("latin1");
 ok(!/\/Subtype \/Type3/.test(all),"لا خطَّ Type3 بلا داعٍ");
 ok(/\(A-101\) Tj/.test(new TextDecoder("latin1").decode(r.stream)),
  "واللاتينيُّ نصٌّ عاديٌّ كما كان");
});

/* ═══ ٣ · android-patch: API 36 ولازمُه ═══ */
group("android-patch: هدفُ ٣٦ يُطبَّق على قالب Capacitor ويُكرَّر بأمان",()=>{
 const VARS=`ext {
    minSdkVersion = 22
    compileSdkVersion = 34
    targetSdkVersion = 34
}`;
 const v=AP.bumpSdk(VARS);
 ok(/compileSdkVersion = 36/.test(v),"compileSdk صار ٣٦");
 ok(/targetSdkVersion = 36/.test(v),"targetSdk صار ٣٦");
 ok(/minSdkVersion = 22/.test(v),"minSdk لم يُمسّ");
 eq(AP.bumpSdk(v),v,"آمنٌ للتكرار (variables)");

 const g=AP.bumpAgp("classpath 'com.android.tools.build:gradle:8.2.1'");
 ok(g.includes("8.7.3"),"AGP ارتفع إلى 8.7.3 — شرطُ compileSdk 36");
 const w=AP.bumpGradleDist("distributionUrl=https\\://services.gradle.org/distributions/gradle-8.2.1-all.zip");
 ok(w.includes("gradle-8.9-all.zip"),"وGradle 8.9 — شرطُ AGP 8.7");
 const p1=AP.suppressSdkWarning("org.gradle.jvmargs=-Xmx1g\n");
 ok(p1.includes("android.suppressUnsupportedCompileSdk=36"),"التحذيرُ مكتومٌ صراحةً");
 eq(AP.suppressSdkWarning(p1),p1,"ولا يتكرّر السطر");
 eq(AP.SDK_TARGET,36,"الهدفُ المُعلَن");
});

summary();
