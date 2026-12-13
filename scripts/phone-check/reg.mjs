// فحصُ الهاتف (يدويّ، ليس ضمن npm test): خادمٌ محلّيّ على 8931 ثم
//   npm i --no-save playwright-core && node scripts/phone-check/reg.mjs [وسم]
// يتطلّب Google Chrome (CHROME=/path لتغيير المسار). اللقطات في OUT (الافتراضي /tmp/ui).
import { chromium } from "playwright-core";
const tag=process.argv[2]||"p1";
const browser = await chromium.launch({ executablePath: process.env.CHROME||"/usr/bin/google-chrome" });
let fails=0;
for(const [W,H] of [[398,853],[360,780],[390,844],[412,915],[853,398]]){
const ctx=await browser.newContext({ viewport:{width:W,height:H}, deviceScaleFactor:2, isMobile:true, hasTouch:true });
const page=await ctx.newPage(); const errs=[]; page.on("pageerror",e=>errs.push(e.message.slice(0,100)));
await page.goto("http://127.0.0.1:8931",{waitUntil:"domcontentloaded"}); await page.waitForTimeout(3000);
try{await page.locator('[data-wc=close]').click({timeout:2000})}catch{}
const send=async t=>{if(t==="esc"){await page.keyboard.press("Escape");await page.waitForTimeout(150);return;}await page.evaluate(t=>{const i=document.querySelector("#clIn");i.value=t;i.dispatchEvent(new Event("input",{bubbles:true}));i.dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",code:"Enter",keyCode:13,which:13,bubbles:true}));},t);await page.waitForTimeout(250)};
await page.screenshot({path:`${process.env.OUT||"/tmp/ui"}/${tag}_idle_${W}x${H}.png`});
await send("r");await send("0,0");await send("6,4");await send("esc");
await send("w");await send("0,2");await send("6,2");
await page.screenshot({path:`${process.env.OUT||"/tmp/ui"}/${tag}_tool_${W}x${H}.png`});await send("esc");
const n=await page.evaluate(async()=>{const S=(await import("./src/core/state.js")).S;return S.walls.length});
await page.waitForTimeout(1500);
await page.reload({waitUntil:"domcontentloaded"});await page.waitForTimeout(3000);
try{await page.locator('[data-wc=close]').click({timeout:1500})}catch{}
const n2=await page.evaluate(async()=>{const S=(await import("./src/core/state.js")).S;return S.walls.length});
const ok=n===5&&n2===n&&errs.length===0; if(!ok)fails++;
console.log(`${W}x${H} walls=${n} afterReload=${n2} errors=${JSON.stringify(errs)} ${ok?"OK":"FAIL"}`);
await ctx.close();}
await browser.close(); process.exit(fails?1:0);
