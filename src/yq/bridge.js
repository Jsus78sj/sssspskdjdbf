/* ═══ جسر محرك yqarch (src/yq) ═══
   الخطوة الأولى من «نظام الرسم يعتمد كلياً على yqarch»: الهندسة
   التحليلية (نقاط، أقواس، منحنيات bulge) تأتي من المحرك نفسه —
   مجمَّعة من مصدر TypeScript في مستودع «بنّاء» الخاص إلى
   src/yq/engine/*.js بلا تعديل يدوي. هنا التحويلُ بين كيانات CAD
   العامة (دائرة، قوس) وتخزين CivilDraft الأصيل: خطٌّ متعدّد
   بانتفاخ (bulge) فيكتسب الحفظَ والتراجعَ والرسمَ وDXF بلا كودٍ
   مزدوج. دوالّ خالصة تُختبَر في src/tests/freecad.test.js. */
import { bulgeFrom3 } from "./engine/prims.js";
import { polar, dist } from "./engine/vec.js";

/* دائرة AutoCAD: مركز ونصف قطر → خطٌّ متعدّد مغلق من أربعة أرباع
   (bulge=tan(π/8) لكلٍّ). أربع نقاط لا نقطتان: حارسُ n>2 في
   plines.js يُسقط الضلع الختاميّ للمغلق ذي النقطتين فيُنصَّف
   المحيط وتفشل المساحة وتحديد الداخل. البداية عند زاوية 0. */
export function circlePline(c, r) {
 if (!Array.isArray(c) || !isFinite(c[0]) || !isFinite(c[1]))
  throw new Error("مركز الدائرة غير صالح");
 if (!(r > 0) || !isFinite(r)) throw new Error("نصف القطر يجب أن يكون موجباً");
 const R = Math.round(r);
 if (R <= 0) throw new Error("نصف القطر أصغر من المليمتر");
 const q = Math.tan(Math.PI / 8);
 return { pts: [0, 1, 2, 3].map(k => polar(c, k * Math.PI / 2, R).map(Math.round)),
  bulge: [q, q, q, q], closed: 1 };
}

/* قوس AutoCAD من ثلاث نقاط: بداية، نقطة على القوس، نهاية.
   bulgeFrom3 في المحرك هو نفس عقد CivilDraft (tan(sweep/4)،
   موجب = عكس عقارب الساعة) فالتخزين لا يحتاج تحويل إشارة. */
export function arcPline3(a, on, b) {
 const bg = bulgeFrom3(a, on, b);
 if (!isFinite(bg) || Math.abs(bg) < 1e-9 || dist(a, b) < 1)
  throw new Error("النقاط الثلاث على استقامةٍ (أو تكاد) — لا قوسَ بينها");
 return { pts: [a.map(Math.round), b.map(Math.round)], bulge: [bg], closed: 0 };
}

/* ═══ قصّ وتمديد وإزاحة الخطوط الحرّة (الشريحة الثانية) ═══
   المحرك يعمل على كياناته (LINE · LWPOLYLINE) فنحوّل من تخزين
   CivilDraft وإليه: خطٌّ متعدّد ↔ LWPOLYLINE (الانتفاخ في الخانة
   الثالثة لكل رأس)، وجدار ↔ LINE بمحوره (الحدّ هندسة لا سماكة).
   الناتج يعود مواصفاتِ addPline فتبقى الإضافة والحذف بيد الأداة
   ومعها التراجع والسجلّ. */
import { trimEntityAt, extendEntityAt, offsetCurve, offsetSideSign }
 from "./engine/modify.js";
import { entityPath } from "./engine/curve.js";

export function plineEnt(pl) {
 return { type: "LWPOLYLINE", layer: "0",
  pts: (pl.pts || []).map((p, i) =>
   [p[0], p[1], (pl.bulge && pl.bulge[i]) ? +pl.bulge[i] : 0]),
  closed: !!pl.closed };
}
export const wallEnt = w => ({ type: "LINE", layer: "0",
 a: [w.a[0], w.a[1]], b: [w.b[0], w.b[1]] });

/* كيان ناتج من المحرك → مواصفة addPline واحدة (أو null إن فرغ).
   كلّ كيان يمرّ بمساره الهندسيّ فتخرج النقاط والانتفاخات بعقد
   CivilDraft نفسها، مغلقاً كان أو مفتوحاً. */
export function specFromEnt(ne) {
 const path = entityPath(ne);
 if (!path || !path.edges.length) return null;
 const pts = path.edges.map(e => [Math.round(e.a[0]), Math.round(e.a[1])]);
 if (!path.closed) {
  const l = path.edges[path.edges.length - 1];
  pts.push([Math.round(l.b[0]), Math.round(l.b[1])]);
 }
 return { pts, bulge: path.edges.map(e => +e.bulge.toFixed(9)),
  closed: path.closed ? 1 : 0 };
}

