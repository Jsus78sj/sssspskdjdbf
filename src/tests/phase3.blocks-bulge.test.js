/* ═══ المرحلة 3 (ب) — الكتل تحفظ أقواس الخطوط الحرّة ═══
   الخطّ الحرّ بوليلاين بـbulge. قبل هذه الشريحة كان تجميده في كتلة
   يسقط كلَّ قوسٍ وتراً (outlineOf) أو وترَ طرفين (shapeOf)،
   وexplode لم يعرف bulge أصلاً. هنا يُثبَت المسار كاملاً:
   تحديد ← تجميد بلا فقد ← إدراج بدوران ومرآة ومقياس ← تفكيك إلى
   خطٍّ حرٍّ بانتفاخه ← DXF يكتب رمز 42 في تعريف الكتلة. */
import "./harness.js";
import {S,DEF,loadState,ensureShape,edit} from "../core/state.js";
import {collectFromSel} from "../tools/blockcollect.js";
import * as BLK from "../core/blocks.js";
import {explodeInstance} from "../tools/blockops.js";
import {tracePrim} from "../ui/blockdraw.js";
import {toDXF} from "../io/dxf.js";
import * as RND from "../core/render.js";

let PASS=0, FAIL=0;
const chk=(n,f)=>{
 try{f(); PASS++; console.log("  ✓ "+n)}
 catch(e){FAIL++; console.error("  ✗ "+n+"\n    "+((e&&e.message)||e))}
};
const ok=(c,m)=>{if(!c)throw new Error(m||"شرطٌ خاطئ")};
const near=(a,b,e,m)=>{if(Math.abs(a-b)>(e==null?1:e))
 throw new Error((m||"")+`: ${a} لا ${b} (±${e==null?1:e})`)};

console.log("═ phase3.blocks-bulge.test.js ═");
loadState(DEF(),true);
ensureShape();

/* خطٌّ حرّ مستديرُ الركن: (0,0)→(3000,0) قوس r=1000 →(4000,1000)→(4000,3000) */
const B1=Math.tan((Math.PI/2)/4);           /* ربع دائرة */
S.plines.push({id:"PLT1",
 pts:[[0,0],[3000,0],[4000,1000],[4000,3000]],
 closed:0, bulge:[0,B1,0], level:S.meta.level});
/* نصف دائرة مغلقة تقريباً: (0,0)→(1000,0) bulge=1 */
S.plines.push({id:"PLT2", pts:[[0,0],[1000,0]],
 closed:1, bulge:[1,1], level:S.meta.level});

chk("التجميد يحفظ النقاط والانتفاخ والإغلاق",()=>{
 const c=collectFromSel([{k:"pline",id:"PLT1"},{k:"pline",id:"PLT2"}]);
 ok(c.prims.length===2,`العدد ${c.prims.length}`);
 const a=c.prims.find(p=>(p.pts||[]).length===4);
 ok(a&&Array.isArray(a.bulge),"الأول فقد bulge");
 near(a.bulge[1],B1,1e-9,"قيمة الانتفاخ");
 const b=c.prims.find(p=>(p.pts||[]).length===2);
 ok(b&&b.closed===true,"الثاني لم يبقَ مغلقاً");
 ok(b.bulge&&b.bulge[0]===1,"نصف الدائرة فقد انتفاخه");
});

chk("صندوق التجميد يدخله انتفاخ القوس",()=>{
 const c=collectFromSel([{k:"pline",id:"PLT2"}]);
 /* نصف دائرة فوق الوتر: أقصى ارتفاع = نصف القطر = 500 */
 ok(c.bb.y1>400,`y1=${c.bb.y1} — الوتر وحده يعطي 0`);
});

chk("explode الصلب يحفظ bulge ويدوّر النقاط",()=>{
 BLK.defineBlock({name:"bulge1",prims:[{t:"pline",
  pts:[[0,0],[3000,0],[4000,1000],[4000,3000]],
  closed:false,bulge:[0,B1,0]}]});
 const ex=BLK.explode(BLK.makeInstance("bulge1",
  {x:1000,y:2000,rot:Math.PI/2}));
 const p=ex[0];
 ok(p.t==="pline"&&Array.isArray(p.bulge),"سقط bulge عند explode");
 near(p.bulge[1],B1,1e-9,"تغيّرت قيمة الانتفاخ");
 /* (0,0)+rot90+إزاحة = (1000,2000) · (3000,0) → (1000,5000) */
 near(p.pts[0][0],1000,1,"x المبدأ"); near(p.pts[0][1],2000,1,"y المبدأ");
 near(p.pts[1][0],1000,1,"x بعد الدوران");
 near(p.pts[1][1],5000,1,"y بعد الدوران");
});

