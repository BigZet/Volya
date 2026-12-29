import * as T from 'three'
import {PI,TAU,V,C,group,mesh,grid,mat,flat,box,plane,pipe,cyl,rod,ring,oval,rng,tint,pack,glow,tex,canvasTex,textured,dispose} from './geo'
import {Z,SEA,nests,watchPost,reefHeight,ground,surface,shade,mix,clamp,lampPos,relative,nestPos,
 beamLight,beamPhases,blend,screenAt,gap,horizontal,toward,wrap,ease,smooth} from './rookeryRules'
import {mouth} from './cargo'
import {bladeMap} from './botany'
import {lostGear} from './rookeryNet'
const {cos,sin,abs}=Math

function radial(name,edge=false){
 return tex('moonwatch/radial'+name,()=>canvasTex(324,324,c=>{
  const g=c.createRadialGradient(162,162,0,162,162,160)
  for(const [t,h] of (edge?[[0,0],[.325,0],[.513,.051],[.726,.673],[.765,.298],[1,0]]:
   [[0,.99],[.06,.866],[.267,.714],[.53,.22],[.726,.08],[1,0]]))g.addColorStop(t,'rgba(255,255,255,'+h+')')
  c.fillStyle=g;c.fillRect(0,0,324,324)
 }))
}
function brush(parent,edge,tone){
 const m=flat(tone,{map:radial(edge?'roll':'pool',edge),transparent:true,opacity:.883,depthWrite:false,blending:T.AdditiveBlending})
 const g=plane(parent,0,0,0,1,1,m)
 g.renderOrder=3;g.rotation.x=-PI/2
 g.visible=false
 return {g,pose(q,width,alpha=.776){
  g.visible=!!q
  if(!q)return
  const y=surface(q[0],q[2])
  g.position.set(q[0],y+.012,q[2]);g.scale.set(width,width,1)
  const r=width*.22
  const gx=Math.atan2(surface(q[0],q[2]-r)-surface(q[0],q[2]+r),2*r)
  const gz=Math.atan2(surface(q[0]+r,q[2])-surface(q[0]-r,q[2]),2*r)
  g.rotation.set(gx,0,gz);g.rotateX(-PI/2)
  m.opacity=alpha
 }}
}
function shaft(parent,color,limit=.072){
 const m=flat(color,{side:T.DoubleSide,transparent:true,opacity:.271,depthWrite:false,blending:T.AdditiveBlending})
 const g=cyl(parent,0,0,0,limit,1,m,15,.013,true)
 const up=V(0,1,0)
 g.visible=false;g.renderOrder=3
 return {g,pose(q,b,alpha){
  g.visible=!!q&&!!b
  if(!g.visible)return
  const dir=V(...q).sub(V(...b))
  g.scale.y=dir.length()
  g.quaternion.setFromUnitVectors(up,dir.normalize())
  g.position.fromArray(blend(q,b,.5))
  m.opacity=alpha
 }}
}
function leaf(parent,i){
 const g=group(parent),rib=group(g)
 const skin=mat(0xffffff,.634,.061,{side:T.DoubleSide,map:bladeMap(3),vertexColors:true})
 const n=19,c=0x638445,next=rng(413+i)
 for(let j=0;j<n;j++){
  const hue=tint(0x567838,0xaab844,next())
  const w=(j/(n-1)-.5)*2
  const ang=w*1.387
  const span=.961-.254*abs(w)+.054*next()
  const geo=grid(4,8,(u,v)=>{
   const a=ang+(u-.5)*.181*(1-.094*v)
   const tip=1-.063*abs(u-.5)*v*v
   const x=sin(a)*v*span*tip,y=.142+cos(a)*v*span*tip
   const z=.042*v*(sin(PI*u)-.437)+.046*v*v+.044*cos(w*2.965)*v
   const f=.564+.462*v+.064*sin(PI*u)
   return {p:[x,y,z],c:hue.clone().multiplyScalar(f),uv:[.103+.793*u,v]}
  })
  mesh(rib,geo,skin)
 }
 for(let j=-1;j<2;j++)rod(rib,[j*.017,.089,.012],[j*.224,.57,.047],.009,0xacc354,8,.004)
 cyl(rib,0,.139,.021,.022,.429,0xb5bc62,10,.014)
 for(let j=0;j<4;j++)ring(rib,0,.167+.014*j,.019,.023,.0068,0xe4c58a,11).rotation.x=PI/2
 pack(rib)
 const shadow=brush(g,false,0x71b396)
 let scale=0
 return {g,pose(q,yaw,t,dt,full=1,planted=false){
  if(!q){g.visible=false;scale=0;return}
  g.visible=true;g.position.fromArray(q);g.rotation.y=yaw
  scale=ease(scale,full,dt,15)
  rib.scale.set(.136+.864*scale,.448+.552*scale,1)
  rib.rotation.x=.086+.054*sin(t*3.415+i)
  rib.rotation.z=.023*cos(t*2.83+i)
  shadow.g.visible=false
 }}
}
function lampRibbon(parent,nest,i){
 const a=lampPos(i),b=nestPos(nest),dir=toward(a,b)
 const source=brush(parent,false,0xf6a744),cart=brush(parent,true,0xffd079)
 const cloth=tex('moonwatch/ribbon',()=>canvasTex(128,512,(c,w,h)=>{
  const g=c.createLinearGradient(0,0,w,0)
  ;['#ffffff00','#ffffff38','#ffffffbe','#ffffff43','#ffffff00'].forEach((v,i)=>g.addColorStop(i/4,v))
  c.fillStyle=g;c.fillRect(0,0,w,h)
  c.fillStyle='#ffedb9bb'
  for(let i=0;i<5;i++){
   c.beginPath()
   for(const [x,y] of [[-.132,.49],[0,0],[.132,.49],[0,.37]])c.lineTo(w*(.5+x),h*(.193+i*.144)+y*45)
   c.closePath();c.fill()
  }
 }))
 const geo=grid(8,28,(u,v)=>{
  const p=relative(blend(a,b,v),dir,(u-.5)*(.85+.577*v),0,0)
  return ground(p[0],p[2],.013)
 },true)
 const m=flat(0xffb757,{map:cloth,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending})
 const path=mesh(parent,geo,m);path.renderOrder=2
 const air=shaft(parent,0xffbd65,.143)
 const screen=leaf(parent,i)
 const mark=blend(a,b,.494)
 return {pose(o,t,dt){
  const show=!o.done
  source.pose(a,1.598,show?.62:.273)
  cart.pose(show?mark:null,1.23,.631+.144*sin(t*3.31))
  m.opacity=.631+.059*sin(t*3.19+i)
  path.visible=show
  const goal=o.done?[o.stamp[0],o.stamp[1]+.418,o.stamp[2]]:b
  air.pose(a,goal,show?.078:.028)
  screen.pose(o.stamp,o.angle,t,dt,1,true)
 }}
}
function glint(parent,i){
 const g=group(parent),inside=brush(g,false,0x9fe5ff),outside=brush(g,true,0x92e1ff)
 const spark=glow(g,0,0,0,.619,0xcef8ff,.753)
 const rod=shaft(g,0x98d9fa,.048)
 const holder=group(g)
 const opal=mat(0xffefc9,.264,.316,{emissive:0xd9efff,emissiveIntensity:.162,vertexColors:true,side:T.DoubleSide})
 const tiny=grid(28,9,(u,v)=>{
  const a=(u-.5)*2.281,r=.113*v
  return {p:[r*sin(a),-.021*sin(v*PI)*cos(a)+.0023*cos(u*TAU*14),-.021-r*cos(a)],c:tint(0x5da89f,0xffdebe,v)}
 })
 mesh(holder,tiny,opal)
 const star=glow(holder,0,.008,-.064,.217,0xcbfafa,.641)
 const fan=leaf(g,i+5)
 let glowAt=null
 return {g,pose(game,u,d,t,dt){
  const owner=game.players.get(u?.id),actor=owner?.actor,me=u?.id===game.id
  const q=actor?.obj?.position?.toArray()
  const phase=d.phase
  const first=me&&!game.flight.subject
  const shadeMode=phase==='shade'
  g.visible=!!q&&!!u&&!u.offline&&u.light&&u.grip<0&&(shadeMode||beamPhases(phase))
  if(!g.visible){glowAt=null;return}
  const yaw=u.ray?.yaw??(me?game.flight.yaw:actor.obj.rotation.y)
  const beak=mouth(actor),head=actor.head
  const fit=shadeMode&&screenAt(d,q,yaw)
  const use=fit&&fit.height<1.126
  fan.pose(use?fit.foot:null,yaw,t,dt,first?.237:1)
  const point=shadeMode?null:d.spots.find(v=>v.id===u.id)
  const spot=shadeMode?null:me?beamLight(q,yaw,!!u.ray):point
  holder.visible=!!spot
  if(!spot){
   inside.g.visible=outside.g.visible=spark.visible=rod.g.visible=false
   return
  }
  holder.scale.setScalar(first?.58:1)
  if(first){
   const cam=game.cam
   holder.position.set(.004,-Math.tan(cam.fov*PI/360)*.192,-.224).applyQuaternion(cam.quaternion).add(cam.position)
   holder.quaternion.copy(cam.quaternion);holder.rotateX(.409)
  }else{
   holder.position.copy(beak);head.getWorldQuaternion(holder.quaternion)
   holder.rotateX(.16+.075*sin(t*4.141+i))
  }
  const p=spot.q
  glowAt=glowAt&&gap(glowAt,p)<.819?blend(glowAt,p,1-Math.exp(-dt*17)):p
  const joined=point?.team
  const size=joined?1.31:.887
  inside.g.material.color.setHex(joined?0xa9fed9:0xaaddee)
  inside.pose(glowAt,size,.616+.068*sin(t*8.227+i))
  outside.pose(glowAt,size*(1.145+.063*sin(t*3.716+i)),.72)
  spark.visible=true
  spark.position.fromArray(glowAt);spark.position.y+=.037
  rod.pose(first?null:beak.toArray(),glowAt,.082)
 }}
}

