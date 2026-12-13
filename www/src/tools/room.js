import {defTool,H,T,ov,rec,pvRect,optAlias} from './registry.js';
import {normalizeDimension} from '../core/dimension-input.js';
import {commitQuickRoom} from '../core/quick-room.js';
import {previewQuickRectangle} from '../core/quick-preview.js';
import {makeAreaSteps,areaPrev} from './areas.js';
import {openGuidedRoom} from '../ui/guidedroom-action.js';
const curMode=d=>(d&&d.preset)||ov('room','m')||'rect';
function stepsFor(mode){
if(mode==='inside')return makeAreaSteps('room');
if(mode==='wizard')return [{p:'يفتح المعالج…',confirm:1}];
return [{p:'الركن الأول'},
{p:'الركن المقابل',base:0,box:1,restart:1,each(ctx,p){
const thickness=normalizeDimension(String(ov('room','t')||'0.20'));
const result=commitQuickRoom(ctx.pts[0],p,{
thickness,type:ov('room','type')||'ext',
name:ov('room','name')||'',label:'غرفة بالركنين'});
result.walls.forEach(w=>rec(ctx,w,'walls'));
rec(ctx,result.room,'areas');
H.rep('ok',`غرفة · ${result.walls.length} جدران · `
+(result.room.name||'بلا اسم'));
}}];
}
const def={
id:'room', alias:'غرفة room', label:'غرفة',
hint:'الطريقة من الشريط: بالركنين · داخل الجدران · موجّهة',
opts:[
{k:'m',label:'الطريقة',type:'sel',seg:1,def:'rect',
items:[['rect','بالركنين'],['inside','داخل الجدران'],['wizard','موجّهة']]},
{k:'t',label:'السماكة م',type:'len',def:'0.20'},
{k:'type',label:'نوع الجدار',type:'sel',seg:1,
items:[['ext','خارجي'],['int','داخلي']],def:'ext'},
{k:'name',label:'اسم الغرفة',type:'text',def:''},
{k:'num',label:'رقّم تلقائياً',type:'chk',def:1},
{k:'showArea',label:'أظهر المساحة',type:'chk',def:1},
{k:'fill',label:'التعبئة',type:'sel',
items:[['tint','صبغة'],['none','بلا'],['hatch','تهشير']],def:'tint'}],
get steps(){return stepsFor(curMode(null))},
start(ctx){
if(curMode(T.def)==='wizard'){
openGuidedRoom({report:(kind,msg)=>H.rep(kind,msg),
refresh:()=>H.refresh()});
return false;
}
return true;
},
prev(ctx,g){
if(curMode(T.def)==='inside')return areaPrev(ctx,g);
if(!ctx.pts.length||!g)return [];
previewQuickRectangle(ctx.pts[0],g);
return [pvRect(ctx.pts[0],g,'#5cd98e')];
},
presets:{
inside:'area a منطقه',
rect:'quickroom qroom غرفة_سريعة',
wizard:'guidedroom gr غرفة_موجهة',
},
presetDef(mode,base){
const d=Object.assign({},base,{preset:mode,steps:stepsFor(mode),
jrId:{inside:'area',rect:'quickroom',wizard:'guidedroom'}[mode]});
delete d.presets; delete d.presetDef;
if(mode==='wizard'){d.own=1; d.noplan=1}
return d;
},
};
defTool(def);
['area','quickroom','guidedroom'].forEach(o=>optAlias(o,'room'));
