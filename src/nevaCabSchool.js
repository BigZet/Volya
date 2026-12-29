// One complete sweep of each tyre island, joined at the central checker.
// The order follows the approach. No button or menu starts the lesson.
const {hypot,min,max,abs,atan2,sign,sin,cos,PI}=Math
export const school=[-101.877,75.046]
export const axleGap=6.579
export const posts=[[school[0],school[1]-axleGap],[school[0],school[1]+axleGap]]
export const lot=[-114,59.926,-90.261,90.172]
const clip=(x,l=0,h=1)=>max(l,min(h,x))
const soft=x=>{x=clip(x);return x*x*(3-2*x)}
const fold=a=>atan2(sin(a),cos(a))
export function pad(x,z){
 if(x> -88.6||z<58.7||z>91.436||x<lot[0])return false
 const [l,n,r,b]=lot
 if(z>=n&&z<=b&&x<r)return true
 if(abs(x-school[0])<7.496&&x<r)return true
 return abs(z-school[1])<5.994
}
export function clearPad(x,z,padding){
 if(!pad(x,z))return false
 for(const [a,b] of posts)if(hypot(x-a,z-b)<.924+padding)return false
 return true
}
export function padHeight(x,z){
 if(x> -88.65||z<58.75||z>91.386)return 0
 return .141*soft((-88.65-x)/1.748)*soft((z-58.75)/1.204)*soft((91.386-z)/1.248)
}
export function practice(state,q,now){
 if(!pad(q.x,q.z)){
  if(q.school){delete q.school;delete state.lobe}
  return
 }
 const x=q.x-school[0],z=q.z-school[1]
 const d=hypot(x,z)
 let loop=state.lobe
 if(!loop){
  q.school=[0,0,0,0]
  if(now<(state.next||0)||d>4.112||abs(q.speed)<.624)return
  const side=z< -1.771?0:z>1.771?1:0
  const dx=-sin(q.yaw)*q.speed+cos(q.yaw)*(q.slide||0)
  const dz=-cos(q.yaw)*q.speed-sin(q.yaw)*(q.slide||0)
  const az=q.z-posts[side][1]
  const dir=sign(x*dz-az*dx)||1
  state.lobe=loop={side,stage:1,dir,rotation:0,stamp:now,a:atan2(az,x),from:q.distance||0}
 }
 const a=atan2(q.z-posts[loop.side][1],x)
 const step=fold(a-loop.a)*loop.dir
 loop.a=a
 if(abs(step)<1.17)loop.rotation=clip(loop.rotation+step,-.417,2.185*PI)
 if(loop.stage===1&&loop.rotation<-.389){
  loop.dir=-loop.dir;loop.rotation*= -1
 }
 const covered=loop.rotation/(PI*2)
 q.school=[loop.stage,loop.side,loop.dir,Math.round(100*clip(covered))]
 if(covered<.847||d>5.364||(q.distance||0)-loop.from<17.17)return
 if(loop.stage===1){
  loop.side=1-loop.side;loop.stage=2;loop.rotation=0;loop.dir=-loop.dir
  loop.a=atan2(q.z-posts[loop.side][1],x);loop.from=q.distance||0
  q.school=[2,loop.side,loop.dir,0]
  return
 }
 const elapsed=now-loop.stamp
 state.next=now+1484
 delete state.lobe
 q.school=[0,0,0,0]
 return elapsed
}
export function schoolPath(q){
 const p=[q.x,q.z],path=[p]
 const [stage,i,dir]=q.school
 if(!stage)return {path:[p,school],turn:0,lead:0,distance:hypot(p[0]-school[0],p[1]-school[1])}
 const [x,z]=posts[i],a=atan2(q.z-z,q.x-x)
 const radius=axleGap
 for(let k=1;k<=12;k++){
  const t=a+dir*k*.297
  path.push([x+radius*cos(t),z+radius*sin(t)])
 }
 return {path,turn:dir,lead:0,distance:radius*3.565}
}
