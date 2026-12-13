/* ═══ أنماط التهشير — حيويةُ الزاوية والتوافقُ والمصنفُ المحميّ ═══
   التركيز: تغييرُ النمط يسري في hatchOf بلا كاش، والمصمت لا يلتفت
   لزاويةٍ، وsc الصريح يغلب في التباعد وحده. التشغيل:
   node src/tests/hatches.test.js */
import {shim,group,ok,eq,summary} from "./harness.js";
shim();
import {readFileSync} from "node:fs";
import {dirname,join} from "node:path";
import {fileURLToPath} from "node:url";

const ROOT=join(dirname(fileURLToPath(import.meta.url)),"..","..");
const src=r=>readFileSync(join(ROOT,r),"utf8")
 .replace(/\/\*[\s\S]*?\*\//g,"").replace(/^\s*\/\/.*$/gm,"");

const ST=await import("../core/state.js");
const {S,DEF,loadState,clearHistory,snapshot,canUndo,undo,editFailed,ensureShape}=ST;
const HT=await import("../core/hatches.js");
const SY=await import("../io/style.js");

const reset=()=>{loadState(DEF(),true); clearHistory(); ensureShape()};

group("hatches — المصنع والرجوع",()=>{
 reset();
 eq(S.hatches.ANSI31.ang,45,"المصنع ANSI31 بزاوية 45");
 eq(S.hatches.SOLID.solid,1,"وSOLID مصمت");
 eq(HT.hatchDef("MB-X").ang,45,"والمجهول يرجع للنمط العام");
 eq(HT.hatchDef("SOLID").solid,1,"والرجوعيّ SOLID مصمت");
 const ho=SY.hatchOf({t:"hatch",L:"A-WALL-PATT",pat:"ANSI31",loops:[]},
  "svg",SY.ctxOf("svg"));
 eq(ho.sets[0][0],45,"الزاوية الافتراضية 45 كما كانت");
});

group("hatches — أدوات الوصول: الاسم واللائحة والوصف",()=>{
 reset();
 ok(HT.patNameOk("MB-BRICK"),"اسمٌ لاتينيٌّ سليم مقبول");
 eq(HT.patNameOk("١خطأ"),false,"واسمٌ غير لاتينيٍّ مرفوض");
 eq(Object.keys(HT.defHatches()).length,6,"المصنع ستة: ANSI31 وSOLID وأنماط الموادّ الأربعة");
 eq(HT.patLabel("ANSI31"),"تهشير عام","الوصف من المصنع");
 eq(HT.patLabel("MB-NONE"),"تهشير عام","والمجهول يرجع لوصف النمط العام");
 HT.addHatch("MB-BRICK2","طوب مزخرف",15,4,0);
 eq(HT.patLabel("MB-BRICK2"),"طوب مزخرف","والوصف المخصَّص بعد الإضافة");
 const base=Object.keys(HT.defHatches()).length;
 const list=HT.patList();
 eq(list.length,base+1,"القائمة تضمّ المصنع والمخصَّص");
 ok(list.some(x=>x.k==="MB-BRICK2"&&x.custom&&x.ang===15),
  "والمخصَّص يحمل ang وعلامة custom");
 ok(list.some(x=>x.k==="ANSI31"&&!x.custom),
  "والمصنعيّ بلا علامة custom");
});

group("hatches — الزاوية والتباعد يصلان hatchOf حيَّين",()=>{
 reset();
 eq(HT.addHatch("MB-BRICK","طوب",0,8,0),"MB-BRICK","أُضيف");
 const raw={t:"hatch",L:"A-WALL-PATT",pat:"MB-BRICK",loops:[]};
 const ho=SY.hatchOf(raw,"svg",SY.ctxOf("svg",{k:1}));
 eq(ho.sets[0][0],0,"الزاوية من النمط 0");
 eq(ho.sets[0][1],8,"والتباعد من النمط 8 (بلا sc صريح)");
 eq(ho.solid,0,"وليس مصمتاً");
 const ho2=SY.hatchOf(Object.assign({},raw,{sc:99}),"svg",SY.ctxOf("svg"));
 eq(ho2.sets[0][1],99,"sc الصريح يغلب في التباعد");
 eq(ho2.sets[0][0],0,"والزاوية تبقى من النمط");
});

group("hatches — المصمت متصالِبٌ مهما كانت زاوية نمطه",()=>{
 reset();
 HT.addHatch("MB-SOLID2","مصمت بزاوية",30,5,1);
 const ho=SY.hatchOf({t:"hatch",L:"A-WALL-PATT",pat:"MB-SOLID2",loops:[]},
  "svg",SY.ctxOf("svg"));
 eq(ho.solid,1,"مصمت");
 eq(ho.sets[0][0],45,"والمتصالب 45");
 eq(ho.sets[1][0],135,"و135");
});

group("hatches — تراجعٌ يزيل الإضافة ويعيد العدّ",()=>{
 reset();
 const n0=Object.keys(S.hatches).length;
 HT.addHatch("MB-UNDO","تراجع",30,6,0);
 ok(canUndo(),"خطوة التاريخ مضافة");
 undo();
 eq(HT.patOk("MB-UNDO"),null,"تراجع واحد يزيل النمط");
 eq(Object.keys(S.hatches).length,n0,"والعد يعود كما كان");
});

group("hatches — حفظٌ وفتح",()=>{
 reset();
 HT.addHatch("MB-SAVE","محفوظ",60,7,0);
 const j=snapshot();
 reset();
 eq(HT.patOk("MB-SAVE"),null,"قبل الفتح");
 loadState(JSON.parse(j),true);
 eq(HT.hatchDef("MB-SAVE").ang,60,"وبعد الفتح زاويته 60");
 eq(HT.hatchDef("MB-SAVE").mm,7,"وتباعده 7");
});

group("hatches — المصنع محميّ والمدخل الفاسد لا يكتب",()=>{
 reset();
 eq(HT.addHatch("ANSI31","x",1,5,0),false,"لا يُظلَّل المصنع");
 eq(HT.delHatch("ANSI31"),false,"ولا يُحذَف");
 eq(HT.delHatch("MB-NONE"),false,"وغيرُ الموجود يُرفَض");
 eq(HT.addHatch("اسم عربي","x",45,5,0),undefined,"اسم غير لاتيني مرفوض");
 ok(editFailed(),"وعلّم الفشل");
 eq(HT.patOk("اسم عربي"),null,"ولم يُكتب");
 const n0=Object.keys(S.hatches).length;
 eq(HT.addHatch("MB-BAD","x",45,-1,0),undefined,"وتباعدٌ سالب مرفوض");
 eq(Object.keys(S.hatches).length,n0,"والعدّ لم يتغيّر");
 /* الحدّ LIM.hatches.max=100 على المخصصة وحدها (كما في dimstyles) —
    المصنعيّان (ANSI31/SOLID) لا يُحسَبان منه فيبلغ المجموع 102 */
 HT.resetHatches();
 for(let i=0;i<100;i++)HT.addHatch("MB-F"+i,"ت",30,5,0);
 eq(Object.keys(S.hatches).length,106,
  "100 custom + 6 factory = 106");
 eq(HT.addHatch("MB-FNEXT","ت",30,5,0),undefined,
  "والنمط رقم 101 المخصَّص فوق السقف مرفوض");
 ok(editFailed(),"وعلّم الفشل");
});

group("hatches — حرّاسٌ مصدرية",()=>{
 const st=src("src/io/style.js");
 ok(/hatchDef\(\(g&&g\.pat\)\|\|"ANSI31"\)/.test(st),
  "style.hatchOf يقرأ النمط من البيانات الحيّة");
 ok(!/\[\[45,sp\]\]\s*:\s*\[\[45,sp\]\]/.test(st.replace(/\s+/g,"")),
  "ولا أثر للزاوية الحرفية 45 في مسار غير المصمت");
 const tm=src("src/core/state.js");
 ok(tm.indexOf("HT.normHatches()")<tm.indexOf("LY.normLays()"),
  "ensureShape تُطبِّع الأنماط قبل الطبقات");
});

group("material hatches: distinct geometry, holes and bounded work",()=>{
 reset();
 const loop=[[0,0],[3000,0],[3000,2000],[0,2000]];
 const hole=[[1200,600],[1800,600],[1800,1400],[1200,1400]];
 const marks=SY.hatchMarks([loop,hole],900,110);
 ok(marks.segs.length>0,"concrete markers generated directly");
 const counts=[];
 for(const pat of ["CONC","STEEL","BLOCK","EARTH"]){
  const hs=SY.hatchOf({pat,L:"A-AREA"},"dxf",SY.ctxOf("dxf",{k:100}));
  const H=SY.hatchGeometry([loop,hole],hs);
  ok(H.lines.length>0,pat+" draws geometry");
  eq(H.cut,0,pat+" fits budget");
  ok(H.lines.every(([a,b])=>[a,b,[(a[0]+b[0])/2,(a[1]+b[1])/2]].every(p=>
   p[0]>=-1e-6&&p[0]<=3000.000001&&p[1]>=-1e-6&&p[1]<=2000.000001&&
   !(p[0]>1200.001&&p[0]<1799.999&&p[1]>600.001&&p[1]<1399.999))),pat+" stays inside and avoids hole");
  counts.push(H.lines.length);
 }
 ok(new Set(counts).size>=3,"material symbols differ");
 const a=SY.hatchOf({pat:"STEEL",L:"A-AREA",sc:600},"dxf",SY.ctxOf("dxf",{k:100}));
 eq(a.fams[1].off,180,"explicit scale scales paired-line gap too");
 ok(SY.hatchLines([[[0,0],[1e7,0],[1e7,10],[0,10]]],0,2,{dash:[1,1]}).cut>0,"long dashes are bounded");
});
const SVG=await import("../io/svg.js");
const DXF=await import("../io/dxf.js");
const PDF=await import("../io/pdf.js");
group("material exports",()=>{
 reset();
 const box={x0:0,y0:0,x1:3000,y1:2000};
 for(const pat of ["CONC","STEEL","BLOCK","EARTH"]){
  const prim=[{t:"hatch",L:"A-AREA",pat,loops:[[[0,0],[3000,0],[3000,2000],[0,2000]]]}];
  ok(SVG.toSVG(prim,box).txt.includes('<path d="M '),pat+" SVG vector geometry");
  ok(DXF.toDXF(prim,box).includes("LINE"),pat+" DXF lines");
  ok(PDF.toPDF(prim,box).bytes.length>100,pat+" PDF built");
 }
 const saved=JSON.parse(snapshot());loadState(saved,true);
 eq(HT.hatchDef("STEEL").dbl,0.9,"material survives save/open");
});

process.exit(summary()?1:0);
