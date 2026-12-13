import {S} from "./state.js";
import {clamp,fmtLength,unitLabel} from "./units.js";
import {nearOnSeg,lineX} from "./geom.js";
import {dir,faces,isLow,isArc,arcPoint,arcMidPoint,arcNear,arcPerp} from "./walls.js";
import {arcParams,arcLineInt,arcArcInt,inSweep} from "./arcmath.js";
const eArcPt=(e,t)=>{
const P=arcParams(e); if(!P)return null;
const a=P.a0+P.sweep*t;
return [P.cx+P.R*Math.cos(a), P.cy+P.R*Math.sin(a)];
};
const eArcNear=(e,x,y)=>{
const P=arcParams(e); if(!P)return null;
let th=Math.atan2(y-P.cy,x-P.cx);
if(!inSweep(P,th)){
const da=Math.hypot(x-e.a[0],y-e.a[1]), db=Math.hypot(x-e.b[0],y-e.b[1]);
return {p:da<=db?e.a.slice():e.b.slice(), d:Math.min(da,db)};
}
const p=[P.cx+P.R*Math.cos(th), P.cy+P.R*Math.sin(th)];
return {p, d:Math.abs(Math.hypot(x-P.cx,y-P.cy)-P.R)};
};
let ONCE=null;
export const OSKEY={};
["end","mid","cen","int","nod","per","par","tan","near","qua"]
.forEach(k=>{OSKEY[k]=1});
export const setOsOnce=k=>{ONCE=OSKEY[k]?k:null};
export const osOnce=()=>ONCE;
export const clearOsOnce=()=>{ONCE=null};
import {opensOf,span,openPt} from "./opens.js";
import {colPoly,colW} from "./cols.js";
import {stPolys,stGeoms} from "./stairs.js";
import {vis} from "./layers.js";
import {refSnap} from "./ref.js";
import * as SI from "./sindex.js";
export const MODES=[
{k:"end", n:"نهاية", mk:"sq"},
{k:"mid", n:"منتصف", mk:"tri"},
{k:"cen", n:"مركز", mk:"cen"},
{k:"qua", n:"ربع",  mk:"qua"},
{k:"int", n:"تقاطع", mk:"x"},
{k:"nod", n:"عقدة",  mk:"plus"},
{k:"per", n:"عمودي", mk:"per"},
{k:"par", n:"موازٍ", mk:"parl"},
{k:"tan", n:"مماس", mk:"tan"},
{k:"near",n:"أقرب",  mk:"near"},
{k:"ref", n:"مرجع",  mk:"ref"}];
export const MNAME={};
MODES.forEach(m=>{MNAME[m.k]=m.n});
export const osOn=()=>MODES.some(m=>+S.os[m.k]);
export const osSummary=()=>{
const on=MODES.filter(m=>+S.os[m.k]);
return on.length?on.map(m=>m.n).join(" · "):"لا أنماط";
};
export const gridStepText=()=>{
const st=Math.max(1,+S.meta.snap||1);
const u=st>=1000?"m":(st>=10?"cm":"mm");
return fmtLength(st,{unit:u,dec:u==="mm"?0:(st%(u==="m"?1000:10)?2:0),label:1}).replace(/\.00? /," ");
};
export function snapState(){
return {grid:!!+S.rb.gsnap,step:Math.max(1,+S.meta.snap||1),
ortho:!!+S.rb.ortho,polar:!!+S.rb.polar,inc:S.pol&&S.pol.inc,
os:!!+S.rb.snap,modes:MODES.filter(m=>+S.os[m.k]).map(m=>m.n)};
}
export function snapLine(){
const s=snapState(), a=[];
if(s.grid)a.push("خطوة "+gridStepText());
if(s.ortho)a.push("تعامد");
if(s.polar)a.push(`قطبي ${s.inc}°`);
if(s.os)a.push("التقاط: "+(s.modes.join("، ")||"لا أنماط"));
return a.length?a.join(" · "):"بلا التقاط";
}
const visW=w=>vis(isLow(w)?"A-WALL-LOW":"A-WALL");
const wallsVis=list=>(list||S.walls).filter(visW);
const nearRing=(ring,x,y)=>{
if(!ring||ring.length<2)return null;
let best=null,bd=1/0;
for(let i=0;i<ring.length;i++){
const r=nearOnSeg(ring[i],ring[(i+1)%ring.length],x,y);
if(r.d<bd){bd=r.d;best={p:r.p,d:r.d}}
}
return best;
};
function tangentFromPt(cx,cy,R,px,py){
const dx=px-cx,dy=py-cy,d2=dx*dx+dy*dy,R2=R*R;
if(d2<=R2+1e-6)return [];
const d=Math.sqrt(d2);
const alpha=Math.acos(clamp(R/d,-1,1));
const theta=Math.atan2(dy,dx);
return [theta+alpha,theta-alpha];
}
export function osnap(x,y,tol,from){
if(!ONCE&&!osOn())return null;
const best={};
const on=m=>ONCE?(m===ONCE):+S.os[m];
const isBase=p=>from&&Math.hypot(p[0]-from[0],p[1]-from[1])<1;
const T=(m,p,ex)=>{
if(!on(m)||isBase(p))return;
const d=Math.hypot(p[0]-x,p[1]-y);
if(d>tol)return;
if(!best[m]||d<best[m].d)
best[m]=Object.assign(
{m,d,p:[Math.round(p[0]),Math.round(p[1])]},ex||{});
};
const Tf=(m,p,ex)=>{
if(!on(m)||isBase(p))return;
const d=Math.hypot(p[0]-x,p[1]-y);
if(!best[m]||d<best[m].d)
best[m]=Object.assign(
{m,d,p:[Math.round(p[0]),Math.round(p[1])]},ex||{});
};
const box=SI.boxAt(x,y,tol);
const WV=wallsVis(SI.entsIn(box,"wall"));
WV.forEach(w=>{
T("end",w.a); T("end",w.b);
if(isArc(w)){
const mp=arcMidPoint(w);
if(mp)T("mid",mp);
[w.t/2,-w.t/2].forEach(off=>{
[0,1].forEach(u=>{const q=arcPoint(w,u,off); if(q)T("end",q)});
const q=arcPoint(w,0.5,off);
if(q)T("mid",q);
});
if(on("near")){
const r=arcNear(w,x,y);
if(r.d<=tol)T("near",r.p);
}
if(from&&on("per"))
arcPerp(w,from[0],from[1]).forEach(q=>T("per",q,{from}));
if(on("cen")){
const P=arcParams(w);
if(P)Tf("cen",[P.cx,P.cy]);
}
if(from&&on("tan")){
const P=arcParams(w);
if(P)tangentFromPt(P.cx,P.cy,P.R,from[0],from[1]).forEach(th=>{
if(inSweep(P,th))
Tf("tan",[P.cx+P.R*Math.cos(th),P.cy+P.R*Math.sin(th)],{from});
});
}
return;
}
T("mid",[(w.a[0]+w.b[0])/2,(w.a[1]+w.b[1])/2]);
const F=faces(w);
if(F){
[F.l,F.r].forEach(f=>{
T("end",f[0]); T("end",f[1]);
T("mid",[(f[0][0]+f[1][0])/2,(f[0][1]+f[1][1])/2]);
});
}
const d=dir(w);
if(!d)return;
const s=(x-w.a[0])*d.ux+(y-w.a[1])*d.uy;
if(s>=0&&s<=d.L)T("near",[w.a[0]+d.ux*s,w.a[1]+d.uy*s]);
if(from){
const t=clamp((from[0]-w.a[0])*d.ux+(from[1]-w.a[1])*d.uy,0,d.L);
T("per",[w.a[0]+d.ux*t,w.a[1]+d.uy*t],{from});
if(on("par")){
const dx=x-from[0], dy=y-from[1];
const across=Math.abs(dx*d.uy-dy*d.ux);
const along=dx*d.ux+dy*d.uy;
if(across<=tol&&along>1)
T("par",[from[0]+d.ux*along, from[1]+d.uy*along],{from});
}
}
opensOf(w.id).forEach(o=>{
const [a,b]=span(o);
T("end",openPt(w,a)); T("end",openPt(w,b));
T("mid",openPt(w,o.s));
});
});
if(vis("A-PLINE"))SI.entsIn(box,"pline").forEach(pl=>{
const P=pl.pts||[], n=P.length;
if(n<2)return;
const m=(pl.closed===1)?n:n-1;
for(let i=0;i<m;i++){
const e={a:P[i], b:P[(i+1)%n], bulge:(pl.bulge&&pl.bulge[i])?+pl.bulge[i]:0};
T("end",e.a); if(!pl.closed&&i===m-1)T("end",e.b);
if(Math.abs(e.bulge)>1e-12){
const mid=eArcPt(e,0.5);
if(mid)T("mid",[mid[0],mid[1]]);
const ec=arcParams(e);
if(ec&&on("cen"))Tf("cen",[ec.cx,ec.cy]);
if(on("qua")){
const AP=arcParams(e);
if(AP)[0,Math.PI/2,Math.PI,Math.PI*1.5].forEach(th=>{
if(inSweep(AP,th))
T("qua",[AP.cx+AP.R*Math.cos(th),AP.cy+AP.R*Math.sin(th)]);
});
}
if(on("near")){
const c=eArcNear(e,x,y);
if(c&&c.d<=tol)T("near",[c.p[0],c.p[1]]);
}
if(from){
if(ec){
if(on("per")){
const dx=from[0]-ec.cx, dy=from[1]-ec.cy, d0=Math.hypot(dx,dy);
if(d0>1e-6){
const q=[ec.cx+dx/d0*ec.R, ec.cy+dy/d0*ec.R];
if(inSweep(ec,Math.atan2(q[1]-ec.cy,q[0]-ec.cx)))
T("per",q,{from});
}
}
if(on("tan")){
tangentFromPt(ec.cx,ec.cy,ec.R,from[0],from[1])
.forEach(th=>{
if(inSweep(ec,th))
Tf("tan",[ec.cx+ec.R*Math.cos(th),ec.cy+ec.R*Math.sin(th)],{from});
});
}
}
}
}else{
T("mid",[(e.a[0]+e.b[0])/2,(e.a[1]+e.b[1])/2]);
if(on("near")){
const r=nearOnSeg(e.a,e.b,x,y);
if(r.d<=tol)T("near",r.p);
}
if(from&&on("per")){
const ux=e.b[0]-e.a[0], uy=e.b[1]-e.a[1], L=Math.hypot(ux,uy);
if(L>1e-6){
const t=clamp(((from[0]-e.a[0])*ux+(from[1]-e.a[1])*uy)/(L*L),0,1);
T("per",[e.a[0]+ux*t,e.a[1]+uy*t],{from});
}
}
}
}
});
if(vis("A-COLS"))SI.entsIn(box,"col").forEach(c=>{
const p=colPoly(c);
if(!p)return;
T("nod",[c.x,c.y]);
if(c.kind!=="circ")p.forEach(q=>T("end",q));
if(c.kind==="circ"){
const Rc=colW(c)/2;
if(on("cen"))Tf("cen",[c.x,c.y]);
if(from&&on("per")){
const dx=from[0]-c.x,dy=from[1]-c.y,d0=Math.hypot(dx,dy);
if(d0>1e-6)T("per",[c.x+dx/d0*Rc,c.y+dy/d0*Rc],{from});
}
if(from&&on("tan"))
tangentFromPt(c.x,c.y,Rc,from[0],from[1]).forEach(th=>
Tf("tan",[c.x+Rc*Math.cos(th),c.y+Rc*Math.sin(th)],{from}));
}
if(on("near")){
if(c.kind==="circ"){
const Rc=colW(c)/2;
const dx=x-c.x, dy=y-c.y, d0=Math.hypot(dx,dy);
if(d0>1e-6){
const ux=dx/d0, uy=dy/d0;
const q={p:[Math.round(c.x+ux*Rc),Math.round(c.y+uy*Rc)],
d:Math.abs(d0-Rc)};
T("near",q.p);
}
}else{
const q=nearRing(p,x,y);
if(q)T("near",q.p);
}
}
});
if(vis("A-STRS"))SI.entsIn(box,"stair").forEach(s=>{
stPolys(s).forEach(p=>{
if(!p)return;
p.forEach(q=>T("end",q));
if(on("near")){const q=nearRing(p,x,y); if(q)T("near",q.p)}
});
stGeoms(s).forEach(g=>{T("end",g.a); T("end",g.b)});
});
if(vis("A-AREA"))SI.entsIn(box,"area").forEach(a=>{
a.ring.forEach(q=>T("end",q));
if(on("near")){const q=nearRing(a.ring,x,y); if(q)T("near",q.p)}
});
if(on("int")){
const eds=[];
wallsVis(SI.entsIn(SI.boxAt(x,y,tol*4),"wall")).forEach(w=>{
if(isArc(w)?arcNear(w,x,y).d<tol*4:nearOnSeg(w.a,w.b,x,y).d<tol*4)
eds.push({a:w.a,b:w.b,bulge:isArc(w)?+w.bulge:0});
});
if(vis("A-PLINE"))SI.entsIn(SI.boxAt(x,y,tol*4),"pline").forEach(pl=>{
const P=pl.pts||[], n=P.length;
const m=(pl.closed===1)?n:n-1;
for(let i=0;i<m;i++){
const a=P[i], b=P[(i+1)%n];
const bg=(pl.bulge&&pl.bulge[i])?+pl.bulge[i]:0;
if(Math.abs(bg)>1e-12){
const c=eArcNear({a,b,bulge:bg},x,y);
if(!c||c.d>tol*4)continue;
}else if(nearOnSeg(a,b,x,y).d>tol*4)continue;
eds.push({a,b,bulge:bg});
}
});
const near=eds.slice(0,50);
for(let i=0;i<near.length;i++)for(let j=i+1;j<near.length;j++){
const wi=near[i], wj=near[j];
const ai=Math.abs(wi.bulge)>1e-12, aj=Math.abs(wj.bulge)>1e-12;
let pts=[];
if(ai&&aj){
pts=arcArcInt(wi,wj);
}else if(ai&&!aj){
pts=arcLineInt(wi,wj.a,wj.b);
}else if(!ai&&aj){
pts=arcLineInt(wj,wi.a,wi.b);
}else{
const p=lineX(wi.a,wi.b,wj.a,wj.b);
if(p){
const onq=q=>nearOnSeg(q.a,q.b,p[0],p[1]).d<2;
if(onq(wi)&&onq(wj))pts=[p];
}
}
pts.forEach(p=>T("int",p));
}
}
if(vis("A-GRID")){
const X=S.grid.xs.filter(v=>Math.abs(v-x)<=tol);
const Y=S.grid.ys.filter(v=>Math.abs(v-y)<=tol);
X.forEach(gx=>Y.forEach(gy=>T("nod",[gx,gy])));
}
if(+S.os.ref&&vis("A-REFR")){
const rf=refSnap(x,y,tol);
if(rf&&(!best.ref||rf.d*1.05<best.ref.d))
best.ref={m:"ref",d:rf.d*1.05,p:rf.p,kind:rf.kind};
}
for(const m of MODES)if(best[m.k])return best[m.k];
return null;
}
