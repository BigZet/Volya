// A rolling take contains transforms, never image pixels. Copy only nodes
// that actually move (including individual flight feathers, brow, toes and
// jaw). All meshes and materials are still those of the live player.
import * as T from 'three'
const seconds=10
const capacity=657
const stride=11
const {abs,atan2,cos,sin,min,max}=Math
const mix=(a,b,u)=>a+(b-a)*u
const arc=(a,b,u)=>a+atan2(sin(b-a),cos(b-a))*u
const idx=n=>n%capacity
const qa=new T.Quaternion(),qb=new T.Quaternion()
function write(o,t,j=0){
 const p=o.position,q=o.quaternion,s=o.scale
 t[j]=p.x;t[j+1]=p.y;t[j+2]=p.z
 t[j+3]=q.x;t[j+4]=q.y;t[j+5]=q.z;t[j+6]=q.w
 t[j+7]=s.x;t[j+8]=s.y;t[j+9]=s.z;t[j+10]=+o.visible
}
function unchanged(o,a){
 const p=o.position,q=o.quaternion,s=o.scale
 return p.x===a[0]&&p.y===a[1]&&p.z===a[2]&&q.x===a[3]&&q.y===a[4]&&q.z===a[5]&&q.w===a[6]&&s.x===a[7]&&s.y===a[8]&&s.z===a[9]&&+o.visible===a[10]
}
function staticPose(o,v){
 o.position.fromArray(v)
 o.quaternion.fromArray(v,3)
 o.scale.fromArray(v,7)
 o.visible=!!v[10]
}
class Joint{
 constructor(o){
  this.o=o
  this.initial=new Float64Array(stride)
  write(o,this.initial)
  this.last=this.initial.slice()
  this.track=null
 }
 sample(n){
  if(!this.track){
   if(unchanged(this.o,this.initial))return
   const a=this.track=new Float32Array(stride*capacity)
   if(n>0)for(let k=0;k<capacity;k++)a.set(this.initial,k*stride)
  }
  write(this.o,this.track,stride*idx(n))
 }
 apply(i,j,u){
  const v=this.track,o=this.o
  if(!v)return
  write(o,this.last)
  const a=i*stride,b=j*stride
  o.position.set(mix(v[a],v[b],u),mix(v[a+1],v[b+1],u),mix(v[a+2],v[b+2],u))
  o.scale.set(mix(v[a+7],v[b+7],u),mix(v[a+8],v[b+8],u),mix(v[a+9],v[b+9],u))
  o.quaternion.slerpQuaternions(qa.fromArray(v,a+3),qb.fromArray(v,b+3),u)
  o.visible=!!v[(u<.5?a:b)+10]
 }
 restore(){if(this.track)staticPose(this.o,this.last)}
}
class Channel{
 constructor(target){
  this.target=target
  this.vector=!!target.toArray
  const n=this.n=this.vector?target.toArray().length:target.length
  this.track=new Float32Array(n*capacity)
  this.live=new Float64Array(n)
  this.temp=new Float64Array(n)
 }
 copy(out,j){
  if(this.vector)this.target.toArray(out,j)
  else out.set(this.target,j)
 }
 read(src){
  if(this.vector)this.target.fromArray(src)
  else for(let j=0;j<this.n;j++)this.target[j]=src[j]
 }
 sample(n){this.copy(this.track,this.n*idx(n))}
 apply(i,j,u){
  this.copy(this.live,0)
  for(let k=0;k<this.n;k++)this.temp[k]=mix(this.track[this.n*i+k],this.track[this.n*j+k],u)
  this.read(this.temp)
 }
 restore(){this.read(this.live)}
}
function tracks(root,actor,shade){
 let nodes=[],seen=new Set()
 const add=a=>{if(a&&!seen.has(a)){nodes.push(new Channel(a));seen.add(a)}}
 const visit=o=>{
  nodes.push(new Joint(o))
  add(o.morphTargetInfluences)
  add(o.material?.userData?.molt?.value)
 }
 root.traverse(visit)
 shade?.traverse(visit)
 add(actor?.windFeathers?.wind?.value)
 add(actor?.windFeathers?.movement?.value)
 return nodes
}
export class BirdTrack{
 constructor(p,start){
  this.actor=p.actor
  this.hat=p.actor.hat
  this.node=p.actor.obj
  this.from=start
  this.until=-1
  this.body=tracks(this.node,p.actor,p.shade)
  this.path=Array.from({length:capacity},()=>({}))
 }
 sample(n,p,self,game,t){
  const obj=this.node,v=obj.position
  const f=game.flight,d=self?f.drive:p.onScreen||p.motion
  const k=idx(n),info=this.path[k]
  const last=this.until>=0?this.path[idx(this.until)]:null
  info.x=v.x;info.y=v.y;info.z=v.z;info.time=t
  info.yaw=self?f.heading:(d?.turn??p.turn??obj.rotation.y)
  info.bits=self?f.flags:d?.flags??p.flags??0
  info.mode=d?.climb>.38?7:abs(d?.twist)>.04?8:d?.surf?6:(d?.candle||0)>.157?9:
   info.bits&1?(info.bits&16?4:info.bits&8?3:2):info.bits&2?1:info.bits&32?5:0
  const span=last?t-last.time:0
  const dx=last?Math.hypot(v.x-last.x,v.y-last.y,v.z-last.z):0
  info.join=last&&span<.237&&dx<.591+span*(f.zone?41:11)
  const vel=info.join&&span>0?dx/span:0
  info.speed=info.join?mix(last.speed,vel,1-Math.exp(-14*span)):0
  for(const a of this.body)a.sample(n)
  this.until=n
 }
 apply(frame){
  let {i,j,u}=frame
  const a=this.path[i],b=this.path[j]
  if(!b.join)u=u===1?1:0
  for(const item of this.body)item.apply(i,j,u)
  this.was=this.node.visible
  this.node.visible=true
  return {x:mix(a.x,b.x,u),y:mix(a.y,b.y,u),z:mix(a.z,b.z,u),yaw:arc(a.yaw,b.yaw,u),
          mode:(u<.5?a:b).mode,bits:(u<.5?a:b).bits,speed:mix(a.speed,b.speed,u)}
 }
 restore(){
  this.node.visible=this.was
  for(const item of this.body)item.restore()
 }
}
export class Take{
 constructor(){
  this.last=-1;this.first=0;this.actors=new Map()
  this.time=new Float64Array(capacity)
  this.server=new Float64Array(capacity)
 }
 clear(){
  this.last=-1;this.first=0;this.actors.clear()
 }
 record(g){
  const t=g.t
  if(this.last>=0&&t-this.time[idx(this.last)]<.01541)return
  const n=++this.last
  this.time[idx(n)]=t;this.server[idx(n)]=g.now()
  if(n-this.first>=capacity)this.first++
  while(this.first<n&&t-this.time[idx(this.first+1)]>seconds)this.first++
  for(const [id,p]of g.players){
   const self=id===g.id
   if(!p.actor||g.party?.hidden?.(id)||!self&&!p.actor.obj.visible&&p.actor.obj.position.distanceToSquared(g.flight.p)>4)continue
   let actor=this.actors.get(id)
   if(!actor||actor.actor!==p.actor||actor.hat!==p.actor.hat||actor.until!==n-1){
    actor=new BirdTrack(p,n)
    this.actors.set(id,actor)
   }
   actor.sample(n,p,self,g,t)
  }
  for(const [id,actor]of this.actors)if(actor.until!==n)this.actors.delete(id)
 }
 get duration(){return this.last<1?0:this.time[idx(this.last)]-this.time[idx(this.first)]}
 locate(seconds){
  if(!this.last||this.last<1)return null
  let left=this.first,right=this.last
  const t=this.time[idx(left)]+max(0,min(seconds,this.duration))
  while(right>left+1){
   const mid=(left+right)>>1
   if(this.time[idx(mid)]>t)right=mid
   else left=mid
  }
  const i=idx(left),j=idx(right),u=max(0,min(1,(t-this.time[i])/(this.time[j]-this.time[i]||1)))
  const now=mix(this.server[i],this.server[j],u)
  return {t,i,j,u,left,right,now}
 }
 slice(id){
  const a=this.actors.get(id),start=max(a?.from||0,this.first)
  if(!a||start>=this.last)return []
  const zero=this.time[idx(this.first)],markers=[]
  let prev=null
  for(let n=start;n<=this.last;n++){
   const p=a.path[idx(n)]
   if(prev?.mode!==p.mode||!p.join){
    prev={mode:p.mode,from:p.time-zero,end:p.time-zero,cut:!p.join}
    markers.push(prev)
   }
   prev.end=p.time-zero
  }
  return markers
 }
}
