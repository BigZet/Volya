import {skateFinish,barriers,playground} from './nevaAthletics'
import {skatingSchool} from './nevaSkateStage'
import * as T from 'three'
import {ao,block,box,C,cyl,flat,glow,grid,group,label,mat,mesh,mix,oval,pack,PI,pipe,plane,ring,rng,rod,TAU,tint,textured,V} from './geo'
import {circ,cloth,disk,grain,metal,profile,tile} from './details'
import {Panorama,coords} from './nevaMesh'
import {WALK,ROAD,skate,rampLift} from './nevaPlan'
import {rail} from './nevaGround'
import {centred,enamel,mounted,scuff} from './nevaSigns'
import {brunoNotice} from './bruno'
import {busDetails} from './nevaTransit'
import {stops,schedule} from './routeMath'

const steel=0x3f4947,oxblood=0xb24231,blue=0x226272,bone=0xf1e1b9,yellow=0xeeac3e
function hard(q,w,x,y,z,a,b,d,m,c){
 q.box(x,y,z,a,b,d,m,c)
 const [x1,,z1]=q.point(x-a/2,0,z-d/2),[x2,,z2]=q.point(x+a/2,0,z+d/2)
 w.hit((x1+x2)*.5,y,(z1+z2)*.5,Math.abs(x2-x1),b,Math.abs(z2-z1))
}
function arrowMap(){
 return tile('neva/skatetile',(c,W,H)=>{
  c.clearRect(0,0,W,H)
  c.fillStyle='#f1e4ba'
  for(let i=0;i<3;i++){
   let u=16+i*143
   c.beginPath();c.moveTo(u,29);c.lineTo(u+86,29);c.lineTo(u+194,145);c.lineTo(u+89,260);c.lineTo(u,260)
   c.lineTo(u+108,145);c.fill()
  }
  centred(c,'НЕВА',W/2,364,402,124,'#ffb13a','Arial','900',true)
  centred(c,'СКЕЙТ-ПАРК',W/2,463,421,59,'#f4dfc1','Arial','bold',true)
  const next=rng(31413)
  c.globalCompositeOperation='destination-out'
  for(let i=0;i<736;i++){
   c.fillStyle='rgba(0,0,0,'+next()*.62+')'
   c.fillRect(next()*W,next()*H,next()*23,next()*4)
  }
 },512)
}
function rampSurface(w,m,q,side,z){
 const x=-31+10.2*side
 const y=WALK,depth=5.2
 const rise=rampLift
 for(let i=0;i<29;i++){
  let u=i/29,v=u+1/29
  const a=x+side*4*u,b=x+side*4*v,lo=y+.014+rise(u),hi=y+.014+rise(v)
  const p0=q.point(a,lo,z+side*depth*.5),p1=q.point(b,hi,z+side*depth*.5)
  const p2=q.point(b,hi,z-side*depth*.5),p3=q.point(a,lo,z-side*depth*.5)
  q.quad(m.ramp,0xe8e2dc,p0,p1,p2,p3,coords(u,0,v-u,1),[.963,.954,.938,.934])
  for(let s of [-1,1]){
   let f=q.cloneAt(0,z+s*depth*.5,s>0?0:PI)
   let l=Math.min(a,b),r=Math.max(a,b)
   const low=side<0?hi:lo,high=side<0?lo:hi
   const p=f.point(l*s,y,0),q0=f.point(r*s,y,0),r0=f.point(r*s,high,0),s0=f.point(l*s,low,0)
   if(s>0)f.quad(m.sheet,blue,p,q0,r0,s0)
   else f.quad(m.sheet,blue,q0,p,s0,r0)
   q.pole([a,lo,z+s*(depth*.5-.11)],[b,hi,z+s*(depth*.5-.11)],.043,m.cast,oxblood,5)
  }
 }
 const edge=x+side*4
 const f=q.cloneAt(edge,z,side*PI/2)
 f.box(0,y+.822,.056,depth,1.644,.112,m.sheet,blue)
 f.pole([-depth*.5,y+1.659,0],[depth*.5,y+1.659,0],.059,m.cast,0xadb4b6,8)
 for(let i=-2;i<=2;i++){
  f.box(i,y+.847,.126,.088,1.679,.114,m.cast,steel)
  f.box(i,y+.066,.133,.256,.112,.236,m.cast,steel)
 }
 f.plane(0,y+.931,.215,1.264,1.332,m.arrow,0xffffff,coords())
 w.perch(f.point(-2.423,y+1.713,.017),f.point(2.423,y+1.713,.017),'Край рампы')
}
function skatePark(w,m,q){
 const p=q.cloneAt(-31,29.5)
 m.arrow=mat(0xffffff,.694,.123,{map:arrowMap(),vertexColors:true,alphaTest:.399,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-3})
 m.arrow.userData.shadow=false
 const matting=m.wear
 p.floor(0,WALK+.006,0,28.4,25.2,matting,0xc3c2b7)
 const periphery=0x657f74
 for(let s of [-1,1]){
  for(let z of [19.5,39.5]){
   rampSurface(w,m,q,s,z)
  }
  p.floor(0,WALK+.014,s*12.41,20.474,.215,m.paint,oxblood)
  p.floor(0,WALK+.015,s*12.171,20.387,.09,m.paint,bone)
  if(s>0)for(let k=0;k<14;k++){
   const x=k*1.331-8.682
   p.floor(x,WALK+.013,s*8.541,.684,.081,m.paint,0xf3edce)
  }
  const side=p.cloneAt(s*13.674,0,s*PI/2)
  hard(side,w,0,WALK+.233,0,10.798,.466,.667,m.fresh,0xc1b8ab)
  side.box(0,WALK+.478,0,10.917,.034,.719,m.sheet,0x395758)
  for(let i=-1;i<=1;i++){
   let u=3.364*i
   side.box(u,WALK+.941,.292,2.211,.901,.092,m.trim,0x39534d)
   side.plane(u,WALK+.963,.352,.811,.789,m.arrow,0xffffff,coords())
   side.box(u,WALK+.926,.239,2.249,.949,.039,m.sheet,0x43535c)
  }
  let grind=p.cloneAt(s*11.808,0,PI/2)
  for(let a of [-1,1]){
   grind.pole([a*2.105,WALK,0],[a*2.105,WALK+.381,0],.043,m.cast,steel,8)
   grind.box(a*2.105,WALK+.036,0,.231,.031,.194,m.sheet,steel)
  }
  hard(grind,w,0,WALK+.36,0,4.746,.079,.091,m.cast,0x7c8c8c)
  w.perch(grind.point(-2.243,WALK+.401),grind.point(2.243,WALK+.401),'Перила скейт-парка')
  p.floor(s*12.04,WALK+.014,0,3.606,12.834,m.granules,periphery)
  for(let k=-2;k<=2;k++)p.floor(10.682*s,WALK+.017,k*2.178,.132,1.418,m.paint,0xb6b8aa)
 }
 for(let s of [-1,1]){
  const boundary=p.cloneAt(0,s*12.763,s>0?0:PI)
  for(let k=-4;k<=4;k++){
   if(k===0)continue
   let x=2.193*k
   boundary.pole([x,WALK,0],[x,WALK+.759,0],.052,m.cast,steel,7)
   boundary.box(x,WALK+.19,0,.133,.381,.143,m.sheet,steel)
  }
  for(let sign of [-1,1]){
   boundary.pole([2.193*sign,WALK+.725,0],[4*2.193*sign,WALK+.725,0],.043,m.cast,steel,6)
   w.perch(boundary.point(2.19*sign,WALK+.764),boundary.point(8.773*sign,WALK+.764),'Ограда парка')
  }
 }
}
function swings(w,m,q,kit){
 const center=15.95,z=3.25
 const p=q.cloneAt(center,z)
 const rubber=m.granules
 p.floor(1.647,WALK+.006,-.751,15.187,13.381,rubber,0xbe7a58)
 p.floor(0,WALK+.014,0,5.27,6.37,rubber,0x347577)
 for(let side of [-1,1]){
  for(let end of [-1,1]){
   const x=side*2
   const f=[x+side*.169,WALK,end*1.27],tip=[x,5.86,0]
   p.pole(f,tip,.079,m.cast,0x275966,11,.061,true)
   p.pole(f,[x+side*.136,WALK+.384,end*1.089],.098,m.cast,oxblood,11,.095)
   p.box(f[0],WALK+.054,f[2],.219,.107,.297,m.cast,0x3b4d4b)
   for(let j=0;j<4;j++){
    const t=(j+.5)*.25
    w.hit(center+side*(2.169-.169*t),WALK+2.66*t,z+end*1.27*(1-t),.159,.666,.384)
   }
  }
  p.pole([side*2.061,4.797,-.516],[side*2.061,4.797,.516],.047,m.cast,0x2d5c66,9)
  p.pole([side*1.936,5.86,0],[side*2.103,5.86,0],.123,m.cast,oxblood,12,.124,true)
  p.pole([side*2.112,5.86,0],[side*2.13,5.86,0],.082,m.cast,bone,12,.083,true)
 }
 p.pole([-2,5.86,0],[2,5.86,0],.068,m.cast,yellow,14,.068,true)
 w.hit(center,5.86,z,4.227,.136,.136)
 w.perch([13.95,5.929,z],[17.95,5.929,z],'Перекладина качелей')
 const sandbox=p.cloneAt(5.61,-3.77)
 const sand=m.sand=textured('coast_sand_01',0xffffff,.923,.392);sand.vertexColors=true;sand.userData.metres=1.401
 hard(sandbox,w,0,WALK+.081,0,4.177,.164,3.79,sand,0xffe6b7)
 for(let side of [-1,1]){
  hard(sandbox,w,side*2.089,WALK+.139,0,.184,.278,3.961,m.sheet,0xcd813e)
  hard(sandbox,w,0,WALK+.139,side*1.891,4.216,.278,.181,m.sheet,0x328384)
  for(let n of [-1,1]){
   sandbox.box(side*1.873,WALK+.319,n*1.783,.703,.086,.453,m.trim,0xf2b839)
  }
 }
 playground(w,m,q,kit)
}
function transitMap(){
 return tile('neva/busTable',(c,W,H)=>{
  c.fillStyle='#e1e7df';c.fillRect(0,0,W,H)
  c.fillStyle='#183746';c.fillRect(0,0,W,108)
  centred(c,'ГОРОДСКОЙ ТРАНСПОРТ',W*.5,55,W*.882,38,'#fff9de','Arial','bold',true)
  const list=stops.concat(stops[0])
  c.lineWidth=8;c.strokeStyle='#287485'
  c.beginPath();c.moveTo(61,208);c.lineTo(61,760);c.stroke()
  for(let i=0;i<list.length;i++){
   let y=208+552*i/(list.length-1)
   c.fillStyle=i?'#f7f9ea':'#de764b';c.beginPath();c.arc(61,y,15,0,TAU);c.fill();c.stroke()
   c.font=(i?'':'bold ')+'31px Arial';c.fillStyle='#183749';c.textAlign='left';c.textBaseline='middle'
   c.fillText(list[i],103,y,348)
  }
  centred(c,'РЕЙС № 17',W*.5,878,W*.768,47,'#1b3a47','Arial','bold',true)
  centred(c,'ИНТЕРВАЛ  '+Math.round(schedule)+' СЕКУНД',W*.5,954,W*.849,34,'#1b3a47','Arial')
  scuff(c,W,H,227)
 },512,1024)
}
function shelter(w,m,q){
 // Driver looks in the −Z direction. Local +Z of the timetable faces the bus.
 const p=q.cloneAt(-4.248,8.62,-PI/2)
 const shade=0x294443
 const g=w.chunk(-4.248,3.2,8.62)
 g.rotation.y=-PI/2
 const pane=mat(0x98b6be,.246,.22,{transparent:true,opacity:.283,depthWrite:false,side:T.DoubleSide})
 hard(p,w,0,4.481,-.027,4.927,2.532,.11,m.cast,shade)
 p.box(0,4.407,.029,4.631,2.082,.03,m.trim,0x4a6867)
 hard(p,w,0,5.843,.718,5.224,.196,1.928,m.sheet,0x354342)
 p.box(0,5.922,.766,5.254,.056,1.978,m.sheet,0x8c968c)
 for(let s of [-1,1]){
  p.box(2.499*s,4.469,.036,.13,2.57,.129,m.cast,shade)
  p.box(2.499*s,4.469,1.337,.118,2.57,.118,m.cast,shade)
  p.box(2.499*s,3.338,.688,.119,.093,1.314,m.cast,shade)
  p.box(2.499*s,4.355,.688,.119,.039,1.321,m.sheet,0xadb3a6)
  let window=plane(g,2.497*s,1.392,.693,1.279,2.247,pane)
  window.rotation.y=PI/2
  w.hit(-4.941,4.524,8.62+s*2.499,1.291,2.641,.096)
 }
 for(let i=-2;i<=2;i++)p.box(i,5.724,.861,.036,.052,1.438,m.cast,shade)
 mounted(p,m,'ПОЧТАМТ','',.213,5.663,1.754,3.967,.446,'navy',.291)
 mounted(p,m,'17','',-2.129,5.663,1.833,.421,.436,'orange',.261)
 hard(p,w,-1.462,3.656,.521,1.604,.128,.515,m.wood,0xdcc6a9)
 hard(p,w,1.462,3.656,.521,1.604,.128,.515,m.wood,0xdcc6a9)
 for(let s of [-1,1])for(let i=0;i<2;i++){
  p.box(s*(1.061+.836*i),3.422,.551,.079,.433,.343,m.cast,shade)
 }
 let board=m.timetable=mat(0xffffff,.42,.059,{map:transitMap(),vertexColors:true})
 p.plane(-1.397,4.889,.083,.737,1.212,board,0xffffff,coords())
 mounted(p,m,'РАЗВОД МОСТОВ','БЕЛЫЕ НОЧИ   •   С РЕКИ',1.457,4.723,.095,1.657,.759,'cream')
 brunoNotice(w.g,m,-4.31,4.49,8.62,1,-PI/2)
 w.perch([-5.973,5.936,6.249],[-5.973,5.936,11.014],'Козырёк остановки')
 const sign=p.cloneAt(-3.027,1.663)
 sign.pole([0,WALK,0],[0,6.091,0],.052,m.cast,steel,9,.042,true)
 sign.box(0,5.783,0,.557,.716,.071,m.sheet,blue)
 mounted(sign,m,'А','17',0,5.824,.086,.438,.55,'navy')
}
export function publicSquare(w,m,kit){
 const q=new Panorama()
 skateFinish(m)
 skatePark(w,m,q)
 barriers(w,m,q)
 w.skateStage=skatingSchool(w,m)
 swings(w,m,q,kit)
 shelter(w,m,q)
 busDetails(w,m,q,kit)
 q.flush(w.scene,{name:'Почтамтская площадь'})
}
