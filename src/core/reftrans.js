/* ═══ ترجمة نصوص المرجع المستورد ═══
   ملفّاتُ DXF من مكاتب أخرى تأتي بنصوصٍ إنجليزيةٍ (ROOM, KITCHEN, DN100…)
   أو عربيةٍ لا يقرؤها كل من يتسلّمها. الفكرة وحدها مأخوذة: عرضُ ترجمةٍ
   فوق الأصل. الشيفرة والقاموس مكتوبان هنا من الصفر.

   ● دون اتصال ودون خدمةٍ خارجية — قاموسُ مصطلحاتِ رسمٍ معماريّ/إنشائيّ.
   ● غير مُتلِف: الأصل e.s يبقى كما هو، والترجمة تُحسَب عند العرض فقط،
     فيعود الاختيار «الأصل» بالنص الأصليّ تماماً.
   ● حذِرة: كلمةٌ غير معروفة تبقى كما هي، والأرقام والأبعاد والرموز
     (DN100, 12x30, +3.20) تمرّ بلا مساس.
   ● قاموسُ المستخدم يعلو المصنعيّ (S.ref.gloss: {"English":"عربي"}). */
import {S} from "./state.js";

/* إنجليزي → عربي. المفاتيح بحروفٍ صغيرة؛ العبارةُ الأطول تسبق الأقصر. */
const PAIRS = {
 /* غرف */
 "living room":"غرفة المعيشة","living":"معيشة","dining room":"غرفة الطعام",
 "dining":"طعام","bedroom":"غرفة نوم",
 "master bedroom":"غرفة النوم الرئيسية","kitchen":"مطبخ","bathroom":"حمّام",
 "bath":"حمّام","toilet":"دورة مياه","wc":"دورة مياه","lavatory":"مغسلة",
 "hall":"صالة","hallway":"ممرّ","corridor":"ممرّ","lobby":"مدخل رئيسي",
 "entrance":"مدخل","entry":"مدخل","majlis":"مجلس","guest room":"غرفة ضيوف",
 "guest":"ضيوف","maid room":"غرفة خادمة","maid":"خادمة","store":"مخزن",
 "storage":"مخزن","laundry":"غسيل","office":"مكتب","study":"غرفة دراسة",
 "balcony":"شرفة","terrace":"تراس","roof":"سطح","garage":"مرآب",
 "parking":"موقف سيارات","garden":"حديقة","yard":"فناء","courtyard":"حوش",
 "stair":"درج","stairs":"درج","staircase":"بيت الدرج","lift":"مصعد",
 "elevator":"مصعد","shaft":"مجرى","duct":"مجرى هواء","void":"فراغ",
 "room":"غرفة","pantry":"مخزن مؤن","closet":"خزانة","dressing":"غرفة ملابس",
 "prayer room":"مصلّى","prayer":"صلاة","mosque":"مسجد",
 /* أدوار */
 "ground floor":"الدور الأرضي","first floor":"الدور الأول",
 "second floor":"الدور الثاني","third floor":"الدور الثالث",
 "basement":"القبو","mezzanine":"ميزانين","floor":"دور","level":"منسوب",
 "ground":"أرضي","first":"أول","second":"ثاني","third":"ثالث",
 /* عناصر */
 "wall":"جدار","walls":"جدران","partition":"قاطع","column":"عمود",
 "columns":"أعمدة","beam":"جسر","beams":"جسور","slab":"سقف خرساني",
 "footing":"قاعدة","foundation":"أساس","pile":"خازوق","retaining wall":"جدار استنادي",
 "lintel":"عتبة","ceiling":"سقف","false ceiling":"سقف معلّق",
 "door":"باب","doors":"أبواب","window":"شباك","windows":"شبابيك",
 "opening":"فتحة","railing":"درابزين","handrail":"مسكة يد","parapet":"حاجز سطح",
 "gate":"بوابة","fence":"سور","curtain wall":"جدار ستائري",
 /* مواد */
 "concrete":"خرسانة","reinforced concrete":"خرسانة مسلّحة","plain concrete":"خرسانة عادية",
 "rc":"خرسانة مسلّحة","steel":"حديد","brick":"طوب","block":"بلوك","blocks":"بلوك",
 "stone":"حجر","marble":"رخام","tile":"بلاط","tiles":"بلاط","ceramic":"سيراميك",
 "wood":"خشب","glass":"زجاج","aluminium":"ألمنيوم","aluminum":"ألمنيوم",
 "plaster":"لياسة","paint":"دهان","insulation":"عزل","waterproofing":"عزل مائي",
 "sand":"رمل","gravel":"حصى","soil":"تربة","backfill":"ردم","mortar":"مونة",
 /* أنظمة */
 "electrical":"كهرباء","light":"إنارة","lighting":"إنارة","socket":"مأخذ",
 "switch":"مفتاح","panel":"لوحة","db":"لوحة توزيع","plumbing":"سباكة",
 "drain":"مصرف","drainage":"تصريف","sewer":"مجارٍ","manhole":"غرفة تفتيش",
 "septic tank":"خزان تحليل","septic":"تحليل","water tank":"خزان مياه","tank":"خزان",
 "pipe":"أنبوب","valve":"محبس","pump":"مضخة","sink":"حوض","basin":"مغسلة",
 "shower":"دش","water heater":"سخّان","air conditioner":"مكيّف","ac":"مكيّف",
 "fan":"مروحة","fire exit":"مخرج طوارئ","fire":"حريق","exit":"مخرج",
 /* رسم */
 "plan":"مخطط","floor plan":"مخطط الدور","site plan":"مخطط الموقع",
 "section":"مقطع","elevation":"واجهة","front elevation":"الواجهة الأمامية",
 "rear elevation":"الواجهة الخلفية","detail":"تفصيل","details":"تفاصيل",
 "scale":"مقياس","north":"شمال","south":"جنوب","east":"شرق","west":"غرب",
 "note":"ملاحظة","notes":"ملاحظات","legend":"مفتاح الرموز","title":"العنوان",
 "project":"مشروع","client":"المالك","owner":"المالك","drawn by":"رسم",
 "checked by":"راجع","date":"التاريخ","sheet":"لوحة","revision":"مراجعة",
 "drawing":"رسم","drawing no":"رقم اللوحة","no":"رقم","typical":"نموذجي",
 "existing":"قائم","proposed":"مقترح","new":"جديد","demolish":"هدم",
 "area":"مساحة","height":"ارتفاع","width":"عرض","length":"طول",
 "thickness":"سماكة","depth":"عمق","diameter":"قطر","radius":"نصف قطر",
 "total":"المجموع","clear":"صافي","finished":"منتهي","top":"أعلى",
 "bottom":"أسفل","level +":"منسوب +","slope":"ميل","dimension":"بُعد",
 "axis":"محور","grid":"شبكة","center line":"محور","centre line":"محور",
 "elev":"منسوب","fl":"أرضية","ffl":"منسوب الأرضية المنتهية","ssl":"منسوب السطح",
 "ngl":"منسوب الأرض الطبيعية","gl":"منسوب الأرض","bw":"جدار بلوك",
 "cl":"محور","dn":"قطر اسمي","typ":"نموذجي","approx":"تقريباً",
 "bldg":"مبنى","building":"مبنى","villa":"فيلا","house":"منزل",
 "apartment":"شقة","flat":"شقة","shop":"محل","road":"طريق","street":"شارع",
 "plot":"قطعة","boundary":"حدّ","setback":"ارتداد","neighbour":"جار",
};

