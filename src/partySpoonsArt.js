import * as T from 'three'
import {V,PI,TAU,group,mat,flat,tex,canvasTex,cyl,pipe,box,oval,rod,ring,plane,lathe,grid,mesh,pack,dispose,ao,glow} from './geo'
import {mouth} from './cargo'
import {Bird} from './birds'
import {spoonProfiles,spoonLetters,spoonStation,spoonFlight,spoonSigns} from './partySpoons.js'

const {sin,cos}=Math
const paint=[0x76ceb3,0xf6a989,0xa9d2fa,0xd4b2ec]
const brass=()=>mat(0xe0b05a,.282,.648)
const porcelain=()=>mat(0xfff6dd,.224,.036)
const level=(o,h=true)=>{o.rotation.x=h?PI*.5:-PI*.5;return o}
const noShadow=g=>{g.traverse(o=>{if(o.isMesh)o.castShadow=false});return g}
function metal(g,i){
 const o=group(g),silver=mat(0xe1e3df,.241,.668,{side:T.DoubleSide}),gold=brass(),enamel=mat(paint[i],.225,.059)
 // Two shallow curvatures form the spoon bowl. In the local frame it
 // stands on its handle and turns sideways when held in a beak.
 const bowl=grid(28,9,(u,v)=>{
  const t=u*TAU,w=.039*v*(1+.136*v*cos(t))
  return [sin(t)*w,.096+.056*cos(t)*v,v*v*.016-.0049]
 })
 mesh(o,bowl,silver)
 const rim=Array.from({length:28},(_,i)=>{
  let t=i*TAU/28
  return [sin(t)*.039*(1+.136*cos(t)),.096+.056*cos(t),.0108]
 })
 pipe(o,rim,.0017,gold,48,6,true)
 pipe(o,[[0,.047,.01],[0,.027,.014],[0,.002,.006],[0,-.045,0],[0,-.079,-.002]],.0062,silver,13,9)
 oval(o,0,-.058,-.001,.014,.032,.0047,silver)
 oval(o,0,-.065,.003,.0098,.017,.0026,gold)
 oval(o,0,-.065,.0048,.007,.013,.0023,enamel)
 for(let k=0;k<3;k++)cyl(o,0,.026-k*.004,.0138-k*.0011,.0076,.00175,gold,14)
 return noShadow(pack(o))
}
function card(i){
 const map=tex('spoon-tag-'+i,()=>canvasTex(256,256,(p,w,h)=>{
  p.fillStyle='#ffedbb';p.fillRect(0,0,w,h)
  p.strokeStyle='#76411f';p.lineWidth=5;p.strokeRect(12,12,232,232)
  p.fillStyle='#52341e';p.textAlign='center';p.font='800 150px Georgia, serif';p.fillText(spoonLetters[i],128,164)
  p.font='bold 30px Arial, sans-serif';p.fillText('ДЕЛО 17',128,216)
 }))
 return mat(0xfffdfa,.651,0,{map})
}
function station(g,layout,post,i,subject){
 const sp=spoonStation(layout.zone,post.index),root=group(g,...sp.point),w=layout.height/.224
 root.rotation.y=sp.yaw+PI
 root.scale.setScalar(w)
 const gold=brass(),ink=mat(0x254341,.424,.054),velvet=mat(0x773332,.774),glass=mat(paint[i],.31,.1)
 const desk=group(root)
 cyl(desk,0,.015,0,.14,.026,ink,32,.137)
 cyl(desk,0,.031,0,.143,.01,gold,36,.143)
 cyl(desk,0,.045,0,.138,.025,velvet,32,.132)
 cyl(desk,0,.058,0,.122,.005,gold,32)
 cyl(desk,0,.060,0,.113,.009,velvet,32)
 cyl(desk,0,.081,0,.04,.034,gold,24,.024)
 cyl(desk,0,.108,0,.022,.042,ink,24)
 cyl(desk,0,.131,0,.023,.012,gold,24,.031)
 cyl(desk,0,.146,0,.027,.023,glass,24,.025)
 cyl(desk,0,.157,0,.026,.004,gold,24)
 for(let side of [-1,1]){
  const placard=group(desk,0,.076,side*.11)
  placard.rotation.y=side<0?PI:0;placard.rotateX(-.204)
  box(placard,0,0,0,.1,.096,.008,gold,.004)
  plane(placard,0,0,.0048,.092,.09,card(i))
  for(let sign of [-1,1])oval(placard,sign*.041,.039,.0054,.0026,.0026,.0019,gold,10)
 }
 const pointer=group(root,0,.28,-.04)
 ring(pointer,0,0,0,.144,.006,gold,48)
 for(let k=0;k<10;k++){
  const t=TAU*k/10
  oval(pointer,.144*sin(t),.144*cos(t),0,.009,.009,.009,glass,10)
 }
 let witness=null
 if(subject){
  // A velvet ledge keeps the onlooker balanced on a proper support,
  // even when a station was drawn on the edge of a narrow shelf.
  const ledge=group(desk,.242,.029,0)
  box(ledge,-.058,-.009,0,.168,.026,.073,gold,.009)
  cyl(ledge,0,-.004,0,.121,.026,ink,28)
  cyl(ledge,0,.011,0,.119,.009,gold,28)
  cyl(ledge,0,.022,0,.113,.016,velvet,28,.106)
  const actor=new Bird(root,subject.bird,0)
  actor.obj.position.set(.242,.061,0);actor.obj.scale.multiplyScalar(1/w)
  actor.obj.rotation.y=2.557
  noShadow(actor.obj)
  ao(root,.242,.0615,0,.159,.131,.4)
  witness={actor,elapsed:0}
 }
 ao(root,0,.002,0,.382,.313,.392)
 pack(desk);pack(pointer)
 const light=glow(root,0,.279,.023,.442,paint[i],.29)
 return {root,desk,witness,pointer,light,offset:V(),w}
}
function china(g,layout){
 const groupCup=group(g,...layout.center),k=layout.arc/.279
 groupCup.scale.setScalar(k)
 const base=group(groupCup,0,-.023,0),gold=brass(),white=porcelain(),teal=mat(0x115855,.254,.049)
 // Green gilt china above a small hanging scale. The broad upper lip
 // covers the target diameter, so the distance to the rim is legible.
 lathe(base,0,-.295,0,[[.001,0],[.165,0],[.214,.013],[.319,.042],[.323,.05],[.32,.055],[.301,.048],[.179,.029],[.098,.023],[.001,.023]],white,52)
 level(ring(base,0,-.242,0,.319,.005,gold,56))
 level(ring(base,0,-.252,0,.291,.006,teal,56))
 cyl(base,0,-.259,0,.138,.027,gold,42)
 lathe(base,0,0,0,[[.001,-.25],[.122,-.25],[.124,-.233],[.171,-.202],[.226,-.151],[.264,-.073],[.273,-.018],[.276,0],[.259,0],[.249,-.075],[.215,-.146],[.136,-.204],[.102,-.207],[.001,-.207]],white,56)
 for(const [h,r,w,color] of [[.001,.273,.009,gold],[-.015,.272,.005,teal],[-.036,.27,.005,gold],[-.176,.205,.008,teal],[-.191,.191,.005,gold],[-.229,.133,.008,teal]])level(ring(base,0,h,0,r,w,color,56))
 for(let i=0;i<24;i++){
  const t=TAU*i/24
  let stripe=group(base,.243*sin(t),-.105,.243*cos(t));stripe.rotation.y=t;stripe.rotateX(.434)
  oval(stripe,0,0,0,.013,.048,.004,i%2?teal:gold,13)
  oval(stripe,0,.049,0,.008,.008,.007,i%2?gold:teal,10)
 }
 const handle=[[.262,-.059,0],[.34,-.037,0],[.399,-.061,0],[.397,-.121,0],[.309,-.17,0],[.198,-.178,0]]
 pipe(base,handle,.023,white,25)
 pipe(base,handle.map(([x,y])=>[x,y,.021]),.0057,gold,25)
 cyl(base,0,-.081,0,.241,.013,mat(0x7d4920,.172,.158),48)
 for(let i=0;i<3;i++){
  const sugar=group(base,Math.sin(i-.5)*.167,-.073,Math.cos(i-.5)*.153)
  sugar.rotation.y=i+.6;sugar.rotation.z=.182
  box(sugar,0,0,0,.042,.034,.041,white,.004)
 }
 noShadow(pack(base))
 const halo=group(groupCup,0,.046,0)
 level(ring(halo,0,0,0,.279,.004,flat(0xffd969),64))
 for(let i=0;i<20;i++){
  const t=i*TAU/20
  box(halo,.299*sin(t),0,.299*cos(t),.009,.008,i%5?.016:.033,gold).rotation.y=t
 }
 pack(halo)
 const light=glow(groupCup,0,.068,0,.94,0xffcb70,.28)
 return {group:groupCup,base,halo,light,k}
}
function checkpoint(g,gate,map){
 let o=group(g,...gate.q),main=group(o),hoop=group(o)
 const green=flat(0x66ffd5),blue=mat(0x194643,.417,.193),gold=brass()
 o.scale.setScalar(map.ring)
 o.rotation.y=gate.yaw
 ring(main,0,0,0,.998,.029,blue,60)
 for(let j of [-1,1])ring(main,0,0,j*.029,.99,.009,green,56)
 for(let i=0;i<12;i++){
  const t=i*PI/6
  const p=group(main,sin(t),cos(t),0)
  p.rotation.z=-t
  box(p,0,0,0,.083,.086,.084,gold,.012)
  for(let j of [-1,1])box(p,0,-.004,.042*j,.048,.08,.008,green)
 }
 for(let i=0;i<4;i++)ring(hoop,0,0,0,.937,.013,green,10,.463).rotation.z=i*PI/2
 noShadow(pack(main));pack(hoop)
 const scanner=box(o,0,0,0,2,.009,.006,flat(0x73ffe0,{transparent:true,opacity:.627,depthWrite:false}))
 return {root:o,hoop,scanner}
}

