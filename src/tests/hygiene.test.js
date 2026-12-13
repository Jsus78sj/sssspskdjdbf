/* ═══ نظافةُ الشيفرة: حرّاسُ innerHTML وcatch الفارغ ═══
   مراجعةُ 2026-12-09: 145 innerHTML و157 catch فارغاً (بنمطٍ أوسع من أوّل عدّ) فُحصت يدويّاً فلم
   يظهر منفذٌ ولا حفظٌ مبتلَع (مسارُ الحفظ يعيد {ok:0} صراحةً). هذا الاختبار
   سقفٌ لا يرتفع: ما زاد عن الحالي يفشل ويُراجَع.
   التشغيل: node src/tests/hygiene.test.js */
import {shim,group,ok,summary} from "./harness.js";
import {readFileSync,readdirSync,statSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {dirname,join} from "node:path";
shim();
const ROOT=join(dirname(fileURLToPath(import.meta.url)),"..","..");
const walk=d=>readdirSync(d).flatMap(n=>{
 const p=join(d,n); if(n==="tests")return [];
 return statSync(p).isDirectory()?walk(p):(p.endsWith(".js")?[p]:[]);
});
const files=walk(join(ROOT,"src"));
const text=files.map(f=>[f,readFileSync(f,"utf8")]);

group("نظافة: catch الفارغ لا يزيد",()=>{
 const n=text.reduce((a,[,s])=>a+(s.match(/catch\s*(\(\w*\))?\s*\{\s*\}/g)||[]).length,0);
 ok(n<=157,`catch فارغ: ${n} (السقف 157) — أضِف معالجةً أو سبباً بدل الابتلاع`);
 const st=readFileSync(join(ROOT,"src/io/store.js"),"utf8");
 ok((st.match(/catch\s*(\(\w*\))?\s*\{\s*\}/g)||[]).length<=27,"io/store.js: لا زيادة في الابتلاع");
});

group("نظافة: innerHTML بمتغيّرٍ نصّيٍّ بلا هروب",()=>{
 /* أسماءٌ تأتي من ملفٍّ مستورَد (DXF/مشروع): name · layer · label · text · title */
 const bad=[];
 for(const [f,s] of text){
  s.split("\n").forEach((ln,i)=>{
   if(!/<[a-z]/i.test(ln))return;
   const m=/\$\{\s*[\w.\[\]]*\.(name|layer|label|text|title)\s*\}/.exec(ln);
   if(m&&!/esc\(|escapeHtml\(|X\(/.test(ln))bad.push(f.replace(ROOT,"")+":"+(i+1));
  });
 }
 ok(bad.length===0,"بلا استيفاءٍ خامّ لاسمٍ/نصٍّ في HTML"+(bad.length?" — "+bad.slice(0,4).join(" · "):""));
});
summary();