/* عربي → إنجليزي: عكسُ الأعلاه، وأوّلُ مدخلٍ يربح (الأطول والأوضح أوّلاً).
   وإضافاتٌ عربيةٌ شائعةٌ بلا مقابلٍ مباشر في القائمة. */
const AR2EN_EXTRA = {
 "غرفة":"room","حمام":"bathroom","دورة المياه":"toilet","مطبخ":"kitchen",
 "صالة":"hall","مجلس":"majlis","شباك":"window","نافذة":"window","باب":"door",
 "جدار":"wall","حائط":"wall","عمود":"column","سقف":"slab","سلم":"stair",
 "درج":"stair","مصعد":"lift","سطح":"roof","حوش":"courtyard","فناء":"courtyard",
 "قبو":"basement","ملحق":"annex","مخزن":"store","شرفة":"balcony",
 "بلكونة":"balcony","مدخل":"entrance","ممر":"corridor","مواقف":"parking",
 "حديقة":"garden","مسجد":"mosque","مصلى":"prayer room","شقة":"apartment",
 "الدور الارضي":"ground floor","الدور الاول":"first floor",
 "الدور الثاني":"second floor","الدور الثالث":"third floor",
 "مساحه":"area","مساحة":"area","ملاحظه":"note","ملاحظة":"note",
 "مقطع":"section","واجهه":"elevation","واجهة":"elevation","مخطط":"plan",
};