function rescue(parent){
 const attack=brush(parent,true,0xff8862)
 const distress=brush(parent,true,0xffc674)
 return {pose(c,v,t){
  attack.pose(c?.prey>=0&&c.alert>.01?c.q:null,.771,.759+.163*sin(t*13.72))
  distress.pose(v?.flip?v.q:null,.787,.718+.145*sin(t*8.16))
 }}
}

function waveBurst(parent){
 const puffs=Array.from({length:5},()=>brush(parent,true,0xd7e9c3))
 const queue=[]
 return {
  wave(q,at,r){queue.push({q,at,r});if(queue.length>5)queue.shift()},
  update(now){
   while(queue.length&&now>queue[0].at+818)queue.shift()
   puffs.forEach((v,i)=>{
    const p=queue[i]
    if(!p){v.g.visible=false;return}
    const k=clamp((now-p.at)/818)
    v.pose(p.q,.317+p.r*2.1*(1-(1-k)**2),.813*(1-k))
   })
  }
 }
}
export class WatchGear{
 constructor(parent,d){
  this.root=group(parent)
  this.lights=d.screens.map(o=>lampRibbon(this.root,d.nest,o.i))
  this.mirrors=[]
  this.rescue=Array.from({length:5},()=>rescue(this.root))
  this.burst=waveBurst(this.root)
  this.fence=lostGear(this.root,d)
 }
 event(m){
  if(m.name==='gust')this.burst.wave(m.q,m.at,m.radius)
 }
 update(game,d,t,dt,now){
  this.lights.forEach((r,i)=>r.pose(d.screens[i],t,dt))
  this.rescue.forEach((r,i)=>r.pose(d.crabs[i],d.babies[i],t))
  d.crew.forEach((u,i)=>{
   const v=this.mirrors[i]??=glint(this.root,i)
   v.pose(game,u,d,t,dt)
  })
  for(let i=d.crew.length;i<this.mirrors.length;i++)this.mirrors[i].g.visible=false
  this.burst.update(now)
  this.fence.pose(game,d,t,dt,now)
 }
}
