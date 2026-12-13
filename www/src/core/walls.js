import {S,VER,touchGeom} from "./state.js";
import {V} from "./validate.js";
import {newId,R2D,clamp,m3} from "./units.js";
import {bandPoly,nearOnSeg,pip,bboxOf,distSeg,cleanRing} from "./geom.js";
import {LIM} from "./limits.js";
import {isArc,arcParams,arcSegsTol} from "./arcmath.js";
import {normLevel} from "./level.js";
import {bulgeFrom3 as yqBulge} from "../yq/engine/prims.js";
export {isArc,arcParams};
const R=v=>Math.round(v);
export const MINW=50;
export const TMIN=50, TMAX=1000;
export const WTYPE={
ext:{n:"خارجي",lay:"A-WALL"},
int:{n:"داخلي",lay:"A-WALL"},
low:{n:"سترة", lay:"A-WALL-LOW"}};
export const ALIGN={c:"مركزي",l:"الوجه الأيسر",r:"الوجه الأيمن"};
export const isWType=t=>!!WTYPE[t];
export const isLow=w=>!!(w&&w.type==="low");
export const lowH=w=>Math.max(200,Math.round(+(w&&w.h)||1000));
export function dir(w){
if(!w||!w.a||!w.b)return null;
const dx=w.b[0]-w.a[0], dy=w.b[1]-w.a[1], L=Math.hypot(dx,dy);
if(L<1e-6)return null;
const ux=dx/L, uy=dy/L;
return {ux,uy,nx:-uy,ny:ux,L,ang:Math.atan2(uy,ux)*R2D};
}
const straightLen=w=>(w&&w.a&&w.b)
? Math.hypot(w.b[0]-w.a[0],w.b[1]-w.a[1]) : 0;
export const wallLen=w=>{
if(!isArc(w))return straightLen(w);
const P=arcParams(w);
return P?Math.abs(P.sweep)*P.R:straightLen(w);
};
const arcSegs=P=>arcSegsTol(P,LIM.arcTol.def);
export function arcTess(w,off){
const P=arcParams(w);
if(!P)return null;
const N=arcSegs(P), out=[];
const s=(P.sweep>=0)?1:-1;
const Roff=P.R - (off||0)*s;
if(Roff<=1)return null;
for(let i=0;i<=N;i++){
const a=P.a0+P.sweep*i/N;
out.push([P.cx+Roff*Math.cos(a), P.cy+Roff*Math.sin(a)]);
}
return out;
}
export function arcLen(w){
const P=arcParams(w);
return P?Math.abs(P.sweep)*P.R:wallLen(w);
}
export function arcPoint(w,u,off){
const P=arcParams(w);
if(!P)return null;
const s=(P.sweep>=0)?1:-1;
const Ro=P.R-(off||0)*s;
if(Ro<=1)return null;
const a=P.a0+P.sweep*clamp(u,0,1);
return [P.cx+Ro*Math.cos(a), P.cy+Ro*Math.sin(a)];
}
export function arcMidPoint(w){
const p=arcPoint(w,0.5,0);
return p?[R(p[0]),R(p[1])]:null;
}
const inSweep=(P,a)=>{
const TAU=2*Math.PI;
let d=(a-P.a0)%TAU;
if(P.sweep>=0){ if(d<0)d+=TAU; return d<=P.sweep+1e-9; }
if(d>0)d-=TAU;
return d>=P.sweep-1e-9;
};
export function arcNear(w,x,y){
const P=arcParams(w);
if(!P)return nearOnSeg(w.a,w.b,x,y);
const th=Math.atan2(y-P.cy,x-P.cx);
if(Math.hypot(x-P.cx,y-P.cy)>1e-9&&inSweep(P,th)){
const p=[P.cx+P.R*Math.cos(th),P.cy+P.R*Math.sin(th)];
return {p,d:Math.hypot(p[0]-x,p[1]-y)};
}
const da=Math.hypot(w.a[0]-x,w.a[1]-y), db=Math.hypot(w.b[0]-x,w.b[1]-y);
return da<=db?{p:[w.a[0],w.a[1]],d:da}:{p:[w.b[0],w.b[1]],d:db};
}
export function arcPerp(w,x,y){
const P=arcParams(w);
if(!P||Math.hypot(x-P.cx,y-P.cy)<1e-9)return [];
const th=Math.atan2(y-P.cy,x-P.cx);
return [th,th+Math.PI].filter(a=>inSweep(P,a))
.map(a=>[P.cx+P.R*Math.cos(a),P.cy+P.R*Math.sin(a)]);
}
export function bulgeFrom3(a,b,onArc){
const bg=yqBulge(a,onArc,b);
return Math.abs(bg)<1e-4?0:clamp(bg,-8,8);
}
export const alignOff=w=>{
const t=(w&&w.t)||0;
return (w.align==="l")?(-t/2):((w.align==="r")?(t/2):0);
};
export function centerLine(w){
const d=dir(w);
if(!d)return null;
const o=alignOff(w);
return {a:[w.a[0]+d.nx*o, w.a[1]+d.ny*o],
b:[w.b[0]+d.nx*o, w.b[1]+d.ny*o]};
}
export function band(w){
if(isArc(w)){
const outer=arcTess(w, w.t/2), inner=arcTess(w, -w.t/2);
if(!outer||!inner)return null;
const poly=outer.concat(inner.slice().reverse())
.map(p=>[R(p[0]),R(p[1])]);
return cleanRing(poly,0.5);
}
const c=centerLine(w);
if(!c)return null;
return bandPoly(c.a[0],c.a[1],c.b[0],c.b[1],w.t);
}
export function faces(w){
const c=centerLine(w), d=dir(w);
if(!c||!d)return null;
const h=w.t/2;
return {
l:[[R(c.a[0]+d.nx*h),R(c.a[1]+d.ny*h)],
[R(c.b[0]+d.nx*h),R(c.b[1]+d.ny*h)]],
r:[[R(c.a[0]-d.nx*h),R(c.a[1]-d.ny*h)],
[R(c.b[0]-d.nx*h),R(c.b[1]-d.ny*h)]]};
}
let MAP=null, MVER=-1, MREF=null;
export function wallById(id){
if(MVER!==VER.g || MREF!==S.walls){
MAP=new Map();
S.walls.forEach(w=>MAP.set(w.id,w));
MVER=VER.g; MREF=S.walls;
}
return MAP.get(id)||null;
}
export function addWall(a,b,t,type,align,h,bulge){
V("wall",{a,b,t,type,align,h,bulge});
const A=[R(a[0]),R(a[1])], B=[R(b[0]),R(b[1])];
const len=Math.hypot(B[0]-A[0],B[1]-A[1]);
if(len<MINW)
throw new Error("الطول أقل من 5 سم");
if(len>LIM.length.max)
throw new Error(`الطول ${Math.round(len)} مم أكبر من الحدّ `
+`${LIM.length.max} مم`);
const ty=isWType(type)?type:"int";
const df=(ty==="ext")?S.meta.tExt
:((ty==="low")?S.meta.tLow:S.meta.tInt);
const w={id:newId("W"),a:A,b:B,
t:clamp(R(t||df),TMIN,TMAX), type:ty,
align:ALIGN[align]?align:"c",
level:normLevel(S.meta.level)};
if(ty==="low")w.h=Math.max(200,R(h||S.meta.lowH));
const bg=+bulge;
if(isFinite(bg)&&Math.abs(bg)>1e-4){
w.bulge=clamp(bg,-8,8);
const P=arcParams(w);
if(!P)
throw new Error("القوس غير قابل للبناء — نقطتاه متطابقتان");
if(w.t/2>=P.R-1)
throw new Error(
`القوس: نصف قطره ${m3(P.R)} م لا يكفي سماكة الجدار `
+`${m3(w.t)} م — الأدنى لنصف القطر ${m3(w.t/2+1)} م. `
+`صغّر السماكة أو كبّر انحناء القوس`
);
}
return insertWall(w);
}
export function insertWall(w){
S.walls.push(w); touchGeom();
return w;
}
export function delWall(w){
const i=S.walls.indexOf(w);
if(i<0)return false;
S.walls.splice(i,1); touchGeom();
return true;
}
export function wallAt(x,y,tol,list){
let best=null,bd=1/0;
(list||S.walls).forEach(w=>{
const p=band(w);
const arc=isArc(w);
if(p&&pip(p,x,y)){
let d;
if(arc)d=arcNear(w,x,y).d;
else{
const c=centerLine(w);
d=nearOnSeg(c.a,c.b,x,y).d;
}
if(d<bd){bd=d;best=w}
return;
}
const r=arc?arcNear(w,x,y):nearOnSeg(w.a,w.b,x,y);
if(r.d<(tol||200)&&r.d<bd){bd=r.d;best=w}
});
return best;
}
export const wallsBBox=()=>{
const P=[];
S.walls.forEach(w=>{
const p=band(w);
if(p)p.forEach(q=>P.push(q));
else{P.push(w.a);P.push(w.b)}
});
return bboxOf(P);
};
const BCELL=2000;
let BG=null, BGV=-1, BGREF=null;
function bandGrid(){
if(BGV===VER.g && BG && BGREF===S.walls) return BG;
const g=new Map(), big=[];
const put=(k,i)=>{
let a=g.get(k);
if(!a){a=[]; g.set(k,a)}
a.push(i);
};
S.walls.forEach((w,i)=>{
const b=bboxOf(band(w)||[w.a,w.b]);
if(!b){big.push(i); return}
const x0=Math.floor(b.x0/BCELL), x1=Math.floor(b.x1/BCELL);
const y0=Math.floor(b.y0/BCELL), y1=Math.floor(b.y1/BCELL);
if((x1-x0+1)*(y1-y0+1)>64){big.push(i); return}
for(let cx=x0;cx<=x1;cx++)for(let cy=y0;cy<=y1;cy++)
put(cx+","+cy,i);
});
BG={g,big}; BGV=VER.g; BGREF=S.walls;
return BG;
}
export function wallsIn(box){
if(!box)return S.walls.slice();
const {g,big}=bandGrid();
const x0=Math.floor(box.x0/BCELL), x1=Math.floor(box.x1/BCELL);
const y0=Math.floor(box.y0/BCELL), y1=Math.floor(box.y1/BCELL);
if((x1-x0+1)*(y1-y0+1)>4096)return S.walls.slice();
const seen=new Set(big);
for(let cx=x0;cx<=x1;cx++)for(let cy=y0;cy<=y1;cy++){
const a=g.get(cx+","+cy);
if(a)a.forEach(i=>seen.add(i));
}
return [...seen].sort((a,b)=>a-b).map(i=>S.walls[i]);
}
export const bandGridStats=()=>{
const {g,big}=bandGrid();
return {cells:g.size,big:big.length,ver:BGV};
};
const ECELL=2000;
function segGrid(){
const g=new Map();
const put=(k,i)=>{
let a=g.get(k);
if(!a){a=[]; g.set(k,a)}
a.push(i);
};
S.walls.forEach((w,i)=>{
const x0=Math.floor(Math.min(w.a[0],w.b[0])/ECELL);
const x1=Math.floor(Math.max(w.a[0],w.b[0])/ECELL);
const y0=Math.floor(Math.min(w.a[1],w.b[1])/ECELL);
const y1=Math.floor(Math.max(w.a[1],w.b[1])/ECELL);
if((x1-x0+1)*(y1-y0+1)>64){put("*",i); return}
for(let cx=x0;cx<=x1;cx++)for(let cy=y0;cy<=y1;cy++)
put(cx+","+cy,i);
});
return g;
}
let LCACHE=null, LVER=-1, LTOL=null;
export function looseEnds(tol){
const T=Math.max(1,tol==null?2:tol);
if(LVER===VER.g&&LTOL===T&&LCACHE)return LCACHE;
const G=segGrid();
const r=Math.ceil(T/ECELL);
const test=(list,p,skip)=>{
if(!list)return false;
for(const j of list){
if(j===skip)continue;
const w=S.walls[j];
if(distSeg(w.a,w.b,p[0],p[1])<=T)return true;
}
return false;
};
const free=(p,skip)=>{
const cx=Math.floor(p[0]/ECELL), cy=Math.floor(p[1]/ECELL);
for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++)
if(test(G.get((cx+i)+","+(cy+j)),p,skip))return false;
return !test(G.get("*"),p,skip);
};
const out=[];
S.walls.forEach((w,i)=>{
[["a",w.a],["b",w.b]].forEach(([k,p])=>{
if(!free(p,i))return;
out.push({id:w.id,end:k,p:p.slice(),w});
});
});
LCACHE=out; LVER=VER.g; LTOL=T;
return LCACHE;
}
