import * as T from 'three'
import {PI,TAU,V,mesh,group,mat,grid,stitch,canvasTex,tex,oval,pipe,pack,rng} from './geo'
import {Panorama} from './nevaMesh'
import {gullNames,glazes,clip} from './nevaGullRules'

const {sin,cos,min,max,atan2,exp,abs}=Math
const mix=(x,y,n)=>x+(y-x)*n
const smooth=x=>{x=clip(x);return x*x*(3-2*x)}
const damp=(a,b,k,dt)=>mix(a,b,1-exp(-k*dt))
const turn=(x,y)=>atan2(sin(y-x),cos(y-x))

function sample(list,t,k){
 const n=list.length-1,u=t*n,i=Math.floor(u),s=u-i
 const a=list[max(0,i-1)][k],b=list[i][k],c=list[min(n,i+1)][k],d=list[min(n,i+2)][k]
 return mix(b,c,s*s*(3-2*s))+s*(1-s)*((1-s)*(c-a)-s*(d-b))*.5
}
const plumage=[
 [-.214,.013,.081,.041],[-.182,.041,.107,.002],[-.143,.053,.104,-.041],
 [-.087,.078,.093,-.064],[-.027,.091,.087,-.082],[.053,.089,.073,-.075],
 [.128,.07,.057,-.039],[.207,.034,.033,-.006],[.245,.016,.027,.014]
]
const crown=[
 [-.089,.007,.021,.003],[-.067,.041,.044,-.026],[-.041,.059,.067,-.051],
 [-.014,.069,.077,-.063],[.024,.071,.074,-.073],[.057,.06,.058,-.068],
 [.081,.032,.028,-.033],[.094,.004,.004,-.007]
]
const bills=[
 [-.181,.001,-.034,-.039],[-.175,.007,-.019,-.034],[-.168,.01,-.012,-.024],
 [-.152,.013,-.009,-.018],[-.121,.015,-.007,-.017],[-.099,.02,-.002,-.016],
 [-.083,.022,.005,-.014],[-.062,.026,.008,-.013],[-.046,.028,.012,-.014]
]
const jawline=[
 [-.169,.003,-.024,-.03],[-.153,.014,-.0186,-.039],[-.14,.014,-.0182,-.041],
 [-.122,.016,-.0176,-.034],[-.081,.021,-.0144,-.034],[-.054,.031,-.0149,-.033]
]
function feathers(wing){
 return tex('gull-maritime-'+wing,()=>canvasTex(768,512,(c,w,h)=>{
  const random=rng(11396)
  const base=c.createLinearGradient(0,0,w,0)
  if(wing){
   for(const [x,col]of [[0,'#e1e3e3'],[.274,'#a6b0bd'],[.549,'#9bafbf'],[.764,'#99a6b3'],[1,'#444955']])base.addColorStop(x,col)
  }else{
   base.addColorStop(0,'#f9f8ee');base.addColorStop(.37,'#e4e6e2');base.addColorStop(.71,'#a1aeb5');base.addColorStop(1,'#919aa8')
  }
  c.fillStyle=base;c.fillRect(0,0,w,h)
  if(wing){
   for(let j=0;j<20;j++){
    const u=j/20,tip=u>.701
    c.save();c.translate(u*w,0)
    const col=tip?'#25313d':'#7a8c9f'
    c.fillStyle=col
    c.beginPath();c.moveTo(6,135+110*u);c.quadraticCurveTo(6,340,37,535)
    c.lineTo(-2,533);c.quadraticCurveTo(24,438,6,135+110*u);c.fill()
    c.strokeStyle=tip?'#6c7377':'#bccad1';c.lineWidth=1.5
    c.beginPath();c.moveTo(9,220);c.lineTo(22,512);c.stroke()
    c.restore()
   }
   c.fillStyle='#192330';c.beginPath()
   c.moveTo(w*.726,495);c.bezierCurveTo(w*.767,241,w*.848,304,w*.961,-30)
   c.lineTo(815,-31);c.lineTo(832,529);c.lineTo(w*.69,529);c.fill()
   for(let j=0;j<10;j++){
    c.strokeStyle='#657480';c.lineWidth=2
    c.beginPath();c.moveTo(552+j*21,472);c.lineTo(607+j*21,305-j*23);c.stroke()
    c.fillStyle='#fcf8ed';c.beginPath();c.ellipse(612+20*j,436-27*j,7,18,.266,0,TAU);c.fill()
   }
   const back=c.createLinearGradient(0,425,0,512)
   back.addColorStop(0,'#f1f0eb00');back.addColorStop(.791,'#f4f4f4bb');back.addColorStop(1,'#f9f7f1')
   c.fillStyle=back;c.fillRect(0,409,w,103)
  }else{
   const white=c.createLinearGradient(0,129,0,363)
   white.addColorStop(0,'#ffffff00');white.addColorStop(1,'#fff9ee')
   c.fillStyle=white;c.fillRect(0,0,w,h)
  }
  for(let j=0;j<17321;j++){
   const x=random()*w,y=random()*h,h0=8+18*random()
   c.strokeStyle=j%3?'#dce4ef':'#3e4655';c.globalAlpha=.056+.087*random()
   c.lineWidth=.523+random()*.536
   c.beginPath();c.moveTo(x,y);c.lineTo(x+h0*(wing?.23:1),y+h0*(wing?.77:.29));c.stroke()
  }
  c.globalAlpha=1
 }))
}
function loft(parent,list,material,scale=1){
 const n=28,rows=33
 const geometry=grid(n,rows,(u,v)=>{
  const a=TAU*(u-.5),f=cos(a),x=sample(list,v,1),y=sample(list,v,2),b=sample(list,v,3)
  return {p:[x*sin(a)*scale,b+(y-b)*(.5+.5*f),sample(list,v,0)],uv:[v,.5+.49*f]}
 },true)
 stitch(geometry,n,rows)
 return mesh(parent,geometry,material)
}
function wingGeo(side,mode){
 const n=53,bands=18
 const geom=grid(n,bands,(u,v)=>{
  const a=v*TAU,w=(1-cos(a))*.5
  const spread=u**1.676,elbow=sin(PI*u)
  const tip=Math.sqrt(max(0,1-u**4.931))
  const width=(.247+.034*elbow-.079*spread)*tip
  const rip=sin((u*.89+.12*u*u)*PI*21.58)
  const notch=w*w*(.011+.028*spread)*rip**6
  const y=(.019*(1-u)+.005)*sin(a)*tip
  let x=.046+u*.673,z=-.117-.077*sin(u*PI*1.41)+.231*spread+w*width-notch
  let h=.023+.063*elbow-.011*u+y-.041*w*(1-u)
  if(mode===1){
   x=.046+.634*u-.119*u*u
   h+=.497*u-.19*spread+.056*elbow-.084*w*spread
   z-=.137*elbow-.089*u
  }else if(mode===2){
   x=.046+.587*u-.081*u*u
   h-=.612*u-.157*spread-.121*elbow+.056*w*elbow
   z+=.115*elbow+.024*u
  }else if(mode===3){
   // Fold primaries over the tail and press the leading edge against the
   // flank. The last row still has a free, serrated trailing edge.
   x=.044+.049*elbow+.027*(1-u)*w-.029*spread+y*.331
   z=-.126+u*.413+.077*w*tip-.57*notch
   h=.073-.059*u-(.103-.033*spread)*w*tip+y*.23
  }else if(mode===4){
   x=.039+.644*u-.183*u*u
   h+=.563*u-.096*spread-.183*w*(.29+elbow)
   z-=.195*elbow+.048*spread
  }
  return {p:[side*x,h,z],uv:[u,1-w]}
 },side>0)
 for(let j=0;j<=n;j++){
  const a=j,b=bands*(n+1)+j,normal=geom.attributes.normal
  const N=V().fromBufferAttribute(normal,a).add(V().fromBufferAttribute(normal,b)).normalize()
  normal.setXYZ(a,N.x,N.y,N.z);normal.setXYZ(b,N.x,N.y,N.z)
 }
 return geom
}
function plumageKit(w){
 if(w.gullKit)return w.gullKit
 const wing=feathers(true),down=feathers(false)
 const geos=[-1,1].map(s=>{
  const list=[0,1,2,3,4].map(mode=>wingGeo(s,mode))
  const base=list.shift()
  base.morphAttributes.position=list.map(q=>q.attributes.position)
  base.morphAttributes.normal=list.map(q=>q.attributes.normal)
  return base
 })
 return w.gullKit={geos,wings:mat(0xffffff,.659,.024,{map:wing,bumpMap:wing,bumpScale:.0018,side:T.DoubleSide}),
  body:mat(0xffffff,.715,.041,{map:down,bumpMap:down,bumpScale:.0026}),
  ivory:mat(0xf4f3ea,.682,.073),black:mat(0x151817,.254,.198),yellow:mat(0xeb9627,.367,.12),
  red:mat(0xb22f18,.451,.013),pink:mat(0xc38362,.617,.041),iris:mat(0xf8c34c,.314,.144)}
}
function leg(root,s,m){
 const shank=group(root,s*.031,-.056,.044)
 const toe=group(shank,0,-.153,.006)
 const skin=m.pink
 pipe(shank,[[0,0,0],[.003*s,-.062,.029],[0,-.15,.006]],.0083,skin,11,6)
 oval(shank,0,-.064,.027,.011,.014,.013,skin,9)
 for(let j=-1;j<=1;j++){
  const x=.033*j,z=j?-.051:-.067
  pipe(toe,[[0,0,.007],[x*.617,-.003,z*.51],[x,-.006,z]],.0048,skin,6,5)
  pipe(toe,[[x,-.006,z],[x*1.02,-.009,z-.008]],.00217,m.black,5,5)
  if(j===0)continue
  const web=new T.BufferGeometry()
  web.setAttribute('position',new T.Float32BufferAttribute([0,-.003,.003,x,-.007,z,.012*j,-.006,-.047,0,-.007,-.067],3))
  web.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,.76,.47,.71,0,1],2))
  web.setIndex([0,1,2,0,2,3,0,2,1,0,3,2])
  const membrane=web.toNonIndexed()
  membrane.computeVertexNormals()
  web.dispose()
  mesh(toe,membrane,skin)
 }
 pack(toe)
 return (ground,wave)=>{
  shank.rotation.x=-1.613*(1-ground)+.057*wave*(1-ground)
  toe.rotation.x=(1-ground)*-1.339
  shank.rotation.z=s*.163*(1-ground)
 }
}
function head(root,m,i){
 const neck=group(root,0,.054,-.127)
 const forehead=group(neck,0,.034,-.077)
 const mask=group(forehead)
 loft(mask,crown,m.ivory)
 loft(mask,bills,m.yellow)
 const chin=group(forehead,0,-.017,-.074)
 const bill=group(chin,0,.017,.074)
 loft(bill,jawline,m.yellow)
 for(let s of [-1,1]){
  oval(mask,s*.0189,-.0079,-.094,.0022,.0027,.0081,m.black,11).rotation.y=s*.251
  oval(bill,s*.0121,-.031,-.146,.0034,.0071,.0068,m.red,12)
 }
 pack(mask);pack(bill)
 const eyes=[]
 const spot=mat(0xfffbda,.11,.031,{emissive:0xfff0d7,emissiveIntensity:.146})
 for(let s of [-1,1]){
  const eye=group(forehead,s*.0605,.018,-.033)
  eye.rotation.y=s*.734
  oval(eye,0,0,0,.0109,.0132,.0137,m.black,15)
  oval(eye,s*.0041,0,0,.0093,.0114,.0117,m.iris,15)
  oval(eye,s*.0073,0,0,.0069,.0081,.0083,m.black,14)
  oval(eye,s*.0131,.0039,-.0024,.0015,.0018,.0018,spot,8).castShadow=false
  eyes.push(eye)
 }
 return (t,yaw,pitch,bank,chatter)=>{
  neck.rotation.set(pitch*.458,yaw*.421,bank*.439,'YXZ')
  forehead.rotation.set(pitch*.531,yaw*.534,bank*.46,'YXZ')
  chin.rotation.x=-.585*chatter
  const blink=clip(((t+i*2.886)%4.113)/.163)
  for(const eye of eyes)eye.scale.y=1-.934*sin(blink*PI)
 }
}
function scarf(root,m,hue){
 const q=new Panorama()
 const cloth=mat(0xffffff,.713,.036,{vertexColors:true,side:T.DoubleSide})
 const r=(a,h)=>[.073*cos(a),.029+.034*h-.017*sin(a),-.143+.064*sin(a)]
 for(let j=0;j<24;j++){
  const a=j*TAU/24,b=a+TAU/24
  q.quad(cloth,hue,r(a,0),r(b,0),r(b,.731),r(a,.731))
  q.quad(cloth,0xfdedce,r(a,.731),r(b,.731),r(b,.828),r(a,.828))
  q.quad(cloth,hue,r(a,.828),r(b,.828),r(b,1),r(a,1))
 }
 q.quad(cloth,hue,r(-2.056,.377),r(-1.156,.377),[0,-.049,-.151])
 q.flush(root,{cast:false})
}
export function gull(w,i){
 const m=plumageKit(w),obj=group(w.live)
 obj.name='Чайка «'+gullNames[i]+'»'
 const air=group(obj)
 const body=group(air)
 loft(body,plumage,m.body)
 const face=head(air,m,i)
 const wings=m.geos.map(g=>mesh(air,g,m.wings))
 const feet=[leg(air,-1,m),leg(air,1,m)]
 const tail=group(air,0,.011,.136)
 for(let j=-4;j<=4;j++){
  const fan=oval(tail,.012*j,0,.082,.026,.006,.107-.0011*abs(j),m.ivory,11)
  fan.rotation.set(.089,j*.043,j*.021)
 }
 pack(tail)
 scarf(air,m,glazes[i][2])
 let yaw=0,aim=0,pitch=0,flap=.386,fold=0
 let active=false,bank=0
 const up=V(0,1,0),local=V()
 function pose(q,observer,t,dt,hit){
  const [x,y,z]=q.p
  const n=observer.distanceToSquared({x,y,z})
  obj.visible=n<(w.quality===0?36:68)**2
  if(!obj.visible){active=false;return}
  const move=clip(1-q.rest),glide=clip((q.speed-3.116)*.71)
  const f=1-.731*glide*smooth((sin(t*1.461+i)+.327)*1.782)
  const stroke=sin(t*23.081+3.379*i)
  const lunge=hit?sin(PI*clip((t-hit.time)/.31)):0
  if(!active){yaw=q.yaw;fold=q.rest;active=true}
  const target=q.rest>.23?i===0?-.491:.593:q.yaw
  yaw+=clip(turn(yaw,target)*(1-exp(-12.72*dt)),-dt*4.838,dt*4.838)
  fold=damp(fold,q.rest,12.473,dt)
  flap=damp(flap,move*f,9.824,dt)
  bank=damp(bank,q.bank*move,8.274,dt)
  obj.position.set(x,y+.017*stroke*flap,z)
  obj.rotation.y=yaw
  air.rotation.set(q.pitch*.733*move+.053*flap*stroke,0,bank,'YXZ')
  local.copy(observer).sub(obj.position).applyAxisAngle(up,-yaw)
  const watching=fold*clip((6.41-Math.sqrt(n))*.292)
  const turnTo=clip(-atan2(local.x,-local.z),-1.189,1.189)
  aim=damp(aim,turnTo*watching+.14*sin(t*2.9+i)*fold,9.661,dt)
  pitch=damp(pitch,-.572*air.rotation.x+fold*.234*sin(t*1.973+1.4*i)-.316*lunge,11.331,dt)
  const time=hit?t-hit.time:9
  face(t,aim,pitch,-bank*.876,max(lunge,sin(PI*clip(time/.59))))
  for(let k=0;k<2;k++){
   const motor=wings[k].morphTargetInfluences
   const brake=clip((2.431-q.speed)*.453)*move
   const a=flap*(1-brake)*(1-fold),v=stroke+.112*bank*(k?1:-1)
   motor[0]=clip(v)*a
   motor[1]=clip(-v)*a
   motor[2]=fold
   motor[3]=brake*(1-fold)
   feet[k](clip(fold+.381*brake),stroke)
  }
  tail.rotation.x=.233*fold-.112*stroke*flap-.271*q.pitch
  tail.rotation.y=-.419*bank
  tail.scale.x=1+.406*clip((3.112-q.speed)/2.415)
 }
 return {obj,pose}
}
