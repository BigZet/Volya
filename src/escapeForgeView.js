import * as T from 'three'
import {PI,TAU,V,mesh,mat,flat,box,plane,ring,group,rod,pipe,cyl,textured,imageTex,tex,canvasTex,ao,pack,dispose,rng} from './geo'
import {PipeBird} from './pipeBird'
import {clamp} from './shared'
import {stamps,calibrate,stampTime,thread} from './escapeForgeRules.js'

const deg=PI/180
const turn=(t)=>.637-deg*t
const {sin,cos,pow}=Math
const {damp,smoothstep}=T.MathUtils
function disk(g,x,y,z,r,h,m,n=64,top=r){
 const obj=cyl(g,x,y,z,r,h,m,n,top)
 obj.rotation.x=PI*.5
 return obj
}
function shade(g,x,y,z,w,h,n=.5,angle=0){
 const p=ao(g,x,y,z,w,h,n)
 p.position.y=y;p.rotation.set(0,0,angle)
 return p
}
function screw(g,x,y,z,r,steel,dark){
 disk(g,x,y,z,r,.003,dark,17)
 disk(g,x,y,z+.002,r*.87,.0028,steel,20,r*.71)
 const a=x*17+y*37
 const cut=box(g,x,y,z+.00354,r*1.1,r*.24,.0003,dark)
 cut.rotation.z=a
}
function washer(g,x,y,z,r,m,n=32){
 const out=new T.Shape()
 for(let i=0;i<=n;i++){
  const a=i/n*TAU
  out[i?'lineTo':'moveTo'](r*cos(a),r*sin(a))
 }
 const hole=new T.Path()
 hole.absarc(0,0,r*.55,0,TAU,true)
 out.holes.push(hole)
 const shape=new T.ExtrudeGeometry(out,{depth:r*.27,bevelEnabled:true,bevelThickness:r*.048,bevelSize:r*.038,bevelSegments:2})
 return mesh(g,shape,m,x,y,z)
}
function surface(){
 return tex('es-felt-24',()=>canvasTex(1536,1152,(c,w,h)=>{
  const rand=rng(154)
  const base=c.createLinearGradient(0,0,w*.7,h)
  base.addColorStop(0,'#52736c');base.addColorStop(.44,'#314b4b');base.addColorStop(.94,'#273939')
  c.fillStyle=base;c.fillRect(0,0,w,h)
  for(let i=0;i<52000;i++){
   c.globalAlpha=.03+rand()*.17;c.fillStyle=rand()>.42?'#1e160e':'#e0e8d4'
   c.fillRect(rand()*w,rand()*h,1+rand()*4,rand()*1.5+.3)
  }
  c.globalAlpha=.51;c.strokeStyle='#a8c5ad'
  for(let i=0;i<=80;i++){
   const u=i*w/80
   c.lineWidth=i%5===0?1.35:.52
   c.beginPath();c.moveTo(u,0);c.lineTo(u,h);c.moveTo(0,u);c.lineTo(w,u);c.stroke()
  }
  c.globalAlpha=.56;c.strokeStyle='#b1cfca';c.lineWidth=2;c.strokeRect(14,14,w-28,h-28)
  c.font='600 19px Consolas';c.fillStyle='#c7d7c3';c.textBaseline='middle';c.textAlign='center'
  for(let i=1;i<80;i++){
   let u=i*w/80
   c.fillRect(u-1,15,1.8,i%5===0?17:9);c.fillRect(15,u-1,i%5===0?17:9,1.8)
   if(i%5===0){c.fillText(i,u,49);c.fillText(i,49,u)}
  }
  c.textAlign='left';c.globalAlpha=.39;c.font='bold 48px Arial'
  c.fillText('МС-17',69,98)
  c.font='bold 23px Arial';c.fillText('МОНТАЖНЫЙ СТОЛ',69,143)
  c.font='19px Consolas';c.fillText('ГОСТ  •  ПТИЦЫ СЛЕСАРНЫЕ',79,h-62)
  for(let i=0;i<5;i++){
   c.globalAlpha=.16;c.lineWidth=rand()*13;c.strokeStyle='#241709'
   c.beginPath();c.arc(w*(.848+rand()*.013),h*(.261+rand()*.015),127+rand()*13,rand()*2,TAU-rand()*2);c.stroke()
  }
  for(let i=0;i<610;i++){
   const x=rand()*w,y=rand()*h,a=rand()*TAU,l=rand()**3*225
   c.globalAlpha=rand()*.46;c.strokeStyle=rand()>.6?'#f2e2ac':'#150e03';c.lineWidth=.31+rand()*1.72
   c.beginPath();c.moveTo(x,y);c.lineTo(x+l*cos(a),y+l*sin(a));c.stroke()
  }
 }))
}
function dial(){
 return tex('es-dial-17',()=>canvasTex(768,768,(c,w,h)=>{
  c.fillStyle='#eadcb8';c.fillRect(0,0,w,h)
  const rand=rng(17)
  for(let i=0;i<19000;i++){
   c.globalAlpha=.02+rand()*.31
   c.fillStyle=rand()>.5?'#46291a':'#fff0be'
   c.fillRect(rand()*w,rand()*h,1+rand()*2.4,.5+rand())
  }
  c.translate(w/2,h/2);c.globalAlpha=.84;c.fillStyle=c.strokeStyle='#172420'
  const arc=(r,n)=>{c.beginPath();c.arc(0,0,r,0,TAU);c.lineWidth=n;c.stroke()}
  arc(367,4);arc(290,2);arc(206,2)
  c.font='bold 28px Consolas';c.textAlign='center';c.textBaseline='middle'
  for(let i=0;i<180;i++){
   c.save();c.rotate(-turn(0)+i*TAU/180)
   c.fillRect(-1.6,-364,3.2,i%5===0?58:22)
   if(i%10===0)c.fillText((i>90?i-180:i)*2,0,-267)
   c.restore()
  }
  c.font='bold 34px Arial';c.fillText('М-17',0,170);c.fillText('РУЧН.',0,-166)
 }))
}
function base(g,m){
 const plate=group(g)
 const wood=textured('wood_table_001',0xad8861,.76,.37)
 box(plate,0,0,-.035,2.3,1.6,.061,wood,.038,2)
 box(plate,.215,-.024,-.002,.98,.735,.007,m.hard,.003,1)
 plane(plate,.215,-.024,.00175,.976,.73,mat(0xffffff,.72,.085,{map:surface()}))
 disk(plate,0,0,.011,.146,.017,m.iron,94,.143)
 shade(plate,-.005,-.01,.002,.51,.47,.89)
 disk(plate,0,0,.019,.135,.009,m.brass,88,.131)
 disk(plate,0,0,.024,.119,.006,m.hard,88,.117)
 const graph=mesh(plate,new T.CircleGeometry(.112,96),mat(0xffffff,.53,.16,{map:dial()}),0,0,.0275)
 ring(plate,0,0,.027,.115,.0026,m.edge,78)
 ring(plate,0,0,.021,.136,.002,m.edge,96)
 disk(plate,0,0,.029,.064,.004,m.iron)
 ring(plate,0,0,.031,.061,.003,m.steel,64)
 for(let i=0;i<10;i++){
  const q=TAU*i/10
  screw(plate,.124*sin(q),.124*cos(q),.025,.0057,m.steel,m.hard)
  screw(plate,.049*sin(q),.049*cos(q),.031,.004,m.brass,m.hard)
 }
 disk(plate,0,0,.033,.039,.003,m.brass)
 ring(plate,0,0,.035,.038,.0017,m.edge,64)
 disk(plate,0,0,.035,.033,.005,m.hard)
 pack(plate)
}
function hex(g,m,z=0){
 const nut=group(g,0,0,z)
 const shape=new T.Shape()
 for(let i=0;i<6;i++){
  let a=i*TAU/6
  shape[i?'lineTo':'moveTo'](.557*cos(a),.557*sin(a))
 }
 shape.closePath()
 const hole=new T.Path();hole.absarc(0,0,.262,0,TAU,true);shape.holes.push(hole)
 const shell=new T.ExtrudeGeometry(shape,{depth:.93,bevelEnabled:true,bevelThickness:.034,bevelSize:.021,bevelSegments:5,curveSegments:14})
 mesh(nut,shell,m.chrome)
 disk(nut,0,0,.48,.219,.948,m.iron,32)
 disk(nut,0,0,.955,.218,.024,m.steel,40,.196)
 disk(nut,0,0,.97,.11,.01,m.hard,6)
 for(let j=0;j<7;j++)ring(nut,0,0,.65+j*.041,.251,.018,m.iron,23)
 for(let k=0;k<2;k++)box(nut,(k?1:-1)*.39,0,.969,.146,.043,.011,k?m.ruby:m.iron,.004)
 pack(nut)
 return nut
}


