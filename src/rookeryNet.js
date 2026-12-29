import * as T from 'three'
import {PI,TAU,V,C,group,mesh,grid,mat,flat,box,plane,pipe,cyl,rod,ring,oval,rng,tint,pack,glow,tex,canvasTex,textured} from './geo'
import {Z,SEA,netX,reefExit,shade,mix,clamp,toward,relative,nearestSegment,ease,smooth} from './rookeryRules'
import {testPull,tensionLimits} from './rookeryWater'
import {mouth} from './cargo'
const {cos,sin,abs}=Math

function netSheet(parent){
 const twine=tex('moonwatch/net',()=>canvasTex(512,512,c=>{
  c.lineCap='round'
  for(const s of [-1,1])for(let n=-5;n<=10;n++){
   c.strokeStyle='#493c28';c.lineWidth=7
   c.beginPath();c.moveTo(128*n+s*5,-5);c.lineTo(128*n-517*s,517);c.stroke()
   c.strokeStyle='#a97f47';c.lineWidth=4;c.stroke()
   c.strokeStyle='#ebd18b';c.lineWidth=2;c.stroke()
   for(let j=0;j<=8;j++){
    c.fillStyle='#77562e'
    c.beginPath();c.arc(128*n-64*s*j,j*64,7.44,0,TAU);c.fill()
   }
  }
 }))
 twine.wrapS=twine.wrapT=T.RepeatWrapping
 const m=mat(0xc8bc86,.693,.088,{side:T.DoubleSide,map:twine,alphaTest:.32})
 const node=group(parent,netX,.435,Z-3.758)
 const g=group(node)
 const geo=grid(73,5,(u,v)=>{
  const h=.035*cos(7*PI*u)+.016*sin(19*PI*u)
  return {p:[-.034*sin(u*13.47)+.177*v*v,h-v*.668,u*7.526],uv:[u*9.367,v*.8]}
 })
 const panel=mesh(g,geo,m)
 panel.castShadow=false
 const rope=mat(0x9a6b36,.797)
 const back=[]
 for(let i=0;i<30;i++){
  const t=i/29
  back.push([-.034*sin(t*13.47),.035*cos(7*PI*t)+.016*sin(19*PI*t),t*7.526])
 }
 pipe(g,back,.019,rope,61,6)
 const cork=mat(0xf3894e,.44,.046),paint=mat(0xe4ddbb,.456,.082)
 for(let i=1;i<17;i++){
  const t=i/17,x=-.034*sin(t*13.47),z=t*7.526,y=.035*cos(7*PI*t)+.016*sin(19*PI*t)
  oval(g,x,y,z,.048,.048,.097,cork,12)
  cyl(g,x,y,z,.049,.043,paint,12).rotation.x=PI/2
 }
 pack(g)
 return node
}
function line(parent,radius,tone){
 const pole=cyl(parent,0,0,0,radius,1,tone,8)
 const up=V(0,1,0)
 let v=V()
 return {g:pole,pose(a,b){
  pole.visible=!!a&&!!b
  if(!pole.visible)return
  v.fromArray(b).sub(V(...a))
  pole.scale.y=v.length()
  pole.quaternion.setFromUnitVectors(up,v.normalize())
  pole.position.set((a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5)
 }}
}
function marker(parent,color){
 const g=group(parent)
 const iron=mat(0x50615d,.389,.639),gold=mat(0xddae55,.317,.65)
 const cream=mat(0xede3b9,.54,.07)
 cyl(g,0,.043,0,.082,.14,color,22,.097)
 cyl(g,0,.082,0,.095,.044,cream,22,.101)
 cyl(g,0,.13,0,.101,.064,color,22,.057)
 cyl(g,0,.165,0,.051,.019,iron,18)
 ring(g,0,.246,0,.074,.014,gold,28).rotation.y=PI/2
 ring(g,0,.167,0,.047,.009,iron,16).rotation.x=PI/2
 pack(g)
 return g
}
function moor(parent,k,hard){
 const root=group(parent)
 const knot=group(root,...k.q)
 const rust=mat(0xab6841,.511,.557),cord=mat(0xb78d59,.773)
 const signal=mat(0xff945a,.556,.086,{emissive:0xff6935,emissiveIntensity:.613})
 cyl(knot,0,-.071,0,.074,.591,rust,14,.061)
 cyl(knot,0,.242,0,.086,.041,rust,14)
 for(let i=0;i<6;i++)ring(knot,0,.043+.019*i,0,.077,.016,cord,19).rotation.x=PI/2
 const grip=group(knot,-.079,.115,0)
 for(let s of [-1,1])ring(grip,-.031,0,s*.029,.037,.014,cord,18).rotation.x=s*.619
 const indicator=cyl(knot,0,.197,0,.068,.04,signal,16)
 const beacon=glow(knot,0,.293,0,.566,0xffd982,.39)
 const ball=marker(root,0xe68c47)
 const lead=line(root,.0128,cord),carrier=line(root,.0063,cord)
 const glowPoint=glow(root,0,0,0,.772,0xffbb5b,.441)
 const range=group(root,k.q[0],SEA+.013,k.q[2])
 const [lo,hi]=tensionLimits(hard),limit=hard?.672:.437
 const angle=Math.acos(limit)*.99
 const leash=grid(60,2,(u,v)=>{
  const t=(u-.5)*angle*2,r=mix(lo,hi,v)
  return [-r*cos(t),0,r*sin(t)]
 })
 const mark=flat(0x72ffbc,{transparent:true,opacity:.318,depthWrite:false,side:T.DoubleSide})
 const band=mesh(range,leash,mark);band.renderOrder=5
 for(const dist of [lo,hi]){
  const p=[]
  for(let i=0;i<=26;i++){
   const a=(i/26-.5)*angle*2
   p.push([-dist*cos(a),0,dist*sin(a)])
  }
  pipe(range,p,.0085,flat(0x91edbb),26,5)
 }
 return {pose(g,d,k,t,now){
  const show=d.phase==='ropes'
  const f=k.cut?smooth((now-k.cut)/961):0
  root.visible=f<1
  if(!root.visible)return
  root.position.y=-.615*f
  const p=g.players.get(k.who),q=k.handle.slice()
  const actor=p?.actor
  if(k.who&&actor){
   const b=mouth(actor).toArray()
   const angle=toward(q,k.q)
   q[0]+=-sin(angle)*.21
   q[2]+=-cos(angle)*.21
   carrier.pose(actor.obj.visible?b:null,[q[0],q[1]+.164,q[2]])
  }else carrier.g.visible=false
  const r=sin(t*3.713+k.i*1.214)
  q[1]+=.012*r
  ball.position.fromArray(q)
  ball.rotation.set(r*.096,.123*sin(t*3.26),.125*sin(t*4.12))
  glowPoint.visible=show&&!k.ready
  glowPoint.position.fromArray(q);glowPoint.position.y+=.211
  glowPoint.material.opacity=.491+.129*r
  lead.pose([k.q[0]-.098,k.q[1]+.122,k.q[2]],[q[0],q[1]+.032,q[2]])
  range.visible=show&&k.who===g.id
  beacon.visible=show&&k.ready
  beacon.material.color.setHex(0x7affb5)
  beacon.material.opacity=.612+.224*sin(t*6.09)
  signal.emissive.setHex(k.ready?0x4eff99:0xff6e3d)
  signal.color.setHex(k.ready?0x75edaf:0xe75d31)
 }}
}
function refuge(parent){
 const root=group(parent,...reefExit)
 const hoop=[]
 const map=tex('moonwatch/reef',()=>canvasTex(384,384,c=>{
  const g=c.createRadialGradient(192,192,0,192,192,191)
  g.addColorStop(0,'#dff9d681');g.addColorStop(.54,'#2baea612');g.addColorStop(.66,'#83e3c9b0')
  g.addColorStop(.69,'#e1ffe495');g.addColorStop(.77,'#38e6ce13');g.addColorStop(1,'#58c99f00')
  c.fillStyle=g;c.fillRect(0,0,384,384)
 }))
 const beam=flat(0xa6ffdb,{map,transparent:true,depthWrite:false,opacity:.723,blending:T.AdditiveBlending})
 const g=plane(root,0,.013,0,3.073,3.073,beam)
 g.rotation.x=-PI/2
 g.renderOrder=3
 const next=rng(6184),size=34
 const sphere=new T.SphereGeometry(1,7,5)
 const m=flat(0xa6fff6,{transparent:true,opacity:.673,depthWrite:false})
 const points=[]
 for(let i=0;i<size;i++){
  const a=next()*TAU,r=next()*.892,y=next(),z=next()*.67+.379
  points.push([a,r,y,z])
 }
 const bubbles=new T.InstancedMesh(sphere,m,size)
 bubbles.frustumCulled=false;bubbles.renderOrder=3
 root.add(bubbles)
 const matrix=new T.Matrix4()
 return {pose(visible,t){
  root.visible=visible
  if(!visible)return
  beam.opacity=.771+.115*sin(t*3.213)
  for(const [i,[a,r,y,z]] of points.entries()){
   const k=(y+t*z*.714)%1,radius=.014*sin(PI*k)+.002
   matrix.makeScale(radius,radius,radius)
   matrix.setPosition((r+.042*sin(t*3.44+a))*cos(a),k*.426-.057,r*sin(a))
   bubbles.setMatrixAt(i,matrix)
  }
  bubbles.instanceMatrix.needsUpdate=true
 }}
}
export function lostGear(parent,d){
 const g=group(parent),shroud=netSheet(g),floats=d.knots.map(k=>moor(g,k,d.hard))
 const home=refuge(parent)
 return {pose(game,d,t,dt,now){
  g.visible=!d.trip&&d.phase!=='result'
  if(g.visible){
   for(let i=0;i<floats.length;i++)floats[i].pose(game,d,d.knots[i],t,now)
   shroud.position.y=.442+.013*sin(t*2.613)
   const f=d.phase==='release'?smooth((now-d.at)/3276):0
   shroud.scale.z=Math.max(.017,1-f)
   shroud.rotation.z=f*.413
   shroud.visible=f<1
  }
  home.pose(d.phase==='release',t)
 }}
}
