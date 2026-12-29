import * as T from 'three'
import {PI,TAU,mesh,group,mat,flat,canvasTex,rng,tex} from './geo'
import {Panorama} from './nevaMesh'
import {buoy,gateCount,sealWater} from './nevaTaxiRules'

const {min,max,sin,cos}=Math
const clip=t=>min(1,max(0,t))
const tones=[0x25d88f,0xffa724,0x307bfa]
const dark=0x193240,light=0xfff8d7
function fabric(){
 const notices=tex('course-badges',()=>canvasTex(768,256,(c,w,h)=>{
  c.lineWidth=19;c.lineJoin=c.lineCap='round'
  for(let i=0;i<3;i++){
   c.save();c.translate(i*256,0)
   c.fillStyle=['#138560','#f0801a','#1252c8'][i];c.fillRect(0,0,256,256)
   c.strokeStyle='#fff9d6'
   c.strokeRect(4,4,248,248)
   c.beginPath()
   if(i===1)c.arc(128,128,67,0,TAU)
   else if(i===0){
    c.moveTo(81,198);c.lineTo(81,57);c.quadraticCurveTo(101,39,133,56);c.quadraticCurveTo(167,72,194,53)
    c.lineTo(194,124);c.quadraticCurveTo(168,141,136,127);c.quadraticCurveTo(110,110,81,127)
   }else{
    c.moveTo(128,44);c.lineTo(128,142);c.moveTo(81,99);c.lineTo(128,146);c.lineTo(176,99)
    c.moveTo(44,191);for(let n=0;n<170;n++)c.lineTo(44+n,191-12*sin(n*PI/42.5))
   }
   c.stroke();c.restore()
  }
 }))
 return mat(0xffffff,.526,.104,{map:notices,emissive:0xfff5e1,emissiveMap:notices,emissiveIntensity:.406,side:T.DoubleSide})
}
function marker(i,wash,patch){
 const root=new T.Group(),q=new Panorama()
 const lane=i===1?.976:1.074,c=tones[i]
 const beam=i===0?1.546:i===1?1.671:1.279
 for(const s of [-1,1]){
  const x=s*lane
  // Conical, self-righting marker floats. The marks stay legible if one
  // pole is hidden behind the rider or a towboat.
  q.pole([x,-.152,0],[x,.147,0],.13,wash,dark,12,.162,true)
  q.pole([x,.066,0],[x,.281,0],.176,wash,c,12,.073,true)
  q.pole([x,.177,0],[x,.213,0],.136,wash,light,12,.117)
  q.pole([x,.224,0],[x,beam,0],.026,wash,dark,8,.021,true)
  for(let j=0;j<20;j++){
   const h=.285+j*(beam-.281)/20
   q.pole([x,h,0],[x,h+(beam-.281)/20,0],.028,wash,j%2?c:light,8,.028)
  }
  const u=i/3,v=(i+1)/3
  const side=s<0?[u,0,v,0,v,1,u,1]:[v,0,u,0,u,1,v,1]
  q.plane(x+s*.254,beam-.221,0,.466,.466,patch,0xffffff,side)
  q.pole([x,beam-.463,0],[x,beam+.093,0],.021,wash,c,9,.022,true)
  q.pole([x,beam+.069,0],[x,beam+.137,0],.038,wash,light,9,.011,true)
 }
 if(i===1){
  const next=j=>[lane*cos(j*TAU/48),1.368+1.317*sin(j*TAU/48),0]
  for(let j=0;j<48;j++)q.pole(next(j-.043),next(j+1.043),.047,wash,j%6<1?light:c,8)
 }
 if(i===2){
  const next=j=>[-lane+2*lane*j/16,.708-.054*sin(j/16*PI),0]
  for(let j=0;j<16;j++)q.pole(next(j-.021),next(j+1.021),.024,wash,j%2?light:c,7)
  for(const x of [-.676,0,.676]){
   for(let k of [-1,1]){
    q.pole([x,.817,0],[x+k*.122,.952,0],.023,wash,0x94ecff,6)
    q.pole([x,.961,0],[x+k*.122,1.096,0],.023,wash,0x94ecff,6)
   }
  }
 }
 q.flush(root,{cast:false})
 return root
}
export function taxiCourse(w){
 const wash=mat(0xffffff,.524,.029,{vertexColors:true,emissive:0x50736a,emissiveIntensity:.236})
 const patch=fabric()
 const pools=[0,1,2].map(i=>{
  const first=marker(i,wash,patch)
  const list=Array.from({length:6},(_,n)=>n?first.clone():first)
  for(const gate of list){gate.visible=false;w.live.add(gate)}
  return list
 })
 return (riders,seed,p,t)=>{
  const used=[0,0,0]
  for(let i=0;i<2;i++){
   const race=riders[i]?.ride
   if(!race||race.done)continue
   for(let j=max(0,race.next-1);j<min(gateCount,race.next+5);j++){
    const g=buoy(i,j,seed),delta=g.d-race.d
    if(delta< -4.17||delta>73||Math.hypot(p.x-g.x,p.z-g.z,p.y)>68)continue
    const list=pools[g.kind],gate=list[used[g.kind]]
    if(!gate)continue
    used[g.kind]++
    gate.visible=true
    const up=clip((68-Math.hypot(p.x-g.x,p.z-g.z,p.y))/8.37)
    const emerge=clip((73-delta)/12.6)*clip((delta+4.17)/3)*up
    const phase=t*3.13+j*.701+i*14.19
    gate.position.set(g.x,sealWater+.026*sin(phase)-(1-emerge)*(g.kind===1?2.77:1.74),g.z)
    gate.rotation.set(.013*sin(.778*phase),g.direction*PI/2,.016*cos(phase))
   }
  }
  for(let i=0;i<3;i++)for(let j=used[i];j<pools[i].length;j++)pools[i][j].visible=false
 }
}

