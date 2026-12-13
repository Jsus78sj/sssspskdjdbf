/* فحصُ لوحة الإدخال على الهاتف (398×853) — يفشل برمز خروج ≠ 0
   التشغيل: python3 -m http.server 8931 ثم: node scripts/phone-check/input-panel.mjs
   يحتاج playwright-core (`npm i --no-save playwright-core`) وكروم؛ CHROME=مسار اختياري.
   ليس جزءاً من اعتماديات التطبيق (صفر اعتماديات) ولا يعمل على هاتفٍ حقيقيّ. */
import {chromium} from "playwright-core";
const BASE=process.env.BASE||"http://127.0.0.1:8931";
const opt=process.env.CHROME?{executablePath:process.env.CHROME}:{channel:"chrome"};
const browser=await chromium.launch(opt);
let bad=0; const ok=(c,m)=>{console.log((c?"✓ ":"✗ ")+m); if(!c)bad++};
async function run(theme){
 const page=await browser.newPage({viewport:{width:398,height:853},deviceScaleFactor:2,isMobile:true,hasTouch:true});
 const errs=[]; page.on("pageerror",e=>errs.push(e.message.slice(0,160)));
 await page.addInitScript(t=>{localStorage.setItem("civildraft.ui",JSON.stringify({theme:t}));localStorage.setItem("cd.paper1","1")},theme);
 await page.goto(BASE,{waitUntil:"domcontentloaded"});
 await page.waitForTimeout(3500);
 const walls=()=>page.evaluate(async()=>{const s=await import("/src/core/state.js");return s.S.walls.map(w=>[w.a,w.b])});
 const begin=id=>page.evaluate(async i=>{const R=await import("/src/tools/registry.js");R.begin(i)},id);
 const geom=()=>page.evaluate(()=>{const o=document.querySelector("#optbar").getBoundingClientRect(),b=document.querySelector("#touchBar").getBoundingClientRect();return {ob:o.bottom,tb:b.top}});
 /* «المزيد»: القائمة تُرى فعلاً — كان #ribbon{overflow:hidden} يقصّها فلا يظهر شيء (بلاغ الهاتف) */
 await page.tap("#rbMoreTab"); await page.waitForTimeout(400);
 const more=await page.evaluate(()=>{const m=document.querySelector("#rbMoreMenu"),r=m.getBoundingClientRect();
  const hit=document.elementFromPoint(r.x+r.width/2,r.y+Math.min(30,r.height/2));
  return {open:!m.hidden,inside:!!(hit&&hit.closest("#rbMoreMenu")),inView:r.x>=0&&r.y>=0&&r.right<=innerWidth&&r.bottom<=innerHeight}});
 ok(more.open&&more.inside&&more.inView,`${theme}: قائمة «المزيد» ظاهرة وتُلمس (${JSON.stringify(more)})`);
 await page.tap("#rbMoreTab"); await page.waitForTimeout(200);
 /* المساعد: toolsSpec بكلّ الأدوات الحقيقية لا يرمي (كان «r.items.map is not a function»)
    والخطأ البرمجيّ الخام يصير رسالةً عربية */
 const sp=await page.evaluate(async()=>{try{const L=await import("/src/ai/lang.js");const A=await import("/src/ui/ai.js");
  return {len:L.SYS().length,msg:A.aiErr(new TypeError("x.items.map is not a function"))}}catch(e){return {err:String(e&&e.message)}}});
 ok(!sp.err&&sp.len>500&&/[\u0600-\u06FF]/.test(sp.msg)&&!/items\.map/.test(sp.msg),`${theme}: طلب المساعد يُبنى بلا خطأ، والخطأ الخام عربيّ (${sp.err||sp.len})`);
 /* سقف تعليمات النظام: net.js يرفض الإرسال فوق 20000، وبلغت 20244
    (2026-12-09). هنا المقاس بالأدوات الحقيقية كلّها — بهامش 5%. */
 ok(!sp.err&&sp.len<=19000,`${theme}: تعليمات النظام تحت السقف بهامش (${sp.len}/20000)`);
 /* جدار: خطوة 1 بلا حقول، ثم طول + اتجاه */
 await begin("wall"); await page.waitForTimeout(400);
 ok(!!await page.$('[data-tb="coords"]'),`${theme}: الخطوة الأولى بزرّ «اكتب إحداثيات»`);
 await page.touchscreen.tap(120,300); await page.waitForTimeout(400);
 await page.click('[data-ta="0"]'); await page.fill('[data-tm="0"]',"4");
 await page.click('[data-tb="apply"]'); await page.waitForTimeout(500);
 const w=await walls(); ok(w.length===1&&Math.round(w[0][1][0]-w[0][0][0])===4000&&w[0][1][1]===w[0][0][1],`${theme}: جدار 4 م نحو اليمين`);
 let g=await geom(); ok(g.ob<=g.tb+0.5,`${theme}: شريط الخيارات فوق اللوحة (${Math.round(g.ob)} ≤ ${Math.round(g.tb)})`);
 await page.click('[data-tb="ang"]'); await page.waitForTimeout(300);
 g=await geom(); ok(g.ob<=g.tb+0.5,`${theme}: ولا تداخل مع حقل الزاوية`);
 await page.keyboard.press("Escape");
 /* مستطيل: عرض × عمق */
 await page.evaluate(async()=>{const R=await import("/src/tools/registry.js");R.cancel&&R.cancel()});
 await begin("rect"); await page.waitForTimeout(400);
 await page.touchscreen.tap(100,500); await page.waitForTimeout(400);
 ok(!!await page.$('[data-tm="1"]')&&!await page.$('[data-ta="0"]'),`${theme}: المستطيل حقلا عرض/عمق بلا أزرار اتجاه`);
 await page.fill('[data-tm="0"]',"5"); await page.fill('[data-tm="1"]',"3");
 await page.click('[data-tb="apply"]'); await page.waitForTimeout(500);
 ok((await walls()).length===5,`${theme}: المستطيل 5×3 أضاف 4 جدران`);
 ok(errs.length===0,`${theme}: بلا أخطاء صفحة`+(errs.length?" — "+errs[0]:""));
 await page.close();
}
await run("light"); await run("dark");
await browser.close();
process.exit(bad?1:0);
