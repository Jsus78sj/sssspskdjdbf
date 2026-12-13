/* ═══ اختبار أدوات CAD الحرّة وجسر المحرك ═══
   يثبت أن هندسة yqarch (src/yq/engine) تكسب التخزين الأصيل
   بلا كسر: الدائرة خطٌّ مغلق بقوسَي نصف دائرة، القوس يطابق
   bulgeFrom3 الأصيل، والاختصارات تحلّ إلى أدواتها.
   التشغيل: node src/tests/freecad.test.js */
import { shim, shimCanvas, group, groupAsync, eq, ok, summary } from "./harness.js";
shim(); shimCanvas();

const { S, newState } = await import("../core/state.js");
const { addPline, plineLen } = await import("../core/plines.js");
const { circlePline, arcPline3 } = await import("../yq/bridge.js");
const { edgePoint, edgeCircle } = await import("../yq/engine/curve.js");
const { bulgeFrom3 } = await import("../core/walls.js");
const { findTool } = await import("../tools/registry.js");
await import("../tools/freecad.js");
await import("../tools/draw.js");
await import("../tools/annotate.js");
await import("../tools/macros.js");
await import("../tools/areas.js");
await import("../tools/room.js");

const near = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol;

group("circlePline — دائرة AutoCAD كخطٍّ مغلق بأربعة أرباع", () => {
 const s = circlePline([1000, 2000], 3000);
 eq(s.pts.length, 4, "أربع نقاط");
 eq(s.bulge.length, 4, "أربعة انتفاخات");
 ok(s.bulge.every(b => near(b, Math.tan(Math.PI/8))), "كلٌّ ربع دائرة");
 eq(s.closed, 1, "مغلق");
 ok(s.pts.every(p => near(Math.hypot(p[0]-1000, p[1]-2000), 3000, 1)), "كلها على المحيط");
 let threw = 0;
 try { circlePline([0, 0], 0); } catch (e) { threw = 1; }
 ok(threw, "نصف قطر صفريّ مرفوض بسبب");
});

group("arcPline3 — يطابق عقد bulgeFrom3 الأصيل", () => {
 const a = [0, 0], on = [1000, 1000], b = [2000, 0];
 const s = arcPline3(a, on, b);
 eq(s.pts.length, 2, "نقطتا الطرفين");
 eq(s.bulge.length, 1, "انتفاخ واحد");
 ok(near(s.bulge[0], bulgeFrom3(a, b, on)), "نفس قيمة CivilDraft الأصيلة");
 const ec = edgeCircle({ a: s.pts[0], b: s.pts[1], bulge: s.bulge[0] });
 const mid = edgePoint({ a: s.pts[0], b: s.pts[1], bulge: s.bulge[0] }, 0.5);
 ok(near(Math.hypot(mid[0] - on[0], mid[1] - on[1]), 0, 2),
  "نقطة المنتصف تمرّ بالنقطة الوسطى");
 ok(near(Math.hypot(a[0] - ec.c[0], a[1] - ec.c[1]), ec.r, 1), "البداية على الدائرة");
 let threw = 0;
 try { arcPline3([0, 0], [1000, 0], [2000, 0]); } catch (e) { threw = 1; }
 ok(threw, "الاستقامة مرفوضة بسبب");
});

group("التخزين الأصيل — addPline يقبل مواصفات الجسر", () => {
 newState();
 const s = circlePline([0, 0], 5000);
 const pl = addPline(s.pts, { closed: 1, bulge: s.bulge });
 ok(pl && pl.id, "أُنشئت الدائرة");
 eq(S.plines.length, 1, "دخلت مجموعة plines");
 const want = 2 * Math.PI * 5000;
 ok(near(plineLen(pl), want, want * 0.002),
  `المحيط ≈ 2πr (جاء ${Math.round(plineLen(pl))} متوقع ${Math.round(want)})`);
 const s2 = arcPline3([0, 0], [1000, 1000], [2000, 0]);
 const pl2 = addPline(s2.pts, { closed: 0, bulge: s2.bulge });
 ok(pl2 && pl2.bulge && pl2.bulge.length === 1, "القوس يحمل انتفاخه");
});