export class CaseProps{
 constructor(m){
  this.m=m;this.layout=spoonProfiles[m.a.zone]
  this.cup=china(m.group,this.layout)
  this.gates=new Map();this.spots=[]
  this.frustum=new T.Frustum();this.project=new T.Matrix4();this.sphere=new T.Sphere()
  this.spoons=spoonLetters.map((_,i)=>metal(m.group,i))
 }
 clear(){
  for(let sp of this.spots){
   sp.witness?.actor.dispose()
   dispose(sp.root)
  }
  this.spots.length=0
  for(let r of this.gates.values())dispose(r.root)
  this.gates.clear()
 }
 sync(){
  const {a}=this.m,d=a.data
  if(a.round!==this.round){
   this.clear();this.round=a.round
   this.spots=d.posts.map((post,i)=>station(this.m.group,this.layout,post,i,d.bots?d.suspects[i]:null))
  }
  for(const [id,r] of this.gates)if(!d.gates.some(g=>g.id+g.at===id)){
   this.gates.delete(id);dispose(r.root)
  }
  for(const g of d.gates)if(!this.gates.has(g.id+g.at))this.gates.set(g.id+g.at,checkpoint(this.m.group,g,this.layout))
 }
 held(o,id,t){
  const g=this.m.g,p=g.players.get(id),actor=p?.actor
  if(!actor){o.visible=false;return}
  if(id===g.id&&!actor.obj.visible){
   const h=Math.tan(g.cam.fov*PI/360)
   o.position.set(-.017,-h*.198+sin(t*3)*.002,-.28).applyQuaternion(g.cam.quaternion).add(g.cam.position)
   o.quaternion.copy(g.cam.quaternion)
   o.rotateZ(-1.6+.036*sin(t*4.18));o.rotateX(.165)
   o.scale.setScalar(.598)
  }else{
   mouth(actor,o.position);actor.head.getWorldQuaternion(o.quaternion)
   o.rotateZ(-1.528+.127*sin(t*4.194));o.rotateX(.69+.195*sin(t*3.1))
   o.scale.setScalar(p.bird===2?.759:.906)
  }
 }
 update(now,dt,aim){
  const {m,cup,layout,frustum,sphere}=this,g=m.g,{a}=m,d=a.data,t=g.t
  frustum.setFromProjectionMatrix(this.project.multiplyMatrices(g.cam.projectionMatrix,g.cam.matrixWorldInverse))
  cup.group.position.y=layout.center[1]+.015*layout.scale*sin(t*1.93)
  cup.halo.rotation.y=t*.393
  let pulse=0
  for(const [i,p]of d.posts.entries()){
   const sp=this.spots[i],q=this.spoons[i],near=g.cam.position.distanceTo(sp.root.position)/layout.scale
   sp.pointer.visible=sp.light.visible=p.shown<0&&!p.carrier
   sp.light.material.opacity=(p.reading?.691:.317)+.173*sin(t*3.03)
   sp.pointer.rotation.y=t*(p.reading?3.62:.717)+i*.873
   sp.pointer.scale.setScalar(1+.058*sin(t*3.13))
   if(sp.witness){
    const who=sp.witness,actor=who.actor
    sphere.center.fromArray(p.q);sphere.radius=.582*layout.scale
    actor.obj.visible=near<15&&frustum.intersectsSphere(sphere)
    who.elapsed+=dt
    if(actor.obj.visible&&who.elapsed>(near<4?0:.068)){
     actor.update(t+i*.76,Math.min(.086,who.elapsed),false,false,false,0,0,0)
     who.elapsed=0
    }
   }
   q.visible=true
   if(p.shot){
    const k=Math.max(0,Math.min((now-p.shot.at)/p.shot.span,1))
    q.position.fromArray(spoonFlight(p.shot.from,p.shot.to,layout.scale,k,!p.shot.hit))
    q.rotation.set(k*PI*2,.412-t,-1.47+k*PI)
    q.scale.setScalar(.901+.481*Math.sin(k*PI))
   }else if(p.carrier)this.held(q,p.carrier,t)
   else if(p.shown>=0){
    const phase=Math.min(1,Math.max(0,(now-p.arrived)/704))
    const bob=(1-phase)*Math.sin(phase*PI*3.7)
    pulse=Math.max(1-phase,pulse)
    const v=i*PI/2-.224
    q.position.set(.131*sin(v),-.012+bob*.04,.131*cos(v)).multiplyScalar(cup.k).add(cup.group.position)
    q.rotation.set(0,v,0);q.rotateX(.25+.532*bob)
    q.scale.setScalar(cup.k)
    if(phase<.44)cup.light.material.color.setHex(spoonSigns[p.shown].color)
   }else{
    q.position.fromArray(p.q);q.scale.setScalar(sp.w)
    q.rotation.set(0,sp.root.rotation.y+.77*sin(t*.718+i),0)
    if(p.reading)q.rotateZ(.09*sin(t*9.3))
   }
  }
  cup.halo.scale.setScalar(1+.267*pulse)
  if(!pulse)cup.light.material.color.setHex(aim?.ok&&aim.near?0x75ffd4:0xffcb70)
  cup.light.material.opacity=.263+Math.max(pulse*.428,aim?.ok&&aim.near?.249:.05)
  for(const gate of d.gates){
   const art=this.gates.get(gate.id+gate.at)
   if(!art)continue
   const age=(now-gate.at)*.001
   art.root.scale.setScalar(layout.ring*Math.max(.019,Math.min(1,age*3.743,(gate.until-now)/265)))
   art.hoop.rotation.z=age*1.315
   const y=.931*sin(age*3.65)
   art.scanner.position.y=y;art.scanner.scale.x=1.88*Math.sqrt(1-y*y)
  }
 }
 destroy(){this.clear()}
}
