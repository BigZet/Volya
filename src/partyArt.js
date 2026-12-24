import * as T from 'three'
import {V,group,mesh,oval,pipe,box,ring,mat,flat,canvasTex,tex,plane,glow,pack,PI,TAU} from './geo'
import {clamp,lerp,dist} from './partyTracks.js'

const finished=[0x12303b,0xfdf6da]
const colorAt={gold:'#ffbd26',next:'#4feacc',mail:'#fb8964',last:'#fff9e5',target:'#fff6cb',wild:'#ffc629'}
const vector=([x,y,z])=>V(x,y,z)
function laneTexture(kind){
 return tex('party hoop '+kind,()=>canvasTex(1024,96,(c,w,h)=>{
  const fill=colorAt[kind],dark=kind==='next'?'#004d4b':'#923911'
  c.fillStyle=fill;c.fillRect(0,0,w,h)
  const n=kind==='last'?28:12
  for(let k=0;k<n;k++){
   if(kind==='last'){
    for(let j=0;j<4;j++){
     c.fillStyle=(j+k)%2?'#0a2830':'#fffbd9'
     c.fillRect(k*w/n,j*h/4,w/n+1,h/4+.5)
    }
   }else{
    const x=w*k/n
    c.fillStyle=dark;c.fillRect(x+1,0,3,h)
    c.fillStyle='#fff5d8';c.fillRect(x+5,0,6,h)
    c.fillStyle=dark;c.fillRect(x+12,0,2,h)
    c.fillStyle='#fff7cd';c.fillRect(x+20,25,w/n-28,4)
   }
  }
  c.fillStyle='#fff3';c.fillRect(0,8,w,12)
  c.fillStyle='#42190050';c.fillRect(0,h*.61,w,h*.22)
 }))
}
function markerWheel(g,kind,rich){
 const holder=group(g)
 const isNext=kind==='next',glowColor=colorAt[kind]
 const lane=mat(0xffffff,.33,.27,{map:laneTexture(kind),emissive:glowColor,emissiveIntensity:kind==='last'?.075:isNext?.13:.39,transparent:isNext,opacity:isNext?.72:1})
 const tube=ring(holder,0,0,0,1,isNext?.026:.045,lane,66)
 tube.castShadow=false;tube.receiveShadow=false
 const hot=flat(glowColor,{toneMapped:false}),bright=flat(0xfff6d3,{toneMapped:false})
 if(!isNext){
  const halo=flat(glowColor,{transparent:true,opacity:.13,depthWrite:false,toneMapped:false})
  ring(holder,0,0,0,1,.079,halo,64)
  ring(holder,0,0,0,.93,.006,hot,64)
  if(rich){
   const detail=group(holder)
   for(let j=0;j<8;j++){
    let s=group(detail);s.rotation.z=j*PI/4
    let len=j%2?.07:.118
    box(s,0,1.084,0,.034,len,.033,hot)
    if(j%2===0)box(s,0,1.18,.001,.101,.026,.022,bright)
   }
   pack(detail)
  }
 }
 const centre=group(holder)
 if(!isNext&&kind!=='last'){
  const m=flat(glowColor,{transparent:true,opacity:.44,depthWrite:false,toneMapped:false})
  for(let i=0;i<4;i++){
   const arc=ring(centre,0,0,0,.402,.009,m,10,.584)
   arc.rotation.z=i*PI/2
  }
 }
 holder.userData={tube,centre};return holder
}
// Tropical canopy can hide a hoop between two branches. Only when a
// foreground surface actually covers the active marker, draw short dashes
// inside its rim. A hidden radar signal draws nothing, including this aid.
function canopyGuide(parent){
 const points=[],v=(a,r)=>points.push(r*Math.cos(a),r*Math.sin(a),0)
 for(let i=0;i<28;i++){
  const a=TAU*(i+.147)/28,b=TAU*(i+.853)/28
  const inner=i%7===0?.692:.817,outer=.867
  v(a,inner);v(a,outer);v(b,outer)
  v(b,outer);v(b,inner);v(a,inner)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
 const guide=mesh(parent,geo,flat(0xffde86,{transparent:true,opacity:.8,depthWrite:false,
  depthFunc:T.GreaterDepth,side:T.DoubleSide,fog:false,toneMapped:false}))
 guide.material.forceSinglePass=true
 guide.castShadow=false;guide.receiveShadow=false;guide.renderOrder=4
 guide.visible=false
 return guide
}
export class GateArt{
 constructor(parent,rich=true){
  this.root=group(parent)
  this.gates=['gold','last','mail','next','next'].map(key=>markerWheel(this.root,key,rich))
  this.guide=canopyGuide(this.root)
  this.badge=group(this.root)
  const bg=flat(0xffdf9c,{transparent:true,opacity:.42,depthWrite:false,side:T.DoubleSide})
  mesh(this.badge,new T.CircleGeometry(.56,42),bg)
  ring(this.badge,0,0,.004,.55,.018,flat(0xfffae8),40)
  ring(this.badge,0,0,.004,.244,.04,flat(0x943438),32)
  oval(this.badge,0,0,0,.063,.063,.063,flat(0xfffc76))
  this.dots=[]
  const dot=flat(0xffedaf,{transparent:true,opacity:.74,depthWrite:false})
  for(let i=0;i<7;i++)this.dots.push(oval(this.root,0,0,0,.045,.045,.045,dot,8))
  this.zaxis=V(0,0,1)
 }
 draw(c,index,time,show,postal=false,throwing=false){
  this.root.visible=!!show
  if(!show)return
  for(const wheel of this.gates)wheel.visible=false
  this.badge.visible=false
  const active=c.gates[index]
  if(!active){this.root.visible=false;return}
  for(let i=0;i<3;i++){
   const current=c.gates[index+i]
   if(!current)continue
   const wheel=this.gates[i?2+i:index===c.gates.length-1?1:postal?2:0]
   wheel.visible=true
   wheel.position.fromArray(current.q)
   wheel.scale.setScalar(current.r)
   wheel.quaternion.setFromUnitVectors(this.zaxis,vector(current.n))
   wheel.userData.tube.rotation.z=.00023*time
   wheel.userData.centre.rotation.z=-.00067*time
   if(!i){
    this.guide.visible=c.zone===2
    if(this.guide.visible){
     this.guide.position.copy(wheel.position)
     this.guide.quaternion.copy(wheel.quaternion)
     this.guide.scale.copy(wheel.scale)
     this.guide.material.color.set(postal?0xffab85:index===c.gates.length-1?0xfff4d1:0xffde86)
    }
   }
   if(i===0&&throwing){
    this.badge.visible=true
    this.badge.position.copy(wheel.position);this.badge.quaternion.copy(wheel.quaternion)
    this.badge.scale.copy(wheel.scale)
   }
  }
  const next=c.gates[index+1]
  for(let i=0;i<this.dots.length;i++){
   const p=this.dots[i];p.visible=!!next
   if(next){
    const t=((time*.00136+i)%this.dots.length)/this.dots.length*.84+.08
    p.position.fromArray(lerp(active.q,next.q,t))
    p.scale.setScalar(Math.min(active.r,next.r)*.026*(.663+.76*Math.sin(t*PI)))
   }
  }
 }
}
function coloredPaper(parent,color,wing,scale=1){
 const obj=group(parent)
 const core=flat(color,{side:T.DoubleSide}),edge=flat(wing,{side:T.DoubleSide})
 function part(m,pts){
  const geo=new T.BufferGeometry().setFromPoints(pts.map(vector))
  geo.computeVertexNormals()
  mesh(obj,geo,m)
 }
 for(let d of [-1,1]){
  part(core,[[0,0,1],[.078*d,.058,-.73],[.87*d,.16,-.81]])
  part(edge,[[0,0,1],[0,-.33,-.63],[.078*d,.058,-.73]])
 }
 obj.scale.setScalar(scale);return obj
}
export class Spark{
 constructor(parent){
  this.g=group(parent)
  this.plane=coloredPaper(this.g,0xfff94d,0xff9124)
  glow(this.g,0,0,0,3.8,0xffc139,.58)
  this.trail=[]
  for(let j=0;j<6;j++){
   const t=oval(this.g,0,0,-1-j*.59,.062,.062,.062,flat(0xffde81),8)
   this.trail.push(t)
  }
 }
 frame(c,elapsed){
  let i=c.gates.findIndex(q=>q.pilot>=elapsed)
  this.g.visible=i>=0&&elapsed>80
  if(!this.g.visible)return
  const q=c.gates[i],k=i?c.gates[i-1].pilot:0
  const p=lerp(c.spine[i],q.q,clamp((elapsed-k)/(q.pilot-k)))
  this.g.position.fromArray(p)
  this.g.lookAt(vector(q.dir).add(this.g.position))
  this.g.scale.setScalar(c.rad*.128)
  this.plane.rotation.z=.25*Math.sin(elapsed*.0043)
  for(let j=0;j<this.trail.length;j++){
   this.trail[j].position.y=.18*Math.sin(elapsed*.0064+j*.7)
   this.trail[j].scale.setScalar(.16-j*.022)
  }
 }
}
export function envelope(parent){
 const g=group(parent)
 const map=tex('party envelope',()=>canvasTex(368,246,(c,w,h)=>{
  c.fillStyle='#fff3ce';c.fillRect(0,0,w,h)
  for(let i=0;i<18;i++){
   c.fillStyle=i%2?'#ce422d':'#1c857a'
   c.fillRect(i*21,4,15,9);c.fillRect(i*21,h-13,15,9)
  }
  c.strokeStyle='#aa7545';c.lineWidth=4;c.beginPath()
  c.moveTo(0,16);c.lineTo(w*.5,h*.58);c.lineTo(w,16)
  c.moveTo(0,h-16);c.lineTo(w*.42,h*.52)
  c.moveTo(w,h-16);c.lineTo(w*.58,h*.52);c.stroke()
  c.beginPath();c.fillStyle='#b63628';c.arc(w/2,h*.58,34,0,TAU);c.fill()
  c.strokeStyle='#ecb05d';c.lineWidth=5;c.stroke()
  c.font='bold 31px Georgia';c.fillStyle='#ffe8a4';c.textAlign='center'
  c.fillText('17',w*.5,h*.58+10)
 }))
 box(g,0,0,0,.247,.16,.009,0xdab471,.003)
 const seal=mat(0xffffff,.67,0,{map,emissive:0xffd68f,emissiveIntensity:.23})
 plane(g,0,0,.005,.244,.157,seal)
 plane(g,0,0,-.005,.244,.157,seal).rotation.y=PI
 glow(g,0,0,0,.65,0xffc44c,.41)
 return g
}
export function arcFlight(obj,q,p,t,h=1){
 const pos=lerp(q,p,t)
 pos[1]+=Math.sin(t*PI)*h
 obj.position.fromArray(pos)
 obj.rotation.set(.56*Math.sin(t*PI*3),TAU*t,.41*Math.cos(PI*t))
}
export function setMarker(obj,p,cam,size){
 obj.position.fromArray(p)
 obj.quaternion.copy(cam.quaternion)
 obj.scale.setScalar(size)
}
// Indoors there is no scene fog. Enabling it would force a new shader
// for every material at the instant the pilots start their countdown.
// Sample the mist in camera-space sheets with a dithered depth boundary.
// The depth buffer hides each sheet behind nearer birds and furniture.
export function cabinMist(parent,rich){
 const positions=[],ink=[]
 const edges=rich?[0,1.56,2.42,3.33,4.21,5.21,6.43,8.16]:[0,2.17,3.55,5.31,8.16]
 for(let i=edges.length-1;i>0;i--){
  const lo=edges[i-1],hi=edges[i],mid=Math.sqrt((lo*lo+hi*hi)/2)
  const opacity=1-Math.exp(-.0342*(hi*hi-lo*lo))
  for(let [x,y]of [[-1,-1],[3,-1],[-1,3]]){
   positions.push(x,y,mid)
   ink.push(opacity,Math.min(.84,(hi-lo)*.42))
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geo.setAttribute('weight',new T.Float32BufferAttribute(ink,2))
 const material=new T.ShaderMaterial({
  depthWrite:false,transparent:true,toneMapped:false,fog:false,
  vertexShader:`
  attribute vec2 weight;
  varying vec2 sheet;
  void main(){
    vec4 clip=projectionMatrix*vec4(0.,0.,-position.z,1.);
    gl_Position=vec4(position.xy,clip.z/clip.w,1.);
    float width=projectionMatrix[3][2]*.5*weight.y/(clip.w*clip.w);
    sheet=vec2(weight.x,width);
  }`,
  fragmentShader:`
  varying vec2 sheet;
  void main(){
    float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.0671106,.00583715))));
    gl_FragDepth=clamp(gl_FragCoord.z+sheet.y*(2.*grain-1.),0.,1.);
    gl_FragColor=vec4(.631,.721,.749,sheet.x);
  }`
 })
 const plane=new T.Mesh(geo,material)
 plane.frustumCulled=false;plane.renderOrder=17
 parent.add(plane)
 return plane
}
