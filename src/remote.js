import {sampleStroke} from './remoteStroke.js'
// Server physics packets do not coincide with browser display frames.
// Estimate a local display time for each distinct sample. Repeated packets
// must not look like a bird stopping and accelerating again every 50 ms.
const {min,max,hypot,abs,round,exp}=Math
const hold=81
function begin(zone,bias){return {zone,bias,points:[],jitter:0,late:0,delay:0,held:hold}}
export function remember(p,at,stamp,local,zone){
 if(!at||!stamp||stamp>at+2)return
 const {x,y,z}=p.goal
 let q=p.path
 if(q&&q.zone!==zone)q=p.path=null
 if(!q)q=p.path=begin(zone,local-at)
 let pts=q.points
 const last=pts[pts.length-1],dt=stamp-last?.s
 if(last&&dt<=0)return
 const sample=local-at
 if(last&&(dt>357||abs(sample-q.bias)>318||hypot(x-last.x,y-last.y,z-last.z)>(zone?2.39+dt*.033:.47+dt*.01))){
  q=p.path=begin(zone,sample);pts=q.points
 }
 const variation=abs(sample-q.bias),age=at-stamp
 q.bias+=min(.824,max(-3.7,(sample-q.bias)*.067))
 q.jitter+=(min(82,variation)-q.jitter)*.24
 q.delay+=(min(86,age)-q.delay)*.18
 // The minimum covers one 20 Hz message and the offset of a source
 // frame. Absorb network bursts without adding latency on a quiet LAN.
 q.late=max(.936*q.late,min(62,sample-q.bias+age-61))
 q.held=hold+min(86,max(0,q.jitter-7)*1.46+max(0,q.delay-19)*.74+q.late*.623)
 pts.push({x,y,z,s:stamp,pose:p.motion?{...p.motion,turn:p.turn,tilt:p.tilt,flags:p.flags}:null})
 if(pts.length>11)pts.shift()
}
// Shape-preserving cubic through each component. Flatten at reversals so
// a landing and a sharp turn cannot overshoot a branch or a wall.
function value(a,b,c,d,key,u,span){
 const start=b[key],end=c[key],s=end-start
 if(!s)return end
 const slope0=a?(start-a[key])*span/(b.s-a.s):s
 const slope1=d?(d[key]-end)*span/(d.s-c.s):s
 const m=slope0*s<=0?0:2*slope0*s/(slope0+s)
 const n=slope1*s<=0?0:2*slope1*s/(slope1+s)
 return start+u*(m+u*(3*s-2*m-n+u*(m+n-2*s)))
}
export function samplePath(out,p,local){
 p.onScreen=null
 const q=p.path
 if(!q)return false
 const pts=q.points,n=pts.length
 if(n<2)return false
 const end=pts[n-1]
 const requested=local-q.bias-q.held
 let t=requested
 if(q.now!=null&&local>=q.now&&local-q.now<186){
   const delta=local-q.now
   // Accelerate or decelerate the presentation clock, never rewind the
   // head, feet, or wing arc just because the jitter estimate got larger.
   t=q.cursor+max(.86*delta,min(delta*1.117,requested-q.cursor))
 }
 q.now=local;q.cursor=t
 if(requested-end.s>150||p.goal.x!==end.x||p.goal.y!==end.y||p.goal.z!==end.z)return false
 if(t<pts[0].s){let a=pts[0];out.set(a.x,a.y,a.z);showPose(p,a,a,0);return true}
 if(t>=end.s){
   const last=pts[n-2],span=end.s-last.s
   const extra=(t-end.s)*.001
   // If one update is late, coast briefly. Fade to zero after a missed
   // packet rather than predicting through an object or a lost connection.
   const lead=min(extra,.019+.024*(1-exp(-max(0,(requested-end.s-19)/24))))
   q.cursor=end.s+lead*1000
   const grounded=end.pose&&!(end.pose.flags&1)
   const contact=grounded&&!(end.pose.flags&2)
   const k=contact?0:min(1,lead*1000/span)
   out.set(end.x+(end.x-last.x)*k,grounded?end.y:end.y+(end.y-last.y)*k,end.z+(end.z-last.z)*k)
   showPose(p,end,end,0,contact?0:lead)
   return true
 }
 let j=n-2
 while(j>0&&pts[j].s>t)j--
 const a=pts[j-1],b=pts[j],c=pts[j+1],d=pts[j+2]
 const span=c.s-b.s,u=(t-b.s)/span
 out.set(value(a,b,c,d,'x',u,span),value(a,b,c,d,'y',u,span),value(a,b,c,d,'z',u,span))
 showPose(p,b,c,u)
 return true
}

