import * as E from "../core/ents.js";
import * as LAY from "../core/layers.js";
import {bboxOf} from "../core/geom.js";
import {wallById,isArc} from "../core/walls.js";
import {arcParams,bulgeArc} from "../core/arcmath.js";
import {colById,colW} from "../core/cols.js";
const R=v=>Math.round(v);
function arcOfWall(w){
const P=arcParams(w);
if(!P)return null;
return {t:"arc", c:[R(P.cx),R(P.cy)], r:Math.max(1,R(P.R)),
a0:P.a0, a1:P.a1};
}
function circleOfCol(c){
return {t:"circle", c:[R(c.x),R(c.y)], r:Math.max(1,R(colW(c)/2))};
}
export function collectFromSel(list){
const out=[]; let excluded=0;
const pts=[];
for(const s of (list||[])){
const L=LAY.layOfEnt(s);
if(!L||!LAY.vis(L)||!LAY.plots(L)){excluded++; continue}
if(s.k==="wall"){
const w=wallById(s.id);
if(w&&isArc(w)){
const arc=arcOfWall(w);
if(arc){
out.push(arc);
pts.push(arc.c,w.a,w.b);
const r=arc.r, c=arc.c;
[[c[0]+r,c[1]],[c[0]-r,c[1]],[c[0],c[1]+r],[c[0],c[1]-r]]
.forEach(p=>pts.push(p));
continue;
}
}
}
if(s.k==="col"){
const c=colById(s.id);
if(c&&c.kind==="circ"){
const circ=circleOfCol(c);
out.push(circ);
pts.push(circ.c);
const r=circ.r, q=circ.c;
[[q[0]+r,q[1]],[q[0]-r,q[1]],[q[0],q[1]+r],[q[0],q[1]-r]]
.forEach(p=>pts.push(p));
continue;
}
}
if(s.k==="pline"){
const pl=E.entOf(s);
if(pl&&(pl.pts||[]).length>1){
const ring=pl.pts.map(p=>[R(p[0]),R(p[1])]);
const prim={t:"pline",closed:pl.closed===1,pts:ring};
if(Array.isArray(pl.bulge)&&pl.bulge.some(b=>Math.abs(+b)>1e-9))
prim.bulge=pl.bulge.map(b=>+b||0);
out.push(prim);
const bg=prim.bulge||[], nn=prim.closed?ring.length:ring.length-1;
for(let i=0;i<nn;i++){
const a=ring[i], b=ring[(i+1)%ring.length];
const A=bg[i]?bulgeArc(a,b,+bg[i]):null;
if(A){
const m=Math.max(4,Math.ceil(Math.abs(A.sweep)/(Math.PI/16)));
for(let j=0;j<=m;j++){
const t=A.a0+A.sweep*j/m;
pts.push([A.cx+A.r*Math.cos(t),A.cy+A.r*Math.sin(t)]);
}
}else pts.push(a,b);
}
continue;
}
}
const poly=E.outlineOf(s);
if(Array.isArray(poly)&&poly.length>2){
const ring=poly.map(p=>[Math.round(p[0]),Math.round(p[1])]);
out.push({t:"pline",closed:true,pts:ring});
ring.forEach(p=>pts.push(p));
continue;
}
const sh=E.shapeOf(s);
if(sh&&sh.t==="seg"&&Array.isArray(sh.a)&&Array.isArray(sh.b)){
const a=[Math.round(sh.a[0]),Math.round(sh.a[1])];
const b=[Math.round(sh.b[0]),Math.round(sh.b[1])];
out.push({t:"line",a,b});
pts.push(a,b);
}else{
excluded++;
}
}
return {prims:out,excluded,bb:bboxOf(pts)};
}
