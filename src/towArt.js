import * as T from 'three'
import {V,C,TAU,grid,mesh,group,oval,mat,ring,tex,canvasTex,stitch} from './geo'
import {kiteAt,kites,cable,clamp01} from './towRules'
import {heights} from './flight'

const {cos,sin,PI}=Math
function silk(n){
 const [,,,main,trim]=kites[n]
 return tex('koinobori'+n,()=>canvasTex(768,512,(c,w,h)=>{
  const base='#'+C(main).getHexString(),ink='#'+C(trim).getHexString()
  const wash=c.createLinearGradient(0,0,w,0)
  wash.addColorStop(0,ink);wash.addColorStop(.26,base);wash.addColorStop(.5,ink);wash.addColorStop(.97,base)
  c.fillStyle=wash;c.fillRect(0,0,w,h)
  const disk=(x,y,r,d,paint)=>{
   c.beginPath();c.ellipse(x,y,r,d,0,0,TAU);c.fillStyle=paint;c.fill()
  }
  for(let i=10;i>=0;i--){
   let x=231+50*i
   for(let j=-1;j<11;j++){
    const y=64*j+(i%2?32:0)
    disk(x,y,60,35,'#fce9ad');disk(x-2,y,56,31,(i*3+j)%5===0?ink:base)
    disk(x-2,y,46,25,'#4e0b2f3c');disk(x-2,y,39,20,base)
   }
  }
  for(let f of [-1,1]){
   c.save();c.translate(0,f===1?128:384);c.scale(1,f)
   disk(52,0,190,185,'#773429');disk(54,0,183,181,'#fff5ce')
   disk(51,0,177,177,base)
   for(let i=0;i<5;i++){
    c.save();c.translate(154,8);c.rotate(i*.31-.41)
    disk(20,0,35,6,'#ffd582');c.restore()
   }
   disk(106,14,68,67,'#ffb833');disk(104,14,61,60,'#2b1322')
   disk(104,14,54,53,'#fff8de');disk(93,20,40,39,'#141932')
   disk(114,39,12,12,'white');disk(80,6,6,6,'#609398')
   disk(43,-39,8,7,'#6a251e')
   c.restore()
  }
  for(let [x,tint,len] of [[0,'#fff0c4',13],[14,'#5e1b31',7],[22,'#ffaf3a',5],[722,'#fff4c2',10],[738,'#551729',19],[759,'#fddca2',9]]){
   c.fillStyle=tint;c.fillRect(x,0,len,h)
  }
  for(let i=0;i<h;i+=3){c.fillStyle='rgba(27,8,3,.052)';c.fillRect(0,i,w,1)}
  for(let i=0;i<w;i+=4){c.fillStyle='rgba(255,255,255,.075)';c.fillRect(i,0,1,h)}
 }))
}
// Two orthogonal travelling waves let the sleeve billow along its own
// length without moving the hoop. One pair of coefficients drives all fins.
function ripple(geo){
 const p=geo.attributes.position
 const poses=[]
 for(let k=0;k<2;k++){
  const shape=p.clone()
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),v=Math.max(0,(x+1.23)/2.86)
   shape.setXYZ(i,0,sin(6*v+PI*k*.5)*.24*v*v,cos(7*v+PI*k*.5)*.52*v*v)
  }
  poses.push(shape)
 }
 geo.morphTargetsRelative=true;geo.morphAttributes.position=poses
 return geo
}
export function flyingFish(w,n){
 const root=group(w.live),m=group(root),[,,,base,trim]=kites[n]
 const skin=mat(0xffffff,.53,.024,{side:T.DoubleSide,map:silk(n)})
 const edge=mat(0xffd26a,.34,.47)
 const fins=mat(0xffffff,.6,.11,{side:T.DoubleSide,vertexColors:true})
 const parts=[]
 function attach(geo,paint){
  const piece=mesh(m,ripple(geo),paint)
  piece.castShadow=false;parts.push(piece)
 }
 const skinGeo=stitch(grid(38,28,(u,v)=>{
  const a=(v-.25)*TAU
  const r=(.325+.189*sin(Math.sqrt(u)*PI*1.22)-.029*u)*(1+.017*sin(17*a+2*u))
  const flare=Math.pow(u,6),peak=Math.abs(sin(a))
  return [-1.23+u*2.39+flare*(.59*peak-.09),sin(a)*(r+.32*peak*flare),cos(a)*(r*.86-.09*flare)]
 }),38,28)
 attach(skinGeo,skin)
 for(let sign of [-1,1]){
  attach(grid(12,6,(u,v)=>{
   const h=Math.sin(PI*u)**.43
   return {p:[-.55+1.03*u+.25*v*h,-.20+.14*cos(u*3.1)-.39*v*h,sign*(.293+v*h*(.5+.026*sin(31*u)))],
    c:C(base).lerp(C(trim),v>.9||sin(31*u)>.69?1:v*.69)}
  }),fins)
 }
 attach(grid(16,6,(u,v)=>{
  const h=sin(u*PI)**.63
  return {p:[-.57+1.51*u+.25*v*h,.43-.167*u+.177*v*h+.011*sin(59*u),0],
   c:C(trim).lerp(C(base),v>.89||sin(59*u)>.735?0:.93-v*.4)}
 }),fins)
 const lip=ring(m,-1.23,0,0,.304,.024,edge,24)
 lip.rotation.y=Math.PI/2;lip.scale.set(.91,1.08,1)
 root.scale.setScalar(1.48)
 const p=[]
 return {root,at:p,show(now,mask,player){
   kiteAt(n,now,p)
   const d=(p[0]-player.x)**2+(p[1]-player.y)**2+(p[2]-player.z)**2
   root.visible=!(mask&1<<n)&&d<130**2
   if(!root.visible)return
   const t=(now%60000)*TAU/60000
   root.position.fromArray(p)
   root.rotation.set(cos(21*t+n)*.19,1.24+.19*sin(14*t+n),.079*sin(16*t-.4*n))
   const a=sin(57*t+n),b=cos(57*t+n)
   for(const body of parts){
    body.morphTargetInfluences[0]=a;body.morphTargetInfluences[1]=b
   }
 }}
}

