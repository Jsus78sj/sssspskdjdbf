/* ═══ الألوان ═══
   لا جدولَ ألوانٍ هنا بعد الآن: مصدرٌ واحد في core/layers.js
   (resolve) يقرأه القماش والمصدِّرون الأربعة معاً. كانت ألوان
   الطبع منسوخةً هنا وفي png.js وsvg.js وقد تفرّقت فعلاً —
   م٠(٣) توحّدها في core/laydef.js.

   السِّمة الداكنة تعيد لون الشاشة كما هو، فلا يتغيّر منها بكسل.
   والفاتحة تستعمل ألوان الطبع نفسها: فما تراه على الشاشة الفاتحة
   هو ما يخرج على الورق. */
import {resolve} from "../core/layers.js";
import {PRN} from "../core/laydef.js";
export {PRN as PRINT};   /* من كان يستورد PRINT يبقى عاملاً */
const DARK={
 /* ═══ منسجمة مع css/theme.css — هوية «أتيليه أورورا ٣٫٠» ═══
    حبرٌ أزرقُ داكن، شبكةٌ بمسحةٍ باردة، تمييزٌ «أورورا» بنفسجيّ،
    ونحاسٌ دافئ للتحديد — نفسُ أزواج theme.css حتى لا تنفصل لوحةُ
    الرسمِ عن إطارها. */
 bg:"#080b11",
 gMinor:"#10151f", gMajor:"#171e2b", gAxis:"#38445a",
 hatch:"rgba(180,192,210,.5)", solid:"#78839a",
 tint:"rgba(240,185,120,.07)",
 sel:"#f0b978", sel2:"#d29a5e",
 compareAdd:"#4fd69c", compareDel:"#ff7a85", compareChg:"#f5c46b",
 grip:"#7da2ff", gripHov:"#f0b978", gripHot:"#ff7a85",
 gripLn:"#080b11",
 snap:"#4fd69c", snapLn:"rgba(79,214,156,.5)",
 pre:"rgba(125,162,255,.62)", preTx:"#d8e4ff",
 preLn:"rgba(125,162,255,.5)",
 chip:"rgba(8,11,17,.9)", chip2:"rgba(8,11,17,.85)",
 trkO:"rgba(79,214,156,.45)", trkP:"rgba(240,185,120,.42)",
 guide:"rgba(240,185,120,.5)", path:"rgba(125,162,255,.25)",
 loose:"#ff7a85", bar:"#b4c0d2",
 win:"#7da2ff", winF:"rgba(125,162,255,.08)",
 cross:"#4fd69c", crossF:"rgba(79,214,156,.08)",
 ghost:"#f0b978",
 warn:"#f5c46b", bad:"#ff7a85", er:"#ff7a85",
 dflt:"#eef3fa"
};
const LIGHT={
 /* ═══ منسجمة مع css/theme.css — «بورسلين» ═══
    bg هنا ورقةٌ بيضاءُ نقيةٌ فوق مكتبٍ باردٍ (--bg: #f5f6f9) خلفيةَ
    الواجهة المحيطة. الفرقُ ٪٣ رماديّة، فما تراه على الشاشة هو ما
    يخرج على الورق. */
 bg:"#ffffff",
 gMinor:"#f1f3f7", gMajor:"#e5e9f0", gAxis:"#b6bfcd",
 hatch:"rgba(70,78,95,.5)", solid:"#6d7789",
 tint:"rgba(140,90,24,.11)",
 sel:"#8c5a18", sel2:"#a06a20",
 compareAdd:"#0f7a4f", compareDel:"#c0282f", compareChg:"#8a5a00",
 grip:"#2b4ea8", gripHov:"#8c5a18", gripHot:"#c0282f",
 gripLn:"#ffffff",
 snap:"#0f7a4f", snapLn:"rgba(15,122,79,.5)",
 pre:"rgba(43,78,168,.7)", preTx:"#1b3a85",
 preLn:"rgba(43,78,168,.5)",
 chip:"rgba(255,255,255,.94)", chip2:"rgba(255,255,255,.9)",
 trkO:"rgba(15,122,79,.5)", trkP:"rgba(140,90,24,.5)",
 guide:"rgba(140,90,24,.55)", path:"rgba(43,78,168,.3)",
 loose:"#c0282f", bar:"#454e5f",
 win:"#2b4ea8", winF:"rgba(43,78,168,.08)",
 cross:"#0f7a4f", crossF:"rgba(15,122,79,.08)",
 ghost:"#8c5a18",
 warn:"#8a5a00", bad:"#c0282f", er:"#c0282f",
 dflt:"#12161f"
};
export const SCREEN={dark:DARK,light:LIGHT};
export const KEYS=Object.keys(DARK);

let CUR="dark";
export const pal=()=>SCREEN[CUR];
export const themeName=()=>CUR;
export const isDark=()=>CUR==="dark";
export function setPal(t){
 CUR=(t==="light")?"light":"dark";
 document.documentElement.dataset.theme=CUR;
 return CUR;
}
/* ═══ الطبقة على الشاشة ═══
   لا جدولَ ألوانٍ هنا بعد الآن: مصدرٌ واحد في core/layers.js
   يقرأه القماش والمصدِّرون معاً. */
export const layCss=L=>resolve(L,CUR).css;

/* لون الأوّلية — العطب والتحذير يسبقان الطبقة */
export const primCss=g=>{
 const P=SCREEN[CUR];
 return g.bad?P.bad:(g.warn?P.warn:layCss(g.L||"0"));
};
