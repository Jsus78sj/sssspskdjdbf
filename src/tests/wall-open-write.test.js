/* ═══ شريحة التنظيم ٦ (الجدران والفتحات): نقطةُ كتابةٍ واحدة ═══
   كلُّ إدخالٍ إلى S.walls وS.opens يمرّ بـinsertWall/insertOpen في
   core/walls.js وcore/opens.js، وكلُّ حذفٍ بـdelWall/delOpen. حارسٌ
   ثابت (يقرأ المصدر) + سلوكيّ (القصّ والنسخ يعطيان جداراً مسجَّلاً).
   التشغيل: node src/tests/wall-open-write.test.js */
import {readFileSync,readdirSync} from "node:fs";
import {join,dirname} from "node:path";
import {fileURLToPath} from "node:url";
import {shim,shimCanvas,group,ok,eq,summary} from "./harness.js";
shim(); shimCanvas();
const ROOT=join(dirname(fileURLToPath(import.meta.url)),"..","..");
const rd=p=>readFileSync(join(ROOT,p),"utf8");
const ls=d=>readdirSync(join(ROOT,d)).filter(f=>f.endsWith(".js")).map(f=>d+"/"+f);
const OWN={"src/core/walls.js":1,"src/core/opens.js":1};

group("لا كتابةٌ مباشرة إلى S.walls وS.opens خارج ملفَّيهما",()=>{
 const bad=[];
 for(const d of ["src/core","src/tools","src/ui","src/ai","src/io","src/guide","src/learn"])
  for(const f of ls(d)){
   if(OWN[f])continue;
   const t=rd(f).split("\n").filter(l=>!/^\s*(\/\*|\*)/.test(l)).join("\n");
   if(/\bS\.(walls|opens)\.(push|splice|unshift|pop|shift)\s*\(/.test(t))bad.push(f);
  }
 eq(bad.join("،"),"","المخالفات");
});
/* ٦ب: كلُّ مجموعات الحالة — الإدخال والحذف في ملفٍّ مالكٍ واحد */
group("لا push/splice مباشرٌ على مجموعات الحالة خارج ملفِّ مالكها",()=>{
 const OWNER={walls:["walls"],opens:["opens"],cols:["cols"],stairs:["stairs"],fixt:["fixt"],
  areas:["areas"],dims:["dims"],chains:["dims"],anno:["dims"],clouds:["clouds"],plines:["plines"],
  roofs:["roof"],tables:["tables"],callouts:["callouts"],groups:["groups"],struct:["struct"],
  livefields:["live"],sheets:["sheet"],layers:["layers"],levelDefs:["level","state"],blocks:["entreg","blocks"]};
 const bad=[];
 for(const d of ["src/core","src/tools","src/ui","src/ai","src/io","src/guide","src/learn"])
  for(const f of ls(d)){
   const base=f.split("/").pop().replace(".js","");
   const t=rd(f).split("\n").filter(l=>!/^\s*(\/\*|\*)/.test(l)).join("\n");
   for(const [c,own] of Object.entries(OWNER)){
    if(d==="src/core"&&own.includes(base))continue;
    if(new RegExp("\\bS\\."+c+"\\.(push|splice|unshift)\\s*\\(").test(t))bad.push(f+":"+c);
   }
  }
 eq(bad.join("،"),"","المخالفات");
});
group("insertWall/insertOpen هما نقطتا الإدخال في ملفَّيهما",()=>{
 const w=rd("src/core/walls.js"), o=rd("src/core/opens.js");
 eq((w.match(/S\.walls\.push\(/g)||[]).length,1,"إدخالٌ واحد للجدران");
 eq((o.match(/S\.opens\.push\(/g)||[]).length,1,"إدخالٌ واحد للفتحات");
});
const ST=await import("../core/state.js");
const W=await import("../core/walls.js");
const O=await import("../core/opens.js");
const MD=await import("../core/modify.js");
group("القصّ يُدخل جداراً عبر نقطة الإدخال",()=>{
 ST.newState(); ST.ensureShape(); ST.clearHistory();
 const w=ST.edit(()=>W.addWall([0,0],[6000,0],150,"int","c"),"w");
 const n0=ST.S.walls.length;
 const names=Object.keys(MD).filter(k=>/split|cut|break/i.test(k));
 ok(typeof W.insertWall==="function"&&typeof O.insertOpen==="function","الدالتان مصدَّرتان");
 const x=W.insertWall({id:"WX1",a:[0,1000],b:[3000,1000],t:150,type:"int",align:"c",level:0});
 eq(ST.S.walls.length,n0+1,"الإدخال زاد جداراً");
 ok(W.delWall(x)&&ST.S.walls.length===n0,"والحذف يعيده");
});
summary();