const along=V(),lateral=V(),upright=V(),up=V(0,1,0),east=V(1,0,0),vec=V(),a=V(),b=V()
export function towLine(w,i){
 const n=40,k=8
 const thread=mat(0xffffff,.59,.071,{vertexColors:true,side:T.DoubleSide})
 const main=[0x239780,0xff7752,0x5979df][i],root=group(w.live)
 const body=grid(k,n,(u,v,j,s)=>({p:[0,0,0],c:s<4||s>n-4||s===19||s===21?0xffbe41:(j+s)%8<4?main:0xfff1bf}))
 const cord=mesh(root,body,thread)
 cord.castShadow=cord.receiveShadow=cord.frustumCulled=false
 const pos=body.attributes.position,norm=body.attributes.normal
 pos.setUsage(T.DynamicDrawUsage);norm.setUsage(T.DynamicDrawUsage)
 const knot=oval(root,0,0,0,.046,.048,.045,mat(0xe7571b,.38,.07),10)
 root.visible=false
 const low=w.zone===0
 function snap(v,who,g){
  const me=g.id===who.id
  v.copy(me?g.flight.p:who.actor.obj.position)
  const dir=me?g.flight.heading:who.actor.obj.rotation.y
  v.y+=heights[who.bird]*(me&&!g.flight.subject ? .21 : .414)
  v.x+=.057*sin(dir);v.z+=.057*cos(dir)
 }
 return {root,draw(g,l,A,B){
  snap(a,A,g);snap(b,B,g)
  along.subVectors(b,a)
  const d=along.length(),t=g.t,rest=cable[w.zone]*l[2]*.01
  if(d<.095||d>18){root.visible=false;return}
  root.visible=true
  root.position.copy(a)
  lateral.crossVectors(along,Math.abs(along.y)>.976*d?east:up).normalize()
  upright.crossVectors(lateral,along).normalize()
  const floor=Math.min(a.y,b.y)-Math.max(.06,g.world.waterLevel||0)
  const droop=Math.min(.42*Math.sqrt(Math.max(0,rest**2-d*d))+.032*d,Math.max(0,floor-.077),d*.32)
  const slack=clamp01(1.2-d/rest),thick=low?.0043:.007
  for(let s=0,h=0;s<=n;s++){
   const v=s/n,belly=4*v*(1-v)
   vec.copy(along).multiplyScalar(v)
   vec.y-=droop*belly
   vec.addScaledVector(lateral,belly*slack*(low?.029:.119)*sin(t*3.9-TAU*v))
   if(s===n/2){knot.position.copy(vec);knot.scale.setScalar(thick*2.95)}
   const r=thick*(s<4||s>n-4?1.31:1)
   for(let j=0;j<=k;j++,h++){
    const theta=TAU*j/k,c=cos(theta),q=sin(theta)
    const x=c*lateral.x+q*upright.x,y=c*lateral.y+q*upright.y,z=c*lateral.z+q*upright.z
    norm.setXYZ(h,x,y,z)
    pos.setXYZ(h,vec.x+x*r,vec.y+y*r,vec.z+z*r)
   }
  }
  thread.color.setHex(d>rest*1.79?0xff8456:0xffffff)
  pos.needsUpdate=norm.needsUpdate=true
 }}
}
