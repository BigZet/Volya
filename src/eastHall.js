import {box,block,cyl,group,mat,plane,PI,rng,rod} from './geo'
import {scenery} from './worldProps'
import {bolt,cloth,curved,disk,edging,tile} from './details'
import {frame} from './workshop'
import {broadPlant,flowers} from './botany'
import {plantPress} from './wingProps'

export function eastHall(w,m,b){
 const g=w.g
 const half=PI*.5
 windowGarden(w,m,b)
 bench(w,m)
 familyWall(w,m)
 // The hall doubles as a narrow flight lane. Leave the line at eye level free.
 scenery(w,'Runner',[{x:6.61,y:.0003,z:-.477,sx:.774,sy:.731,sz:1.113,color:0xece8d5}],{cast:false})
 scenery(w,'Pegs',[{x:5.651,y:.14,z:-2.85,ry:half,sx:1.114,sy:1.174,sz:1.094}])
 w.hit(5.756,1.334,-2.85,.191,1.437,1.123)
 scenery(w,'Cupboard',[{x:6.589,y:.002,z:4.209,ry:PI,sx:1.075,sy:1.155,sz:1}])
 w.hit(6.589,.997,4.209,1.134,1.994,.478)
 scenery(w,'Hamper',[[6.349,1.995,4.185,PI-.07,.829]])
 w.hit(6.349,2.134,4.185,.473,.298,.367)
 w.contact(6.589,.001,4.189,2.069,.952,.69)
 w.contact(6.349,1.997,4.185,.829,.579,.51)
 w.perch([6.598,1.995,4.013],[7.081,1.995,4.013],'Бабушкин шкаф')
 // A pair of impressions from the old album.
 frame(g,m,5.669,1.656,-.511,.981,.723,'bay',half,.853,[.411,.557],.067,m.cane)
 frame(g,m,5.669,1.704,.419,.618,.515,'forest',half,.741,[.28,.433],.058,m.cane)
 plantPress(g,m,5.668,1.631,1.278,.528,.743,half,2)
 for(let [z,d] of [[-1.181,6.612],[4.154,.67]]){
  box(g,5.663,.063,z,.042,.126,d,m.whitewood)
  box(g,5.669,.123,z,.054,.023,d,m.whitewood,.007,1)
  box(g,5.669,.02,z,.056,.039,d,m.whitewood)
 }
}


function windowGarden(w,m,b){
 const g=w.g
 const base=group(g,6.602,0,-4.393)
 for(let y of [.197,.674]){
  rod(base,[-.627,y,0],[.645,y,0],.035,m.porcelain)
  rod(base,[-.741,y,0],[-.563,y,0],.019,m.antique)
  rod(base,[.623,y,0],[.689,y,0],.037,m.antique,6)
 }
 for(let i=-7;i<=7;i++){
  let x=i*.082
  for(let z of [-.042,.042])box(base,x,.438,z,.045,.554,.051,m.porcelain,.019,1)
  for(let y of [.197,.674])box(base,x,y,0,.071,.088,.139,m.porcelain,.022,1)
 }
 rod(base,[-.737,.174,0],[-.737,3.451,0],.019,m.porcelain)
 for(let y of [.197,.674,2.75]){
  rod(base,[-.737,y-.027,0],[-.737,y+.029,0],.026,m.antique,8)
  box(base,-.737,y,-.064,.019,.041,.079,m.antique)
 }
 cyl(base,-.662,.745,0,.029,.09,m.gun,8)
 cyl(base,-.662,.792,0,.039,.023,m.porcelain,11,.044)
 w.hit(6.584,.427,-4.392,1.341,.569,.129)
 w.contact(6.584,0,-4.392,1.831,.56,.412)
 // Warm fabric shade with an antique drawcord.
 const linen=cloth(0xe7c299)
 for(let i=0;i<7;i++){
  box(base,0,3.074-i*.042,.041,1.51,.071,.075,linen,.023,1)
  box(base,0,3.048-i*.042,.078,1.51,.012,.004,m.cane)
 }
 rod(base,[.642,3.023,.086],[.642,2.219,.086],.0033,m.antique,5)
 cyl(base,.642,2.223,.086,.012,.052,m.oak,13,.0065)
 cyl(base,.642,2.196,.086,.013,.008,m.brass,13)
 flowers(g,b,7.041,.904,-4.44,.413,rng(172),0xe99868,0x477771)
 broadPlant(g,b,6.196,.904,-4.437,.491,.078,rng(231),2,7,{potColor:0xba7050,quality:0})
 w.contact(7.041,.904,-4.44,.268,.232,.716)
 w.contact(6.196,.904,-4.437,.263,.223,.69)
 w.perch([6.401,.904,-4.391],[6.811,.904,-4.391],'Герань в коридоре')
}