// Draw pose, support contact and position at the same instant. Interpolating
// the body while applying a newer wing phase would land wings ahead of feet.
const TAU=Math.PI*2
const linear=['tilt','rate','path','look','brake','impact','cruise','span','bank','landing','gliding','across','along','strideSpeed','reach','supportRadius','groundSpeed','verticalSpeed','clearance','launch','push','yawSpeed','landingTime','climb','grabX','grabY','gripDistance','candle','leftRoom','rightRoom','invert','pressure','incidence','slip','power','load','groundRoll','groundPitch','lip','strokeForce','recoil','windHead','windCross','upflow','leftLoad','rightLoad','leftDrag','rightDrag','leftLag','rightLag','leftTwist','rightTwist','gustBend','gustPitch']
const arc=(x,y)=>Math.atan2(Math.sin(y-x),Math.cos(y-x))
function angle(x,y,u,desired){
 let delta=arc(x,y)
 // More than an entire wingbeat can fit in a delayed sample. Limit
 // inference to forward progress and fall back to the short arc at rest.
 if(desired>1.174)delta+=TAU*max(0,round((desired-delta)/TAU))
 return (x+u*delta+TAU)%TAU
}
// The wake and the rendered wing must agree about the time of a
// power stroke, including one that peaks between two 20 Hz packets.
export function replayStroke(q,a,d,u,elapsed,lead=0){
 const cadence=a.rate>0&&d.rate>0?.5*(a.rate+d.rate):.575*max(a.rate||0,d.rate||0)
 const stroke=angle(a.phase,d.phase,u,elapsed*cadence)
 q.phase=(stroke+lead*(q.rate||0))%TAU
 if(!lead)sampleStroke(q,a,d,u,elapsed)
}
function showPose(p,b,c,u,lead=0){
 const a=b.pose,d=c.pose
 if(!a||!d)return
 const q=p.onScreen=p.displayPose??={remote:true,sampled:true}
 const elapsed=(c.s-b.s)*.001
 const landing=(a.flags&1)&&!(d.flags&1),launch=!(a.flags&1)&&(d.flags&1)
 const switchAt=launch?.33:landing?.82:.5
 const near=u<switchAt?a:d
 for(const k of linear)q[k]=Number.isFinite(a[k])&&Number.isFinite(d[k])?a[k]+(d[k]-a[k])*u:near[k]
 const yaw0=a.rodYaw??0,yaw1=d.rodYaw??0
 const flip=Math.cos(yaw1-yaw0)<0
 const attitude=yaw0+arc(yaw0,yaw1+(flip?Math.PI:0))*u
 const reverse=Math.cos(attitude)<0
 q.rodYaw=arc(0,attitude+(reverse?Math.PI:0))
 q.grade=((1-u)*(a.grade||0)+u*(d.grade||0)*(flip?-1:1))*(reverse?-1:1)
 q.lipYaw=near.lipYaw??0
 q.hopTime=a.hopTime>=0&&d.hopTime>=0?a.hopTime+(d.hopTime-a.hopTime)*u:(near.hopTime??-1)
 const climb=(a.grabPhase??0),next=d.grabPhase??0
 q.grabPhase=next<climb-.46?(climb+(next+1-climb)*u)%1:climb+(next-climb)*u
 const from=a.twist||0,to=d.twist||0
 q.twist=from+arc(from,to)*u
 if(Math.abs(q.twist)>TAU-.0001)q.twist=0
 q.flags=near.flags;q.rooftop=near.rooftop;q.surf=near.surf
 const turn=arc(a.turn,d.turn)
 if(turn&&u>0&&u<1&&Number.isFinite(a.yawSpeed)&&Number.isFinite(d.yawSpeed)){
  const s=max(0,min(1.847,a.yawSpeed*elapsed/turn)),e=max(0,min(1.847,d.yawSpeed*elapsed/turn))
  q.turn=a.turn+turn*u*(s+u*(3-2*s-e+u*(s+e-2)))
 }else q.turn=a.turn+turn*u
 replayStroke(q,a,d,u,elapsed,lead)
 if(Number.isFinite(a.stride)&&Number.isFinite(d.stride)){
  const rate=(near.flags&2)?q.strideSpeed||0:0
  q.stride=(angle(a.stride,d.stride,u,elapsed*rate)+lead*rate)%TAU
 }else q.stride=undefined
 if(launch&&a.launch>.2){
  q.launch=u<switchAt?a.launch+(1-a.launch)*u/switchAt:0
  q.push=u<switchAt?0:1+(d.push-1)*(u-switchAt)/(1-switchAt)
 }
 if(landing&&u<switchAt)q.impact=a.impact
}
