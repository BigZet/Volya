import * as T from 'three'
import {V,PI,mesh,group,grid,mat,tex,canvasTex,rng,tint} from './geo'
import {nutAtEye} from './nutPlay'
import {outerPlumage,airfoil} from './wings'
import {clamp} from './shared'
import {detailLevel} from './birdLod'
const {sin,cos,abs,max,min}=Math
const {damp,smoothstep}=T.MathUtils
// The camera lies over the cere. We see the curved culmen taper away
// between the upper cutting edges, not the nostrils at its near base.
// Rows describe depth, projected crest height, half-width and arch.
const shell=[
 [0xe8cda3,0x211c1a,1.08,.005,0xbca28a],
 [0x424148,0x17171a,.936,.034,0x867976],
 [0xe8965c,0xf7deaf,.891,.042,0xe29b77],
 [0x3c3938,0x171518,1,.021,0x665b57],
 [0x514b49,0x222127,1.043,.013,0x726661],
 [0x43464a,0x15181b,1.112,.0,0x635f5f]]
const arch=[
 [.097,1.712,.309,.203],[.126,1.363,.294,.214],[.143,1.175,.242,.208],
 [.162,1.042,.206,.219],[.179,.961,.182,.185],[.201,.906,.153,.177],
 [.224,.863,.121,.156],[.246,.843,.082,.135],[.262,.891,.039,.127],
 [.278,.966,.019,.106],[.285,1.17,.003,.067]]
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
 const [bone,tip,breadth,low,cere]=shell[b]
 const side=tint(bone,tip,b===2?.416:.937)
 const base=new T.Color(cere)
 const vtx=grid(56,58,(u,v)=>{
   const [dep,bot,wide,convex]=shape(v)
   const angle=PI*(u-.5)*.98
   const x=sin(angle),a=abs(x)
   const ridge=.011*(1-a*a)+.0067*Math.exp(-.5*(x/.209)**2)
   const h=bot+low+(1-cos(angle)+.03*a)*convex-ridge
   const strata=.0037*sin(62*v-7.03*a)+.0032*cos(116*v-.71*x)
   const dark=smoothstep(v-.023*a+.015*sin(7.31*x)+strata,b===0?.488:.312,b===0?.604:.697)
   const c=tint(bone,tip,dark)
   c.lerp(base,.751*(1-smoothstep(v,.251,.45)))
   c.lerp(side,.862*smoothstep(a,.413+.19*(v-.5),.672))
   const shine=.164*Math.exp(-((x+.107)**2)*94)
   const keratin=.709-.312*a+shine+.049*sin(24*v+2.86*x)+.016*cos(178*v-6.02*x)
   c.multiplyScalar(keratin)
   return {p:[x*wide*dep*breadth,-dep*h,-dep],c}
 })
 return mesh(g,vtx,mat(0xffffff,.452,.016,{vertexColors:true,map,bumpMap:map,bumpScale:.00028,side:T.DoubleSide}))
}

// Both peripheral views use the exact camera player's skeleton. The
// shoulder starts outside the central field of view and appears in an
// oblique, compressed projection as each wrist rises. The two sides
// can brake, fold, fan, and yield to obstructions independently.
function peripheral(parent,b,k,metal){
 const root=group(parent)
 const surface=metal?mat(0xffffff,.344,.61,{vertexColors:true}):outerPlumage(b,true)
 const wing=new T.SkinnedMesh(metal?undefined:airfoil(k,b===5?0:b).geo,surface)
 wing.matrixAutoUpdate=false
 wing.visible=false
 root.add(wing)
 // Clip-space primary tips are small. Keep the articulated edges
 // and intervening gaps, but discard excess interior triangles.
 if(!metal)detailLevel({obj:root},1)
 let source,key=surface.customProgramCacheKey()
 const base=surface.onBeforeCompile
 // Preserve the actual player's custom feather dye and pattern too.
 surface.onBeforeCompile=s=>source?source.material.onBeforeCompile(s):base.call(surface,s)
 surface.customProgramCacheKey=()=>key
 wing.onBeforeRender=()=>{
   // Remove just the hidden actor's world transform. The shared bones
   // already contain the elastic displacement of every individual tip.
   if(source)wing.bindMatrixInverse.copy(source.matrixWorld).invert()
 }
 root.userData.project=(w,view,active,tuck,rib,hand,landing,peek,pitch)=>{
   wing.visible=!!(w?.pivot.visible&&w.surface?.skeleton)
   if(!wing.visible)return
   source=w.surface
   const program=source.material.customProgramCacheKey()
   if(program!==key){key=program;surface.needsUpdate=true}
   wing.skeleton=source.skeleton
   if(metal)wing.geometry=source.geometry
   const hide=1-active
   const pan=.151+.058*hide+.049*tuck-.009*hand+.009*rib-.114*k*peek
   const lift=-.255-.131*hide-.02*tuck+.021*landing+.023*rib+.034*hand-.03*pitch
   wing.matrix.set(
     view*.073,-k*view*.022,k*view*.113,k*view*pan,
     k*.0798,.267,-.033,lift,
     -k*.054,.026,.013,-.188,
     0,0,0,1)
   if(metal)wing.matrix.scale(scale.set(2.13*k,2.13,2.13))
   wing.matrixWorldNeedsUpdate=true
 }
 return root
}
const scale=V()

