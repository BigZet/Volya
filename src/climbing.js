// A bar face has a fixed outward normal. Write its coordinates in
// metres so a length of net can be used on both sides, at any yaw.
import {Vector3,MathUtils} from 'three'
import {localTo} from './airspace'
const {abs,atan2,sin,cos,hypot,min,max,exp,PI}=Math
const {clamp,smoothstep}=MathUtils
const shortest=t=>atan2(sin(t),cos(t))
const reach=[.095,.086,.086,.086,.086,.102]
const cadence=[.558,.481,.449,.534,.551,.472]
const stride=[.124,.094,.078,.106,.114,.098]
const perch='Прутья клетки'
export const meshFace=(x,z,nx,nz,width,bottom,top,label=perch,kind='bars')=>({x,z,nx,nz,width,bottom,top,label,kind,yaw:atan2(nx,nz)})
const cage=[
 meshFace(-.938,3.151,1,0,1.495,.965,2.597),
 meshFace(.938,3.151,-1,0,1.495,.965,2.597),
 meshFace(0,3.941,0,-1,1.757,.965,2.597),
 meshFace(-.676,2.358,0,1,.48,.965,2.597),
 meshFace(.676,2.358,0,1,.48,.965,2.597),
 meshFace(0,2.366,0,1,.88,1.129,2.267,'Прутья дверцы')
]
cage[5].door=true
const outside=[
 meshFace(-.962,3.151,-1,0,1.485,.96,2.65),
 meshFace(.962,3.151,1,0,1.485,.96,2.65),
 meshFace(0,3.96,0,1,1.754,.96,2.65),
 meshFace(-.678,2.333,0,-1,.477,.96,2.65),
 meshFace(.678,2.333,0,-1,.477,.96,2.65)
]
const side=(p,m)=>(p.x-m.x)*m.nz-(p.z-m.z)*m.nx
const inset=(m,y)=>m.slope?(y-m.bottom)*m.slope:0
const point=(m,x,y,r,out)=>out.set(m.x+x*m.nz+m.nx*(r+inset(m,y)),y,m.z-x*m.nx+m.nz*(r+inset(m,y)))
const half=m=>max(0,m.width*.5-.056)
function roomFor(f,p){
 const h=f.height*.851,r=.054
 if(p.y<f.limits[1]||p.y+h>f.limits[4]||p.y+.008<f.world.terrain?.(p.x,p.z))return false
 for(const b of localTo(f.boxes,p,.08)){
  if(f.rods.has(b)||b[4]<=p.y+.012||b[1]>=p.y+h)continue
  if(p.x+r>b[0]&&p.x-r<b[3]&&p.z+r>b[2]&&p.z-r<b[5])return false
 }
 return true
}
export function climbTarget(f,cam,manual=false){
 if(f.seat?.cling||f.dock||f.launching||f.surf)return null
 const ls=f.world.climbFaces
 const own=!f.zone&&abs(f.p.x)<1.64&&abs(f.p.z-3.15)<1.524&&abs(f.p.y-1.742)<1.367
 if(!own&&!ls?.length)return null
 const p=f.p,d=cam?.getWorldDirection(new Vector3())||f.headingVector
 const gap=reach[f.b],range=manual?.813:f.fly?.622:.487
 if(d.y<-.768)return null
 let best=null,score=Infinity
 function examine(m){
  if(m.door&&f.doorOpen)return
  const depth=(p.x-m.x)*m.nx+(p.z-m.z)*m.nz-inset(m,p.y)
  if(depth<.007||depth>range+gap)return
  const along=side(p,m),span=half(m)
  if(abs(along)>span+range*.87)return
  const facing=-(d.x*m.nx+d.z*m.nz)
  if(facing<(manual?.48:.683))return
  const landing=along+(d.x*m.nz-d.z*m.nx)*depth/max(.5,facing)
  if(abs(landing)>span+(manual?.184:.116))return
  const u=clamp(landing,-span,span)
  const low=m.bottom,high=m.top-f.height*.988
  if(high<=low)return
  const y=clamp(p.y+clamp(depth*d.y,-.122,.194),low,high)
  if(y-p.y>range*.73||p.y-y>range*.54)return
  const q=point(m,u,y,gap,new Vector3())
  const distance=q.distanceTo(p)
  if(distance>range||!roomFor(f,q))return
  const price=distance+1.314*(1-facing)+abs(along-u)*.74
  if(price>=score)return
  score=price
  best={q,distance,grip:gap,cling:m,label:m.label,hint:q.clone().add(new Vector3(-m.nx*gap,f.height*.68,-m.nz*gap))}
 }
 if(own&&f.caged)for(const m of cage)examine(m)
 if(own&&f.doorOpen)for(const m of outside)examine(m)
 if(ls)for(const m of ls)examine(m)
 return best
}
export function grasp(f,s){
 const a=f.drive
 s.step=null;s.x=side(f.p,s.cling)
 a.climb=1;a.gripDistance=s.grip
 a.grabPhase=a.grabX=a.grabY=0
 f.ground=f.p.y
 f.on('cling',s.label)
}
const pend=new Vector3()
function prepareStep(f,s,k){
 const m=s.cling,move=clamp(k.forward||0,-1,1),sideways=clamp(k.right||0,-1,1)
 const mag=hypot(move,sideways)
 if(mag<.094)return
 const dx=sideways/mag,dy=move/mag,b=f.b
 const h=stride[b],speed=k.run?1.197:1
 const a=f.drive
 const u=clamp(s.x+dx*h*.59,-half(m),half(m))-s.x
 const v=clamp(f.p.y+dy*h,m.bottom,m.top-f.height*.988)-f.p.y
 const length=hypot(u,v)
 if(length<.002)return
 const n=length/h
 s.step={length:cadence[b]*clamp(n/hypot(dx*.59,dy),.71,1)/(speed*clamp(mag,.63,1)),start:s.x,feet:f.p.y,dx:u,dy:v,at:0}
 a.grabX=u/length;a.grabY=v/length
}
export function climbStep(f,s,dt,k){
 const a=f.drive,m=s.cling
 if(k.down||m.door&&f.doorOpen){
   f.unseat()
   f.fly=true;f.flaps=0;f.grace=0;f.glide=.73
   f.v.set(m.nx*.313,-.287,m.nz*.313)
   return false
 }
 s.time+=dt
 if(s.time>.115&&!s.step&&k.forward>.26&&m.crest&&f.p.y>=m.top-f.height*.988-.002&&s.time>=(s.crestAt||0)){
  const q=new Vector3(...m.crest)
  s.crestAt=s.time+.43
  if(q.distanceTo(f.p)<1.76&&roomFor(f,q)&&f.settle(m.crest,null,{vault:true,q,label:m.label}))return true
 }
 if(s.time>.114&&!s.step)prepareStep(f,s,k)
 const c=s.step
 if(c){
  const before=c.at,r=c.at=min(1,c.at+dt/c.length)
  // Pull the centre of mass through the planted beak. The second
  // leg then catches up before the head reaches for the next bar.
  const part=.789*smoothstep(r,.23,.571)+.211*smoothstep(r,.45,.79)
  const side=c.start+part*c.dx
  point(m,side,c.feet+part*c.dy,s.grip,pend)
  if(roomFor(f,pend)){
   s.x=side;f.p.copy(pend);a.grabPhase=r
   if(before<.253&&r>=.253)f.on('grip',m.kind)
   if(before<.663&&r>=.663)f.on('hook',m.kind)
   if(r===1)s.step=null
  }else s.step=null
 }
 if(!s.step)a.grabX=a.grabY=a.grabPhase=0
 f.heading=shortest(f.heading+clamp(shortest(m.yaw-f.heading)*(1-exp(-19*dt)),-dt*9.1,dt*9.1))
 f.v.set(0,0,0);f.ground=f.p.y
 f.energy=min(1,f.energy+dt*(s.step?.063:.228))
 f.walk=f.fast=false;f.land=f.lean=f.brake=f.speed=f.glide=f.dash=f.rise=f.draft=f.flare=0
 a.climb=1;a.gripDistance=s.grip
 a.impact*=exp(-dt*12.6)
 a.across=a.along=a.supportRadius=a.strideSpeed=a.rate=a.path=a.brake=a.cruise=0
 a.span=a.reach=1
 a.look=clamp(shortest(f.yaw-f.heading+f.orbit),-1.111,1.111)
 return true
}
