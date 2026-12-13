#!/usr/bin/env node
/* ═══ توليدُ أيقوناتِ التطبيق من favicon.svg ═══ P6-001 · الهوية ٣٫٠
   الأيقوناتُ المولَّدة مُلتزَمةٌ في المستودع (icons/ · assets/) فلا
   يحتاجها البناءُ ولا النشر. هذا السكربتُ لإعادة توليدها إن تغيّر
   الشعار — وهو المصدرُ الوحيدُ لشكلِ الأيقونةِ في كلِّ المنصّات.

   ═══ ما يُولَّد ═══
   PWA      icons/icon-{192,512}.png · icons/icon-maskable-{192,512}.png
   Apple    apple-touch-icon.png (١٨٠ · بلا شفافيّة)
   Favicon  favicon.ico (١٦ · ٣٢ · ٤٨)
   Android  icons/android/mipmap-XX/ic_launcher.png · _round · _foreground
            (٥ كثافاتٍ: mdpi 48 · hdpi 72 · xhdpi 96 · xxhdpi 144 ·
             xxxhdpi 192، والمقدّمةُ ١٠٨dp لكلِّ كثافة) + XML التكيّف
   iOS      icons/ios/AppIcon.appiconset/icon-NN.png + Contents.json
   Capacitor assets/icon-only.png · icon-foreground.png ·
            icon-background.png · splash.png · splash-dark.png
            (لـ`npx @capacitor/assets generate`)

   ═══ الأدوات ═══
   Python CairoSVG للرسم وPillow للتركيب. لا مسارَ ثالث: مسارٌ واحدٌ
   يعني شكلاً واحداً. وإن غابا طُبع ما يلزم وخرج بـ1 — لا ملفٌّ فارغٌ
   يُلتزَم.

   ═══ المنطقةُ الآمنة ═══
   «maskable» و«foreground» ليستا المقاسَ نفسَه: القناعُ الدائريُّ
   يقصّ ٢٠٪ من كلِّ جهة. فالشعارُ يُصغَّر إلى ٧٢٪ (maskable) و٦٦٪
   (adaptive foreground) ويُوسَّط على خلفيّةٍ مالئةٍ بلون الهوية —
   وإلّا قُصَّت أطرافُه في القناع.

   التشغيل:  node scripts/gen-icons.js                              */
import {execFileSync} from "node:child_process";
import {readFileSync,writeFileSync,mkdirSync,existsSync} from "node:fs";
import {join,dirname} from "node:path";
import {fileURLToPath} from "node:url";

const ROOT=join(dirname(fileURLToPath(import.meta.url)),"..");
const SVG=join(ROOT,"favicon.svg");
const OUT=join(ROOT,"icons");
const BG="#0A0E18";          /* خلفيّةُ الهوية — تُطابق manifest */
const BG_RGB=(10,14,24,255);

/* ── شقائقُ الشعار ──
   المقصوصُ من favicon.svg بين علامتَي المخطّط والحافّة، فيُعاد تركيبه
   بمقاسٍ آخرَ على خلفيّةٍ أخرى. مصدرٌ واحدٌ لا نسختان تتفرّقان. */
const SRC=readFileSync(SVG,"utf8");
const MARK_START=SRC.indexOf("<!-- ═══ المخطّط ═══");
const MARK_END=SRC.indexOf("</svg>");
const DEFS=SRC.slice(SRC.indexOf("<defs>"),SRC.indexOf("</defs>")+7);
const MARK=SRC.slice(MARK_START,MARK_END);

