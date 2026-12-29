import * as T from 'three'
import {V,PI,TAU,grid,stitch,mesh,mat,group,oval,pipe,pack,ao,mix} from './geo'
import {clamp,relative,surface,smooth,shade,ease,rotate,SEA} from './rookeryRules'
import {painted,shellPaint,scalePaint} from './rookeryAtlas'

const {sin,cos,abs,pow}=Math
const tag=(thing,name)=>(thing.name=name,thing)
const piece=(g,name,x=0,y=0,z=0)=>tag(group(g,x,y,z),name)
const ivory=0xded7a5
function profile(t,points){
 const i=clamp(Math.floor(t),0,points.length-2),a=points[Math.max(0,i-1)],b=points[i],c=points[i+1],d=points[Math.min(points.length-1,i+2)]
 const q=t-i
 return b.map((v,k)=>v+.5*q*(c[k]-a[k]+q*(2*a[k]-5*v+4*c[k]-d[k]+q*(d[k]-a[k]+3*(v-c[k])))))
}
function shellPoint(a,r){
 const ax=sin(a)*r,az=-cos(a)*r
 const shape=1-.157*az-.109*az*az
 const tooth=.021*shade(.729,1,r)*Math.cos(24*a+.044)
 const arch=pow(1-r*r,.897)
 const keel=.014*arch*Math.exp(-137*ax*ax)
 const ridge=.0048*arch*cos(az*18.6-.41)
 const x=ax*(.382+tooth*.434)*shape
 const y=.119+.203*arch+keel+ridge+.013*cos(a)*r+.005*cos(4*a)*r*r
 const z=az*(.512+tooth*.783)+.043*pow(r,6)*Math.max(0,-cos(a))**7
 return [x,y,z]
}
function armor(body,m,adult){
 const n=adult?97:56,rows=adult?30:18
 const top=grid(n,rows,(u,v)=>{
  const a=u*TAU
  return {p:shellPoint(a,Math.max(v,.001)),uv:[.5+sin(a)*v*.499,.5+cos(a)*v*.499]}
 })
 mesh(body,stitch(top,n,rows),m.armor)
 const rim=grid(n,6,(u,v)=>{
  const a=u*TAU,[x,y,z]=shellPoint(a,1)
  const r=1+(sin(v*PI)*.012-v*v*.066)
  return [x*r,y+.0011-v*.037,z*r]
 })
 mesh(body,stitch(rim,n,6),m.cream)
 const plate=grid(n,10,(u,v)=>{
  const a=u*TAU,[x,y,z]=shellPoint(a,1)
  const r=(1-v)*.942
  return [x*r,.031+r*r*(y-.066)+.009*Math.cos(2*a)*r,z*r]
 })
 mesh(body,stitch(plate,n,10),m.belly)
 for(const s of [-1,1]){
  oval(body,s*.194,.134,-.305,.112,.063,.12,m.paddle,14)
  oval(body,s*.146,.105,.311,.114,.068,.121,m.paddle,12)
 }
 const tail=grid(10,9,(u,t)=>{
  const r=(1-t)*.038+.002
  return [r*cos(TAU*u),.094-.036*t+r*sin(u*TAU),.346+t*.192]
 })
 mesh(body,stitch(tail,10,9),m.belly)
}
function face(head,m,adult){
 const section=[
  [.155,.043,.041,-.028],[.086,.092,.073,-.015],[.024,.117,.091,-.001],[-.046,.127,.106,.007],
  [-.109,.121,.092,.004],[-.167,.091,.065,-.008],[-.205,.069,.043,-.021],[-.229,.028,.022,-.033],[-.238,.002,.003,-.042]
 ]
 const width=adult?36:24,rows=adult?26:19
 const headGeo=grid(width,rows,(u,v)=>{
  const a=(u+.5)*TAU,[z,rx,ry,h]=profile(v*(section.length-1),section)
  const top=cos(a),jaw=top<0?.85:1
  const p=[rx*sin(a),h+ry*top*jaw,z]
  return {p,uv:[u,1-v]}
 })
 mesh(head,stitch(headGeo,width,rows),m.face)
 oval(head,0,-.062,-.115,.096,.041,.092,m.belly,16)
 oval(head,0,-.051,-.035,.112,.038,.127,m.belly,14)
 for(const s of [-1,1]){
  pipe(head,[[s*.102,-.034,-.077],[s*.085,-.043,-.151],[s*.065,-.042,-.198],[s*.023,-.043,-.23],[-s*.003,-.046,-.235]],.0027,m.iris,14,7)
  pipe(head,[[s*.089,-.052,-.122],[s*.079,-.053,-.159],[s*.047,-.048,-.206],[0,-.052,-.224]],.0044,m.belly,10,6)
  const nostril=oval(head,s*.036,.005,-.197,.0072,.0053,.0095,m.iris,9)
  nostril.rotation.x=-.216;nostril.rotation.y=-s*.241
  const socket=oval(head,s*.104,.027,-.116,.022,.035,.032,m.iris,18)
  socket.rotation.y=s*.398
  const eye=piece(head,'eye'+s,s*.111,.028,-.12)
  eye.scale.setScalar(.81)
  eye.rotation.y=s*.364
  oval(eye,0,0,0,.0262,.0318,.032,m.eye,20)
  oval(eye,s*.018,.001,.001,.0117,.024,.0247,m.iris,18)
  oval(eye,s*.027,.006,-.009,.0041,.0038,.005,m.spark,10)
  pipe(head,[[s*.104,.058,-.084],[s*.119,.062,-.106],[s*.11,.056,-.133],[s*.092,.045,-.154]],.0066,m.fold,9,6)
 }
}
function paddle(root,m,side,front,adult){
 const arm=piece(root,(front?'front':'back')+side,side*(front?.241:.189),front?.118:.101,front?-.284:.321)
 const n=adult?18:12,k=adult?24:16
 const geo=grid(n,k,(u,v)=>{
  const a=(u+.5)*TAU
  const s=Math.sin(v*PI),wide=(.025*(1-v)+.003+Math.pow(Math.max(0,s),.68)*(front?.089:.093))*(1.128-.415*v)
  const y=cos(a),z=sin(a)
  const rise=front?-.095*sin(v*1.41)-.014*v:-.079*sin(v*1.92)
  const reach=front?.554*v-.054*v*v*v:.188*v+.054*Math.sin(v*2.67)
  const sweep=front?-.202*v+.321*v*v-.039*sin(PI*v):.258*v
  const h=(.014+.039*(1-v)**3+.004*s)*(1-v*.68)
  const x=side*(reach-(front?.214:.681)*wide*z*v)
  return {p:[x,rise+y*h+.0062*sin(a+.45)*v,sweep+wide*z],uv:[v,u]}
 },side<0)
 mesh(arm,stitch(geo,n,k),m.paddle)
 const edge=[]
 for(let i=0;i<k+1;i++){
  const p=V().fromBufferAttribute(geo.attributes.position,i*(n+1)+Math.floor(.25*n))
  edge.push(p.toArray())
 }
 pipe(arm,edge,.00378,m.cream,k,5)
 return arm
}
function tortoise(adult){
 const root=group(),m={
  armor:painted(shellPaint(adult),0xffffff,.526),
  face:painted(scalePaint(adult,true),0xffffff,.555),
  paddle:painted(scalePaint(adult,false),0xffffff,.602),
  cream:mat(adult?0xe5d497:0xd9d3b3),
  belly:mat(adult?0xd4bb82:0xb1b194),
  fold:mat(adult?0x75633d:0x606a5e),
  eye:mat(0x75603c,.29,.12),
  iris:mat(0x0e100f,.211,.098),
  spark:mat(0xe4f7ff,.108,.042)
 }
 const body=piece(root,'body')
 armor(body,m,adult);pack(body)
 const neck=piece(body,'neck',0,.159,-.357)
 oval(neck,0,-.017,-.081,.094,.084,.162,m.fold,14)
 for(let i=0;i<5;i++){
  const f=i/5,r=.083+.011*cos(PI*f)
  oval(neck,0,-.013,-.039-.123*f,r,.082,.026,m.fold,12)
 }
 pack(neck)
 const head=piece(neck,'face',0,.033,-.169)
 face(head,m,adult)
 // Each pupil closes independently of the surrounding mask.
 const eyes=head.children.filter(o=>o.name.startsWith('eye'))
 for(const eye of eyes){head.remove(eye);pack(eye)}
 pack(head);head.add(...eyes)
 for(const s of [-1,1])for(const front of [true,false])pack(paddle(body,m,s,front,adult))
 return root
}
export function chelonians(){
 let babies,mother
 function create(parent,adult,scale,phase=0){
  const source=adult?(mother??=tortoise(true)):(babies??=tortoise(false))
  const root=source.clone(true),body=root.getObjectByName('body'),head=root.getObjectByName('face'),neck=root.getObjectByName('neck')
  const eyes=[root.getObjectByName('eye1'),root.getObjectByName('eye-1')]
  const limb=[-1,1].map(s=>[s,root.getObjectByName('front'+s),root.getObjectByName('back'+s)])
  root.scale.setScalar(scale)
  const shadow=ao(parent,0,.013,0,1.34*scale,1.64*scale,.72)
  parent.add(root)
  let step=phase,turn=0,belly=0,sink=0,headYaw=0
  const anim={
   root,shadow,body,head,
   pose(v,t,dt,full=true){
    const q=v.q,water=clamp(+v.water||0),speed=clamp(v.speed||0),tilt=1-water
    const hide=clamp(v.hide||0)
    const rate=adult?1:1.55
    const motion=clamp(speed*(adult?4.5:2.48))
    step+=dt*(2.5*water+motion*rate*(water?4.03:9.55))
    const breath=Math.sin(t*2.03+phase),crawl=sin(step),drive=sin(step+.83)
    const yaw=v.yaw
    if(!full||!root.visible)root.position.fromArray(q)
    else root.position.lerp(V(...q),1-Math.exp(-dt*31))
    root.visible=!v.gone
    if(!root.visible){shadow.visible=false;return}
    const ahead=relative(q,yaw,0,0,.3*scale),right=relative(q,yaw,.3*scale,0,0)
    const gx=tilt*Math.atan2(surface(ahead[0],ahead[2])-surface(q[0],q[2]),.3*scale)
    const gz=tilt*Math.atan2(surface(right[0],right[2])-surface(q[0],q[2]),.3*scale)
    turn=rotate(turn,yaw,dt,19)
    root.rotation.set(clamp(gx,-.4,.4),turn,clamp(gz,-.4,.4),'YXZ')
    if(!full)root.rotation.y=turn=yaw
    shadow.position.set(q[0],surface(q[0],q[2])+.007,q[2])
    shadow.rotation.copy(root.rotation);shadow.rotateX(-PI/2)
    shadow.visible=water<.68&&q[1]>.19
    shadow.material.opacity=.642*(1-water)
    belly=ease(belly,v.flip?1:0,dt,8)
    sink=ease(sink,v.bury||0,dt,6.51)
    body.position.y=-.018+water*.029+.006*breath+motion*.018*Math.max(0,drive)+.27*belly+.212*Math.sin(belly*PI)-(adult?.032:.211)*sink
    body.rotation.z=(.061*motion+.018*water)*crawl+belly*PI
    body.rotation.y=motion*.097*crawl*tilt
    body.rotation.x=.021*motion*drive+.043*water*cos(step+.73)
    const look=sin(t*1.333+phase)*.134+sin(t*.673+phase)*.141
    headYaw=ease(headYaw,(v.look??look)+.11*drive,dt,8)
    neck.rotation.y=headYaw
    neck.rotation.x=.04+.124*breath+.144*motion*Math.max(0,drive)-.23*sink+.218*water
    neck.position.z=-.357+.155*hide+.021*cos(step)*motion
    head.rotation.x=-.074+.046*Math.cos(t*3.13+phase)
    const blink=1-shade(.984,1,cos(t*.91+phase))
    eyes.forEach(eye=>eye.scale.y=.108+.716*blink*(1-hide*.93))
    for(const [s,front,rear] of limb){
     const beat=step+(s<0?PI:0),swing=cos(beat),lift=Math.max(0,sin(beat))
     const reach=Math.max(.086,motion)
     const stroke=.637*reach+.136
     front.rotation.y=s*(.038+tilt*stroke*swing+water*.533*cos(step)+.74*hide+.065*breath)
     front.rotation.z=s*(.032+tilt*.378*lift*reach+water*.579*sin(step)+belly*.719*sin(beat*2.25))
     front.rotation.x=-.154*motion*swing+water*.237*sin(step-.5)
     rear.rotation.y=s*(.021-.436*swing*reach-.295*hide+(adult?.285*sink*sin(t*4.06+s):0))
     rear.rotation.z=s*(.037+.252*reach*(1-lift)-water*.361*sin(step+.82))
     rear.rotation.x=-.018+water*.233*cos(step-.23)
    }
   }
  }
  root.visible=false
  return anim
 }
 return {create}
}
