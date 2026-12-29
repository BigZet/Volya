import * as T from 'three'
import {PI,TAU,C,flat,mat,canvasTex} from './geo'
import {tile} from './details'
import {WALK} from './nevaPlan'
import {centred,scuff,mounted} from './nevaSigns'
import {Panorama,coords} from './nevaMesh'
import {scenery} from './worldProps'
import {freePavement} from './nevaRoadwork'
import {stops,stationAt,busAt,schedule} from './routeMath'
import {busPeople} from './nevaBusLife'
import {platformWalker} from './avenue'

const charcoal=0x24292d,pewter=0xa8adab
function letterboard(w,p,m){
 const x=1.438,y=5.341,z=.137
 const map=canvasTex(768,116,()=>{})
 const c=map.image.getContext('2d')
 let state=''
 const two=n=>String(n).padStart(2,'0')
 // Same timetable as the ride. The display changes once per second.
 const update=(t,dt,s,pos,now)=>{
  if(state&&pos&&(Math.abs(pos.x+4.468)>29||Math.abs(pos.z-8.62)>29))return
  const q=busAt(now)
  const boarding=q.stop===0&&q.rest>0
  const seconds=Math.ceil(schedule-(now/1000)%schedule)
  let time=boarding?'ПОСАДКА':two(Math.floor(seconds/60))+':'+two(seconds%60)
  if(time===state)return
  state=time
  c.fillStyle='#191f22';c.fillRect(0,0,768,116)
  c.fillStyle='#f2a544';c.fillRect(11,12,76,92)
  centred(c,'17',49,61,59,51,'#302719','Arial','900')
  centred(c,'РЫБНЫЙ РЫНОК',321,61,407,43,'#ffc14e','Arial','bold',true)
  centred(c,time,648,60,194,time.length>5?35:49,boarding?'#80efb3':'#ffca54','Consolas','bold')
  c.fillStyle='rgba(17,20,19,.272)'
  for(let j=1;j<116;j+=4)c.fillRect(94,j,673,1)
  for(let i=97;i<768;i+=4)c.fillRect(i,0,1,116)
  map.needsUpdate=true
 }
 update(0,0,null,null,Date.now())
 w.tick(update)
 const digital=flat(0xffffff,{map,vertexColors:true,toneMapped:false})
 digital.userData.shadow=false
 p.box(x,y,z,1.757,.314,.133,m.cast,charcoal)
 p.plane(x,y,z+.072,1.674,.252,digital,0xffffff,coords())
 for(let s of [-1,1]){
  p.box(x+s*.627,y+.196,z,.047,.464,.058,m.sheet,pewter)
 }
}
function smallSigns(w,q,m){
 const map=tile('neva/network',(c,W,H)=>{
  for(let [i,title] of stops.entries()){
   c.save();c.translate(0,i*256)
   c.fillStyle='#264568';c.fillRect(0,0,W,256)
   c.strokeStyle='#efeddd';c.lineWidth=6;c.strokeRect(8,8,W-16,240)
   c.fillStyle='#f4eedd';c.fillRect(33,32,172,192)
   centred(c,'А',118,132,142,171,'#214364','Arial','bold')
   centred(c,title.toUpperCase(),604,83,726,79,'#fff8e7','Arial','bold')
   c.fillStyle='#d99536';c.fillRect(245,146,111,67)
   centred(c,'17',300,184,75,49,'#202431','Arial','bold')
   centred(c,'Почтамт — Рыбный рынок',685,181,565,42,'#f3f3e8','Arial','normal')
   scuff(c,W,256,i*7,.113);c.restore()
  }
 },1024)
 const sign=mat(0xffffff,.487,.151,{map,vertexColors:true,emissive:0xffedad,emissiveIntensity:.147,emissiveMap:map})
 const placements=[]
 for(let i=1;i<=3;i++){
  const [x,z,a]=stationAt(i)
  const road=q.cloneAt(x,z,a)
  let panel
  for(let along of [-3.367,-3.982,-1.819,-.217,1.113]){
   const [u,,v]=road.point(2.178,0,along)
   if(!freePavement(w,u,v,.154))continue
   panel=q.cloneAt(u,v,a-PI*.5);break
  }
  if(!panel)continue
  const dx=Math.abs(panel.dx),dz=Math.abs(panel.dz)
  panel.pole([0,WALK,0],[0,6.188,0],.052,m.sheet,pewter,11,.039,true)
  panel.pole([0,WALK,0],[0,3.879,0],.068,m.cast,charcoal,8,.062,true)
  panel.pole([0,WALK,0],[0,3.344,0],.161,m.fresh,0x9b9591,9,.103,true)
  for(let h of [3.543,3.681])panel.pole([0,h,0],[0,h+.074,0],.068,m.sheet,0xe4d499,8)
  for(let s of [-1,1])for(let v of [-1,1])panel.box(s*.441,5.865+.164*v,.009,.286,.041,.061,m.cast,charcoal)
  panel.box(0,5.846,.058,2.013,.562,.053,m.sheet,0x87908c)
  panel.plane(0,5.846,.089,1.991,.533,sign,0xffffff,coords(0,(3-i)*.25,1,.25))
  panel.box(0,4.569,.104,.593,.937,.114,m.cast,0x3e5158)
  panel.plane(0,4.569,.165,.521,.877,m.timetable,0xffffff,coords())
  w.hit(panel.x,4.638,panel.z,.081,2.887,.081)
  w.hit(panel.x,5.847,panel.z,dx*2.018+dz*.144,.556,dz*2.018+dx*.144)
  w.perch(panel.point(-.861,6.131,.061),panel.point(.864,6.131,.061),'Указатель остановки')
 }
}
function kiosk(w,m,q,kit){
 const sites=[[-3.782,7.301,PI*.5],[91.689,25.382,PI*.5],[-44.362,15.821,0]]
 const markers=[]
 for(let [x,z,a] of sites){
  if(!freePavement(w,x,z,.362))continue
  const p=q.cloneAt(x,z,a)
  const [X,,Z]=p.point(-.771,0,0)
  markers.push([X,WALK,Z,a,1])
  w.hit(x,WALK+.916,z,a?.749:.968,1.831,a?.976:.749)
  w.perch(p.point(-.413,5.031),p.point(.413,5.031),'Автомат с газировкой')
  kit.shadow(x,WALK,z,1.763,1.455,a)
 }
 scenery(w,'Soda',markers,{distance:58,tag:'Газировка'})
 scenery(w,'Cup',[[-4.836,3.722,6.891,-.746],[-4.818,3.722,10.873,1.28]],{distance:21,tag:'Кофе на дорогу'})
 for(let z of [6.891,10.873])kit.shadow(-4.826,3.721,z,.198,.192)
}
function notices(p,m){
 const map=tile('neva/travel',(c,W,H)=>{
  c.fillStyle='#ecdfa7';c.fillRect(0,0,W,H)
  const fade=c.createLinearGradient(0,0,0,H)
  fade.addColorStop(0,'#17374e');fade.addColorStop(.43,'#467792');fade.addColorStop(.7,'#e1a27d');fade.addColorStop(.8,'#fdc691');fade.addColorStop(1,'#64364a')
  c.fillStyle=fade;c.fillRect(13,13,W-26,H-26)
  centred(c,'ПЕТЕРБУРГ',W/2,119,W*.818,84,'#ffebc9','Georgia','bold',true)
  centred(c,'С ВЫСОТЫ ПТИЧЬЕГО ПОЛЁТА',W/2,211,W*.774,31,'#f4d9ad','Arial','bold',true)
  c.fillStyle='#fff4c7';c.beginPath();c.arc(538,617,117,0,TAU);c.fill()
  c.fillStyle='#253847'
  for(let j=0;j<27;j++){
   let x=14+j*27,h=49+31*Math.cos(j*1.38)+j*.671
   c.fillRect(x,766-h,29,h)
  }
  c.fillRect(94,597,174,161);c.fillRect(131,532,101,122)
  c.beginPath();c.arc(182,547,54,PI,TAU);c.fill();c.fillRect(176,472,12,34)
  c.fillRect(357,566,54,143);c.fillRect(368,504,32,118)
  c.beginPath();c.moveTo(368,508);c.lineTo(384,354);c.lineTo(400,508);c.fill()
  c.fillRect(13,755,W-26,H-769)
  c.strokeStyle='#ffdba9';c.lineWidth=4
  for(let j=0;j<4;j++){
   c.beginPath();c.moveTo(99+j*154,386+(j%2)*42);c.quadraticCurveTo(124+j*154,381+(j%2)*42,139+j*154,404+(j%2)*42);c.quadraticCurveTo(148+j*154,386+(j%2)*42,181+j*154,387+(j%2)*42);c.stroke()
  }
  centred(c,'ЭКСКУРСИИ ПО КРЫШАМ',W/2,828,W*.821,43,'#fff0cf','Arial','bold',true)
  centred(c,'Каждый день с 11 до 21',W/2,913,W*.757,39,'#e3d8bc','Georgia','normal')
  scuff(c,W,H,71289,.178)
 },768,1024)
 const art=mat(0xffffff,.546,.031,{map,vertexColors:true,emissive:0xffedb9,emissiveIntensity:.114,emissiveMap:map})
 const rear=p.cloneAt(0,0,PI)
 rear.box(-1.301,4.517,.111,1.394,1.866,.078,m.sheet,charcoal)
 rear.plane(-1.301,4.517,.156,1.343,1.798,art,0xffffff,coords())
 rear.box(.31,4.518,.117,1.109,1.872,.064,m.cast,0x324647)
 const route=tile('neva/kiosk/map',(c,W,H)=>{
  c.fillStyle='#e2d8bf';c.fillRect(0,0,W,H)
  c.fillStyle='#193e4d';c.fillRect(0,0,W,108)
  centred(c,'СХЕМА ДВИЖЕНИЯ',256,55,459,39,'#f5d8ac','Arial','bold')
  for(let i=0;i<5;i++)for(let j=0;j<7;j++){
   c.fillStyle=(i+j)%3?'#c9baa3':'#cdb987'
   c.fillRect(26+94*i,169+97*j,71,76)
  }
  c.fillStyle='#5b969f';c.fillRect(0,228,W,62);c.fillRect(357,197,53,651)
  c.strokeStyle='#924432';c.lineWidth=12;c.beginPath();c.roundRect(111,374,235,318,43);c.stroke()
  const places=[[111,518],[203,374],[346,502],[203,692]]
  for(let [j,[x,y]] of places.entries()){
   c.lineWidth=7;c.beginPath();c.arc(x,y,14,0,TAU);c.fillStyle='#fff7e9';c.fill();c.stroke()
   const w=stops[j].length*16
   c.fillStyle='#f5edd8';c.fillRect(x-w*.5,y+23,w,34)
   centred(c,stops[j],x,y+41,w-13,23,'#1b3b49','Arial')
  }
  centred(c,'СЕВЕРНЫЙ МАРШРУТ',256,915,444,31,'#254753','Arial','bold',true)
  centred(c,'Почтамт — Рыбный рынок',256,966,449,33,'#254753','Georgia','normal')
  scuff(c,W,H,464,.147)
 },512,1024)
 const scheduleMat=mat(0xffffff,.611,.111,{map:route,vertexColors:true})
 rear.plane(.31,4.52,.161,.992,1.803,scheduleMat,0xffffff,coords())
}
export function busDetails(w,m,q,kit){
 const walkers=Array.from({length:5},(_,i)=>platformWalker(w,(i+2)%7))
 const poses=new Array(walkers.length)
 w.tick((t,dt,s,p,now)=>{
  busPeople(poses,busAt(now),now,p)
  for(let i=0;i<walkers.length;i++)walkers[i](t,poses[i],p)
 })
 const p=q.cloneAt(-4.248,8.62,-PI/2)
 letterboard(w,p,m)
 notices(p,m)
 smallSigns(w,q,m)
 kiosk(w,m,q,kit)
 for(let s of [-1,1]){
  const bench=p.cloneAt(s*1.462,.521)
  for(let j=0;j<4;j++)bench.box(0,3.723,(j-1.5)*.121,1.614,.007,.011,m.cast,0x352820)
  for(let t of [-1,1])for(let v of [-1,1]){
   bench.pole([t*.651,3.718,v*.163],[t*.651,3.731,v*.163],.018,m.sheet,pewter,8,.014,true)
  }
  bench.box(0,4.013,-.388,1.601,.109,.046,m.wood,0xe9c0a1)
  bench.box(0,4.145,-.388,1.601,.109,.046,m.wood,0xebc5a2)
  p.box(s*1.248,5.719,.822,1.991,.057,.127,m.cast,pewter)
  p.box(s*1.248,5.687,.822,1.971,.017,.108,m.trim,0xffe7c9)
  kit.shadow(-4.87,WALK,8.62+s*1.462,1.341,2.598)
 }
}
