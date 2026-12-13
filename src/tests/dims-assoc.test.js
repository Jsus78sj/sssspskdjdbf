/* ═══ الأبعاد الارتباطية (شريحة الأبعاد CadCraft-الأسلوب) ═══
   البُعد الملتقط على عقدة يحمل مرجعاً ويتبع الهندسة عند تغيّرها،
   ويبقى «معلَّقاً» إن حُذف الكيان، ومن بلا عقدة يبقى صريحاً.
   التشغيل: node src/tests/dims-assoc.test.js */
import {shim,group,ok,eq,summary} from "./harness.js";
shim();

const ST=await import("../core/state.js");
const {S,DEF,loadState,clearHistory,ensureShape,edit}=ST;
const D=await import("../core/dims.js");
const W=await import("../core/walls.js");
const {arcParams}=await import("../core/arcmath.js");

const reset=()=>{loadState(DEF(),true); clearHistory(); ensureShape();
 S.meta.dimDec=3};

group("dimsAssoc — الالتقاط على أطراف جدار يزرع مرجعاً",()=>{
 reset();
 const w=edit(()=>W.addWall([0,0],[4000,0],200,"int","c"),"جدار");
 const d=D.addDim("al",[0,0],[4000,0],500);
 eq(d.refA&&d.refA.k,"w","مرجع الطرف الأول جدار");
 eq(d.refA.id,w.id,"هوية الجدار");
 eq(d.refA.p,"a","الطرف a");
 eq(d.refB&&d.refB.p,"b","الطرف b");
 eq(D.dimValue(d),4000,"القيمة ٤٠٠٠");
});

group("dimsAssoc — تحريك الجدار يجرّ البُعد",()=>{
 reset();
 const w=edit(()=>W.addWall([0,0],[4000,0],200,"int","c"),"جدار");
 const d=D.addDim("al",[0,0],[4000,0],500);
 edit(()=>{w.a=[0,1000]; w.b=[4000,1000]},"حرّك");
 D.syncAssoc();
 eq(d.a.join(),"0,1000","الطرف الأول تبع الجدار");
 eq(d.b.join(),"4000,1000","الطرف الثاني تبع الجدار");
 eq(D.dimValue(d),4000,"القيمة بعد التحريك");
 /* تمديد الجدار يحدّث القيمة */
 edit(()=>{w.b=[5500,1000]},"مدّ");
 D.syncAssoc();
 eq(D.dimValue(d),5500,"القيمة ٥٥٠٠ بعد التمديد");
});

group("dimsAssoc — ركن الوجه ورأس الخط المتعدد",()=>{
 reset();
 const w=edit(()=>W.addWall([0,0],[4000,0],200,"int","c"),"جدار");
 const b=W.band(w);
 const d=D.addDim("al",b[0],b[1],300);
 ok(d.refA&&d.refA.k==="wf","مرجع ركن وجه");
 edit(()=>{w.a=[500,0]},"حرّك الركن");
 D.syncAssoc();
 const b2=W.band(w);
 eq(d.a.join(),b2[0].join(),"الركن تبع الوجه");
});

group("dimsAssoc — حذف الكيان يُبقي البُعد معلَّقاً بنقطته الأخيرة",()=>{
 reset();
 const w=edit(()=>W.addWall([0,0],[4000,0],200,"int","c"),"جدار");
 const d=D.addDim("al",[0,0],[4000,0],500);
 edit(()=>W.delWall(w),"احذف");
 D.syncAssoc();
 eq(d.a.join(),"0,0","النقطة بقيت");
 ok(D.dimLoose(d),"والفاحص يعدّه معلَّقاً");
});

group("dimsAssoc — بُعد في الفراغ بلا مرجع يبقى صريحاً",()=>{
 reset();
 const d=D.addDim("al",[100,100],[4100,100],500);
 ok(!d.refA&&!d.refB,"لا مراجع");
 eq(D.dimValue(d),4000,"قيمة صريحة كما كانت");
});

group("dimsAssoc — نصف القطر على مركز قوس جدار",()=>{
 reset();
 const w=edit(()=>W.addWall([0,0],[4000,0],200,"int","c",null,0.5),"قوس");
 const P=arcParams(w);
 ok(P,"للجدار القوسي معاملات قوس");
 const d=D.addDimRad([P.cx,P.cy],P.R,[P.cx+P.R,P.cy]);
 eq(d.refC&&d.refC.k,"wc","مرجع المركز قوسُ جدار");
 eq(D.dimValue(d),Math.round(P.R),"نصف القطر الابتدائي");
 edit(()=>{w.bulge=1.0},"غيّر القوس");
 D.syncAssoc();
 const P2=arcParams(w);
 eq(D.dimValue(d),Math.round(P2.R),"نصف القطر تبع التغيير");
 eq(d.c.join(),[Math.round(P2.cx),Math.round(P2.cy)].join(),"المركز تبع");
});
summary();