function bench(w,m){
 const g=w.g,p=group(g,5.817,0,-.379)
 p.rotation.y=PI/2
 // Pegged, wedged joints and brass caps under a faded seat cushion.
 for(let x of [-.582,.582]){
  for(let z of [-.088,.088]){
   rod(p,[x*1.061,0,z*1.13],[x,.314,z],.017,m.nut,9,.027)
   cyl(p,x*1.055,.016,z*1.117,.018,.032,m.antique,10,.019)
   w.contact(5.817+z*1.13,0,-.379-x*1.061,.109,.109,.723)
  }
  box(p,x,.089,0,.024,.038,.227,m.nut)
  bolt(p,x,.261,.126,.005,m.brass)
 }
 for(let z of [-.105,.105])box(p,0,.265,z,1.196,.061,.038,m.nut,.004,1)
 for(let i=-3;i<=3;i++)box(p,0,.106,i*.031,1.192,.016,.022,m.oak)
 block(p,0,.305,0,1.334,.046,.289,m.oak,.926,.008)
 let fabric=cloth(0x637d65,.87)
 box(p,0,.348,0,1.294,.065,.277,fabric,.024,1)
 box(p,0,.349,.137,.1,.004,.002,m.antique)
 for(let x of [-.45,0,.45])for(let z of [-.088,.088]){
  cyl(p,x,.378,z,.011,.007,m.gun,12)
  w.contact(5.817+z,.381,-.379-x,.072,.072,.37)
 }
 w.contact(5.817,0,-.379,.64,2.041,.47)
 w.hit(5.817,.224,-.379,.281,.314,1.323)
 w.perch([5.908,.381,-.919],[5.908,.381,.152],'Банкетка')
 // A roll of yellowed drawings left by the carpenter.
 for(let i=0;i<3;i++){
  let a=5.754+i*.041,h=i===1?.149:.143
  rod(g,[a,h,-.909],[a,h,-.438],.022,0xddcca8,12)
  rod(g,[a,h,-.439],[a,h,-.436],.016,0x765938,12)
  rod(g,[a,h,-.438],[a,h,-.434],.014,0x332a1f,12)
  rod(g,[a,h,-.764],[a,h,-.756],.023,m.jade,11)
 }
}

function familyWall(w,m){
 const g=w.g,p=group(g,7.537,0,-.026)
 p.rotation.y=-PI/2
 const paper=tile('hall/growth',(ctx,W,H)=>{
  const rand=rng(425)
  ctx.fillStyle='#ddc48f';ctx.fillRect(0,0,W,H)
  for(let i=0;i<540;i++){
   ctx.fillStyle='rgba(86,52,21,'+(rand()*.061)+')'
   ctx.fillRect(rand()*W,rand()*H,1+rand()*4,13+rand()*281)
  }
  ctx.font='20px Georgia'
  for(let i=0;i<=145;i++){
   const y=1501.5-i*10
   ctx.fillStyle='#574536';ctx.fillRect(0,y,i%10?i%5?9:15:24,i%5?1:2)
   if(i%10===0)ctx.fillText(i+40,29,y+8)
  }
  const tags=[['Миша 4 г.',107],['5 лет!',114],['первый класс',126],['7 л.',131],['9 лет',142],['в 5 класс',151],['13 лет',163],['Бруно',78]]
  for(let [label,u] of tags){
   ctx.save();ctx.translate(76,1500-(u-40)*10);ctx.rotate((rand()-.5)*.118)
   ctx.fillStyle=label==='Бруно'?'#973c1c':'#174166'
   ctx.font='italic 22px Segoe Print, Georgia'
   ctx.fillText(label,1,-6,119);ctx.fillRect(-10,0,104,3)
   ctx.restore()
  }
 },208,1552)
 box(p,0,1.123,.009,.208,1.552,.018,m.oak,.004,1)
 plane(p,0,1.123,.019,.201,1.55,mat(0xffffff,.89,0,{map:paper}))
 for(let y of [.376,1.873])bolt(p,.077,y,.021,.007,m.brass,y)
 for(let s of [-.48,.5]){
  box(p,s,1.121,.015,.135,.145,.029,m.porcelain,.012,1)
  disk(p,s,1.121,.038,.049,.038,m.gun)
  disk(p,s,1.121,.057,.044,.011,m.porcelain)
  box(p,s,1.121,.076,.065,.019,.032,m.porcelain,.005,1).rotation.z=s
  for(let dir of [-1,1])bolt(p,s+.051*dir,1.121,.03,.006,m.antique)
 }
}