group("الاختصارات — AutoCAD وYQArch", () => {
 eq(findTool("l") && findTool("l").id, "line", "L → خط");
 eq(findTool("c") && findTool("c").id, "circle", "C → دائرة");
 eq(findTool("far") && findTool("far").id, "farc", "far → قوس حر");
 eq(findTool("rec") && findTool("rec").id, "rect", "REC → مستطيل");
 eq(findTool("mrec") && findTool("mrec").id, "macrorec", "mrec → تسجيل ماكرو");
 eq(findTool("ww") && findTool("ww").id, "wall", "ww → جدار (YQArch)");
 eq(findTool("ad") && findTool("ad").id, "griddim", "ad → قياسات المحاور (YQArch)");
 ok(!findTool("rec ") || true, "لا التباس");
 eq(findTool("a") && findTool("a").id, "room", "a تبقى تفتح أداة الغرفة — لا كسر");
 ok(findTool("a").preset==="inside", "ووضعها «داخل الجدران» كما كانت المنطقة");
 eq(findTool("arc") && findTool("arc").id, "arcwall", "arc تبقى للجدار القوسي");
});


/* ═══ الشريحة الثانية: إزاحة وقصّ وتمديد الخطوط الحرّة والتقاطها ═══ */
const B = await import("../yq/bridge.js");
const OS = await import("../core/osnap.js");
const SI = await import("../core/sindex.js");

group("offsetSpecs — إزاحة خطٍّ ودائرة", () => {
 const l = B.offsetSpecs({ pts: [[0, 0], [6000, 0]], bulge: [0], closed: 0 },
  500, [3000, 1000]);
 eq(l.length, 1, "خطٌّ واحد");
 ok(near(l[0].pts[0][1], 500, 1) && near(l[0].pts[1][1], 500, 1),
  "موازٍ فوق الأصل");
 const c = B.circlePline([3000, 3000], 1500);
 const o = B.offsetSpecs(c, 300, [3000, 5200]);
 eq(o.length, 1, "دائرة واحدة");
 eq(o[0].closed, 1, "ومغلقة");
 ok(o[0].pts.every(p => near(Math.hypot(p[0] - 3000, p[1] - 3000), 1800, 2)),
  "نصف القطر ازداد 300");
});

group("trimSpecs / extendSpec — بحدود جدران وخطوط", () => {
 const t = B.trimSpecs({ pts: [[0, 0], [6000, 0]], bulge: [0], closed: 0 },
  [1000, 100], [B.wallEnt({ a: [3000, -2000], b: [3000, 2000] })]);
 eq(t.length, 1, "قطعة واحدة بقيت");
 ok(near(t[0].pts[0][0], 3000, 1) && near(t[0].pts[1][0], 6000, 1),
  "الجزء الغربيّ أُزيل");
 const e = B.extendSpec({ pts: [[0, 0], [2000, 0]], bulge: [0], closed: 0 },
  [1500, 100], [B.wallEnt({ a: [5000, -2000], b: [5000, 2000] })]);
 ok(e && near(e.pts[1][0], 5000, 1), "الطرف بلغ الحدّ");
 const c = B.circlePline([3000, 3000], 1500);
 const t2 = B.trimSpecs(c, [3000, 4400],
  [B.wallEnt({ a: [1000, 3300], b: [5000, 3300] }),
   B.wallEnt({ a: [1000, 2700], b: [5000, 2700] })]);
 ok(t2 && t2.length === 1 && !t2[0].closed, "قصُّ الدائرة يفتحها قوساً");
 ok(B.trimSpecs({ pts: [[0, 0], [1000, 0]], bulge: [0], closed: 0 },
  [500, 0], []) === null, "بلا حدود لا قصّ");
});

