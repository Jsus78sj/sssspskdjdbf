/* ═══ أدوات CAD الحرّة — يقودها محرك yqarch ═══
   خط · دائرة · قوس حرّ بأسماء AutoCAD واختصاراتها (L · C · far).
   التخزين كيانات «خطّ متعدّد» أصيلة (بانتفاخ للأقواس) فيكتسب
   الرسمَ والتحديدَ والتراجعَ وDXF من النظام القائم، والهندسةُ —
   هنا وللمعاينة — من جسر المحرك (src/yq/bridge.js) ومساراته.
   الأسماء العربية «خط» و«قوس» باقيةٌ للجدار والجدار القوسي —
   لا كسرَ لعادةٍ قائمة. */
import { addPline, plineLen } from "../core/plines.js";
import { m2,fmtLength} from "../core/units.js";
import { defTool, H, rec, undoStep, ovLen, pvLine, pvPoly } from "./registry.js";
import { circlePline, arcPline3 } from "../yq/bridge.js";
import { edgePoint } from "../yq/engine/curve.js";

const GRN = "#5cd98e", YEL = "#ffd06b", DIMC = "#4b5a6b";

/* عيّنة مسار bulge (من جسر المحرك) نقاطاً للمعاينة — القوس يُرى
   قوساً لا وترياً. */
function sampleSpec(spec, nPer) {
 const P = spec.pts, B = spec.bulge || [], edges = [];
 const N = spec.closed ? P.length : P.length - 1;
 for (let i = 0; i < N; i++) {
  const a = P[i], b = P[(i + 1) % P.length];
  const bg = B[i] || 0, K = Math.max(2, Math.round(nPer * (1 + Math.abs(bg))));
  for (let k = 0; k < K; k++) edges.push(edgePoint({ a, b, bulge: bg }, k / K));
 }
 if (!spec.closed && P.length) edges.push(P[P.length - 1]);
 return edges;
}

/* خط (LINE / L): مقاطع مستقلة بنقطتين، Enter ينهي، U يرفع آخر مقطع */
defTool({
 id: "line", alias: "l line لاين خط_حر", label: "خطّ",
 hint: "نقطتان لكل خطّ · Enter ينهي · U يرفع آخر مقطع · Esc يخرج",
 steps: [
  { p: "نقطة البداية" },
  { p: "النقطة التالية", loop: 1, base: -1, chainRestart: 1,
   opts: { u: { n: "تراجع", run() { undoStep() } } },
   each(ctx, p) {
    const P = ctx.pts;
    if (P.length < 2) return;
    const pl = addPline([P[P.length - 2], p], {});
    rec(ctx, pl, "plines");
    H.rep("ok", `${pl.id} · ${fmtLength(plineLen(pl),{label:1})}`);
   } }],
 prev(ctx, g) {
  const o = [], P = ctx.pts;
  for (let i = 0; i < P.length - 1; i++) o.push(pvLine(P[i], P[i + 1], DIMC));
  if (P.length && g) o.push(pvLine(P[P.length - 1], g, GRN));
  return o;
 }
});

/* دائرة (CIRCLE / C): المركز ثم نقطة على المحيط. نصف قطرٌ مضبوط
   بـ r= في سطر الإدخال أو الشريط يغلب النقرةَ الثانية. */
defTool({
 id: "circle", alias: "c circle دائرة دائره", label: "دائرة",
 hint: "المركز ثم نقطة على المحيط · r=2 يضبط نصف القطر من سطر الإدخال",
 opts: [{ k: "r", label: "نصف القطر م", type: "len", def: "" }],
 steps: [
  { p: "المركز" },
  { p: "نقطة على المحيط", each(ctx, p) {
   const c = ctx.pts[0];
   const ov2 = ovLen("circle", "r");
   const r = ov2 > 0 ? ov2 : Math.hypot(p[0] - c[0], p[1] - c[1]);
   const spec = circlePline(c, r);
   const pl = addPline(spec.pts, { closed: 1, bulge: spec.bulge });
   rec(ctx, pl, "plines");
   H.rep("ok", `${pl.id} · دائرة · نصف القطر ${fmtLength(r,{label:1})}`);
  } }],
 prev(ctx, g) {
  if (!ctx.pts.length || !g) return [];
  const c = ctx.pts[0];
  const ov2 = ovLen("circle", "r");
  const r = ov2 > 0 ? ov2 : Math.hypot(g[0] - c[0], g[1] - c[1]);
  try {
   return [pvPoly(sampleSpec(circlePline(c, r), 16), YEL), pvLine(c, g, DIMC)];
  } catch (e) { return []; }
 }
});

/* قوس حرّ (ثلاث نقاط): البداية · نقطة على القوس · النهاية.
   ليس «a» — تلك لمنطقة قائمة، ولا «arc» — للجدار القوسي. */
defTool({
 id: "farc", alias: "far قوس_حر قوسحر", label: "قوس حرّ",
 hint: "البداية · نقطة على القوس · النهاية",
 steps: [
  { p: "نقطة البداية" },
  { p: "نقطة على القوس", base: 0, box: 1 },
  { p: "النهاية", each(ctx, p) {
   const [a, on] = ctx.pts;
   const spec = arcPline3(a, on, p);
   const pl = addPline(spec.pts, { closed: 0, bulge: spec.bulge });
   rec(ctx, pl, "plines");
   H.rep("ok", `${pl.id} · قوس ${fmtLength(plineLen(pl),{label:1})}`);
  } }],
 prev(ctx, g) {
  const P = ctx.pts, o = [];
  if (P.length === 1 && g) o.push(pvLine(P[0], g, GRN));
  if (P.length === 2 && g) {
   try { o.push(pvPoly(sampleSpec(arcPline3(P[0], P[1], g), 24), YEL)); }
   catch (e) { o.push(pvLine(P[1], g, DIMC)); }
  }
  return o;
 }
});
