import {bound,ease,flatGap,shortest,heading,lead,axleAt,trolleyLength} from './raidRules.js'

// Furniture footprints in the living room. The gaps under the table
// remain passable for the vacuum, but not the low shelves or chair legs.
export const furniture=[
 [-5.496,1.864,-4.485,3.588],[-5.458,-2.841,-4.657,.582],
 [-4.47,-4.16,-3.824,-3.318],[-3.475,-4.414,-1.421,-3.831],
 [-3.637,-.546,-2.567,1.033],[-2.121,-1.061,-1.034,1.515],
 [-3.603,3.715,-1.522,4.491],[-1.056,2.229,1.062,4.063],
 [4.041,3.746,5.297,4.468],[1.281,3.766,2.169,4.394],
 [4.464,-.391,5.484,.746],[4.586,-3.74,5.461,-.392],[2.229,-4.477,5.467,-3.681],
 [3.443,-3.068,3.861,-2.636],
 [1.681,-.852,2.205,-.336],[1.677,.284,2.202,.787],
 [3.674,-.862,4.216,-.322],[3.669,.276,4.222,.814],
 [2.713,-1.703,3.241,-1.153]
]
for(const x of [2.356,3.595])for(const z of [-.957,.901])furniture.push([x-.056,z-.056,x+.056,z+.056])
export const groundMarks=[
 {x:-2.447,z:-2.449,w:.731,d:1.289,rot:.048},
 {x:.606,z:-1.153,w:1.29,d:.639,rot:-.022},
 {x:2.387,z:1.649,w:1.467,d:.716,rot:-.031}
]
export const inPaper=(q,presses)=>groundMarks.some((p,i)=>!presses?.[i].done&&Math.abs(p.x-q[0])<p.w*.5&&Math.abs(p.z-q[2])<p.d*.5)
export const floorAt=(x,z)=>x> -4.448&&x<-.751&&z> -2.405&&z<1.981?.018:.003
export const wheelRadius=.287
const catRadius=.151
export function clearFloor(q,r=wheelRadius){
 const x=q[0],z=q[2]
 if(x< -5.443+r||x>5.459-r||z< -4.454+r||z>4.429-r)return false
 return !furniture.some(b=>{
  const dx=x-bound(x,b[0],b[2]),dz=z-bound(z,b[1],b[3])
  return dx*dx+dz*dz<r*r
 })
}
export function displace(q,dx,dz,r=wheelRadius){
 let hit=false
 let x=bound(q[0]+dx,-5.443+r,5.459-r),z=bound(q[2]+dz,-4.454+r,4.429-r)
 if(x!==q[0]+dx||z!==q[2]+dz)hit=true
 for(const b of furniture){
  if(x+r<b[0]||x-r>b[2]||z+r<b[1]||z-r>b[3])continue
  const mx=x-bound(x,b[0],b[2]),mz=z-bound(z,b[1],b[3])
  const d=Math.hypot(mx,mz)
  if(d>=r)continue
  hit=true
  if(d>.00001){x+=mx*((r+.001)/d-1);z+=mz*((r+.001)/d-1)}
  else{
   const sides=[x-b[0],z-b[1],b[2]-x,b[3]-z]
   const side=sides.indexOf(Math.min(...sides))
   if(side===0)x=b[0]-r-.001
   if(side===1)z=b[1]-r-.001
   if(side===2)x=b[2]+r+.001
   if(side===3)z=b[3]+r+.001
  }
 }
 q[0]=x;q[2]=z
 return hit
}
export function floorPoint(pos,r=.08){
 const q=pos.slice()
 displace(q,0,0,r)
 if(!clearFloor(q,r-.001)){
  for(let n=1;n<14;n++)for(let i=0;i<20;i++){
   const a=i*Math.PI*.1,v=[q[0]+Math.cos(a)*n*.118,.01,q[2]+Math.sin(a)*n*.118]
   if(clearFloor(v,r)){v[1]=floorAt(v[0],v[2]);return v}
  }
 }
 q[1]=floorAt(q[0],q[2])
 return q
}
export function roadOpen(a,b,r=wheelRadius){
 const n=Math.max(1,Math.ceil(flatGap(a,b)/.088))
 for(let i=1;i<=n;i++){
  const t=i/n
  if(!clearFloor([a[0]+(b[0]-a[0])*t,0,a[2]+(b[2]-a[2])*t],r))return false
 }
 return true
}
// Static neighbour lists support both the cat's chase and the passenger's
// map. The path never cuts a corner through the legs of a chair.
const caches=new Map()
function roadGrid(r){
 let grid=caches.get(r)
 if(grid)return grid
 const width=72,height=59,total=width*height,step=.151
 const points=Array.from({length:total},(_,k)=>[-5.387+step*(k%width),.02,-4.401+step*Math.floor(k/width)])
 const free=points.map(p=>clearFloor(p,r))
 const edges=points.map((q,id)=>{
  const out=[]
  if(free[id])for(const dx of [-1,0,1])for(const dz of [-1,0,1]){
   const k=id+dx+dz*width
   if(!free[k]||k===id||dx&&dz&&(!free[id+dx]||!free[id+dz*width]))continue
   out.push(k)
  }
  return out
 })
 const nearest=q=>{
  const index=Math.round((q[0]+5.387)/step)+Math.round((q[2]+4.401)/step)*width
  if(free[index])return index
  let best=Infinity,at=-1
  for(let i=0;i<total;i++)if(free[i]){
   const x=points[i][0]-q[0],z=points[i][2]-q[2],d=x*x+z*z
   if(d<best){best=d;at=i}
  }
  return at
 }
 grid={nearest,points,edges,total,field:new Int32Array(total),queue:new Int32Array(total)}
 caches.set(r,grid)
 return grid
}
export function floorRoute(a,b,cat=false){
 const r=cat?catRadius:wheelRadius+.018
 if(roadOpen(a,b,r))return [a,b]
 const {nearest,points,edges,field,queue}=roadGrid(r)
 const start=nearest(a),finish=nearest(b)
 let left=0,right=1
 queue[0]=start;field.fill(-1);field[start]=start
 while(left<right&&field[finish]===-1){
  const at=queue[left++]
  for(const k of edges[at])if(field[k]===-1){
   field[k]=at
   queue[right++]=k
  }
 }
 if(field[finish]===-1)return [a]
 let route=[points[finish]],last=finish
 while(last!==start){
  last=field[last]
  route.push(points[last])
 }
 route.reverse();route.push(b)
 const good=[a]
 let index=0
 while(index<route.length){
  let j=route.length-1
  while(j>index&&!roadOpen(good.at(-1),route[j],r))j--
  good.push(route[j]);index=j+1
 }
 return good
}
export const driveInput=(bits)=>[
 ((bits&2)?1:0)-((bits&1)?1:0),
 ((bits&4)?1:0)-((bits&8)?1:0),
 !!(bits&16)
]
// A free pin under the chassis lets a loaded dolly swing out of tight
// corners. Its wheels follow the old contact patch, with a centering
// spring to keep reversing possible in the narrow corridor by the sofa.
function trailer(ride,prev,dt,now){
 const current=shortest(heading(prev,ride.q)-ride.yaw)
 let hinge=ease(current,0,ride.v<0?5.8:2.55,dt)
 const slot=a=>lead(ride.q,ride.yaw+a,0,0,-trolleyLength)
 const room=a=>clearFloor(slot(a),.188)
 if(!room(hinge)){
  for(let i=1;i<=29;i++){
   const step=i*.108
   const near=hinge>0?hinge-step:hinge+step,far=2*hinge-near
   if(room(near)){hinge=near;break}
   if(room(far)){hinge=far;break}
  }
 }
 ride.hitch=shortest(hinge)
 const q=slot(hinge),delay=ride.jump+142-now
 const pulse=delay>0?.109*Math.sin(bound(1-delay/426)*Math.PI):0
 ride.axle=floorAt(q[0],q[2])+pulse
 ride.roll=shortest(ride.roll-ride.v*dt*Math.cos(hinge)/.047)
}
export function steer(ride,now,dt,command,cans,presses){
 const previous=axleAt(ride)
 const [axis,gas,brake]=command
 const loaded=1-.056*cans
 const dir=brake||ride.brake>now?0:gas
 const pace=dir>0?1.357:-.853
 ride.v=ease(ride.v,dir?pace*loaded:0,brake?13:dir?3.019:5,dt)
 ride.w=ease(ride.w,-axis*(2.397-.412*Math.abs(ride.v)),9.18,dt)
 ride.yaw=shortest(ride.yaw+ride.w*dt)
 const vx=-Math.sin(ride.yaw)*ride.v*dt,vz=-Math.cos(ride.yaw)*ride.v*dt
 const hit=displace(ride.q,vx,vz)
 const force=hit?Math.abs(ride.v):0
 if(hit)ride.v*=.629
 const lift=ride.jump>now?.143*Math.sin(bound(1-(ride.jump-now)/426)*Math.PI):0
 ride.q[1]=floorAt(ride.q[0],ride.q[2])+lift
 trailer(ride,previous,dt,now)
 const paper=inPaper(ride.q,presses)&&!lift,speed=Math.abs(ride.v)
 const heat=(speed>.882?.296:speed>.525?.032:-.197)+(paper&&speed>.255?.354:0)
 ride.heat=bound(ride.heat+heat*dt)
 return {hit,force,paper}
}