/* هيكلٌ يُعيد تركيبَ المخطّطِ بمقاسٍ ومعاملِ تصغيرٍ حول المركز */
function compose({bleed,scale,rounded,size=512}){
 const t=(1-scale)*256;
 const bg=bleed
  ? `<rect width="512" height="512" ${rounded?`rx="${rounded}"`:""} fill="url(#cdBg)"/>
     <rect width="512" height="512" ${rounded?`rx="${rounded}"`:""} fill="url(#cdAur)"/>
     <rect width="512" height="512" ${rounded?`rx="${rounded}"`:""} fill="url(#cdBrass)"/>`
  : "";
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"
 width="${size}" height="${size}">
${DEFS}
${bg}
<g transform="translate(${t} ${t}) scale(${scale})">${MARK}</g>
</svg>`;
}

/* الملفّاتُ المشتقّة: maskable (قصٌّ دائريّ) وforeground (أيقونةٌ تكيّفيّة) */
const MASKABLE=compose({bleed:true,scale:.80});
const FOREGROUND=compose({bleed:false,scale:.74});

/* ── الرسم ──
   CairoSVG للـSVG، وPillow للتركيبِ والقصِّ وحفظِ ICO. */
const PY=`
import cairosvg, json, os, sys
from PIL import Image, ImageDraw

BG=${JSON.stringify(BG)}
BGRGB=${BG_RGB}

def render(svg_path, size, out=None):
    png = cairosvg.svg2png(url=svg_path, output_width=size, output_height=size)
    im = Image.open(__import__("io").BytesIO(png)).convert("RGBA")
    if out: im.save(out)
    return im

def flatten(im, bg=BGRGB):
    base = Image.new("RGBA", im.size, bg)
    base.alpha_composite(im)
    return base.convert("RGB")

def rounded_mask(size, radius):
    m = Image.new("L", (size, size), 0)
    ImageDraw.Draw(m).rounded_rectangle([0,0,size-1,size-1], radius=radius, fill=255)
    return m

def circle_mask(size):
    m = Image.new("L", (size, size), 0)
    ImageDraw.Draw(m).ellipse([0,0,size-1,size-1], fill=255)
    return m

ROOT, OUT, BG = sys.argv[1], sys.argv[2], BG
ICON = os.path.join(ROOT, "favicon.svg")
MASK = os.path.join(OUT, "icon-maskable.svg")
FORE = os.path.join(OUT, "icon-foreground.svg")
made = []

def save(im, path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    im.save(path); made.append(os.path.relpath(path, ROOT))

# ── PWA: any ──
for s in (192, 512):
    im = render(ICON, s)
    save(flatten(im), os.path.join(OUT, f"icon-{s}.png"))
# ── PWA: maskable (خلفيّةٌ مالئة) ──
for s in (192, 512):
    im = render(MASK, s)
    save(flatten(im), os.path.join(OUT, f"icon-maskable-{s}.png"))
# ── Apple ──
im = render(MASK, 180)
save(flatten(im), os.path.join(ROOT, "apple-touch-icon.png"))
# ── Favicon ICO ──
ico = flatten(render(ICON, 256))
ico.save(os.path.join(ROOT, "favicon.ico"), sizes=[(16,16),(32,32),(48,48)])
made.append("favicon.ico")

# ── Android: خمسُ كثافات ──
DENS = {"mdpi":1, "hdpi":1.5, "xhdpi":2, "xxhdpi":3, "xxxhdpi":4}
for d, k in DENS.items():
    base = os.path.join(OUT, "android", f"mipmap-{d}")
    s = int(48*k)
    im = flatten(render(MASK, s))
    save(im, os.path.join(base, "ic_launcher.png"))
    r = im.convert("RGBA"); r.putalpha(circle_mask(s))
    save(r, os.path.join(base, "ic_launcher_round.png"))
    fg = int(108*k)
    save(render(FORE, fg), os.path.join(base, "ic_launcher_foreground.png"))

# ── iOS: AppIcon.appiconset ──
IOS = [(20,1),(20,2),(20,3),(29,1),(29,2),(29,3),(40,1),(40,2),(40,3),
       (60,2),(60,3),(76,1),(76,2),(83.5,2),(1024,1)]
ios_dir = os.path.join(OUT, "ios", "AppIcon.appiconset")
images = []
for pt, sc in IOS:
    px = int(round(pt*sc))
    name = f"icon-{px}.png"
    save(flatten(render(MASK, px)), os.path.join(ios_dir, name))
    images.append({"size": f"{pt}x{pt}" if pt != int(pt) else f"{int(pt)}x{int(pt)}",
                   "idiom": "iphone" if pt < 76 else "ipad",
                   "filename": name, "scale": f"{int(sc) if sc==int(sc) else sc}x"})
# 1024 لاتينيّةٌ خاصّةٌ بـApp Store
images[-1]["idiom"] = "ios-marketing"
os.makedirs(ios_dir, exist_ok=True)
with open(os.path.join(ios_dir, "Contents.json"), "w") as f:
    json.dump({"images": images, "info": {"version": 1, "author": "xcode"}}, f, indent=1)
made.append("icons/ios/AppIcon.appiconset/Contents.json")

# ── Capacitor assets ──
A = os.path.join(ROOT, "assets")
save(flatten(render(MASK, 1024)), os.path.join(A, "icon-only.png"))
save(render(FORE, 1024), os.path.join(A, "icon-foreground.png"))
bgim = Image.new("RGBA", (1024,1024), BGRGB); save(bgim, os.path.join(A, "icon-background.png"))

def splash(dark):
    W = H = 2732
    base = Image.new("RGBA", (W,H), (8,11,17,255) if dark else (245,246,249,255))
    mark = render(MASK, 720)
    base.alpha_composite(mark, ((W-720)//2, (H-720)//2))
    base.convert("RGB").save(os.path.join(A, "splash-dark.png" if dark else "splash.png"))
    made.append(os.path.relpath(os.path.join(A, "splash-dark.png" if dark else "splash.png"), ROOT))
splash(True); splash(False)

print("\\n".join(made))
`;
const pyFile=join(ROOT,"scripts",".gen-icons.py");
writeFileSync(pyFile,PY);
mkdirSync(OUT,{recursive:true});
writeFileSync(join(OUT,"icon-maskable.svg"),MASKABLE);
writeFileSync(join(OUT,"icon-foreground.svg"),FOREGROUND);
/* علامةُ الترويسة: الشعارُ نفسُه، فمصدرٌ واحدٌ للشكل */
writeFileSync(join(OUT,"mark.svg"),SRC);

/* خلفيّةُ الأيقونة التكيّفيّة في أندرويد */
const RES=join(OUT,"android","res");
mkdirSync(join(RES,"values"),{recursive:true});
mkdirSync(join(RES,"mipmap-anydpi-v26"),{recursive:true});
writeFileSync(join(RES,"values","ic_launcher_background.xml"),
 `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">${BG}</color>\n</resources>\n`);
/* المقدّمةُ واحدةٌ للاسمين: أندرويد يطلب `ic_launcher_foreground` وحدَه،
   فالإشارةُ إلى `ic_launcher_round_foreground` تُسقِط ربطَ الموارد. */
for(const n of ["ic_launcher","ic_launcher_round"]){
 writeFileSync(join(RES,"mipmap-anydpi-v26",n+".xml"),
`<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
    <monochrome android:drawable="@mipmap/ic_launcher_foreground"/>
</adaptive-icon>
`);
}

/* هل الأدواتُ موجودة؟ لا ملفَّ فارغاً يُلتزَم */
let hasPy=false;
try{execFileSync("python3",["-c","import cairosvg,PIL"],{stdio:"ignore"});hasPy=true}catch(e){}
if(!hasPy){
 console.error("✗ يلزم Python مع CairoSVG وPillow:  pip install cairosvg pillow");
 process.exit(1);
}
try{
 const out=execFileSync("python3",[pyFile,ROOT,OUT],{encoding:"utf8"});
 const n=out.trim().split("\n").filter(Boolean).length;
 console.log(`✓ ${n} ملفَّ أيقونةٍ من favicon.svg`);
}finally{
 try{execFileSync("rm",["-f",pyFile])}catch(e){}
}
if(!existsSync(join(OUT,"icon-512.png")))process.exit(1);