/* إزاحة خطّ حرّ: المسافة بالمليمتر، وsidePt نقرة المستخدم في الجهة
   المطلوبة (الموجب يسارَ اتجاه المسار في عقد المحرك). قد يعود أكثر
   من ناتج عند التفافاتٍ حادّة — كما AutoCAD. */
export function offsetSpecs(pl, d, sidePt) {
 const ent = plineEnt(pl);
 const sg = offsetSideSign(ent, sidePt) || 1;
 return offsetCurve(ent, sg * Math.abs(d))
  .map(specFromEnt).filter(Boolean);
}

/* قصّ الجزء المنقور من خطٍّ حرّ بحدودٍ (كيانات محرك: محاور جدران
   وخطوط حرّة). يعود قائمة مواصفات تحلّ محلّ الأصل أو null إن لم
   يُصِب القصّ. */
export function trimSpecs(pl, pick, cutterEnts) {
 /* المعرّف -1 على الهدف وحده: المحرك يستبعد الحدَّ المطابق
    لمعرّف الهدف، وبلا معرّفٍ يتطابق undefined مع undefined
    فيُستبعَد الحدُّ كما كان يُستبعَد سلفاً — والحدود نفسُها تبقى
    بلا معرّف فلا تتطابق مع -1. */
 const out = trimEntityAt({ ...plineEnt(pl), id: -1 }, pick, cutterEnts);
 return out ? out.map(specFromEnt).filter(Boolean) : null;
}

/* تمديد الطرف الأقرب للنقرة حتى أوّل حدٍّ يصيبه امتدادُه. */
export function extendSpec(pl, pick, boundaryEnts) {
 const out = extendEntityAt({ ...plineEnt(pl), id: -1 }, pick, boundaryEnts);
 return out ? specFromEnt(out) : null;
}

/* ═══ استدارة وكسر وقطع ودمج (الشريحة الثالثة) ═══
   fillet/chamfer في المحرك تعمل بالمعرّف: نمرّر الكيانات بمعرّفات
   0 و1 ونفهرس النتائج على المدخلات. breakEntity بقطعةٍ واحدة
   تنقسم عند النقطة (نفس النقطة طرفاً). joinEntities يدمج ما
   تلامست أطرافه ضمن التفاوت. */
import { fillet as yqFillet, chamfer as yqChamfer } from "./engine/corner.js";
import { breakEntity, joinEntities } from "./engine/modify.js";

export function filletSpecs(pl1, p1, pl2, p2, r) {
 const r0 = yqFillet({ ent: { ...plineEnt(pl1), id: 0 }, p: p1 },
  { ent: { ...plineEnt(pl2), id: 1 }, p: p2 }, r);
 if (!r0.ok) return r0;
 return { ok: 1,
  updates: r0.updates.map(u => ({ i: u.id, spec: specFromEnt(u.ent) })),
  corner: r0.corner ? specFromEnt(r0.corner) : null };
}
export function chamferSpecs(pl1, p1, pl2, p2, d1, d2) {
 const r0 = yqChamfer({ ent: { ...plineEnt(pl1), id: 0 }, p: p1 },
  { ent: { ...plineEnt(pl2), id: 1 }, p: p2 },
  { method: "distance", d1, d2 });
 if (!r0.ok) return r0;
 return { ok: 1,
  updates: r0.updates.map(u => ({ i: u.id, spec: specFromEnt(u.ent) })),
  corner: r0.corner ? specFromEnt(r0.corner) : null };
}
/* قطع بنقرة: ينقسم الخطّ الحرّ عند النقطة إلى قطعتين (AutoCAD:
   BREAK بنقطةٍ واحدة). يعود null إن وقعت النقطة عند الطرف. */
export function breakSpecs(pl, p) {
 const out = breakEntity(plineEnt(pl), p, p);
 return out ? out.map(specFromEnt).filter(Boolean) : null;
}
/* دمج الخطوط المتلامسة الأطراف: remove فهارس المدخلات المحذوفة،
   add مواصفات المدموج (قد يكون مغلقاً إن التقت نهايتاه). */
export function joinSpecs(pls, tol = 2) {
 const ents = pls.map((pl, i) => ({ ...plineEnt(pl), id: i }));
 const r = joinEntities(ents, tol);
 return { remove: r.remove.slice(), joined: r.joined,
  add: r.add.map(specFromEnt).filter(Boolean) };
}
