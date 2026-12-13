/* ═══ «ورقة» — حرّاس السمة والحركة ═══ node src/tests/paper.test.js */
import {shim,group,ok,eq,summary} from "./harness.js";
import {readFileSync,readdirSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {dirname,join} from "node:path";
shim();
const ROOT=join(dirname(fileURLToPath(import.meta.url)),"..","..");
const rd=r=>readFileSync(join(ROOT,r),"utf8");

group("ورقة: الحركة",()=>{
 /* القاعدة: كلُّ ملفٍّ يعرّف transition/animation إمّا فيه تجاوزُ
    prefers-reduced-motion، أو أنّ base.css العامّ (*) يُلغيها كلَّها. */
 const base=rd("css/base.css");
 ok(/prefers-reduced-motion:reduce\)\{\s*\*\{transition:none!important;animation:none!important/.test(base),
  "base.css يُلغي كلَّ الانتقالات والحركات عند تقليل الحركة");
 ok(/prefers-reduced-motion:reduce/.test(rd("css/modern.css")),"modern.css كذلك");
 /* طبقةُ ورقة لا تعرّف حركةً جديدة */
 const pp=rd("css/paper.css");
 ok(!/@keyframes|animation\s*:/.test(pp),"paper.css بلا @keyframes ولا animation");
 ok(!/transition\s*:/.test(pp)||/prefers-reduced-motion/.test(pp),
  "وأيُّ transition فيها يقابله تجاوزٌ");
});

group("ورقة: الرموز والتحميل",()=>{
 const th=rd("css/theme.css");
 const light=th.slice(th.indexOf(':root[data-theme="light"]'));
 /* الهوية ٣٫٠: «بورسلين» — ورقٌ باردٌ نظيفٌ (لا بيجَ دافئاً) وتمييزٌ
    نيليٌّ عميقٌ يصلح للطبع. القياسُ في a11y-css.test.js لا هنا. */
 ok(/--bg:#f5f6f9/.test(light),"خلفيةٌ ورقيةٌ باردة (بورسلين)");
 ok(/--brand:#8c5a18/.test(light),"لونُ تمييزٍ واحد (نحاس)");
 ok(/theme:"light"/.test(rd("src/ui/store.js")),"الفاتحة افتراضية");
 ok(/css\/paper\.css/.test(rd("index.html")),"الطبقة محمَّلة");
 ok(/css\/paper\.css|\.\/css\/paper\.css/.test(rd("sw.js")),"وفي الكاش المسبق");
 ok(readdirSync(join(ROOT,"css")).includes("paper.css"),"الملف موجود");
});
summary();
