// فحصُ الهاتف (يدويّ، ليس ضمن npm test): خادمٌ محلّيّ على 8931 ثم
//   npm i --no-save playwright-core && node scripts/phone-check/ui4.mjs [وسم]
// يتطلّب Google Chrome (CHROME=/path لتغيير المسار). اللقطات في OUT (الافتراضي /tmp/ui).
import { chromium } from "playwright-core";
const browser = await chromium.launch({ executablePath: process.env.CHROME||"/usr/bin/google-chrome" });
for(const [W,H] of [[398,853],[360,780],[390,844],[412,915]]){
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await page.goto("http://127.0.0.1:8931", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(3000);
try{await page.locator('[data-wc=close]').click({timeout:2000})}catch{}
await page.waitForTimeout(400);
const r=await page.evaluate(()=>{const o=[];for(const e of document.querySelectorAll("button,[role=button],a,input,select")){const cs=getComputedStyle(e);if(cs.display==="none"||cs.visibility==="hidden")continue;const b=e.getBoundingClientRect();if(b.width<1||b.top>=innerHeight||b.bottom<=0||b.right<=0||b.left>=innerWidth)continue;
 const a=getComputedStyle(e,"::after");let w=b.width,h=b.height; if(a.content!=="none"&&a.position==="absolute"){w=b.width+16;}
 if(w<44||h<44)o.push((e.id||String(e.className).slice(0,20))+" "+Math.round(w)+"x"+Math.round(h))}
 const off=[...document.querySelectorAll("#top button")].filter(e=>{const b=e.getBoundingClientRect();return b.width>0&&(b.left<0||b.right>innerWidth)}).map(e=>e.className||e.id);
 const dockBottom=Math.round(document.querySelector("#ribbon").getBoundingClientRect().bottom);
 return {small:o,off,dockBottom,vh:innerHeight}});
console.log(W+"x"+H,JSON.stringify(r));
await page.screenshot({path:`${process.env.OUT||"/tmp/ui"}/p1_${W}x${H}.png`});await page.close();}
await browser.close();