/* تطبيع العربية: حركات، تطويل، همزات الألف، ى←ي، ة←ه */
const AR=/[\u0600-\u06FF]/;
function norm(w){
 return w.replace(/[\u064B-\u065F\u0670\u0640]/g,"")
  .replace(/[أإآٱ]/g,"ا").replace(/ى/g,"ي").replace(/ة/g,"ه");
}
const EN=new Map(), ARM=new Map();
const put=(m,k,v)=>{if(k&&!m.has(k))m.set(k,v)};
Object.keys(PAIRS).forEach(k=>{
 put(EN,k,PAIRS[k]);
 put(ARM,norm(PAIRS[k]),k);
});
Object.keys(AR2EN_EXTRA).forEach(k=>ARM.set(norm(k),AR2EN_EXTRA[k]));
const maxLen=m=>Math.max(...[...m.keys()].map(k=>k.split(" ").length));
const MAXEN=maxLen(EN), MAXAR=maxLen(ARM);

/* قاموسُ المستخدم: مفاتيح مطبَّعة، تعلو المصنعيّ */
function userMap(dir){
 const g=S.ref&&S.ref.gloss;
 const m=new Map();
 if(g&&typeof g==="object")Object.keys(g).forEach(k=>{
  const v=g[k];
  if(typeof v!=="string"||!v)return;
  m.set(dir==="ar"?k.trim().toLowerCase():norm(k.trim()),v);
 });
 return m;
}

/* مقاطع النص: كلمات (حروف) تُترجَم، وما عداها (أرقام، رموز، فواصل) يمرّ */
const TOK=/[A-Za-z0-9\u0600-\u06FF\u064B-\u065F'_-]+|[^A-Za-z0-9\u0600-\u06FF\u064B-\u065F'_-]+/g;

function lookupEn(words,um){
 const k=words.join(" ").toLowerCase();
 if(um.has(k))return um.get(k);
 if(EN.has(k))return EN.get(k);
 if(words.length===1){
  const w=k;
  for(const suf of ["es","s"])
   if(w.length>3&&w.endsWith(suf)){
    const b=w.slice(0,-suf.length);
    if(um.has(b))return um.get(b);
    if(EN.has(b))return EN.get(b);
   }
 }
 return null;
}
function lookupAr(words,um){
 const k=norm(words.join(" "));
 if(um.has(k))return um.get(k);
 if(ARM.has(k))return ARM.get(k);
 if(words.length===1&&k.length>3&&k.startsWith("ال")){
  const b=k.slice(2);
  if(um.has(b))return um.get(b);
  if(ARM.has(b))return ARM.get(b);
 }
 return null;
}

/* يترجم سلسلةً واحدة. dir: "ar" يعرض بالعربية، "en" بالإنجليزية.
   تُعيد الأصل نفسه إن لم تُترجَم كلمةٌ واحدة. */