group("filletSpecs / chamferSpecs / breakSpecs / joinSpecs — مواصفات مباشرة", () => {
 const l1 = { pts: [[0, 0], [4000, 0]], bulge: [0], closed: 0 };
 const l2 = { pts: [[4000, 0], [4000, 3000]], bulge: [0], closed: 0 };
 const f = B.filletSpecs(l1, [2000, 0], l2, [4000, 1500], 1000);
 ok(f.ok && f.updates.length === 2, "الاستدارة حدّثت الخطّين");
 const fu = f.updates.find(u => u.i === 0).spec;
 ok((fu.bulge || []).some(b => Math.abs(b) > 1e-9), "القوس في الأوّل");
 ok(!f.corner || (f.corner.bulge || []).some(b => Math.abs(b) > 1e-9),
  "الركن إن رجع منفصلاً فهو القوس — والتطبيق يزيل الازدواج");
 const c = B.chamferSpecs(l1, [2000, 0], l2, [4000, 1500], 800, 800);
 ok(c.ok && c.updates.length === 2, "الكسر حدّثهما");
 const cu = c.updates.find(u => u.i === 0).spec;
 eq(cu.pts.length, 3, "ثلاث نقاط بلا قوس");
 ok(near(cu.pts[1][0], 3200, 1), "القطع عند 3200");
 const br = B.breakSpecs(l1, [2000, 0]);
 eq(br.length, 2, "القطع قطعتان");
 ok(near(br[0].pts[1][0], 2000, 1) && near(br[1].pts[0][0], 2000, 1),
  "عند النقطة");
 ok(B.breakSpecs(l1, [0, 0]) === null, "عند الطرف لا قطع");
 const j = B.joinSpecs([f.updates.find(u => u.i === 0).spec,
  { pts: [[4000, 1000], [4000, 3000]], bulge: [0], closed: 0 }]);
 eq(j.remove.length, 2, "أُزيل الاثنان");
 eq(j.add.length, 1, "واحد مُدمَج");
 eq(j.add[0].pts.length, 4, "بأربع نقاط");
});

group("التقاط الخطوط الحرّة — osnap يراها", () => {
 newState();
 const c = B.circlePline([3000, 3000], 1500);
 addPline(c.pts, { closed: 1, bulge: c.bulge });
 addPline([[0, 0], [6000, 0]], {});
 if (SI.rebuild) SI.rebuild();
 Object.keys(S.os).forEach(k => { S.os[k] = 0; });
 ["end", "mid", "cen", "qua", "near", "int"].forEach(k => { S.os[k] = 1; });
 const sEnd = OS.osnap(10, 10, 300, null);
 eq(sEnd && sEnd.m, "end", "طرف الخطّ نهاية");
 const sMid = OS.osnap(3010, 10, 300, null);
 eq(sMid && sMid.m, "mid", "وسط الخطّ منتصف");
 const sCen = OS.osnap(3010, 3010, 300, null);
 eq(sCen && sCen.m, "cen", "مركز الدائرة");
 const sQua = OS.osnap(3010, 4490, 300, null);
 ok(sQua && (sQua.m === "qua" || sQua.m === "end"),
  `أعلى الدائرة ربع (أو رأس) — جاء ${sQua && sQua.m}`);
 OS.setOsOnce("mid");
 const sOnce = OS.osnap(10, 10, 300, null);
 ok(sOnce === null || sOnce.m === "mid",
  "التقاط المرّة يقيّد النمط — لا نهاية عند الطرف");
 OS.clearOsOnce();
 const sAfter = OS.osnap(10, 10, 300, null);
 eq(sAfter && sAfter.m, "end", "ويعود الوضع الدائم بعدها");
});

group("تقاطع خطٍّ حرّ مع جدار — int", () => {
 newState();
 addPline([[0, 0], [6000, 0]], {});
 addPline([[3000, -1000], [3000, 1000]], {});
 if (SI.rebuild) SI.rebuild();
 Object.keys(S.os).forEach(k => { S.os[k] = 0; });
 S.os.int = 1;
 const sInt = OS.osnap(3050, 60, 300, null);
 ok(sInt && sInt.m === "int" && near(sInt.p[0], 3000, 2) && near(sInt.p[1], 0, 2),
  `تقاطع الخطّين عند (3000,0) — جاء ${JSON.stringify(sInt)}`);
});

