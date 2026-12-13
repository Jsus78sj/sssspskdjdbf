import { bulgeFrom3 } from "./engine/prims.js";
import { polar, dist } from "./engine/vec.js";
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
export function arcPline3(a, on, b) {
const bg = bulgeFrom3(a, on, b);
if (!isFinite(bg) || Math.abs(bg) < 1e-9 || dist(a, b) < 1)
throw new Error("النقاط الثلاث على استقامةٍ (أو تكاد) — لا قوسَ بينها");
return { pts: [a.map(Math.round), b.map(Math.round)], bulge: [bg], closed: 0 };
}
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
export function offsetSpecs(pl, d, sidePt) {
const ent = plineEnt(pl);
const sg = offsetSideSign(ent, sidePt) || 1;
return offsetCurve(ent, sg * Math.abs(d))
.map(specFromEnt).filter(Boolean);
}
export function trimSpecs(pl, pick, cutterEnts) {
const out = trimEntityAt({ ...plineEnt(pl), id: -1 }, pick, cutterEnts);
return out ? out.map(specFromEnt).filter(Boolean) : null;
}
export function extendSpec(pl, pick, boundaryEnts) {
const out = extendEntityAt({ ...plineEnt(pl), id: -1 }, pick, boundaryEnts);
return out ? specFromEnt(out) : null;
}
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
export function breakSpecs(pl, p) {
const out = breakEntity(plineEnt(pl), p, p);
return out ? out.map(specFromEnt).filter(Boolean) : null;
}
export function joinSpecs(pls, tol = 2) {
const ents = pls.map((pl, i) => ({ ...plineEnt(pl), id: i }));
const r = joinEntities(ents, tol);
return { remove: r.remove.slice(), joined: r.joined,
add: r.add.map(specFromEnt).filter(Boolean) };
}
