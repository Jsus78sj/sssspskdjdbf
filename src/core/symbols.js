/* Original schematic plan symbols, millimetres. Not product or code-compliance drawings. */
const line=(a,b)=>({t:"line",a,b});
const rect=(x,y,w,h)=>({t:"pline",pts:[[x,y],[x+w,y],[x+w,y+h],[x,y+h]],closed:true});
const circle=(x,y,r)=>({t:"circle",c:[x,y],r});
const arc=(x,y,r,a0,a1)=>({t:"arc",c:[x,y],r,a0,a1});
const symbol=(key,title,category,prims)=>({name:"CD7_"+key,title,category,prims});
export const symbolCategories=()=>[["all","الكل"],["openings","أبواب وشبابيك"],["furniture","أثاث"],["sanitary","صحي ومطبخ"],["electrical","كهرباء"]];
export function symbolCatalog(){
 return [
 symbol("DOOR90","باب ٩٠ سم","openings",[line([0,0],[0,900]),arc(0,0,900,0,Math.PI/2)]),
 symbol("DOOR180","باب مزدوج ١٨٠ سم","openings",[line([0,0],[0,900]),line([1800,0],[1800,900]),arc(0,0,900,0,Math.PI/2),arc(1800,0,900,Math.PI/2,Math.PI)]),
 symbol("WINDOW120","شباك ١٢٠ سم","openings",[rect(0,0,1200,180),line([0,90],[1200,90]),line([600,0],[600,180])]),
 symbol("SOFA","كنبة ثلاثية","furniture",[rect(0,0,2100,850),rect(150,150,1800,550),line([750,150],[750,700]),line([1350,150],[1350,700]),line([150,700],[1950,700])]),
 symbol("CHAIR","كرسي","furniture",[rect(0,0,500,500),line([0,400],[500,400])]),
 symbol("DINING","طاولة لأربعة","furniture",[rect(0,0,1400,800),rect(150,-450,450,400),rect(800,-450,450,400),rect(150,850,450,400),rect(800,850,450,400)]),
 symbol("BED","سرير مزدوج","furniture",[rect(0,0,1600,2000),rect(80,1580,660,320),rect(860,1580,660,320),line([0,1450],[1600,1450]),line([0,160],[1600,160])]),
 symbol("DESK","مكتب","furniture",[rect(0,0,1400,650),rect(100,80,350,480),rect(550,-550,500,500)]),
 symbol("WARDROBE","خزانة","furniture",[rect(0,0,1800,600),line([600,0],[600,600]),line([1200,0],[1200,600])]),
 symbol("WC","مرحاض","sanitary",[rect(0,480,400,220),rect(40,0,320,480),circle(200,230,120)]),
 symbol("BASIN","مغسلة","sanitary",[rect(0,0,600,450),rect(70,80,460,280),circle(300,220,25),line([300,360],[300,430])]),
 symbol("SHOWER","دش ٩٠ سم","sanitary",[rect(0,0,900,900),line([0,0],[900,900]),line([0,900],[900,0]),circle(450,450,45)]),
 symbol("SINK","حوض مطبخ مزدوج","sanitary",[rect(0,0,1000,600),rect(60,70,400,460),rect(540,70,400,460),circle(260,300,25),circle(740,300,25)]),
 symbol("COOKER","موقد","sanitary",[rect(0,0,600,600),circle(160,160,90),circle(440,160,90),circle(160,440,90),circle(440,440,90)]),
 symbol("FRIDGE","ثلاجة","sanitary",[rect(0,0,700,700),line([0,80],[700,80]),line([560,80],[560,260])]),
 symbol("LIGHT","نقطة إنارة","electrical",[circle(0,0,150),line([-105,-105],[105,105]),line([-105,105],[105,-105])]),
 symbol("SOCKET","مأخذ كهرباء","electrical",[circle(0,0,110),line([-45,-60],[-45,60]),line([45,-60],[45,60])]),
 symbol("SWITCH","مفتاح إنارة","electrical",[circle(0,0,70),line([50,50],[200,200]),line([160,200],[200,200])])
 ];
}
export function findSymbols(query,category){
 const q=String(query||"").trim().toLowerCase();
 return symbolCatalog().filter(s=>(!category||category==="all"||s.category===category)&&(!q||(s.title+" "+s.name).toLowerCase().includes(q)));
}
