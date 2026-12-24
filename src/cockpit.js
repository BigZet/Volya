import * as T from 'three'
import {V,PI,mesh,group,grid,mat,tex,canvasTex,mix,rng,tint} from './geo'
import {outerPlumage} from './wings'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {clamp} from './shared'
const {sin,cos,abs,pow}=Math
const shell=[
 [0xf1ddab,0x453532,1.12],[0x343232,0x100f11,1],[0xf1b581,0xf9dbb4,.924],
 [0x424041,0x111016,1.036],[0x514e48,0x1e1c1d,1.077],[0x3f4247,0x13151a,1.12]]
const arch=[
 [.142,1.22,.236,.239],[.165,1.019,.22,.236],[.18,.946,.198,.176],[.198,.902,.18,.147],[.215,.872,.141,.143],[.234,.862,.107,.131],
 [.25,.874,.084,.144],[.266,.919,.05,.144],[.275,1.009,.033,.12],[.278,1.173,.009,.084]]
function shape(v){
 const a=v*(arch.length-1),i=Math.min(arch.length-2,Math.floor(a)),f=a-i
 return arch[i].map((q,j)=>{
  let m=(arch[i-1]||arch[i])[j],p=arch[i+1][j],n=(arch[i+2]||arch[i+1])[j]
  return .5*((2*q)+(p-m)*f+(2*m-5*q+4*p-n)*f*f+(3*q-m-3*p+n)*f*f*f)
 })
}
function horn(g,b){
 const map=tex('keratin',()=>canvasTex(256,512,(c,w,h)=>{
  let rnd=rng(1774)
  c.fillStyle='#eeeeec';c.fillRect(0,0,w,h)
  for(let i=0;i<2680;i++){
   let x=rnd()*w,y=rnd()*h,k=(.3+rnd())*21
   c.beginPath();c.moveTo(x,y);c.lineTo(x+(w*.5-x)*.104,y+k)
   c.lineWidth=.27+.75*rnd()
   c.strokeStyle=rnd()>.48?'rgba(39,25,21,.086)':'rgba(255,255,255,.302)'
   c.stroke()
  }
  for(let i=0;i<260;i++){
   let x=rnd()*w,y=rnd()*h,k=(.3+rnd())*7
   c.beginPath();c.moveTo(x,y);c.lineTo(x+k,y+k*.299)
   c.strokeStyle='rgba(255,255,255,.282)';c.stroke()
  }
 }))
 const [bone,tip,breadth]=shell[b]
 const vtx=grid(88,88,(u,v)=>{
   let [dep,bot,wide,convex]=shape(v)
   let angle=PI*(u-.5)*.971
   let x=sin(angle),a=abs(x)
   let nostril=Math.hypot((a-.554+(v-.283)*.56)/.137,(v-.285)/.047)
   let hollow=(1-T.MathUtils.smoothstep(nostril,.39,1))*.021-.008*Math.exp(-((nostril-1)**2)*9)
   let bridge=.012*(1-a**2)+.0039*Math.exp(-.5*(x/.176)**2)
   let h=bot+(1-cos(angle))*convex+hollow-bridge
   let c=tint(bone,tip,T.MathUtils.smoothstep(v,b===0?.396:.206,b===0?.747:.84))
   c.multiplyScalar((.82+.13*v+.082*(1-a))*(.062+.938*T.MathUtils.smoothstep(nostril,.54,.969)))
   return {p:[x*wide*dep*breadth,-dep*h,-dep],c}
 })
 return mesh(g,vtx,mat(0xffffff,.586,.025,{vertexColors:true,map,bumpMap:map,bumpScale:.00015,side:T.DoubleSide}))
}
// The outer row of primaries is just visible at the lower periphery
// during a power stroke. Build curved surfaces in eye space for each hand.
function featherTips(g,b,k){
 let root=group(g),layers=[]
 for(let j=0;j<11;j++){
  let a=j/10,r=.073+j*.009
  layers.push(grid(9,24,(u,v)=>{
   const d=2*u-1
   const l=.212-.141*a**1.34
   let w=.028*Math.sqrt(Math.max(.0001,1-v**4.5))*(.78+.29*a)
   let x=k*(.084+.201*a+v*(.031+.119*a)+d*w+.017*Math.sin(v*PI))
   let y=.042*v+.023*sin(v*PI)-.03*a-.0041*d*d-.006*j/10
   let z=.046-l*v+.022*d+.002*j
   const uvx=.284+.338*a+v*(.232+.117*a)+d*.029
   const uvy=.674-.435*v+.068*a
   return {p:[x,y,z],uv:[uvx,uvy],c:new T.Color(.91,.89,.83).multiplyScalar(.71+.29*v-.21*d*d)}
  },k<0))
 }
 const m=outerPlumage(b)
 mesh(root,mergeGeometries(layers,false),m)
 return root
}
export function cameraBird(camera,b,skin){
 if(b===0&&skin===1)b=5
 const root=group(camera)
 const bill=horn(root,b)
 const feathers=[featherTips(root,b,-1),featherTips(root,b,1)]
 root.traverse(o=>{
  if(!o.isMesh)return
  o.castShadow=o.receiveShadow=false
  o.material.depthTest=o.material.depthWrite=true
  const hook=o.material.onBeforeCompile,key=o.material.customProgramCacheKey()
  o.material.onBeforeCompile=function(s){
   hook.call(this,s)
   s.vertexShader=s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n gl_Position.z=.013*gl_Position.z-.977*gl_Position.w;')
  }
  o.material.customProgramCacheKey=()=>key+'-from-eye'
  o.renderOrder=o===bill?123:118
  o.frustumCulled=false
 })
 root.userData.bill=bill
 root.userData.animate=(f,clock,t,sway)=>{
  const beat=f.drive.phase
  const hit=t<.35?Math.sin(clamp(t/.35,0,1)*PI)**2:0
  const th=Math.tan(camera.fov*PI/360)
  const breathing=sway?.00126*sin(clock*3.451)+.00166*sin(beat)*(1-f.glide)*f.fly:0
  root.scale.set(th,th,1)
  const rock=sway?f.lean:0
  bill.position.set(-rock*.012,.006*hit+breathing,-hit*.021)
  bill.rotation.set(.097*hit-.043*f.pitch-.052*f.land,0,-rock*.16)
  const open=f.fly&&sway?1:0,excite=(1-f.glide)*.93
  const amplitude=sin(beat-.816)
  for(let i=0;i<2;i++){
   let o=feathers[i],k=i?1:-1
   o.visible=!!open
   if(!o.visible)continue
   let x0=camera.aspect*.232-.103+.048*f.glide
   const angle=k*(.018+.285*amplitude*excite+rock*k*.17+.094*f.land)
   o.rotation.set(-.053+.27*amplitude*excite,-k*.122,angle,'YZX')
   o.position.set(k*(x0+.022*amplitude*excite),(-.354+.043*f.land)+.091*excite*amplitude-.026*f.glide+.069*rock*k,-.136)
  }
 }
 return root
}
