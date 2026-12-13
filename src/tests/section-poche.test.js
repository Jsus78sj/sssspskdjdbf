/* ═══ اختبار poché المقطع ═══ يثبت أن opt.poche اختياريٌّ لا يُغيّر
   السلوك الافتراضي، وأن "solid"/"hatch" يضيفان أوّليةً واحدةً لكل
   شكل جدارٍ (لا للفتحات) فوق الخطوط لا بدلاً منها.
   التشغيل: node src/tests/section-poche.test.js */
import {shim,shimCanvas,group,eq,ok,summary} from "./harness.js";
shim(); shimCanvas();

const {S,newState,ensureShape}=await import("../core/state.js");
const {addWall}=await import("../core/walls.js");
const {addOpen}=await import("../core/opens.js");
const {section,sectPrims,buildSect}=await import("../core/section.js");

const build=()=>{
 newState();
 addWall([0,0],[6000,0],250,"ext","c");
 addWall([6000,0],[6000,4000],250,"ext","c");
 addWall([6000,4000],[0,4000],250,"ext","c");
 addWall([0,4000],[0,0],250,"ext","c");
 const w5=addWall([3000,0],[3000,4000],150,"int","c");
 addOpen(w5,2000,"door",900,2100,0);
};
const A=[-1000,2000], B=[7000,2000];

group("poche غائبٌ — السلوك القديم بلا تغيير",()=>{
 build();
 const t=section(A,B);
 const pr=sectPrims(t,0,0);
 /* منذ حلقة «الواجهات والمقاطع» (المرحلة ٧) الفتحةُ النافذة فراغ:
    الباب لا يُرسَم، وجدارُه قطعٌ صلبةٌ حوله — فالعددُ ليس عددَ
    الأشكال. الثابت: الافتراضي يساوي "none" صراحةً، وكلُّها poly. */
 const prNone=sectPrims(t,0,0,{poche:"none"});
 eq(pr.length,prNone.length,"الافتراضي يساوي none بلا زيادة ولا نقص");
 ok(pr.every(g=>g.t==="poly"),"كلُّها poly كما كانت");
 ok(pr.length>=t.shapes.filter(s=>s.role==="wall").length,
  "لكل جدارٍ قطعةٌ واحدة على الأقل");
});

group('poche:"none" صراحةً — نفس النتيجة',()=>{
 build();
 const t=section(A,B);
 const pr=sectPrims(t,0,0,{poche:"none"});
 eq(pr.length,sectPrims(t,0,0).length,"لا زيادة ولا نقص عن الافتراضي");
});

group('poche:"solid" — تسويدٌ خلف كل شكل جدارٍ وحده',()=>{
 build();
 const t=section(A,B);
 const wallShapes=t.shapes.filter(s=>s.role==="wall").length;
 const base=sectPrims(t,0,0,{poche:"none"}).length;
 const pr=sectPrims(t,0,0,{poche:"solid"});
 eq(pr.length,base+wallShapes,
  "أوّليةٌ إضافيّةٌ واحدة لكل جدارٍ فقط");
 const fills=pr.filter(g=>g.t==="fill");
 eq(fills.length,wallShapes,"عدد التسويدات كعدد الجدران");
 ok(fills.every(g=>g.style==="solid"),"نمطُها solid");
 eq(pr.filter(g=>g.t==="poly").length,base,
  "الخطوطُ القديمة كلُّها باقيةٌ كما هي");
});

group('poche:"hatch" — هاشورٌ بدل التسويد',()=>{
 build();
 const t=section(A,B);
 const wallShapes=t.shapes.filter(s=>s.role==="wall").length;
 const pr=sectPrims(t,0,0,{poche:"hatch"});
 const hatches=pr.filter(g=>g.t==="hatch");
 eq(hatches.length,wallShapes,"عدد الهاشورات كعدد الجدران");
 ok(hatches.every(g=>g.pat==="ANSI31"),"نمطُها ANSI31");
});

group("poche لا يمسّ الفتحات",()=>{
 build();
 const t=section(A,B);
 const openShapes=t.shapes.filter(s=>s.role!=="wall").length;
 ok(openShapes>0,"توجد فتحةٌ في هذا المقطع");
 const pr=sectPrims(t,0,0,{poche:"solid"});
 eq(pr.filter(g=>g.t==="fill").length,
  t.shapes.filter(s=>s.role==="wall").length,
  "التسويد للجدران وحدها — لا شيء منه للفتحة");
});

group("material choice reaches section export",()=>{
 build();const t=section(A,B);
 for(const pat of ["CONC","STEEL","BLOCK","EARTH"]){
  const pr=sectPrims(t,0,0,{poche:"hatch",pat});
  ok(pr.filter(g=>g.t==="hatch").every(g=>g.pat===pat),pat+" preserved");
 }
});
const SE=await import("../io/sect.js");
group("section material export options",()=>{
 build();const t=section(A,B);
 const page=SE.sectPage(t,{poche:"hatch",pat:"CONC"});
 ok(page.prims.some(g=>g.t==="hatch"&&g.pat==="CONC"),"section export passes explicit material");
 ok(!SE.sectPage(t).prims.some(g=>g.t==="hatch"),"old unshaded default preserved");
});
summary();
