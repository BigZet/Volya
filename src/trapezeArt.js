import * as T from 'three'
import {group,mat,rod,ring,box,oval,pipe,pack,plane,canvasTex,tex} from './geo'
import {driftwood,agedMetal} from './birdRoom'
import {pivot,rope,pad} from './trapezeRules.js'
const {cos,sin,PI}=Math
function enamel(){
 const map=tex('trapeze/lever',()=>canvasTex(384,384,c=>{
  c.translate(192,192)
  function round(radius,fill){
   c.fillStyle=fill;c.beginPath();c.arc(0,0,radius,0,PI*2);c.fill()
  }
  round(190,'#733223');round(178,'#f3c079');round(170,'#8f261c')
  const grad=c.createLinearGradient(-90,-135,120,165)
  grad.addColorStop(0,'#db532e');grad.addColorStop(.71,'#a82620');grad.addColorStop(1,'#752723')
  round(162,grad)
  c.fillStyle='#ffecb3';c.lineWidth=7;c.strokeStyle='#ffecb3'
  for(let i=0;i<36;i++){
   c.beginPath();c.moveTo(0,124);c.lineTo(0,i%3?134:143);c.stroke()
   c.rotate(PI/18)
  }
  c.save()
  c.rotate(-.16)
  c.lineCap=c.lineJoin='round'
  c.lineWidth=14
  c.beginPath();c.moveTo(-56,-39);c.bezierCurveTo(-3,-93,76,-65,68,-3);c.bezierCurveTo(58,-16,27,5,10,57);c.quadraticCurveTo(-9,33,-7,7);c.lineTo(-53,38);c.stroke()
  round(10,'#ffecb3')
  c.beginPath();c.moveTo(-45,64);c.lineTo(-64,86);c.moveTo(-55,52);c.lineTo(-84,55);c.stroke()
  c.restore()
 }))
 return mat(0xffffff,.34,.21,{map,transparent:true,alphaTest:.38,depthWrite:true})
}
export function flyingKey(w){
 const frame=group(w.live),frameBack=group(frame),arm=group(frame,...pivot)
 const dark=agedMetal(0x44332b,.61,.52),brass=agedMetal(0xeab773,.35,.72)
 const red=mat(0xb33724,.46,.19),jade=mat(0x106453,.46,.22)
 const cord=mat(0xc39659,.9)
 const [x,y,z]=pivot,[px,py,pz]=pad
 const disk=(g,x,y,z,r,d,m)=>rod(g,[x,y,z-d*.5],[x,y,z+d*.5],r,m,24)
 rod(frameBack,[x-.189,y,z],[x+.189,y,z],.007,dark)
 for(const i of [-1,1]){
  const a=.142*i
  box(frameBack,x+a,2.601,z,.043,.064,.037,brass,.006)
  rod(frameBack,[x+a-.027,y,z],[x+a+.027,y,z],.019,dark,14)
  rod(arm,[a,-rope-.023,0],[a,0,0],.0048,cord,8)
  for(const [h,m] of [[.031,brass],[.085,jade],[.116,brass],[.697,brass],[.73,red],[.762,jade],[.795,brass]]){
   oval(arm,a,-h,0,.014,.017,.014,m,12)
  }
  for(const k of [-1,1])rod(arm,[a,-rope-.015,0],[a+.018*k,-rope-.015,0],.019,brass)
  ring(arm,a,-rope-.015,0,.02,.004,dark,18).rotation.y=PI/2
 }
 driftwood(arm,.034,.264,[0,-rope-.016,0],34,false)
 // Closed spring, trip rod and ratchet carrying the three brass stops.
 pipe(frameBack,[[.5,1.486,2.425],[.554,1.51,2.419],[.592,1.625,2.41],[.592,1.851,2.41],[.642,1.89,2.41]],.0078,brass,20,7)
 for(let j=0;j<11;j++)ring(frameBack,.592,1.575+.009*j,2.41,.016,.0034,dark,13).rotation.x=.5*PI
 box(frameBack,px,py-.028,pz-.067,.237,.328,.034,dark,.026,3)
 box(frameBack,px,py-.028,pz-.047,.221,.313,.011,jade,.013,3)
 for(const sx of [-1,1])for(const sy of [-1,1]){
  disk(frameBack,px+sx*.092,py-.028+sy*.14,pz-.038,.0076,.006,brass)
  box(frameBack,px+sx*.092,py-.028+sy*.14,pz-.034,.009,.002,.001,dark).rotation.z=sy*.52
 }
 for(let i=0;i<20;i++){
  const t=i*.1*PI
  box(frameBack,px+.089*cos(t),py+.089*sin(t),pz-.028,.024,.016,.024,brass,.002).rotation.z=t
 }
 disk(frameBack,px,py,pz-.022,.09,.028,brass)
 const button=group(frame,px,py,pz)
 disk(button,0,0,0,.078,.024,red)
 plane(button,0,0,.0122,.155,.155,enamel())
 ring(button,0,0,.011,.078,.004,brass,42)
 const lights=[]
 for(let i=0;i<3;i++){
  const off=(i-1)*.059
  disk(frameBack,px+off,py-.138,pz-.036,.023,.013,brass)
  const lamp=mat(0xffc249,.37,.45,{emissive:0xff870c,emissiveIntensity:0})
  lights.push(lamp);oval(frame,px+off,py-.138,pz-.025,.017,.017,.012,lamp,14)
 }
 pack(frameBack);pack(arm);pack(button)
 const glow=button.children.find(o=>o.material===red)?.material
 return (pose,steps,kick,open,dt)=>{
  arm.rotation.x=pose.x
  button.position.z=pz-.017*kick
  if(glow)glow.emissive.setHex(pose.bite&&!open?0xfc5b16:0x240907)
  for(let i=0;i<3;i++){
   const lit=open||steps>i
   const m=lights[i];m.emissive.setHex(lit?0x64ffb2:0xfb720c)
   m.emissiveIntensity=T.MathUtils.damp(m.emissiveIntensity,lit?2.16:pose.bite?.56:.083,17,dt)
   m.color.setHex(lit?0x28975e:0xbe5c22)
  }
 }
}