function equipment(g,m){
 const group0=group(g),rand=rng(87)
 const pencil=group(group0,-.195,-.107,.01)
 pencil.rotation.z=.248
 rod(pencil,[0,-.1,0],[0,.1,0],.0062,0xc77734,6)
 rod(pencil,[0,.1,0],[0,.123,0],.0062,0xd1b58a,14,.0019)
 rod(pencil,[0,.123,0],[0,.128,0],.0022,0x31251e,14,.0006)
 rod(pencil,[0,-.114,0],[0,-.098,0],.0067,m.chrome,14)
 rod(pencil,[0,-.12,0],[0,-.114,0],.0053,0x964131,14,.0062)
 shade(pencil,.001,-.004,-.007,.04,.326,.86)
 const ruler=group(group0,.205,-.312,.004)
 ruler.rotation.z=.053
 const rulerMap=tex('v17-ruler',()=>canvasTex(1536,128,(c,w,h)=>{
  c.fillStyle='#d5cdb9';c.fillRect(0,0,w,h);c.fillStyle='#28221d'
  c.font='bold 33px Consolas';c.textAlign='center'
  for(let i=0;i<=250;i++){
   const x=20+i*6
   c.fillRect(x,1,i%10===0?3:1.8,i%10===0?53:i%5===0?34:21)
   if(i%10===0)c.fillText(i/10,x,98)
  }
 }))
 box(ruler,0,0,0,.4074,.034,.0037,m.iron,.0013)
 plane(ruler,0,0,.0021,.406,.033,mat(0xddd4cb,.41,.59,{map:rulerMap}))
 shade(ruler,.002,-.005,-.0015,.65,.1,.81)
 const plate=group(group0,.331,.255,.004);plate.rotation.z=-.101
 box(plate,0,0,0,.256,.092,.004,m.hard,.002)
 for(let k of [-1,1]){
  box(plate,0,.042*k,.008,.26,.006,.019,m.iron,.003)
  box(plate,.128*k,0,.008,.006,.089,.019,m.iron,.003)
 }
 for(let i=0;i<6;i++){
  const loc=group(plate,-.1+i*.039,(rand()-.5)*.021,.003)
  loc.rotation.z=rand()*TAU
  if(i<4){
   washer(loc,0,0,0,.014+.002*rand(),i%2?m.chrome:m.brass)
   washer(loc,.004,.005,.004,.012,m.iron,6)
  }else hex(loc,m,.001).scale.setScalar(.026)
  shade(loc,0,0,-.0004,.059,.053,.71)
 }
 for(let i=0;i<15;i++){
  const q=TAU*i/15
  const x=i<8?-.202+rand()*.1:.523+rand()*.144,y=i<8?.074+rand()*.164:-.24+rand()*.44
  const o=group(group0,x,y,.0025);o.rotation.z=q
  const r=.007+.012*rand()
  washer(o,0,0,0,r,i%2?m.edge:m.brass,i%3?32:6)
  shade(o,.001,-.002,-.0003,r*3.65,r*3.17,.71)
 }
 const t=group(group0,-.287,.09,.012);t.rotation.z=-.44
 rod(t,[0,0,0],[0,.089,0],.015,m.hard,23,.0175)
 rod(t,[0,-.014,0],[0,0,0],.0138,m.iron,23,.015)
 rod(t,[0,.089,0],[0,.104,0],.0177,m.ruby,17,.009)
 rod(t,[0,-.176,0],[0,-.01,0],.0037,m.chrome,18)
 for(let i=0;i<9;i++){
  const a=i*TAU/9,x=.014*cos(a),z=.014*sin(a)
  rod(t,[x*1.1,.009,z*1.1],[x*1.16,.077,z*1.16],.0021,m.ruby,6,.0027)
 }
 shade(t,.004,.014,-.015,.119,.191,.86)
 pack(group0)
}
function materials(){
 const metal=(c,r,m)=>mat(c,r,m,{normalMap:imageTex('textures/rusty_metal_sheetN.webp',true),normalScale:new T.Vector2(.39,.37)})
 return {
  iron:metal(0x565351,.55,.81),chrome:metal(0xece0c6,.29,.92),steel:metal(0xb7b6ad,.33,.77),
  brass:metal(0xd38f49,.39,.72),edge:metal(0x755133,.49,.76),
  hard:mat(0x1f211f,.57,.46),ruby:mat(0xb72514,.45,.4)
 }
}
// The cast jaw and the movable handle share a batch in the flying model.
// Here the jaws have the full travel of a pipe wrench, so split the rigid
// castings once at their actual hinge. No scaling or rubber deformation.
function releaseHinge(jaw){
 jaw.updateWorldMatrix(true,true)
 const rods=[]
 jaw.traverse(o=>{if(o.isMesh)rods.push(o)})
 const pivot=group(jaw,0,-.072,.058);pivot.updateWorldMatrix(true,false)
 const inverse=jaw.matrixWorld.clone().invert()
 for(const o of rods){
  const geo=o.geometry,a=geo.attributes.position
  const v=V(),p=o.matrixWorld.clone().premultiply(inverse)
  const id=new Map(),root=[],box=[],lookup=[]
  for(let k=0;k<a.count;k++){
   v.fromBufferAttribute(a,k).applyMatrix4(p)
   const key=Math.round(v.x*1e5)+','+Math.round(v.y*1e5)+','+Math.round(v.z*1e5)
   if(!id.has(key)){id.set(key,k);root[k]=k;box[k]=[v.y,v.y,v.z,v.z]}
   lookup[k]=id.get(key)
  }
  const top=k=>{while(root[k]!==k){root[k]=root[root[k]];k=root[k]}return k}
  const link=(a,b)=>{
   const i=top(lookup[a]),j=top(lookup[b])
   if(i===j)return
   root[j]=i
   const p=box[i],q=box[j]
   p[0]=Math.min(p[0],q[0]);p[1]=Math.max(p[1],q[1])
   p[2]=Math.min(p[2],q[2]);p[3]=Math.max(p[3],q[3])
  }
  const indices=geo.index?.array||Array.from({length:a.count},(_,i)=>i)
  for(let k=0;k<indices.length;k+=3){
   link(indices[k],indices[k+1]);link(indices[k],indices[k+2])
  }
  const fixed=[],mobile=[]
  for(let k=0;k<indices.length;k+=3){
   const [lo,hi,left,right]=box[top(lookup[indices[k]])]
   const lever=(lo+hi)*.5<-.087&&(left+right)*.5>.075
   ;(lever?mobile:fixed).push(indices[k],indices[k+1],indices[k+2])
  }
  if(!mobile.length)continue
  if(!fixed.length){pivot.attach(o);continue}
  const hinge=geo.clone()
  hinge.userData.shared=false;hinge.setIndex(mobile)
  const lever=mesh(o.parent,hinge,o.material)
  lever.position.copy(o.position);lever.quaternion.copy(o.quaternion);lever.scale.copy(o.scale)
  pivot.attach(lever)
  const keep=geo.clone();keep.userData.shared=false;keep.setIndex(fixed)
  o.geometry=keep
  if(!geo.userData.shared)geo.dispose()
 }
 return pivot
}
function wrench(g,x,m,skin){
 const body=new PipeBird(g,skin)
 body.root.scale.setScalar(1)
 body.lever=releaseHinge(body.jaw)
 body.wings.forEach(w=>w.visible=false)
 body.obj.rotation.y=PI*.5
 body.obj.position.x=.091
 const points=[[.061,-.009,.0285,.0098],[.024,.052,.0285,.006],[-.011,.049,.0194,.0045],[-.046,.085,.0163,.0055]]
 for(let i=0;i<4;i++){
  let [y,z,d,r]=points[i]
  const p=i<2?body.body:body.jaw
  if(i>=2){y-=.061;z+=.009}
  const cap=group(p,-d,y,z)
  if(i===3)body.lever.attach(cap)
  cap.rotation.y=-PI*.5
  const enamel=mat(stamps[x.forge.picked[i]][2],.43,.28)
  ring(cap,0,0,.00036,r,.00113,m.brass,20)
  disk(cap,0,0,.00026,r*.96,.00089,enamel,20)
  disk(cap,0,0,.00081,r*.47,.00031,m.hard,6)
 }
 return body
}
function anglePin(g,m){
 const pin=group(g)
 const arrow=group(pin,0,0,.0364)
 box(arrow,0,.081,0,.006,.077,.006,m.ruby,.003)
 box(arrow,0,.116,.002,.018,.011,.006,m.brass,.0022)
 box(arrow,0,.117,.005,.004,.015,.002,m.ruby)
 pack(arrow)
 return pin
}
export function forgeView(ctx){
 const {x,g,local:c}=ctx
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(32,1,.013,6)
 scene.background=new T.Color(0x211914)
 scene.environment=g.world.scene.environment
 scene.environmentIntensity=.91
 scene.environmentRotation.y=-1
 const sky=new T.HemisphereLight(0xffeedb,0x476677,.91)
 const key=new T.DirectionalLight(0xffe3b9,2.31)
 key.position.set(-.42,.6,1.12)
 key.target.position.set(.16,0,0)
 key.castShadow=true
 key.shadow.mapSize.set(1024,1024)
 key.shadow.normalBias=.00043;key.shadow.bias=-.00009;key.shadow.radius=2
 Object.assign(key.shadow.camera,{left:-.63,right:.63,top:.48,bottom:-.48,near:.32,far:2.3})
 key.shadow.camera.updateProjectionMatrix()
 const rim=new T.DirectionalLight(0xa4d9ff,1.44)
 rim.position.set(.78,-.12,.65)
 const lamp=new T.PointLight(0xffd794,.33,.76,1.48)
 lamp.position.set(-.16,.035,.36)
 scene.add(sky,key,key.target,rim,lamp)
 const m=materials()
 base(scene,m)
 equipment(scene,m)
 const crank=group(scene),spindle=hex(scene,m,.036),pin=anglePin(scene,m)
 let tool=wrench(crank,x,m,c.enamel||0)
 const soft=group(scene)
 shade(soft,.043,0,.0023,.362,.242,.54)
 shade(soft,.261,-.21,.0023,.687,.234,.7,-.643)
 shade(soft,.32,-.17,.0023,.521,.111,.75,-.68)
 const now=g.t
 let start=now,gap=x.forge.gap,angle=x.forge.angle,lock=x.forge.torque?1:0,power=x.forge.pressure
 let zoom=0,bolt=x.forge.bolt,zoomCam=1
 let width=0,height=0,focus=0,frame=[0,0,1,1]
 const update=(ctx,dt)=>{
  const {g,x,local:c}=ctx,f=x.forge
  const current=g.t
  if(bolt!==f.bolt){start=current;bolt=f.bolt}
  const goals=calibrate(x)
  const fit=f.torque?1:f.clamped?1-clamp((f.clamped-g.now())/stampTime,0,1):0
  const stage=smoothstep(current-start,.03,.65)
  if(tool.skin!==(c.enamel||0)){
   tool.dispose();tool=wrench(crank,x,m,c.enamel||0)
  }
  const torque=thread(x)
  const correction=f.torque?torque.values[0]-goals[0]:0
  gap=damp(gap,f.gap-correction,16,dt)
  angle=damp(angle,f.angle,19,dt)
  power=damp(power,f.pressure,15,dt)
  lock=damp(lock,fit,13,dt)
  const scale=goals[0]*.001
  const target=turn(f.torque?angle:goals[1])
  spindle.scale.set(scale,scale,.052)
  spindle.position.z=.036-(1-stage)*.028
  spindle.rotation.z=pin.rotation.z=target
  crank.rotation.z=soft.rotation.z=turn(angle)
  tool.obj.position.y=-.096+gap*.0005
  tool.obj.position.z=.062+.058*(1-lock)+(1-stage)*.07
  tool.obj.rotation.z=sin(current*1.3)*.003*(1-lock)
  tool.jaw.rotation.x=-(gap*.001-.013)*11.36-.007*sin(current*4)*(1-lock)
  tool.lever.rotation.x=-tool.jaw.rotation.x*.997+.024*(gap-24)/36
  pin.position.z=.003*(power/50-.7)
  const w=innerWidth,h=innerHeight
  if(w!==width||h!==height||focus!==bolt){
   width=w;height=h;focus=bolt
   const r=document.querySelector('.esHandWork')?.getBoundingClientRect()
   frame=r?[r.left,r.top,r.width,r.height]:[0,0,w*.68,h]
  }
  const [left,top,fw,fh]=frame
  const aperture=fw/Math.max(1,fh)
  zoom=damp(zoom,c.workZoom?1:0,9,dt)
  const span=Math.max(.615,.81/aperture)*(1-.574*zoom)
  const center=.198-.155*zoom
  const dist=span/(2*Math.tan(16*deg))+.034
  cam.setViewOffset(fw,fh,-left,-top,w,h)
  cam.position.set(center+.057*dist,-.046-.236*dist,.069+dist)
  cam.lookAt(center,-.047+zoom*.042,.076)
 }
 return {scene,cam,update,dispose(){
  key.shadow.dispose()
  scene.environment=null
  dispose(scene)
 }}
}
