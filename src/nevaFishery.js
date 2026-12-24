import * as T from 'three'
import {group,pack,box,rod,pipe,cyl,mesh,oval,ring,PI,TAU,rng,mat} from './geo'
import {scenery} from './worldProps'
import {mounted} from './nevaSigns'
import {Panorama,coords} from './nevaMesh'
import {leavePort} from './nevaDeparture'
import {portTimber,vesselLettering,packInIce,landingStage} from './nevaQuay'
import {WALK,RIVER} from './nevaPlan'

// A moored vessel in the short arm of the basin. All deck heights below
// were measured on the trawler in local coordinates, relative to its waterline.
export function trawler(w,m){
 const x=87.047,z=-59.934,y=RIVER-.013,s=.761
 const p=new Panorama(),g=w.chunk(x,y,z)
 m.dockWood=portTimber()
 leavePort(w,m)
 const boat=p.cloneAt(x,z)
 vesselLettering(boat,s)
 const X=a=>x+a*s,Y=b=>y+b*s,Z=c=>z+c*s
 scenery(w,'Trawler',[[x,y,z,0,s]],{distance:191,tag:'Рыболовецкий траулер'})
 function slab(a,b,t,u,v,r=0){
  w.hit(X(a),Y((r+t)*.5),Z(b),u*s,(t-r)*s,v*s)
 }
 slab(0,-7.61,1.555,7.875,12.761)
 slab(0,-3.501,1.591,4.11,4.09)
 slab(0,-13.961,2.698,6.711,.61)
 for(let a of [-1,1]){
  slab(a*4.148,-7.363,2.714,.199,12.796)
  slab(a*4.137,-12.889,8.221,.501,.559,2.368)
  slab(a*2.058,-2.244,2.603,.733,.866,1.51)
  w.perch([X(a*4.148),Y(2.739),Z(-11.774)],[X(a*4.148),Y(2.739),Z(-1.532)],'Планширь траулера')
  w.perch([X(a*.751),Y(4.972),Z(.532)],[X(a*2.169),Y(13.345),Z(.532)],'Грузовая стрела')
 }
 slab(0,-12.891,8.291,8.739,.694,7.462)
 w.perch([X(-4.166),Y(8.301),Z(-12.891)],[X(4.166),Y(8.301),Z(-12.891)],'Кормовая балка')
 slab(0,-8.2,4.103,3.211,1.713,1.571)
 slab(0,-8.204,3.331,4.145,2.262,1.561)
 slab(-2.948,-5,2.489,.853,2.093,1.52)
 slab(0,1.421,4.021,8.24,5.222)
 slab(0,5.311,4.081,7.371,2.665)
 slab(0,7.547,4.174,6.44,1.898)
 slab(0,9.476,4.252,5.411,1.993)
 slab(0,11.478,4.322,4.436,2.036)
 slab(0,13.129,4.376,3.277,1.32)
 slab(0,14.13,4.431,2.328,.692)
 slab(0,15.061,4.462,1.254,1.393)
 slab(0,4.375,5.184,5.283,4.754,4.024)
 slab(0,4.479,6.034,4.714,4.759,5.171)
 slab(0,5.117,7.704,4.902,4.551,6.025)
 slab(0,4.029,11.492,.126,.126,7.633)
 slab(0,6.19,9.296,.349,.346,7.633)
 w.perch([X(-2.254),Y(7.722),Z(7.268)],[X(2.254),Y(7.722),Z(7.268)],'Крыша рубки')
 w.perch([X(-.933),Y(9.379),Z(6.299)],[X(.933),Y(9.379),Z(6.299)],'Радар')
 // A pair of working fenders hangs off the bow on iron straps.
 for(let side of [-1,1]){
  const pad=group(g,side*3.349*s,4.613*s,8.701*s)
  pad.rotation.y=side*1.313
  pad.scale.setScalar(s)
  box(pad,0,-.037,-.118,1.297,.771,.161,m.iron,.081,2)
  cyl(pad,0,0,-.047,.498,.155,m.iron,18).rotation.x=PI/2
  ring(pad,0,0,0,.46,.132,m.ink,27)
  ring(pad,0,0,.083,.434,.016,m.iron,27)
  for(let a of [-1,1]){
   pipe(pad,[[a*.204,.227,.095],[a*.207,.399,.161],[a*.21,.625,.093],[a*.198,.682,-.168],[a*.19,.608,-.309]],.029,m.cane,8,5)
  }
 }
 // The deck lines loosen between the bitt and the quay. Parallel rubber
 // fenders hang from the hull, just above the water.
 for(let [u,h,v,d] of [[1.684,5.634,13.937,2.72],[4.12,4.204,1.017,1.79],[4.125,2.718,-8.187,-2.621],[4.087,2.706,-11.228,-2.911]]){
  const a=u*s,b=h*s,c=v*s
  const end=4.467,ez=c+d
  pipe(g,[[a,b,c],[a+(end-a)*.369,(b+3.09)*.5-.378,c+d*.51],[end,3.091,ez]],.027,m.cane,9,6)
  boat.pole([end,3.2,ez],[end,3.47,ez],.086,m.cast,0x393e3f,8,.073)
  boat.pole([end,3.45,ez],[end,3.496,ez],.124,m.cast,0x886a4a,8,.119,true)
 }
 for(let i=0;i<6;i++){
  let v=-8.211+i*1.761
  const h=v<0?2.083:3.017
  let u=3.318,k=.713+i%2*.143
  pipe(g,[[u-.167,h,v],[u,h-.176,v],[u,k+.203,v]],.019,m.cane,5,5)
  oval(g,u,k,v,.129,.311,.129,i%2?m.porcelain:0xcc5625,10)
 }
 pack(g)
 w.tick((t,dt,state,pos)=>{g.visible=Math.abs(pos.x-x)+Math.abs(pos.z-z)<109})
 p.flush(w.scene,{w,distance:74,name:'Швартовы',cast:false})
}
function blueBasket(q,m,x,y,z){
 const p=q.cloneAt(x,z,PI*.5)
 const blue=0x305674
 p.box(0,y+.035,0,.574,.064,.392,m.sheet,blue)
 p.box(0,y+.108,0,.553,.089,.373,m.sheet,0x5c6c7b)
 for(let a of [-1,1]){
  p.box(0,y+.119,a*.187,.579,.209,.023,m.sheet,blue)
  p.box(a*.281,y+.119,0,.027,.207,.376,m.sheet,blue)
  for(let j=-4;j<=4;j++)p.box(j*.059,y+.112,a*.201,.014,.146,.011,m.trim,0x527b91)
  p.box(0,y+.221,a*.19,.598,.02,.035,m.trim,0x5d819c)
  p.box(a*.281,y+.221,0,.038,.021,.38,m.trim,0x5d819c)
 }
}
export function freshMarket(w,m){
 const q=new Panorama(),x=67.947,z=25.296
 landingStage(w,m)
 const boxes=[],clams=[],cockles=[],table=4.503
 const next=rng(1114)
 for(let j=0;j<4;j++){
  const v=z+(j-1.5)*1.914
  boxes.push([x,table,v,-PI*.5,1,j%2?0xede7db:0xc6d1da])
  w.hit(x,table+.437,v,.817,.874,1.86)
  const p=q.cloneAt(x,v,-PI*.5)
  packInIce(p,m)
  const [name,price]=[['ЛАДОГА','СИГ • 480 ₽'],['РЯПУШКА','300 ₽ / кг'],['КОРЮШКА','320 ₽ / кг'],['САЛАКА','260 ₽ / кг']][j]
  mounted(p,m,name,price,0,5.066,.428,.731,.276,'blue',.038)
  if(j<3){
   p.box(0,5.561,-.36,.037,.517,.022,m.wood,0xc6a276)
   mounted(p,m,'СВЕЖАЯ',j===0?'СЕГОДНЯ В 6:00':'С ТРАУЛЕРА',0,5.812,-.311,.621,.222,'cream',.033)
  }
 }
 for(let i=0;i<3;i++){
  const v=22.231+i*.686
  blueBasket(q,m,68.984,4.506,v)
  w.hit(68.984,4.613,v,.406,.223,.589)
  for(let j=0;j<18;j++){
   const u=68.87+j%3*.108+(next()-.5)*.027
   const t=v+(Math.floor(j/3)-2.5)*.084
   const target=(i+j)%3===0?clams:cockles
   target.push({x:u,y:4.658+next()*.006,z:t,ry:next()*TAU,rz:.227*next(),rx:.113*next(),sx:.937+next()*.278})
  }
 }
 scenery(w,'Seafood',boxes,{distance:62,tag:'На прилавке'})
 scenery(w,'Clam',clams,{distance:19,cast:false})
 scenery(w,'Cockle',cockles,{distance:19,cast:false})
 scenery(w,'Trout',[[66.876,4.502,21.451,1.019,1.17],[69.04,4.504,26.705],[55.752,2.263,34.237,-.778,1.041]],{distance:38,tag:'Улов'})
 scenery(w,'Rope',[[55.939,2.267,32.57,.542],[60.995,4.51,25.967,.819,1.217]],{distance:34,cast:false})
 scenery(w,'Net',[[55.769,2.271,33.913,-.741,.735],[62.247,4.511,25.669,1.716,.761]],{distance:30,cast:false})
 scenery(w,'Tackle',[[55.34,2.266,34.225,.072],[61.61,4.502,25.711,-.59]],{distance:32,cast:false})
 scenery(w,'Sacks',[[66.861,4.503,29.487,.754],[68.799,4.502,28.671,-.946],[69.219,4.502,28.913,.441]],{distance:45})
 scenery(w,'Drinks',[[69.657,4.503,25.153,-PI*.5,.676]],{distance:36})
 w.hit(69.675,4.914,24.958,.427,.823,2.204)
 scenery(w,'Hoops',[[64.851,4.502,25.864],[65.658,4.502,25.747,.783,.817],[65.968,4.502,26.385,-.411,.783]],{distance:48})
 w.hit(64.851,4.954,25.864,.618,.904,.629)
 w.hit(65.658,4.868,25.747,.515,.736,.532)
 w.hit(65.968,4.853,26.385,.471,.709,.481)
 q.flush(w.scene,{name:'Свежая корюшка',w,distance:52})
}
