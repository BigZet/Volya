import * as T from 'three'
import {PI,TAU,mat,rng,C} from './geo'
import {tile} from './details'
import {Panorama,coords} from './nevaMesh'
import {centred,scuff,mounted} from './nevaSigns'
import {freePavement} from './nevaRoadwork'
import {scenery} from './worldProps'
import {WALK} from './nevaPlan'

const iron=0x464c4f
function blinkers(w,m){
 const sites=[]
 for(let [x,z,r] of [
  [-14.672,50.446,1],[-6.242,60.131,0],[28.311,59.678,-1],[36.483,50.911,1],
  [-6.476,-29.245,0],[-14.412,-40.271,2],[27.872,-40.461,-1],[36.498,-32.147,1],
  [28.194,-60.227,0],[36.425,-66.249,2],[-14.484,90.769,1],[-6.389,97.953,0],
  [93.559,50.941,1],[101.66,59.315,0],[93.462,-40.446,2],[101.837,-32.232,0],
  [-89.461,59.393,-1],[-81.777,50.916,1]
 ]){
  if(!freePavement(w,x,z,.148))continue
  const yaw=r*PI*.5,dx=Math.cos(yaw),dz=Math.sin(yaw)
  sites.push([x,WALK,z,yaw])
  w.hit(x,WALK+1.747,z,.139,3.494,.143)
  w.hit(x+dz*.304,WALK+2.71,z+dx*.304,.539,1.286,.543)
  w.perch([x-.167*dx,WALK+3.472,z+.167*dz],[x+.167*dx,WALK+3.472,z-.167*dz],'Светофор')
 }
 const signals=[]
 scenery(w,'Signals',sites,{distance:89,tag:'Дежурные светофоры',prepare:(batch,o)=>{
  if(o.name==='traffic-light')return
  const glow=batch.material=batch.material.clone()
  glow.userData.shared=false;glow.emissiveIntensity=0
  glow.color.setHex(0x534b45)
  if(o.name==='lamp_amber'){
   glow.emissive.setHex(0xffb028);signals.push(glow)
  }
 }})
 w.tick((t,dt,s,pos,now)=>{
  const n=(now+91)%984
  const illum=n<472?3.43:.012
  for(let material of signals)material.emissiveIntensity=illum
 })
}
function notice(){
 const map=tile('neva/works/placard',(c,W,H)=>{
  c.fillStyle='#efe6d6';c.fillRect(0,0,W,H)
  c.fillStyle='#1e4951';c.fillRect(0,0,W,126)
  centred(c,'СЛУЖБА  РЕСТАВРАЦИИ',W/2,67,W*.887,58,'#fff6de','Georgia','bold',true)
  centred(c,'РЕМОНТ ФАСАДА',W*.36,189,W*.581,53,'#633b33','Arial','bold',true)
  centred(c,'Начало работ     12 июня',W*.33,259,W*.553,42,'#23464b','Arial','normal')
  centred(c,'Срок сдачи    23 октября',W*.33,321,W*.553,42,'#23464b','Arial','normal')
  c.fillStyle='#cfaa6e';c.fillRect(37,378,947,5)
  centred(c,'Уважаемые жители!',W/2,452,W*.731,49,'#594635','Georgia')
  centred(c,'Будьте осторожны под лесами.',W/2,515,W*.832,47,'#594635','Georgia','normal')
  c.strokeStyle='#15383d';c.lineWidth=5
  c.strokeRect(12,12,W-24,H-24)
  c.beginPath();c.moveTo(771,326);c.lineTo(867,176);c.lineTo(955,326);c.closePath()
  c.fillStyle='#ffd159';c.fill();c.stroke()
  centred(c,'!',861,276,65,117,'#183642','Arial')
  scuff(c,W,H,719,.133)
 },1024,611)
 return mat(0xffffff,.623,.024,{map,vertexColors:true})
}
function buildingsInRepair(w,m,q){
 const sign=notice()
 const kit={}
 const add=(name,x,y,z,a=0,s=1,c=0xffffff)=>(kit[name]??=[]).push([x,y,z,a,s,c])
 function build(x,z,a,bays,rows,scale,hue){
  const p=q.cloneAt(x,z,a)
  const half=(bays-1)/2
  function solid(x0,y,z0,dx,dy,dz){
   const [X,,Z]=p.point(x0,y,z0)
   w.hit(X,y,Z,a?dz:dx,dy,a?dx:dz)
  }
  function thing(name,l,y,h,ry=0,sz=1,c=0xffffff){
   const [u,,v]=p.point(l*scale,y,h*scale)
   add(name,u,y,v,ry+a,sz*scale,c)
  }
  const h=rows*2*scale
  const n=rows-1
  for(let i=0;i<bays;i++){
   const u=(i-half)*2.516
   thing('Scaff',u,WALK,0)
   for(let side of [-1,1]){
    solid((u-1.217)*scale,WALK+h*.5,side*1.014*scale,.062,h,.066)
    if(i===bays-1)solid((u+1.217)*scale,WALK+h*.5,side*1.014*scale,.062,h,.066)
   }
   for(let j=1;j<=n;j++){
    let y=WALK+j*2*scale
    const climbed=i===0,crate=i===bays-1&&j===2
    thing(climbed?'ScaffStep':crate?'ScaffDock':'ScaffDeck',u,y,0)
    if(!crate&&j!==n&&(i!==1||j!==3))thing('ScaffNet',u,y,0,0,1,hue)
    solid(u*scale,y+.029*scale,0,2.516*scale,.121*scale,1.923*scale)
    w.perch(p.point((u-.997)*scale,y+.091*scale,.583*scale),p.point((u+.989)*scale,y+.091*scale,.583*scale),'Строительные леса')
    if(j===n){
     for(let side of [-1,1]){
      const v=1.054*side*scale
      w.perch(p.point((u-1.149)*scale,y+2.082*scale,v),p.point((u+1.149)*scale,y+2.082*scale,v),'Верх лесов')
     }
    }
   }
   if(i>0&&i!==bays-1){
    const Y=WALK+2.091*scale
    thing('Pallet',u,Y,-.281,.24,1)
    thing('Sacks',u+.163,Y+.143*scale,-.344,.11,1.131)
    thing('Sacks',u-.289,Y+.143*scale,-.172,-.391,.958)
    solid(u*scale,Y+.382*scale,-.257*scale,.948*scale,.782*scale,.538*scale)
   }
  }
  const post=half*2.516*scale
  p.box(post,WALK+1.264,1.097*scale,1.798,1.128,.052,m.cast,iron)
  p.plane(post,WALK+1.264,1.097*scale+.029,1.756,1.085,sign,0xffffff,coords())
  solid(post,WALK+1.264,1.097*scale,1.798,1.128,.061)
  const stripeW=2.516*bays*scale
  p.pole([-stripeW*.5,WALK+2.038*scale,1.142*scale],[stripeW*.5,WALK+2.038*scale,1.142*scale],.069,m.cast,0xfead22,6)
  for(let i=0;i<Math.floor(stripeW/.362);i++){
   const u=-stripeW*.5+.362*i
   p.pole([u,WALK+2.038*scale,1.142*scale],[u+.162,WALK+2.038*scale,1.142*scale],.071,m.cast,0x2e2624,6)
  }
  if(a===0){
   for(let i=0;i<=bays;i++){
    const u=(i-bays*.5)*2.618
    thing('Cone',u,WALK,1.618,0,1)
    solid(u*scale,WALK+.363*scale,1.618*scale,.218,.727*scale,.216)
   }
   for(let j=0;j<4;j++){
    const x=-post+.261+(j%2)*1.372,z=3.239+Math.floor(j/2)*.872
    thing('Pallet',x,WALK,z,j*.024)
    for(let k=0;k<2;k++)thing('Crates',x-.331+k*.641,WALK+.149*scale,z,.018,.984,0xcdaf8f)
    solid(x*scale,WALK+.376*scale,z*scale,1.221*scale,.748*scale,.817*scale)
   }
   thing('FireTap',post+1.743,WALK,1.862,.492,1.031)
   solid((post+1.743)*scale,WALK+.421,1.862*scale,.312,.834,.311)
  }
 }
 build(27.551,-49.698,PI*.5,4,8,.884,0x7ce3b5)
 build(110.183,81.697,0,4,6,1,0xf8a97d)
 for(let [name,sites] of Object.entries(kit)){
  scenery(w,name,sites,{tag:'Реставрация фасада',distance:name.startsWith('Scaff')?103:43,cast:name!=='ScaffNet'})
 }
}
function cycleStands(w,m,q){
 const racks=[],bikes=[]
 for(let [x,z,a,n] of [[-27.876,7.531,0,2],[13.212,-10.312,.0,1],[40.218,21.118,PI/2,2],[64.683,83.637,PI/2,2],[-23.741,81.913,0,2],[7.842,80.126,PI/2,1]]){
  if(!freePavement(w,x,z,1.027))continue
  const p=q.cloneAt(x,z,a)
  racks.push([x,WALK,z,a,1,0x959091])
  w.hit(x,WALK+.409,z,a?.234:1.94,.819,a?1.94:.234)
  for(let j=0;j<n;j++){
   const u=j*1.136-.554,v=j?.643:-.643
   const [X,,Z]=p.point(u,0,v)
   bikes.push([X,WALK+.007,Z,a+(j?PI*.5:-PI*.5)+.043,1,j?0xc7a79d:0x686387])
   w.hit(X,WALK+.517,Z,a?1.727:.316,1.032,a?.316:1.727)
  }
 }
 scenery(w,'BicycleRack',racks,{distance:47,tag:'Велостоянки'})
 scenery(w,'BasketBike',bikes,{distance:47,tag:'Велостоянки'})
}
export function infrastructure(w,m){
 const q=new Panorama()
 blinkers(w,m)
 buildingsInRepair(w,m,q)
 cycleStands(w,m,q)
 q.flush(w.scene,{name:'Велостоянки и ремонт'})
}
