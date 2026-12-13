export function touchOnly(){
try{
if(typeof document!=="undefined"&&document.documentElement
&&document.documentElement.classList
&&document.documentElement.classList.contains("native"))return true;
if(typeof matchMedia!=="function")return false;
const c=matchMedia("(pointer:coarse)"), f=matchMedia("(any-pointer:fine)");
return !!(c&&c.matches)&&!(f&&f.matches);
}catch(_){return false}
}
const MOD="(?:Ctrl|Cmd|⌘)";
const RULES=[
[new RegExp(`\\s*[(（]\\s*${MOD}\\+[^)）]*[)）]`,"g"),""],
[/\s*[(（]\s*(?:Enter|Esc|Escape|F\d{1,2}|[A-Z]{1,3})\s*[)）]/g,""],
[new RegExp(`${MOD}\\+Shift\\+Z`,"gi"),"↷"],
[new RegExp(`${MOD}\\+Z\\b`,"gi"),"↶"],
[new RegExp(`${MOD}\\+Y\\b`,"gi"),"↷"],
[new RegExp(`${MOD}\\+S\\b`,"gi"),"زرّ الحفظ"],
[new RegExp(`\\s*·\\s*${MOD}(?:\\+[A-Za-z0-9]+)+`,"g"),""],
[new RegExp(`${MOD}(?:\\+[A-Za-z0-9]+)+\\s*`,"g"),""],
[/\bEsc\b|\bEscape\b/g,"✕"],
[/\bEnter\b/g,"✓"],
[/\bC(?=\s+يغلق)/g,"⭘"],
[/\bU(?=\s+يتراجع)/g,"↶"],
[/[(（]\s*[)）]/g,""],
[/\s*·\s*(?=·)/g,""],
[/^\s*·\s*|\s*·\s*$/g,""],
[/[ \t]{2,}/g," "]
];
export function touchText(s,on){
const t=String(s==null?"":s);
if(!(on===undefined?touchOnly():on))return t;
if(!/Ctrl|Cmd|⌘|Esc|Enter|\b[CU]\s|\(\s*(?:[A-Z]{1,3}|F\d{1,2})\s*\)/i.test(t))return t;
let r=t;
for(const [re,to] of RULES)r=r.replace(re,to);
return r.trim();
}
