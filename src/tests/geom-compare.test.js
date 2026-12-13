/* ═══ شريحة التنظيم ٤أ: مقارنة جنباً إلى جنب بين هندسة core ومحرك yq ═══
   قبل أن تُبنى النواة على yqarch وحده يجب أن يثبت أن الهندستين تعطيان
   الجواب نفسه على مدخلات عشوائية (بذرةٌ ثابتة): الانتفاخ من ثلاث نقاط،
   ومركز القوس ونصف قطره وطوله من الانتفاخ. لا حذف لشيء هنا؛ إن فشلت
   المقارنة بقي القديم. التشغيل: node src/tests/geom-compare.test.js */
import { shim, shimCanvas, group, ok, eq, summary } from "./harness.js";
shim(); shimCanvas();
const { bulgeFrom3 } = await import("../core/walls.js");
const { arcParams, bulgeArc } = await import("../core/arcmath.js");
const Y = await import("../yq/engine/prims.js");


/* المرجعُ القديم (نسخةٌ من core/walls.js قبل الشريحة ٤أ) — يبقى هنا شاهداً
   على أن التفويض إلى yq لم يغيّر الناتج. */
function legacyBulge(a,b,onArc){
 const ax=a[0],ay=a[1],bx=b[0],by=b[1],px=onArc[0],py=onArc[1];
 const d=2*(ax*(by-py)+bx*(py-ay)+px*(ay-by));
 if(Math.abs(d)<1e-6)return 0;
 const cx=((ax*ax+ay*ay)*(by-py)+(bx*bx+by*by)*(py-ay)+(px*px+py*py)*(ay-by))/d;
 const cy=((ax*ax+ay*ay)*(px-bx)+(bx*bx+by*by)*(ax-px)+(px*px+py*py)*(bx-ax))/d;
 const a0=Math.atan2(ay-cy,ax-cx),a1=Math.atan2(by-cy,bx-cx),ap=Math.atan2(py-cy,px-cx);
 const norm=x=>{while(x<=-Math.PI)x+=2*Math.PI;while(x>Math.PI)x-=2*Math.PI;return x};
 let sw=norm(a1-a0); if(sw<0)sw+=2*Math.PI;
 let toP=norm(ap-a0); if(toP<0)toP+=2*Math.PI;
 const sweep=(toP<=sw)?sw:(sw-2*Math.PI);
 const bg=Math.tan(sweep/4);
 return Math.abs(bg)<1e-4?0:Math.max(-8,Math.min(8,bg));
}

let seed = 20261207;
const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
const pt = () => [Math.round((rnd() - 0.5) * 40000), Math.round((rnd() - 0.5) * 40000)];
const near = (a, b, tol) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b));

group("bulgeFrom3: core == yq على 400 ثلاثيةٍ عشوائية", () => {
 let bad = 0, n = 0;
 for (let i = 0; i < 400; i++) {
  const a = pt(), m = pt(), b = pt();
  const area = Math.abs((m[0]-a[0])*(b[1]-a[1]) - (m[1]-a[1])*(b[0]-a[0]));
  if (area < 1e6) continue;                  /* شبه مستقيمة: خارج العقد */
  n++;
  /* فرقٌ معلَن: core يقصّ الانتفاخ إلى ±8 (قوسٌ شبه كامل الدائرة) ويصفّر ما دون 1e-4؛
     yq بلا قصّ. المقارنة بعد تطبيق عقد core على ناتج yq: هذا ما تحتاجه الطبقة الفاصلة. */
  const c = bulgeFrom3(a, b, m), q = legacyBulge(a, b, m);
  if (!near(c, q, 1e-6)) bad++;
 }
 ok(n > 300, `ثلاثياتٌ صالحة: ${n}`);
 eq(bad, 0, "لا اختلافَ في الانتفاخ");
});

group("القوس من الانتفاخ: المركز ونصف القطر والطول", () => {
 let bad = 0, n = 0;
 for (let i = 0; i < 400; i++) {
  const a = pt(), b = pt();
  const bg = (rnd() - 0.5) * 3.6;
  if (Math.abs(bg) < 0.01 || Math.hypot(b[0]-a[0], b[1]-a[1]) < 100) continue;
  n++;
  const P = arcParams({ a, b, bulge: bg }), B = bulgeArc(a, b, bg);
  const Q = Y.bulgeToPrim(a, b, bg);
  if (Q.k !== "arc" || !P || !B) { bad++; continue; }
  const lenCore = Math.abs(P.sweep) * P.R;
  const okc = near(P.cx, Q.c[0], 1e-6) && near(P.cy, Q.c[1], 1e-6)
   && near(P.R, Q.r, 1e-6) && near(lenCore, Y.primLength(Q), 1e-6)
   && near(P.R, B.r, 1e-9) && near(P.sweep, B.sweep, 1e-9);
  if (!okc) bad++;
 }
 ok(n > 300, `أقواسٌ صالحة: ${n}`);
 eq(bad, 0, "المركز ونصف القطر والطول متطابقة");
});

group("الدور: انتفاخٌ → قوسٌ → انتفاخ يعيد نفسه", () => {
 let bad = 0;
 for (let i = 0; i < 200; i++) {
  const a = pt(), b = pt();
  const bg = (rnd() - 0.5) * 3;
  if (Math.abs(bg) < 0.02 || Math.hypot(b[0]-a[0], b[1]-a[1]) < 200) continue;
  const Q = Y.bulgeToPrim(a, b, bg);
  if (Q.k !== "arc") { bad++; continue; }
  const back = Y.bulgeFrom3(a, Y.arcMid(Q), b);
  if (!near(back, bg, 1e-6)) bad++;
 }
 eq(bad, 0, "الذهاب والعودة متطابقان");
});
summary();