// Keep the foreground depth-tested against itself even when the camera
// is right up against a cage bar. The clipping range of the scene stays
// untouched. Handles the metal beak and the five organic bills alike.
export function eyeRig(camera,b,makeBill,metal=false){
 const root=group(camera)
 const bill=makeBill(root,b)
 const feathers=[peripheral(root,b,-1,metal),peripheral(root,b,1,metal)]
 const equipped=new Set()
 const equip=o=>{
  if(!o.isMesh)return
  o.castShadow=o.receiveShadow=false
  if(o.material.userData.shared){
    o.material=o.material.clone();o.material.userData.shared=false
  }
  const m=o.material
  if(!equipped.has(m)){
   equipped.add(m)
   m.depthTest=m.depthWrite=true
   const hook=m.onBeforeCompile,key=m.customProgramCacheKey()
   m.onBeforeCompile=function(s){
    hook.call(this,s)
    s.vertexShader=s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n gl_Position.z=.013*gl_Position.z-.977*gl_Position.w;')
   }
   const source=o.isSkinnedMesh?m.customProgramCacheKey:null
   m.customProgramCacheKey=()=>(source?source():key)+'-from-eye'
  }
  o.renderOrder=o===bill||o.parent===bill?123:118
  o.frustumCulled=false
 }
 root.traverse(equip)
 root.userData.bill=bill
 let last=0,peek=0,spread=0,foreground
 root.userData.animate=(f,clock,elapsed,sway,actor)=>{
  const dt=clamp(clock-last,0,.064)
  last=clock
  const p=actor?.pose
  const beat=f.drive.phase||0,phase=beat+.508
  const hit=elapsed<.35?sin(clamp(elapsed/.35,0,1)*PI)**2:0
  const call=p?.call||0,peck=max(hit,p?.peck||0)
  const weight=p?.load
  const nibble=.708*(weight?.gape||0)+.739*(actor?.nut?.gape||0)+(p?.care?.gape||0)+.64*(p?.m?.yawn||0)+.481*(p?.mood?.gasp||0),gulp=p?.care?.throat||0
  const th=Math.tan(camera.fov*PI/360)
  const view=clamp(camera.aspect,.625,3)
  const lean=sway?f.lean:0
  const glide=f.glide||0,drive=(1-glide)*Number(f.fly)
  const tilt=(p?.m?.tilt||0)+(p?.m?.shiver||0)*.036
  const step=f.walk?sin(f.step||0):0
  const posture=p?.r
  const impulse=(posture?.compression||0)+.042*(p?.m?.beatLoad||0)
  const breath=sway?.00118*sin(clock*3.451)+.00161*sin(phase)*drive+.0018*abs(step)-.029*impulse:0
  const react=sway?.0032*call*cos(clock*29)+.0036*(p?.beat||0)+.022*(weight?.nod||0)-.034*(weight?.squat||0):0
  const swivel=sway?clamp(f.drive.look||0,-1,1):0
  const landing=max(f.land||0,f.fly?(f.drive.reach||0):0)
  const roll=PI*clamp(f.drive.invert||0,0,1)
  const reach=roll?min(1.71,1/max(.001,abs(cos(roll))),view/max(.001,abs(sin(roll)))):1
  root.rotation.z=roll
  root.scale.set(th*reach,th*reach,1)
  peek=damp(peek,swivel*.039+lean*.116,18,dt)
  bill.scale.x=min(1,Math.sqrt(view/1.26))
  bill.position.set(-peek*.077+.0016*step*Number(sway),.0042*peck+breath+react,-peck*.009-.087*(weight?.reach||0))
  bill.rotation.set(.091*peck-.029*f.pitch-.053*landing+.041*call+.096*nibble+.064*gulp,peek*.37,-peek-.098*tilt*Number(sway))
  if(foreground||actor?.nut)foreground=nutAtEye(root,actor,foreground,equip,actor?.b===5?.829:.819+shell[b][3])
  const free=f.fly&&!actor?.tricks?.busy
  spread=damp(spread,free?1:0,free?17:13,dt)
  for(let i=0;i<2;i++){
   const o=feathers[i],k=i?1:-1
   const display=p?.m?.wings?.[i],wave=display?.salute||0
   const flap=display?.fan||0
   const arm=display?.open>.062?display.stroke:null
   const width=display?.room??(i?f.drive.rightRoom:f.drive.leftRoom)??1
   const active=max(spread,wave,flap,.893*(display?.open||0))*clamp((width-.265)*1.69,0,1)
   o.visible=!!sway&&active>.04
   if(!o.visible)continue
   const rib=clamp(lean*k,-1,1)
   const hand=wave+.214*(display?.flick||0)
   const tuck=max(1-width,arm?min(1,.97*arm.tuck+.52*arm.fold):1-(f.drive.span??1))
   o.userData.project(actor?.wings?.[i],view,active,tuck,rib,hand,landing,peek,f.pitch)
  }
 }
 return root
}
export function cameraBird(camera,b,skin){
 return eyeRig(camera,b===0&&skin===1?5:b,horn)
}
