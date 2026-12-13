/* ═══ الإرسال الأصليّ على الأندرويد (الخيار أ) ═══ (2026-12-09)
   مزوّدٌ بلا ترويسات CORS يفشل في WebView بـ«Failed to fetch». على الأندرويد
   وحده ولمضيفٍ https مسموحٍ وحده يُستعمَل CapacitorHttp بعد assertReachable.
   التشغيل: node src/tests/ai-native.test.js */
import {shim,groupAsync,ok,eq,summary} from "./harness.js";
shim();
const N=await import("../ai/net.js");
const KEY="sk-SECRET-1234567890";
const mkCap=(native,http)=>({isNativePlatform:()=>native,platform:native?"android":"web",
 Plugins:http?{CapacitorHttp:http}:{}});
const setCap=c=>{globalThis.window=globalThis.window||globalThis;globalThis.window.Capacitor=c};
let fetchCalls=[];
globalThis.fetch=async(u,o)=>{fetchCalls.push(u);return {ok:true,status:200,text:async()=>"{}"}};
const reset=()=>{fetchCalls=[];N.AI.key=KEY};
const rej=async f=>{try{await f();return null}catch(e){return e}};

await groupAsync("أندرويد + https مسموح ⇒ CapacitorHttp لا fetch",async()=>{
 reset(); const calls=[];
 setCap(mkCap(true,{request:async o=>{calls.push(o);return {status:200,data:'{"ok":1}'}}}));
 const r=await N.send("https://api.llmsrelay.com/v1/chat/completions",
  {method:"POST",headers:{"content-type":"application/json",authorization:"Bearer "+KEY},body:'{"a":1}'});
 eq(calls.length,1,"الطلب خرج عبر المكوّن الأصليّ");
 eq(fetchCalls.length,0,"ولم يُستعمَل fetch");
 eq(calls[0].url,"https://api.llmsrelay.com/v1/chat/completions","العنوان");
 eq(calls[0].headers.authorization,"Bearer "+KEY,"المفتاح يصل الترويسة وحدها");
 eq(JSON.stringify(calls[0].data),'{"a":1}',"الجسم");
 ok(r.ok&&r.status===200&&(await r.text())==='{"ok":1}',"ردٌّ شبيهٌ بـfetch");
 const r401=await N.send("https://api.openai.com/v1/models",{method:"GET",headers:{}});
 // api.openai.com مسموحٌ أيضاً (القائمة نفسُها)
 ok(r401.ok===true,"مزوّدٌ مسموحٌ آخر يمرّ بالطريق نفسه");
});
await groupAsync("المضيف خارج القائمة ⇒ يُرفَض قبل أيّ اتصال",async()=>{
 reset(); const calls=[];
 setCap(mkCap(true,{request:async o=>{calls.push(o);return {status:200,data:""}}}));
 for(const u of ["https://evil.example.com/v1/chat/completions",
   "https://api.llmsrelay.com.evil.com/v1/x","http://api.llmsrelay.com/v1/x",
   "https://llmsrelay.com/v1/x"]){
  const e=await rej(()=>N.send(u,{method:"POST",headers:{authorization:"Bearer "+KEY},body:"{}"}));
  ok(e&&/محجوب|http|https|عنوان/.test(e.message)||e,`${u} مرفوض`);
 }
 eq(calls.length,0,"لا طلبَ أصليّ خرج");
 eq(fetchCalls.length,0,"ولا fetch");
});
await groupAsync("الويب والمحلّيّ يبقيان على fetch",async()=>{
 reset(); let native=0;
 setCap(mkCap(false,{request:async()=>{native++;return {status:200,data:""}}}));
 await N.send("https://api.llmsrelay.com/v1/models",{method:"GET",headers:{}});
 eq(native,0,"الويب لا يستعمل المكوّن الأصليّ");
 eq(fetchCalls.length,1,"fetch");
 setCap(mkCap(true,{request:async()=>{native++;return {status:200,data:""}}}));
 await N.send("http://localhost:11434/v1/models",{method:"GET",headers:{}});
 eq(native,0,"Ollama المحلّي (http) على fetch حتى في الأندرويد");
 eq(fetchCalls.length,2,"fetch للمحلّي");
 ok(!N.nativeHttpOn("http://api.llmsrelay.com/x"),"http لا يُرسَل أصلياً");
});
await groupAsync("المفتاح لا يظهر في رسالة خطأ",async()=>{
 reset();
 eq(N.redact("بدأ "+KEY+" وانتهى"),"بدأ ••• وانتهى","redact تحجب المفتاح");
 eq(N.redact("لا شيء"),"لا شيء","وتترك غيره");
 N.AI.url="https://api.llmsrelay.com/v1/chat/completions"; N.AI.model="m"; N.AI.on=1;
 setCap(mkCap(true,{request:async()=>{throw new Error("boom with "+KEY)}}));
 const e=await rej(()=>N.ask("sys","user"));
 ok(e&&!e.message.includes(KEY),"فشلُ الإرسال الأصليّ لا يُسرّب المفتاح: "+(e&&e.message.slice(0,60)));
 setCap(mkCap(true,{request:async()=>({status:401,data:"bad key "+KEY})}));
 const e2=await rej(()=>N.ask("sys","user"));
 ok(e2&&/401/.test(e2.message)&&!e2.message.includes(KEY),"وردُّ المزوّد الذي يردّد المفتاح يُحجَب");
});
await groupAsync("الويب: رسالة CORS عربية",async()=>{
 reset(); N.AI.url="https://api.llmsrelay.com/v1/chat/completions";
 setCap(mkCap(false,null));
 globalThis.fetch=async()=>{throw new TypeError("Failed to fetch")};
 const e=await rej(()=>N.ask("sys","user"));
 ok(e&&/CORS/.test(e.message)&&/الأندرويد/.test(e.message),"تُشير إلى CORS وإلى تطبيق الأندرويد");
 ok(e&&!e.message.includes(KEY),"بلا مفتاح");
});
process.exit(summary()?1:0);
