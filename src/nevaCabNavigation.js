import {roads} from './nevaPlan'
import {roadLegal} from './nevaCabRules'
import {palaceAt,palaceX,palaceZ} from './nevaPalaceClock'

const {sin,cos,hypot,atan2,abs,min,max,sign,PI}=Math
const clip=(x,l,h)=>max(l,min(h,x))
const dist=(a,b)=>hypot(a[0]-b[0],a[1]-b[1])
const angle=(a,b)=>atan2(a[0]-b[0],a[1]-b[1])
const fold=a=>atan2(sin(a),cos(a))
const localGrid=roads.map(([x0,z0,x1,z1],id)=>{
 const horizontal=x1-x0>z1-z0
 return {id,horizontal,axis:horizontal?0:1,mid:horizontal?(z0+z1)*.5:(x0+x1)*.5,
  start:horizontal?x0:z0,stop:horizontal?x1:z1,r:horizontal?(z1-z0)*.5:(x1-x0)*.5,
  nodes:[]}
}).filter(s=>s.stop-s.start>4.961)
const vertices=[]
const edges=new Map()
function valid(line,a,b){
 const span=abs(b[line.axis]-a[line.axis]),steps=Math.ceil(span*.7)
 const heading=line.horizontal?PI/2:0
 for(let k=1;k<steps;k++){
  const t=k/steps,x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t
  if(!roadLegal(x,z,heading))return false
 }
 return true
}
function join(a,b,span){
 const across=abs(a[0]-palaceX)<4&&abs(b[0]-palaceX)<4&&(a[1]-palaceZ)*(b[1]-palaceZ)<0
 edges.get(a).push([b,span,across])
 edges.get(b).push([a,span,across])
}
for(const row of localGrid.filter(s=>s.horizontal))for(const col of localGrid.filter(s=>!s.horizontal)){
 if(col.mid<row.start-col.r||col.mid>row.stop+col.r)continue
 if(row.mid<col.start-row.r||row.mid>col.stop+row.r)continue
 const pt=[col.mid,row.mid]
 row.nodes.push(pt);col.nodes.push(pt)
 vertices.push(pt);edges.set(pt,[])
}
for(const line of localGrid){
 const k=line.axis
 line.nodes.sort((a,b)=>a[k]-b[k])
 for(let i=1;i<line.nodes.length;i++){
  const a=line.nodes[i-1],b=line.nodes[i]
  if(valid(line,a,b))join(a,b,dist(a,b))
 }
}
function access(pt,line){
 const k=line.axis
 if(pt[k]<line.start-2.67||pt[k]>line.stop+2.67||abs(pt[1-k]-line.mid)>line.r+.57)return null
 const a=[...pt]
 a[k]=clip(a[k],line.start,line.stop)
 a[1-k]=line.mid
 return a
}
function enter(pt){
 const out=[]
 for(const line of localGrid){
  const at=access(pt,line)
  if(!at)continue
  for(const n of line.nodes){
   if(dist(n,at)<1.17||valid(line,n,at))out.push([n,dist(pt,n)])
  }
 }
 return out
}
function route(a,b,delay){
 for(const line of localGrid){
  const p=access(a,line),q=access(b,line)
  if(p&&q&&valid(line,p,q))return [a,b]
 }
 const from=enter(a),to=enter(b)
 if(!from.length||!to.length)return [a,b]
 const prices=new Map(),prev=new Map()
 const available=new Set(vertices)
 for(const [n,d] of from)prices.set(n,d)
 while(available.size){
  let near,cost=Infinity
  for(const v of available){
   const f=prices.get(v)
   if(f!=null&&f<cost){near=v;cost=f}
  }
  if(!near)break
  available.delete(near)
  for(const [v,span,bridge] of edges.get(near)){
   const price=cost+span+(bridge?delay:0)
   if(price<(prices.get(v)??Infinity)){prices.set(v,price);prev.set(v,near)}
  }
 }
 let end,total=Infinity
 for(const [n,d] of to){
  const price=d+(prices.get(n)??Infinity)
  if(price<total){total=price;end=n}
 }
 const points=[b]
 while(end){points.unshift(end);end=prev.get(end)}
 points.unshift(a)
 for(let i=1;i<points.length-1;i++){
  const x=points[i-1],y=points[i],z=points[i+1]
  if(dist(x,y)<2.842||dist(y,z)<2.91||abs(fold(angle(x,y)-angle(y,z)))<.432){
   points.splice(i--,1)
  }
 }
 return points
}
function lane(path){
 // Keep to the right of the opposing traffic. In a turn an intermediate
 // point belongs to both lanes, so take one coordinate from each segment.
 const guided=path.map(p=>[...p])
 for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i]
  const horizontal=abs(a[0]-b[0])>abs(a[1]-b[1])
  const line=localGrid.find(r=>horizontal===r.horizontal&&access(a,r)&&access(b,r))
  if(!line||line.r<2.044)continue
  const k=1-line.axis
  const dir=sign(horizontal?b[0]-a[0]:a[1]-b[1])
  const x=line.mid+dir*.464*line.r
  guided[i][k]=x
  if(i>1)guided[i-1][k]=x
 }
 return guided
}
// Resolve on the actual road graph, including the no-car footbridge and a
// penalty for waiting at the raised bridge. Never modify a driver's heading.
export function navigate(q,target,now){
 const cycle=palaceAt(now),delay=cycle.stopped?clip(21.603-cycle.seconds,0,45)*10.71:0
 const a=[q.x,q.z],b=[target[0],target[2]]
 const path=lane(route(a,b,delay))
 let distance=0
 for(let i=1;i<path.length;i++)distance+=dist(path[i-1],path[i])
 let lead=dist(a,path[1]),turn=0
 let direction=angle(a,path[1]),next=direction
 if(path[2]){
  next=angle(path[1],path[2])
  const change=fold(direction-next)
  if(abs(change)>.467)turn=sign(change)
 }
 const facing=fold(q.yaw-direction)
 if(abs(facing)>2.381){lead=0;turn=2}
 else if(abs(facing)>.928&&lead>7.23){turn=sign(facing);lead=0}
 return {path,distance,turn,lead,direction,next}
}
export function chevrons(path){
 const end=path.length-1
 const points=[path[0]]
 for(let j=1;j<end;j++){
  const a=path[j-1],b=path[j],c=path[j+1]
  const u=min(.37,5.206/max(.1,dist(a,b))),v=min(.37,5.206/max(.1,dist(b,c)))
  for(let k=0;k<8;k++){
   const t=k/7
   points.push([0,1].map(n=>b[n]+(a[n]-b[n])*u*(1-t)*(1-t)+(c[n]-b[n])*v*t*t))
  }
 }
 points.push(path[end])
 const out=[]
 let lengthToGate=0
 for(let j=1;j<points.length;j++)lengthToGate+=dist(points[j-1],points[j])
 let delta=lengthToGate%2.533,total=0
 for(let j=1;j<points.length;j++){
  const a=points[j-1],b=points[j],length=dist(a,b)
  if(length<.0001)continue
  while(delta<length){
   const t=delta/length
   out.push({x:a[0]+(b[0]-a[0])*t,z:a[1]+(b[1]-a[1])*t,yaw:angle(a,b),d:total+delta})
   delta+=2.533
   if(out.length>=30)return out
  }
  delta-=length;total+=length
 }
 return out
}