export function translateText(s,dir){
 if(typeof s!=="string"||!s||(dir!=="ar"&&dir!=="en"))return s;
 const toks=s.match(TOK)||[];
 /* كلمةٌ = رمزٌ فيه حرف. والرمز المختلط بأرقام (DN100) لا يدخل القاموس
    المصنعيّ، ويقبل قاموس المستخدم وحده. */
 const isWord=t=>/[A-Za-z\u0600-\u06FF]/.test(t);
 const plain=t=>isWord(t)&&!/[0-9_-]/.test(t);
 const um=userMap(dir);
 const look=dir==="ar"?lookupEn:lookupAr;
 const MAX=dir==="ar"?MAXEN:MAXAR;
 /* الكلمات وحدها بفهارسها، وجارةٌ تعني فاصلاً من مسافاتٍ فقط */
 const wi=[];
 toks.forEach((t,i)=>{if(isWord(t))wi.push(i)});
 const out=[]; let hit=0, i=0;
 while(i<toks.length){
  const t=toks[i];
  if(!isWord(t)){out.push(t);i++;continue}
  if(!plain(t)){
   const k=dir==="ar"?t.toLowerCase():norm(t);
   if(um.has(k)){out.push(um.get(k));hit++}else out.push(t);
   i++;continue;
  }
  /* الكلمات من هذا الموضع، تتجاور بمسافةٍ واحدةٍ فقط */
  const run=[i];
  for(let j=i+1;j<toks.length&&run.length<MAX;j+=2){
   if(toks[j]===" "&&j+1<toks.length&&plain(toks[j+1]))run.push(j+1);
   else break;
  }
  let done=false;
  for(let n=run.length;n>=1&&!done;n--){
   const words=run.slice(0,n).map(ix=>toks[ix]);
   /* لا ندمج لغتين في عبارةٍ واحدة */
   if(dir==="ar"&&words.some(w=>AR.test(w)))continue;
   if(dir==="en"&&words.some(w=>!AR.test(w)))continue;
   const r=look(words,um);
   if(r!=null){
    out.push(r);hit++;i=run[n-1]+1;done=true;
   }
  }
  if(!done){out.push(t);i++}
 }
 if(!hit)return s;
 let r=out.join("");
 if(dir==="en")r=r.replace(/(^|[.\n]\s*)([a-z])/g,(m,a,c)=>a+c.toUpperCase());
 return r;
}

/* ═══ العرض ═══ */
export const LANGS=Object.freeze({"":"الأصل",ar:"عربي",en:"English"});
export const refLang=()=>{
 const l=S.ref&&S.ref.lang;
 return (l==="ar"||l==="en")?l:"";
};
const CACHE=new Map();
export function shownText(s){
 const l=refLang();
 if(!l)return s;
 const g=S.ref.gloss?JSON.stringify(S.ref.gloss):"";
 const k=l+"|"+g+"|"+s;
 let r=CACHE.get(k);
 if(r===undefined){
  r=translateText(s,l);
  if(CACHE.size>20000)CACHE.clear();
  CACHE.set(k,r);
 }
 return r;
}
/* يغيّر اللغة (يُسجَّل في S.ref فيُحفَظ مع المشروع ويدخل التاريخ) */
export function setRefLang(l){
 if(!S.ref)return "";
 const v=(l==="ar"||l==="en")?l:"";
 if(v)S.ref.lang=v; else delete S.ref.lang;
 return v;
}
export function setGloss(from,to){
 if(!S.ref)return false;
 const k=String(from||"").trim().slice(0,60);
 if(!k)return false;
 if(!S.ref.gloss)S.ref.gloss={};
 const t=String(to||"").trim().slice(0,80);
 if(t)S.ref.gloss[k]=t; else delete S.ref.gloss[k];
 if(!Object.keys(S.ref.gloss).length)delete S.ref.gloss;
 return true;
}
/* إحصاء ما يُترجَم من نصوص المرجع (يُعرض في اللوحة) */
export function transStats(dir){
 const d=dir||refLang()||"ar";
 let n=0,t=0;
 ((S.ref&&S.ref.ents)||[]).forEach(e=>{
  if(e.t!=="t")return;
  t++;
  if(translateText(e.s,d)!==e.s)n++;
 });
 return {texts:t,translated:n};
}
