/* ═══ رسم مثيل كتلة على القماش أو في المصغّرة ═══ */
import { explode } from "../core/blocks.js";
import { bulgeArc } from "../core/arcmath.js";
import { pal } from "./theme.js";

/* ═══ تتبّع أوّليةٍ واحدة على مسار القماش ═══
   مشترَكة بين رسم المثيل ومصغّرة لوحة العناصر — T تحويلٌ عالميٌّ→
   شاشة متجانس (y مقلوب). القطعة القوسية (bulge) تُرسَم قوساً حقيقياً
   لا وتَرَين: زاويةُ العالم a0 تقابل -a0 على الشاشة، وsweep الموجب
   يعني تناقصَ الزاوية شاشيّاً فالراية anticlockwise. القوس يبدأ حيث
   انتهت القطعة السابقة فلا وترَ زائد. */
export function tracePrim(ctx, p, T) {
  ctx.beginPath();
  if (p.t === "line") {
    const a = T(p.a), b = T(p.b);
    ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
  } else if (p.t === "arc") {
    const c = T([p.cx, p.cy]);
    const rp = T([p.cx + p.r, p.cy]);
    const rr = Math.max(0.2, Math.abs(rp[0] - c[0]));
    ctx.arc(c[0], c[1], rr, -p.a1 * Math.PI / 180, -p.a0 * Math.PI / 180,
      (p.a1 - p.a0) < 0);
  } else {
    const P = p.pts || [], bg = Array.isArray(p.bulge) ? p.bulge : [];
    if (!P.length) { ctx.stroke(); return; }
    const s0 = T(P[0]);
    ctx.moveTo(s0[0], s0[1]);
    const segs = p.closed ? P.length : P.length - 1;
    for (let i = 0; i < segs; i++) {
      const a = P[i], b = P[(i + 1) % P.length];
      const A = bg[i] ? bulgeArc(a, b, +bg[i]) : null;
      if (A) {
        const c = T([A.cx, A.cy]), rp = T([A.cx + A.r, A.cy]);
        const rr = Math.max(0.2, Math.abs(rp[0] - c[0]));
        ctx.arc(c[0], c[1], rr, -A.a0, -A.a1, A.sweep > 0);
      } else {
        const q = T(b);
        ctx.lineTo(q[0], q[1]);
      }
    }
    if (p.closed) ctx.closePath();
  }
  ctx.stroke();
}

export function drawInstance(ctx, inst, toScreen, opts = {}) {
  const prims = explode(inst);
  if (!prims.length) return;
  const P = pal();
  ctx.save();
  ctx.lineWidth = opts.lineWidth || 1.4;
  ctx.strokeStyle = opts.color || (opts.ghost ? (P.ghost || P.pre) : (P.dflt || "#e9edf2"));
  if (opts.ghost) { ctx.globalAlpha = 0.6; ctx.setLineDash([5, 4]); }
  for (const p of prims) tracePrim(ctx, p, toScreen);
  ctx.restore();
}
