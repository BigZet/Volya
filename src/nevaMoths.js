import * as T from 'three'
import {V,PI,TAU,rng,canvasTex} from './geo'
import {pigments,getDab} from './nevaPigment'

const {sin,cos,min,max}=Math
function wings(){
 return canvasTex(384,384,(c,w,h)=>{
  const path=new Path2D()
  path.moveTo(11,172)
  path.bezierCurveTo(84,127,269,-10,357,9)
  path.bezierCurveTo(393,62,343,170,267,217)
  path.bezierCurveTo(324,308,194,365,136,333)
  path.bezierCurveTo(61,395,29,297,11,205)
  path.closePath()
  c.clip(path)
  const g=c.createRadialGradient(12,187,6,12,187,385)
  g.addColorStop(0,'#26201f');g.addColorStop(.29,'#c5c6e8')
  g.addColorStop(.69,'white');g.addColorStop(.87,'#59515a');g.addColorStop(1,'#0e0511')
  c.fillStyle=g;c.fillRect(0,0,w,h)
  c.strokeStyle='#14111e';c.lineWidth=19;c.stroke(path)
  c.lineWidth=3.1;c.lineCap='round'
  for(let i=0;i<16;i++){
   const a=-.545+i*.136
   c.beginPath();c.moveTo(10,203)
   c.quadraticCurveTo(171*cos(a),207+145*sin(a),398*cos(a),138+391*sin(a));c.stroke()
  }
  for(const [x,y,r] of [[288,84,48],[169,263,48],[251,138,26]]){
   for(const [f,d,hue] of [[1,0,'#1b1524'],[.76,.11,'#fee6db'],[.59,.18,'#201726'],[.16,.36,'#fcfff2']]){
    c.fillStyle=hue;c.beginPath();c.ellipse(x+d*r,y,r*f,r*f*.868,-.46,0,TAU);c.fill()
   }
  }
  const r=rng(9812)
  c.globalAlpha=.254
  for(let n=0;n<5500;n++){
   c.fillStyle=n%2?'#161123':'#fff4d7'
   c.fillRect(r()*w,r()*h,2.38,1.63)
  }
 })
}
const N=11
function eased(a){
 a=min(1,max(0,a));return a*a*(3-2*a)
}
export function moths(parent){
 const geometry=new T.PlaneGeometry(1,1)
 geometry.translate(.455,0,0)
 const wing=new T.InstancedMesh(geometry,new T.MeshBasicMaterial({map:wings(),alphaTest:.49,side:T.DoubleSide}),N*2)
 const body=new T.InstancedMesh(new T.SphereGeometry(1,6,5),new T.MeshStandardMaterial({color:0x241c1c,roughness:.72}),N)
 parent.add(wing,body)
 wing.frustumCulled=body.frustumCulled=false
 wing.visible=body.visible=false
 const flyers=[],stone=new T.Color(0xffecc9)
 const xAxis=V(),yAxis=V(),back=V(),pivot=V(),matrix=new T.Matrix4(),side=V(),up=V()
 let begin=0
 function emerge(ink,start){
  begin=start
  flyers.length=0
  const r=rng(83*ink.length+117)
  const marks=ink.filter(k=>(k>>>26&7)!==7)
  const hue=new T.Color()
  for(let i=0;i<N;i++){
   const k=marks[Math.floor(r()*marks.length)]
   if(k===undefined)break
   const {u,v,c}=getDab(k)
   hue.set(pigments[c][1]).lerp(stone,.264).multiplyScalar(1.624)
   wing.setColorAt(i*2,hue);wing.setColorAt(i*2+1,hue)
   flyers.push({x:u*.004-2.048,z:v*.004-1.216,delay:i*.083,phase:r()*TAU,r:.063+r()*.046,
    length:8.82+r()*6.67,landing:[r()*4-2,(r()<.5?1:-1)*1.25],avoid:0})
  }
  if(wing.instanceColor)wing.instanceColor.needsUpdate=true
 }
 function hover(now,dt,p,d){
  wing.visible=body.visible=!!flyers.length&&d<21
  if(!wing.visible)return
  let index=0
  for(let i=0;i<flyers.length;i++){
   const q=flyers[i],age=(now-begin)*.001-q.delay
   if(age<0)continue
   const t=age,q0=t/q.length,step=Math.floor(q0)
   const ease=q0-step,phase=q.phase,tempo=1.38+q.r*4.52
   const launch=eased(ease*4.91),settle=eased((.729-ease)*4.65)
   const getUp=launch*settle
   const a=tempo*t+phase+sin(t*.72)*.511
   const baseX=step?q.landing[0]:q.x,baseZ=step?q.landing[1]:q.z
   const homeX=baseX+(q.landing[0]-baseX)*launch,homeZ=baseZ+(q.landing[1]-baseZ)*launch
   const distance=(p.x-homeX)**2+(p.z-homeZ)**2+p.y*p.y
   const scare=eased((.527-distance)*2.34)
   q.avoid+=(scare-q.avoid)*(1-Math.exp(-dt*(scare>q.avoid?13.5:2.91)))
   const flying=max(getUp,q.avoid)
   const x=homeX+(1.421*sin(a*.493)+.225*sin(2.04*a)-homeX*.292)*flying
   const z=homeZ+(.95*cos(a*.592+phase)+.272*sin(1.86*a)-homeZ*.561)*flying
   const y=.039+flying*(.932+.384*sin(a*.92)+.24*cos(a*1.83))+.053*flying*sin(t*13.4)
   const bearing=Math.atan2(-.744*cos(a*.493)-.448*cos(2.04*a),.591*sin(a*.592+phase)-.473*cos(1.86*a))
   q.yaw??=phase
   const delta=(flying>.38?bearing:phase)-q.yaw
   q.yaw+=Math.atan2(sin(delta),cos(delta))*(1-Math.exp(-dt*11.52))
   const yaw=q.yaw
   const pitch=.113+(.374*cos(a*.92)-.351*sin(1.83*a))*flying
   pivot.set(x,y,z)
   back.set(sin(yaw)*cos(pitch),-sin(pitch),cos(yaw)*cos(pitch))
   side.set(cos(yaw),0,-sin(yaw))
   up.crossVectors(back,side)
   const radius=q.r
   xAxis.copy(side).multiplyScalar(.007)
   yAxis.copy(up).multiplyScalar(.007)
   back.multiplyScalar(radius*.445)
   matrix.makeBasis(xAxis,yAxis,back).setPosition(pivot)
   body.setMatrixAt(index,matrix)
   back.normalize().multiplyScalar(-radius*1.238)
   const speed=57+1.67*i
   const flap=1.021+.211*sin(2.56*t+phase)+(sin(speed*t+.423*sin(t*7.31))*.978-.784)*flying
   for(let j=0;j<2;j++){
    const s=j?-1:1,angle=flap+.193*s*sin(a*1.918)*flying
    xAxis.copy(side).multiplyScalar(s*radius*cos(angle)).addScaledVector(up,radius*sin(angle))
    yAxis.crossVectors(xAxis,back).normalize()
    matrix.makeBasis(xAxis,back,yAxis).setPosition(pivot)
    wing.setMatrixAt(index*2+j,matrix)
   }
   index++
  }
  wing.count=index*2;body.count=index
  wing.instanceMatrix.needsUpdate=body.instanceMatrix.needsUpdate=true
 }
 function clear(){flyers.length=0;wing.visible=body.visible=false}
 return {emerge,hover,clear}
}
