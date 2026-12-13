import {parseLengthText} from './units.js';
const finite=v=>typeof v==='number'&&Number.isFinite(v);
const DIGITS={'٠':'0','١':'1','٢':'2','٣':'3','٤':'4','٥':'5','٦':'6','٧':'7','٨':'8','٩':'9','۰':'0','۱':'1','۲':'2','۳':'3','۴':'4','۵':'5','۶':'6','۷':'7','۸':'8','۹':'9'};
const clean=value=>String(value??'').trim().replace(/[٠-٩۰-۹]/g,ch=>DIGITS[ch]).replace('٫','.').replace('،',',');
export function normalizeNumber(value){
 const raw=clean(value),n=Number(raw);
 if(!raw)throw new TypeError('الرقم فارغ');
 if(!finite(n))throw new TypeError('الرقم غير صالح');
 return n;
}
export function normalizeAngle(value){const n=normalizeNumber(value);if(!finite(n))throw new TypeError('الزاوية غير صالحة');return n;}
/* قارئ الأطوال الموحَّد في units.js. هنا طبقةُ التحقّق فقط: موجبٌ ومفهوم.
   الرقمُ العاريّ النصّيّ = وحدةُ المشروع (المتر افتراضاً)؛ والعددُ الصريح
   (من الكود لا من المستخدم) يبقى مليمتراً. */
export function normalizeDimension(value,defaultUnit){
 if(typeof value==='number'){
  if(!finite(value))throw new TypeError('المقاس غير صالح');
  if(value<=0)throw new RangeError('المقاس يجب أن يكون موجباً');
  return value;
 }
 const raw=clean(value);if(!raw)throw new TypeError('المقاس فارغ');
 const mm=parseLengthText(raw,defaultUnit);
 if(mm==null)throw new TypeError('المقاس غير صالح');
 if(mm<=0)throw new RangeError('المقاس يجب أن يكون موجباً');
 return mm;
}
export function dimensionPreview(start,end){const dx=end[0]-start[0],dy=end[1]-start[1];return {length:Math.hypot(dx,dy),angle:Math.atan2(dy,dx)*180/Math.PI};}