chk("المرآة تقلب إشارة bulge ولا تحذفه",()=>{
 const ex=BLK.explode(BLK.makeInstance("bulge1",{mirror:true}));
 const p=ex[0];
 ok(Array.isArray(p.bulge),"المرآة حذفت bulge");
 near(p.bulge[1],-B1,1e-9,"لم تنقلب الإشارة");
 near(p.pts[1][0],-3000,1,"النقطة لم تنعكس");
});

chk("المقياس غير المتساوي يقطّع القوس ولا يكذب bulge",()=>{
 const ex=BLK.explode(BLK.makeInstance("bulge1",{scaleX:2,scaleY:0.5}));
 const p=ex[0];
 ok(!p.bulge,"بقي bulge تحت تحويلٍ غير مطابق");
 ok(p.pts.length>4,"لا نقاط تقطيع");
 /* الوتر المُحوَّل من (6000,0) إلى (8000,500): القوس ينحني عنه
    ~207 مم عند المنتصف — بلا تقطيعٍ لوقعت كل النقاط على الوتر */
 const onChord=q=>Math.abs(q[1]-(q[0]-6000)/4);
 ok(p.pts.some(q=>q[0]>6000&&q[0]<8000&&onChord(q)>150),
  "النقاط كلّها على الوتر — القوس لم يُقطَّع");
});

chk("bbox يقيس الانتفاخ لا الوتر",()=>{
 BLK.defineBlock({name:"bulge2",prims:[{t:"pline",
  pts:[[0,0],[1000,0]],closed:true,bulge:[1,1]}]});
 const bb=BLK.bbox(BLK.makeInstance("bulge2"));
 ok(bb.maxY>490,`maxY=${bb.maxY} — أقصى الدائرة 500`);
});

chk("الإصابة تتبع القوس لا الوتر",()=>{
 /* نقطةٌ فوق منتصف الوتر بـ 480: على الوتر بعيدة، على القوس قريبة */
 const d=BLK.instDist(BLK.makeInstance("bulge2"),500,480);
 ok(d<60,`d=${d} — لو وتر لكانت ~480`);
});

chk("التفكيك يعيد خطاً حراً بانتفاخه",()=>{
 S.blocks.length=0;
 const inst=BLK.makeInstance("bulge1",{x:0,y:0});
 S.blocks.push(inst);
 const r=edit(()=>explodeInstance(inst),"تفكيك اختبار");
 const out=(r&&r.made)||[];
 ok(out.length===1,`الناتج ${out.length}`);
 ok(Array.isArray(out[0].bulge)&&Math.abs(out[0].bulge[1]-B1)<1e-6,
  "الخطّ الناتج بلا bulge");
 ok(S.blocks.length===0,"المثيل لم يُزَل");
});

chk("tracePrim يرسم القطعة المنتفخة قوساً",()=>{
 const calls=[];
 const ctx={beginPath(){},moveTo(){},lineTo(){},closePath(){},
  stroke(){},arc(...a){calls.push(a)}};
 tracePrim(ctx,{t:"pline",pts:[[0,0],[3000,0],[4000,1000]],
  closed:false,bulge:[0,B1]},q=>[q[0],-q[1]]);
 ok(calls.length===1,`arc نُودي ${calls.length} مرة`);
 /* مركز القوس (3000,1000) ونصف قطره 1000 — بتحويل y المقلوب */
 near(calls[0][0],3000,1,"مركز x"); near(calls[0][1],-1000,1,"مركز y");
 near(calls[0][2],1000,1,"نصف القطر");
});

chk("DXF يكتب bulge (رمز 42) في تعريف الكتلة",()=>{
 const defs=[{name:"bulge1",base:[0,0],prims:[{t:"pline",
  pts:[[0,0],[3000,0],[4000,1000]],closed:false,bulge:[0,B1]}]}];
 /* التعريفات تُرشَّح إلى المستعملة — فلا قسم بلا مثيل */
 const d=toDXF([],{x0:0,y0:0,x1:1,y1:1},
  {blocks:{insts:[{id:"b1",block:"bulge1",x:0,y:0}],defs}});
 ok(d.includes("BLOCKS"),"لا قسم BLOCKS");
 ok(/\n42\n/.test(d),"لا رمز 42 في التعريف");
});

chk("المشهد يرسم قوس الكتلة قوساً لا وتراً",()=>{
 S.blocks.length=0;
 S.blocks.push(BLK.makeInstance("bulge1",{x:0,y:0}));
 RND.invalidate();
 const P=RND.scene().P.filter(g=>g.bid);
 ok(P.some(g=>g.t==="arc"),"لا قوس في نطاق الكتل — رُسم وتراً");
 ok(P.filter(g=>g.t==="line").length===2,"القطع المستقيمة لم تبقَ خطوطاً");
});

console.log(`\n${PASS} نجح · ${FAIL} فشل —`);
if(FAIL)process.exitCode=1;
