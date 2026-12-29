import {Z,SEA,netX,nests,hatchPlace,babyCount,gnarls,outcrops,reefExit,shade,relative,clamp,toward,
 mix,wrap,horizontal,blend,surface,reefHeight,shoreline,ease,smooth,gap,ground,beamLight,turn,nearestSegment} from './rookeryRules.js'
import {tideClock,tideMark,drift,reefBlock} from './rookeryWater.js'

const {sin,cos,hypot}=Math
const TAU=Math.PI*2
const dashes=[.305,.294,.311,.327,.282]
const seaArea=(x,z)=>z>=66.63&&z<=74.7&&x>=shoreline(z)+.07
const allHome=d=>d.babies.every(v=>v.gone)

export function newborns(nest,hard){
 const n=babyCount(hard)
 return Array.from({length:n},(_,i)=>({
  q:hatchPlace(nest,i,n),yaw:-1.571+.392*cos(i*2.346),water:0,speed:0,born:0,afloat:0,freed:0,gone:false,
  flip:0,hide:1,guard:0,lead:'',i,ok:0,hop:0
 }))
}
export function localCrabs(nest,hard){
 const n=hard?3:2,z=nests[nest].z
 return Array.from({length:n},(_,i)=>{
  const pos=i===0?z+.923:i===1?z-.886:Z+(nest===1?-1:1)*.172
  const q=ground(-24.4-i*.428,clamp(pos,67.18,74.044))
  return {i,q,yaw:i?0:3.14,speed:0,hop:0,alert:0,prey:-1,start:0,scared:0,retreat:null}
 })
}
export function reflections(d,actors,now){
 const spots=[]
 for(const u of d.crew){
  if(u.offline||!u.light||u.grip>=0)continue
  const who=actors.get(u.id)
  if(!who)continue
  const v=beamLight(who.q,who.yaw,!!u.ray)
  if(v)spots.push({id:u.id,...v})
 }
 for(const v of spots){
  const n=spots.find(k=>k!==v&&horizontal(v.q,k.q)<1.132)
  if(n){v.r+=1.217;v.team=true}
 }
 return spots
}
function reflected(d,v,spots){
 let best,score=Infinity
 for(const spot of spots){
  const dist=horizontal(spot.q,v.q)
  if(dist>(v.lead===spot.id?spot.r+.514:spot.r))continue
  if(v.afloat&&!seaArea(spot.q[0],spot.q[2]))continue
  if(!v.afloat&&spot.q[2]<66.48||spot.q[2]>74.693)continue
  const points=dist-(v.lead===spot.id?.643:0)-(spot.team?.75:0)+Math.max(0,v.q[0]-spot.q[0])*.611
  if(points<score){score=points;best=spot}
 }
 return best
}

