import {localTo} from './airspace'
import {clamp} from './shared'
const wrapped=v=>Math.atan2(Math.sin(v),Math.cos(v))

const {abs,min,max,hypot,sin,cos,atan2,atan,PI}=Math
export function clearPlane(d){
 d.grade=d.rodYaw=d.groundRoll=d.groundPitch=d.lipYaw=0
 d.lip=.35
}
// Read the actual support instead of inferring its shape from the
// visual model. The same six local coordinates go over the wire, so
// feet on remote birds never need to query a different scene's BVH.
function branchPlane(a,delta,t,yaw,range){
 if(!delta)return
 let raw=wrapped(atan2(-delta.z,delta.x)-yaw)
 const flip=abs(raw)>PI/2
 if(flip)raw=wrapped(raw+PI)
 const across=hypot(delta.x,delta.z)
 const grade=atan2(flip?-delta.y:delta.y,max(across,1e-5))
 a.grade=grade;a.rodYaw=raw
 a.groundRoll=grade*cos(raw);a.groundPitch=grade*sin(raw)
 const edge=min(.35,max(0,range*min(1-t,t)))
 if(edge<.35){
  a.lip=edge
  a.lipYaw=wrapped(raw+(flip===(t<.5)?-PI/2:PI/2))
 }
}
const horizontal={x:1,y:0,z:0}
// Ignore seams between coplanar pieces of a tabletop. Look just past
// each boundary before marking an edge that a toe could actually curl over.
function edgeAt(f,box,p){
 const a=f.drive,x=p.x,z=p.z,y=box[4]
 const left=x-box[0],right=box[3]-x,north=z-box[2],south=box[5]-z
 if(min(left,right,north,south)>.35)return
 const near=localTo(f.boxes,p,.41)
 let axis=0
 for(let k=0;k<4;k++){
   const d=max(0,k===0?north:k===1?right:k===2?south:left)
   if(d>=a.lip)continue
   const xx=x+(k===1?d+.009:k===3?-d-.009:0)
   const zz=z+(k===2?d+.009:k===0?-d-.009:0)
   let seam=false
   for(const b of near){
    if(b===box||abs(b[4]-y)>.006||f.rods.has(b))continue
    if(b[0]<=xx&&b[3]>=xx&&b[2]<=zz&&b[5]>=zz){seam=true;break}
   }
   if(seam)continue
   axis=k;a.lip=d
 }
 if(a.lip<.35)a.lipYaw=wrapped(-axis*(PI/2)-f.heading)
}
export function readPlane(f){
 // A directed hop reserves the target before the legs unload. Keep
 // reading the departure support until both feet have actually left.
 const dock=f.dock?.crouch?null:f.dock
 const a=f.drive,q=dock?.choice||f.seat
 clearPlane(a)
 if(q?.cling||q?.ceiling||a.invert>.1||a.climb>.16)return
 if(q?.line){
  const line=q.line
  branchPlane(a,line.delta,q.t??.5,f.heading,line.width||line.delta.length())
  return
 }
 const p=dock?.to||f.p
 const rod=f.perched
 if(rod&&!rod.id&&rod.length>=6){
  const len=rod[3]-rod[0]
  branchPlane(a,horizontal,clamp((p.x-rod[0])/len,0,1),f.heading,len)
  return
 }
 if(f.fly&&!dock&&a.landingTime>.215)return
 const under=dock?.to?.y??(f.fly?f.ground:p.y)
 const near=localTo(f.boxes,p,.134)
 let hit=null,best=-1
 for(const b of near){
  if(abs(under-b[4])>.007||f.rods.has(b))continue
  const gap=min(p.x-b[0],p.z-b[2],b[3]-p.x,b[5]-p.z)
  if(gap<-.063||gap<=best)continue
  hit=b;best=gap
 }
 if(hit?.leaf){hit.leaf.plane(a,p,f.heading);return}
 if(hit){edgeAt(f,hit,p);return}
 const surface=f.world.terrain
 if(!surface||abs(under-surface(p.x,p.z))>.011)return
 const r=.123*f.height
 const dx=(surface(p.x+r,p.z)-surface(p.x-r,p.z))/(r*2)
 const dz=(surface(p.x,p.z+r)-surface(p.x,p.z-r))/(r*2)
 if(!Number.isFinite(dx+dz))return
 a.groundRoll=clamp(atan(dx*cos(f.heading)-dz*sin(f.heading)),-.618,.618)
 a.groundPitch=clamp(atan(-dx*sin(f.heading)-dz*cos(f.heading)),-.618,.618)
}
