/* ═══ الرحلة 3ج: مقابض التحرير المباشر للخطوط الحرّة + متانة دورة DXF ═══
   node src/tests/phase3.grips-dxf.test.js
   يقيس أربعة عقود:
   ١) لكلِّ قطعةٍ مقبضُ منتصف: على القوس نفسه لا على وتره.
   ٢) سحبُ مقبضِ المنتصف يعيد حساب bulge من الرأسين والنقطة،
      وسحبُ الرأس يُبقي bulge كما هو.
   ٣) التصدير: الخطّ الحرّ POLYLINE واحدة برؤوسها ورمز 42، لا فُتات
      LINE/ARC متفرّقة.
   ٤) الدورة: تصديرٌ ثم استيراد يحفظ الشكل — القوسُ المنفرد يعود ARC،
      المتعدِّدُ حلقةً مُقطَّعةً بعمقها القوسيّ، والمغلقةُ تبقى مغلقة. */
import {shim,shimCanvas} from "./harness.js";
shim(); shimCanvas();
import {group,ok,eq,near,summary} from "./harness.js";
const {S,newState}=await import("../core/state.js");
const PL=await import("../core/plines.js");
const ER=await import("../core/entreg.js");
const RN=await import("../core/render.js");
const DXF=await import("../io/dxf.js");
const DXI=await import("../io/dxfin.js");

const reset=()=>{newState(); S.plines.length=0; RN.invalidate()};
const DEF=()=>ER.entDef("pline");
const dxfOf=()=>DXF.toDXF(RN.scene().P,RN.sceneBBox());
const countE=(txt,name)=>(txt.match(new RegExp("\\n"+name+"\\n","g"))||[]).length;

group("مقبض المنتصف: على القوس نفسه",()=>{
 reset();
 PL.addPline([[0,0],[1000,0]],{bulge:[1]});
 const e=S.plines[0], d=DEF();
 const gs=d.grips(e);
 eq(gs.filter(g=>g.k[0]==="v").length,2,"مقبضا الرأسين");
 const m=gs.filter(g=>g.k[0]==="m");
 eq(m.length,1,"مقبض منتصف واحد");
 near(m[0].p[0],500,1e-6,"س = منتصف الوتر");
 near(m[0].p[1],-500,1e-6,"ص على القوس لا على الوتر");
});

group("سحب المنتصف يعيد حساب bulge",()=>{
 reset();
 PL.addPline([[0,0],[1000,0]],{bulge:[1]});
 const e=S.plines[0], d=DEF();
 const o=d.grab(e);
 d.drag(o,{k:"m0"},[500,-200]);
 near(e.bulge[0],0.4,1e-9,"bulge الجديد = 0.4 (قوسٌ عبر النقطة)");
 d.drag(o,{k:"m0"},[500,0]);
 near(e.bulge[0],0,1e-9,"إلى الوتر: bulge = 0");
 /* قطعة مستقيمة تكتسب انحناءً بسحب منتصفها */
 reset();
 PL.addPline([[0,0],[1000,0]],{});
 const e2=S.plines[0];
 d.drag(d.grab(e2),{k:"m0"},[500,300]);
 ok(Math.abs(e2.bulge[0]+0.6)<1e-9,`المستقيم صار قوساً (${e2.bulge[0]})`);
});

group("سحب الرأس يُبقي bulge",()=>{
 reset();
 PL.addPline([[0,0],[1000,0]],{bulge:[1]});
 const e=S.plines[0], d=DEF();
 d.drag(d.grab(e),{k:"v0"},[100,50]);
 near(e.bulge[0],1,1e-12,"bulge لم يتغيّر");
 eq(e.pts[0][0],100,"الرأس تحرّك");
});

group("المستقيمة والمغلقة",()=>{
 reset();
 PL.addPline([[0,0],[1000,0]],{});
 let m=DEF().grips(S.plines[0]).filter(g=>g.k[0]==="m");
 near(m[0].p[1],0,1e-9,"المستقيم: المنتصف على الوتر");
 reset();
 PL.addPline([[0,0],[1000,0],[1000,1000],[0,1000]],{closed:1});
 eq(DEF().grips(S.plines[0]).length,8,"المغلقة: ٤ رؤوس + ٤ منتصفات (مع الغالقة)");
});

group("تصدير: POLYLINE واحدة برمز 42",()=>{
 reset();
 PL.addPline([[0,0],[1000,0],[1000,1000]],{bulge:[0.5,0]});
 RN.invalidate();
 const txt=dxfOf();
 eq(countE(txt,"POLYLINE"),1,"POLYLINE واحدة لا قطعتين");
 eq(countE(txt,"LINE"),0,"لا فُتات LINE");
 eq(countE(txt,"ARC"),0,"لا فُتات ARC");
 ok(txt.includes("\n42\n0.500000\n"),"رمز 42 يحمل bulge = 0.5");
});

group("الدورة: تصديرٌ ثم استيراد",()=>{
 /* متعدِّدٌ مفتوح بقوس: يعود حلقةً مُقطَّعة بعمقها */
 reset();
 PL.addPline([[0,0],[1000,0],[1000,1000]],{bulge:[0.5,0]});
 RN.invalidate();
 let back=DXI.parseDXF(dxfOf());
 let p=back.ents.filter(x=>x.t==="p");
 eq(p.length,1,"حلقة واحدة");
 ok(p[0].pts.length>3,"القوس مُقطَّع إلى نقاط");
 ok(Math.min(...p[0].pts.map(q=>q[1]))<-200,"العمق القوسي محفوظ");
 ok(!p[0].cl,"مفتوحة كما كانت");
 /* قوسٌ منفرد: يعود كيان ARC حقيقيّاً بنصف القطر نفسه */
 reset();
 PL.addPline([[0,0],[1000,0]],{bulge:[0.5]});
 RN.invalidate();
 back=DXI.parseDXF(dxfOf());
 const a=back.ents.filter(x=>x.t==="a");
 eq(a.length,1,"ARC واحد");
 near(a[0].r,625,1e-6,"نصف القطر محفوظ (625)");
 /* دائرة: تبقى مغلقة وبارتفاعها */
 reset();
 PL.addPline([[500,0],[0,500],[-500,0],[0,-500]],{closed:1,bulge:[1,1,1,1]});
 RN.invalidate();
 back=DXI.parseDXF(dxfOf());
 p=back.ents.filter(x=>x.t==="p");
 eq(p.length,1,"حلقة الدائرة");
 eq(p[0].cl,1,"مغلقة (٧٠=١)");
 ok(Math.max(...p[0].pts.map(q=>q[1]))>400,"الارتفاع محفوظ");
});

summary();
