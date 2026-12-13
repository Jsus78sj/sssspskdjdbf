/* ═══ منطقُ «راجع مخططي» ═══ خالصٌ بلا DOM ولا قماش:
   يجمع نتائج الفاحص الهندسي وفحص الكود ويصوغها. فصُل عن الواجهة
   كي يُختبر في Node بلا متصفح — والواجهةُ (ui/reviewpanel.js) تُضيف
   النقرَ والانتقال فقط. */
import {inspect} from "./inspect.js";
import {codeCheck} from "./code.js";
import {sceneBBoxAll} from "./render.js";
import {S} from "./state.js";
import {escapeHtml as esc} from "./escape.js";

const SEVN={er:"خطأ",wr:"تنبيه",in:"ملاحظة"};
const SEVO={er:0,wr:1,in:2};

/* جمعُ النتائج — دالّةٌ خالصةٌ لتُختبر بلا DOM */
export function reviewFindings(){
 const F=[];
 const add=(sev,code,msg,k,id,p)=>F.push({sev,code,msg,k,id,p:p||null});
 let geo=[];
 try{ geo=inspect(sceneBBoxAll()).list||[] }catch(e){ geo=[] }
 geo.forEach(f=>add(f.sev||"in",f.code||"geo",f.msg||"",f.k||null,f.id||null,f.p));
 let code=[];
 try{ code=codeCheck()||[] }catch(e){ code=[] }
 code.forEach(f=>add(f.sev||"in",f.code||"code",f.msg||"",f.k||null,f.id||null,f.p));
 F.sort((a,b)=>(SEVO[a.sev]??9)-(SEVO[b.sev]??9));
 return F;
}
export function reviewCounts(F){
 const c={er:0,wr:0,in:0};
 (F||[]).forEach(f=>{ if(c[f.sev]!=null)c[f.sev]++ });
 return c;
}
const reviewStats=()=>({
 walls:S.walls.length, opens:S.opens.length, areas:S.areas.length,
 cols:(S.cols||[]).length, dims:(S.dims||[]).length,
});

export function reviewHtml(F){
 const c=reviewCounts(F);
 const st=reviewStats();
 const rows=F.length?F.map((f,i)=>
  `<tr data-i="${i}"${f.k&&f.id!=null?` data-k="${esc(f.k)}" data-id="${esc(String(f.id))}"`:
   (f.p?` data-x="${f.p[0]}" data-y="${f.p[1]}"`:"")}>`
  +`<td>${esc(SEVN[f.sev]||f.sev)}</td>`
  +`<td class="mono">${esc(f.code||"")}</td>`
  +`<td>${esc(f.msg||"")}</td></tr>`).join("")
  :`<tr><td colspan="3">لا ملاحظات — الفحصُ نظيف.</td></tr>`;
 return `
<div class="hd"><b>راجع مخططي — ${esc(String(c.er))} خطأ ·
 ${esc(String(c.wr))} تنبيه · ${esc(String(c.in))} ملاحظة</b>
 <button id="helpX">إغلاق</button></div>
<div class="bd">
 <p class="hint u-fac15">
  ${esc(String(st.walls))} جدار · ${esc(String(st.opens))} فتحة ·
  ${esc(String(st.areas))} منطقة · ${esc(String(st.cols))} عمود ·
  ${esc(String(st.dims))} بُعد. اضغط أيَّ سطرٍ للانتقال إلى موضعه.
 </p>
 <table class="tools"><thead><tr><th>النوع</th><th>الرمز</th>
  <th>التفصيل</th></tr></thead><tbody>${rows}</tbody></table>
 <p class="hint u-fac15">
  هذه فحوصٌ إرشاديةٌ محلية: لا تُعدّل شيئاً ولا تحكم على التصميم.
 </p>
 <p><button type="button" data-act="rcopy">انسخ التقرير نصّاً</button></p>
</div>`;
}