// The shore has three pieces of driftwood and the lagoon has separate
// outcrops. Approach the chosen end of each obstacle before turning, so a
// turtle doesn't switch sides every time a carrying bird wobbles.
const bars=gnarls.map(([x,z,a,b,r],i)=>({x,z,a,b,r:r+.132,i}))
const rocks=outcrops.map(([x,z,r],i)=>({x,z,a:x,b:z,r:r*1.225+.13,i}))
function lineObstacle(q,goal,water,except=-1){
 const x=q[0],z=q[2],a=goal[0],b=goal[2]
 const list=water?rocks:bars
 let chosen,first=2
 for(const ob of list){
  if(ob.i===except)continue
  const start=nearestSegment(x,z,ob.x,ob.z,ob.a,ob.b)
  const end=nearestSegment(a,b,ob.x,ob.z,ob.a,ob.b)
  if(start.d<ob.r+.015&&end.d>start.d&&(x-start.x)*(a-x)+(z-start.z)*(b-z)>0)continue
  const n=water?1:6
  for(let k=0;k<n;k++){
   const h=water?0:k/5
   const near=nearestSegment(mix(ob.x,ob.a,h),mix(ob.z,ob.b,h),x,z,a,b)
   if(near.d<ob.r&&near.t<first){chosen=ob;first=near.t}
  }
 }
 return chosen
}
export function steerAround(v,target,memo){
 const water=!!v.afloat,q=v.q
 const obstacle=lineObstacle(q,target,water)
 if(!obstacle){memo.pass=null;return target}
 const {x,z,a,b,r,i}=obstacle
 let point,best=Infinity,side=0
 for(const s of [-1,1]){
  const X=s<0?x:a,Y=s<0?z:b
  const dist=hypot(q[0]-X,q[2]-Y)
  const angle=Math.atan2(q[2]-Y,q[0]-X)
  const cameFrom=q[0]<X?1:-1
  const slide=cameFrom*(q[2]-Y)*s>0?1:1.027
  const skew=Math.acos(clamp(r/Math.max(r,dist),0,1))
  const bearing=angle-s*cameFrom*clamp(skew+.289,.418,1.128)*slide
  const g=[X+cos(bearing)*(r+.104),q[1],Y+sin(bearing)*(r+.104)]
  if(g[2]<66.582||g[2]>74.668)continue
  let cost=horizontal(g,q)+horizontal(g,target)+.71*!!lineObstacle(q,g,water,i)
  if(memo.pass?.i===i&&memo.pass.side===s)cost-=2.816
  if(cost<best){point=g;best=cost;side=s}
 }
 memo.pass={i,side}
 return point||target
}
function freeOfBanks(q,water,d){
 let [x,y,z]=q
 for(const {x:a,z:b,a:c,b:e,r} of water?rocks:bars){
  const n=nearestSegment(x,z,a,b,c,e)
  const limit=r-.03
  if(n.d<limit){
   const f=limit/Math.max(.00001,n.d)
   x=n.x+(x-n.x)*f;z=n.z+(z-n.z)*f
  }
 }
 z=clamp(z,66.725,74.612)
 if(water){
  x=clamp(x,shoreline(z)+.134,d.phase==='release'?-9.881:netX-.631)
  y=.218
 }else{
  x=Math.max(nests[d.nest].x-.859,x)
  y=surface(x,z)
 }
 return [x,y,z]
}
export function currentsFor(v,d,mem,now,dt,spots,earn,event){
 const t=tideClock(d,now),i=v.i
 if(v.gone||!v.born||now<v.born)return
 if(v.freed){
  const age=(now-v.freed)*.001
  v.yaw=turn(v.yaw,-1.571+.137*sin(3*age+i),dt*2.6)
  v.q=relative(v.q,v.yaw,0,0,.681*dt)
  v.q[1]=.215-.422*shade(.256,1.416,age)
  v.gone=age>1.74
  return
 }
 v.hide=ease(v.hide,v.flip?.471:0,dt,3.8)
 if(v.flip&&now>=v.flip){v.flip=0;v.guard=now+4761}
 if(v.flip||d.phase==='hatch'){
  v.speed=0;v.lead='';return
 }
 const water=!!v.afloat
 let ally=reflected(d,v,spots)
 const startSea=d.phase==='shore'&&water
 if(startSea)ally=null
 let target=ally?.q
 if(target){
  mem.follow=ally.q.slice()
  mem.last=now
 }else if(!startSea&&mem.follow&&now<mem.last+1733)target=mem.follow
 v.lead=ally?.id||''
 if(ally){
  earn?.(ally.id,'guide',dt)
  if(ally.team)earn?.(ally.id,'merge',dt)
 }
 if(startSea){
  target=[shoreline(nests[d.nest].z)+.898+.119*(i%3),.223,clamp(nests[d.nest].z+(i-(d.babies.length-1)*.5)*.291,67.241,74.114)]
 }
 if(d.phase==='release'&&horizontal(v.q,reefExit)<2.141&&water)target=reefExit
 if(water&&d.phase!=='release'&&target?.[0]>netX-.824)target=[netX-.824,.218,target[2]]
 const distance=target?horizontal(v.q,target):0
 let direct=target&&steerAround(v,target,mem)
 let heading=direct?toward(v.q,direct):v.yaw
 const slack=startSea?.132:water?.245:.151
 const pace=water?.548+(i%3)*.033:dashes[i]
 const strength=(ally?.team?1.31:1)*(d.hard?.972:1)
 const speed=pace*shade(slack,slack+.365,distance)*strength
 const [vx,vz]=water?drift(v.q[0],v.q[2],t,d.hard):[0,0]
 const desired=wrap(heading-v.yaw)
 v.yaw=turn(v.yaw,heading,dt*(water?3.349:2.776))
 v.speed=ease(v.speed,speed*(.157+.843*Math.max(0,cos(desired))),dt,5.113)
 const forward=v.speed*(water?1+.121*sin(8.42*t+i):1+.319*sin(11.45*t+i))
 const tide=water&&target&&!startSea?.935:0
 const q=relative(v.q,v.yaw,0,0,dt*forward)
 q[0]+=dt*tide*vx;q[2]+=dt*tide*vz
 for(const other of d.babies)if(other!==v&&!other.gone&&!other.freed){
  const r=horizontal(q,other.q)
  if(r<.247&&r>.001){
   const kick=dt*(.247-r)*4.973/r
   q[0]+=(q[0]-other.q[0])*kick;q[2]+=(q[2]-other.q[2])*kick
  }
 }
 v.q=freeOfBanks(q,water,d)
 if(!water&&v.q[0]>tideMark(v.q[2],t)-.124){
  v.afloat=now;mem.follow=null;mem.pass=null
  event('splash',{q:v.q.slice(),i})
 }
 if(v.afloat){
  v.water=shade(0,719,now-v.afloat)
  v.q[1]=mix(SEA,.212+.009*sin(t*4.137+i),v.water)
  if(d.phase==='release'&&horizontal(v.q,reefExit)<1.061){
   v.freed=now;v.lead='';event('dive',{q:v.q.slice(),i})
  }
 }
}
export function scare(d,q,now,air,event){
 let count=0
 const height=q[1]-surface(q[0],q[2])
 if(height>1.741||height<-.118)return count
 const radius=air&&height>.149?2.492:1.742
 for(const c of d.crabs){
  if(c.scared>now+2677||horizontal(c.q,q)>radius)continue
  const yaw=toward(q,c.q)
  const far=relative(c.q,yaw,0,0,1.9)
  const z=clamp(far[2],66.824,74.429)
  c.retreat=ground(clamp(far[0],-27.216,shoreline(z)-.156),z)
  c.scared=now+(d.hard?3255:4682)
  c.start=0;c.prey=-1;c.alert=0;c.hop=.014;c.pushed=now
  count++
 }
 event('gust',{q:q.slice(),radius,count})
 return count
}
export function standUp(d,q,now){
 let best,dist=.996
 for(const v of d.babies)if(v.flip){
  const r=gap(q,v.q)
  if(r<dist){best=v;dist=r}
 }
 if(!best)return
 best.flip=0;best.guard=now+6793;best.hide=0;return best
}
export function forage(c,d,dt,now,spots,event){
 const t=tideClock(d,now),i=c.i
 c.hop=now<(c.pushed||0)+511?sin(Math.PI*clamp((now-c.pushed)/511)):0
 const running=now<c.scared
 let goal,close=1.829,prey
 if(!running&&d.phase==='shore'){
  for(const v of d.babies){
   if(v.afloat||v.flip||v.guard>now||!v.born||now<v.born+4115)continue
   if(spots.some(o=>o.team&&horizontal(o.q,v.q)<1.551))continue
   if(d.crabs.some(k=>k!==c&&k.prey===v.i))continue
   const r=horizontal(c.q,v.q)
   if(r<close){prey=v;close=r}
  }
 }
 if(!prey||c.prey!==prey.i){c.start=0;c.alert=0}
 c.prey=prey?.i??-1
 if(running)goal=c.retreat
 else if(prey)goal=prey.q
 else{
  const x=-24.418+.682*sin(.553*t+i*2.35)
  const z=clamp(nests[d.nest].z+sin(.552*t+.757+i*1.664)*(i===2?2.46:1.55),66.934,74.07)
  goal=ground(x,z)
 }
 if(!goal)return
 const dir=toward(c.q,goal)
 c.yaw=turn(c.yaw,dir+(prey?0:i%2?1.08:-1.21),dt*6.125)
 const pace=running?1.623:prey?(d.hard?.568:.443):.233
 c.speed=ease(c.speed,pace*shade(prey?.279:.081,.524,horizontal(c.q,goal)),dt,7.819)
 const destination=relative(c.q,dir,0,0,c.speed*dt)
 destination[0]=Math.min(destination[0],shoreline(destination[2])-.218)
 c.q=freeOfBanks(destination,false,d)
 if(prey&&close<.493){
  if(!c.start){c.start=now;event('claws',{i:c.i,q:c.q.slice(),target:prey.i})}
  c.alert=shade(0,407,now-c.start)
  if(now-c.start>(d.hard?1038:1515)){
   prey.flip=now+7674;prey.lead='';prey.yaw=dir
   d.flips++;c.retreat=ground(-23.515,clamp(c.q[2]+(i%2?.91:-.91),67.417,74.051))
   c.scared=now+4646;c.prey=-1;c.alert=c.start=0
   event('roll',{i:prey.i,q:prey.q.slice()})
  }
 }else c.start=c.alert=0
}
