/* ═══ شريحة التنظيم ١ · مسار كتابةٌ واحد ═══
   العقد: كلُّ كتابةٍ على الحالة تمرّ عبر المعاملة الواحدة —
   edit()/strictEdit() في state.js — أو عبر trial→commit/rollback
   التي تُسجَّل خطوةَ تراجعٍ واحدة (pushHistory من commit وحدها).
   الذكاء (خطط/ops/قوالب/كتل) والماكرو ومعالجات الواجهة كلُّها فوقهما،
   ولا أحد سواهما ينادي pushHistory أو loadState أو snapshot من أجل
   الكتابة. هذا الاختبار حارسٌ ثابتٌ (يقرأ المصدر) + سلوكيّ (معاملة
   فاشلة لا تترك أثراً ولا خطوةَ تراجع).
   التشغيل:  node src/tests/write-path.test.js                     */
import {readFileSync,readdirSync} from "node:fs";
import {join,dirname} from "node:path";
import {fileURLToPath} from "node:url";
import {shim,group,groupAsync,ok,eq,summary} from "./harness.js";
shim();
const ROOT=join(dirname(fileURLToPath(import.meta.url)),"..","..");
const rd=p=>readFileSync(join(ROOT,p),"utf8");
const ls=d=>readdirSync(join(ROOT,d)).filter(f=>f.endsWith(".js")).map(f=>d+"/"+f);

/* الملفّات المسموح لها أن تلمس مفاتيح المعاملة الخام */
const ALLOW_PUSH=["src/core/state.js","src/tools/registry.js","src/ui/canvas.js","src/ai/run.js"];
const ALLOW_LOAD=["src/core/state.js","src/ai/run.js","src/tools/registry.js",
 "src/tools/modify.js","src/ui/canvas.js","src/guide/engine.js",
 "src/learn/sandbox.js","src/io/project.js","src/io/snaps.js"];

group("لا pushHistory مباشر خارج المصرَّح به",()=>{
 const dirs=["src/ai","src/tools","src/ui","src/io","src/core","src/learn","src/guide"];
 const bad=[];
 for(const d of dirs)for(const f of ls(d)){
  if(ALLOW_PUSH.includes(f))continue;
  const s=rd(f);
  if(/(?<![.\w])pushHistory\s*\(/.test(s))bad.push(f);
 }
 ok(bad.length===0,"المخالفات: "+(bad.join("، ")||"لا شيء"));
});
group("لا loadState كتابةً خارج المصرَّح به",()=>{
 const bad=[];
 for(const d of ["src/ai","src/tools","src/ui","src/io","src/core","src/learn","src/guide"])
  for(const f of ls(d)){
   if(ALLOW_LOAD.includes(f))continue;
   if(/(?<![.\w])loadState\s*\(/.test(rd(f)))bad.push(f);
  }
 ok(bad.length===0,"المخالفات: "+(bad.join("، ")||"لا شيء"));
});
group("مسارات الذكاء والماكرو على المعاملة الواحدة",()=>{
 /* عقود النصّ المعلنة في رأس كل ملف — يفشل الحارس إن انحرف أحدها */
 ok(/edit\(\(\)=>applyOps/.test(rd("src/ai/opsrun.js")),
  "ops تُطبَّق داخل edit()");
 ok(/trial\(p\.lines/.test(rd("src/ai/macrorun.js"))&&/commit\(r,/.test(rd("src/ai/macrorun.js")),
  "الماكرو: trial ثم commit");
 ok(/pushHistory\(t\.before/.test(rd("src/ai/run.js")),
  "commit الخطة يسجّل خطوة تراجعٍ واحدة");
 ok(/setBatch\(1\)/.test(rd("src/ai/run.js")),
  "وخطوات الأدوات داخل المعاينة لا تُسجَّل فرادى (setBatch)");
 ok(/strictEdit/.test(rd("src/core/quick-draw-transaction.js")),
  "المستطيل السريع داخل strictEdit");
});
await groupAsync("سلوك: معاملة فاشلة لا أثر ولا خطوة تراجع",async()=>{
 const {S,newState,ensureShape,edit,undo,canUndo,clearHistory}=
  await import("../core/state.js");
 const W=await import("../core/walls.js");
 newState(); ensureShape(); clearHistory();
 try{
  edit(()=>{W.addWall([0,0],[1000,0],200,"int","c"); throw new Error("فشل مصطنع")},"اختبار");
 }catch(e){}
 eq(S.walls.length,0,"الجدار المكتوب قبل الفشل أُرجع");
 ok(!canUndo(),"ولا خطوة تراجعٍ للفاشلة");
 edit(()=>{W.addWall([0,0],[1000,0],200,"int","c")},"جدار");
 eq(S.walls.length,1,"ناجحةٌ تكتب");
 undo();
 eq(S.walls.length,0,"وتراجعٌ واحد يمحوها");
});
summary();