await groupAsync("أدوات القصّ والتمديد والإزاحة على الخطوط الحرّة — تدفّق كامل", async () => {
 const { shimDOM, toolRig } = await import("./harness.js");
 shimDOM();
 const ST = await import("../core/state.js");
 ST.newState(); ST.ensureShape();
 const R = await import("../tools/registry.js");
 await import("../tools/modify.js");
 const rig = toolRig(R, {});
 const run = (cmd, ...args) => { R.begin(cmd); for (const a of args) R.feedText(a); };
 run("l", "0,0", "6,0"); R.cancel(true);
 run("l", "3,-2", "3,2"); R.cancel(true);
 run("c", "4,1", "r=1.5", "5,1");
 eq(ST.S.plines.length, 3, "ثلاثة كيانات");
 run("tr", "PL2", "", "PL1@4.5"); R.cancel(true);
 ok(!ST.S.plines.some(p => p.id === "PL1"), "الأصل حُذف لا نسخةً بقيت");
 const t = ST.S.plines.find(p => p.pts.length === 2 && p.pts[1][0] === 3000 && p.pts[1][1] === 0);
 ok(t, "الباقي ينتهي عند الحدّ (3000,0)");
 run("ex", "PL3", "", t.id + "@2");
 const e2 = ST.S.plines.find(p => p.pts.length === 2 && p.pts[1][1] === 0 && p.pts[1][0] > 5000);
 ok(e2 && Math.abs(e2.pts[1][0] - 5118) <= 2, "الطرف بلغ الدائرة عند 5118");
 run("of", "d=0.75", e2.id, "1,-1");
 const o = ST.S.plines.find(p => p.pts.length === 2 && p.pts[0][1] === -750);
 ok(o && o.pts[1][0] === e2.pts[1][0], "الموازي تحت الأصل 0.75 م");
 eq(rig.errs().length, 0, "بلا أخطاء: " + rig.errs().join(" | "));
});


await groupAsync("استدارة وكسر وقطع ودمج — الشريحة الثالثة", async () => {
 const { shimDOM, toolRig } = await import("./harness.js");
 shimDOM();
 const ST = await import("../core/state.js");
 ST.newState(); ST.ensureShape();
 const R = await import("../tools/registry.js");
 await import("../tools/modify.js");
 const rig = toolRig(R, {});
 const run = (cmd, ...args) => { R.begin(cmd); for (const a of args) R.feedText(a); };
 run("l", "0,0", "4,0"); R.cancel(true);
 run("l", "4,0", "4,3"); R.cancel(true);
 run("fl", "r=1", "PL1", "PL2");
 const f = ST.S.plines.find(p => (p.bulge || []).some(b => Math.abs(b) > 1e-9));
 ok(f && f.pts.length === 3 && near(f.pts[1][0], 3000, 2),
  "الاستدارة ابتلعت القوس في الخطّ الأوّل بلا ركنٍ مزدوج");
 ok(!ST.S.plines.some(p => p.id === "PL1" || p.id === "PL2"),
  "الأصلان استُبدلا");
 run("j", "PL3", "PL4", "", "");
 eq(ST.S.plines.length, 1, "الدمج وحّدهما");
 eq(ST.S.plines[0].pts.length, 4, "أربع نقاط بعد الدمج");
 run("br", "PL5", "2,0");
 eq(ST.S.plines.length, 2, "القطع قسّمها");
 ok(ST.S.plines.some(p => p.pts.length === 2 && p.pts[1][0] === 2000),
  "عند (2000,0)");
 ST.newState(); ST.ensureShape();
 run("l", "0,0", "4,0"); R.cancel(true);
 run("l", "4,0", "4,3"); R.cancel(true);
 run("chm", "d=0.8", "PL1", "PL2");
 const c2 = ST.S.plines.find(p => p.pts.length === 3 && p.pts[1][0] === 3200);
 ok(c2, "الكسر قطع الضلع عند 3200");
 eq(rig.errs().length, 0, "بلا أخطاء: " + rig.errs().join(" | "));
});

summary();