function texture(){
 return tex('seal-spray',()=>canvasTex(256,256,(c,w,h)=>{
  const random=rng(5932)
  c.clearRect(0,0,w,h)
  for(let i=0;i<4603;i++){
   const x=random()*256,y=random()*256,r=.092+3.46*random()**3
   c.fillStyle='rgba(232,253,255,'+(.223+.777*random())+')'
   c.beginPath();c.arc(x,y,r,0,TAU);c.fill()
  }
 }))
}
function washGrid(parent){
 const rows=48,cols=6,span=cols*2
 const geo=new T.BufferGeometry(),indices=[]
 const n=rows*span
 const pos=new T.BufferAttribute(new Float32Array(3*n),3)
 const rgba=new T.BufferAttribute(new Float32Array(4*n),4)
 const coords=new T.BufferAttribute(new Float32Array(2*n),2)
 for(let row=1;row<rows;row++)for(let j=1;j<span;j++){
  if(j===cols)continue
  const b=row*span+j
  indices.push(b-span-1,b-span,b,b,b-1,b-span-1)
 }
 geo.setAttribute('position',pos);geo.setAttribute('color',rgba);geo.setAttribute('uv',coords)
 geo.setIndex(indices)
 const foam=texture()
 foam.wrapS=foam.wrapT=T.RepeatWrapping
 const material=flat(0xffffff,{vertexColors:true,map:foam,transparent:true,side:T.DoubleSide,depthWrite:false})
 material.forceSinglePass=true
 const trail=mesh(parent,geo,material)
 trail.frustumCulled=trail.castShadow=trail.receiveShadow=false
 const history=[]
 let prev=-1
 // A rib of the wake is fixed to the water surface when the shoulders pass.
 // Its centre and launch direction survive the turn at the eastern sluice.
 return (t,q,night)=>{
  if(t-prev>.188||t<prev)history.length=0
  const h=q.ride?.h||0,amount=(1-clip(h*3.5))*clip(q.speed*.326)
  const rib={x:q.x,z:q.z,yaw:q.yaw,t,amount}
  if(t-prev>.036||!history.length){
   history.unshift(rib)
   if(history.length>=rows)history.pop()
   prev=t
  }
  const count=history.length+1
  const a=1-.61*night
  for(let k=0;k<count;k++){
   const q=k===0?rib:history[k-1],age=t-q.t,dim=clip(1-age/1.94)
   const sn=sin(q.yaw),cs=cos(q.yaw)
   const t0=q.t%100
   for(let j=0;j<span;j++){
    const u=j%cols/(cols-1),s=j<cols?-1:1,idx=k*span+j
    const r=(.286+age*.971+(u-.5)*(.17+age*.698)+.026*sin(12*age+t*7.26+s))*s
    const h=sin(u*PI)*dim*q.amount
    pos.setXYZ(idx,q.x+r*cs,sealWater+.011+h*.073,q.z-r*sn)
    rgba.setXYZW(idx,a*.892,a,a,h*.762)
    coords.setXY(idx,u*.463,t0*2.761)
   }
  }
  for(const attr of [pos,rgba,coords])attr.needsUpdate=true
  geo.setDrawRange(0,(count-1)*(span-2)*6)
  trail.visible=q.speed>.03
 }
}
function spray(parent){
 const geo=new T.BufferGeometry(),count=132
 const pos=new T.BufferAttribute(new Float32Array(3*count),3)
 const col=new T.BufferAttribute(new Float32Array(4*count),4)
 geo.setAttribute('position',pos);geo.setAttribute('color',col)
 const material=new T.PointsMaterial({color:0xffffff,vertexColors:true,size:.0187,sizeAttenuation:true,
  transparent:true,depthWrite:false,opacity:.91})
 const item=new T.Points(geo,material)
 item.frustumCulled=false;parent.add(item)
 const random=rng(412039),drops=Array.from({length:count},()=>({t:-1e4}))
 let last=-1,qty=0,cursor=0
 return (t,q,night)=>{
  const impact=q.ride?.splash||0,wet=q.ride?.wet||0
  const fraction=clip((t-last)/.083)*.083
  last=t
  const contact=1-clip((q.ride?.h||0)*2.87)
  qty+=fraction*((34+q.speed*18)*contact+impact*331+wet*64)
  while(qty>=1){
   qty--
   const d=drops[cursor++%count],s=random()<.5?-1:1,sn=sin(q.yaw),cs=cos(q.yaw)
   const side=s*(.154+random()*.182),along=-.519+random()*.633
   d.x=q.x+side*cs+along*sn;d.z=q.z-side*sn+along*cs
   d.y=sealWater+.053
   const spread=s*(.341+random()*(.52+.919*impact))
   const speed=random()*q.speed*.277
   d.vx=spread*cs-speed*sn;d.vz=-spread*sn-speed*cs
   d.vy=(.476+random()*.83)*(.253+.159*q.speed+impact*2.157)
   d.t=t-random()*.026
  }
  let n=0
  for(const d of drops){
   const age=t-d.t,y=d.y+d.vy*age-4.9*age*age
   if(y<sealWater||age<0||age>.83)continue
   const a=1-.72*night
   pos.setXYZ(n,d.x+d.vx*age,y,d.z+d.vz*age)
   col.setXYZW(n,a*.924,a,a,clip((y-sealWater)*10)*(.71-age*.31))
   n++
  }
  geo.setDrawRange(0,n)
  pos.needsUpdate=col.needsUpdate=true
 }
}
export function sealSpray(w){
 const parent=group(w.live)
 const wake=washGrid(parent)
 const droplets=spray(parent)
 return (t,q,d)=>{
  parent.visible=d<31
  if(!parent.visible)return
  wake(t,q,w.night||0)
  droplets(t,q,w.night||0)
 }
}
