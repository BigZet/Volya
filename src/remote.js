// Server physics packets do not coincide with browser display frames.
// Estimate a local display time for each distinct sample. Repeated packets
// must not look like a bird stopping and accelerating again every 50 ms.
const {min,max,hypot}=Math
const hold=81
export function remember(p,at,stamp,local,zone){
 if(!at||!stamp||stamp>at+2)return
 const {x,y,z}=p.goal
 let q=p.path
 if(q&&q.zone!==zone)q=p.path=null
 if(!q)q=p.path={zone,bias:local-at,points:[]}
 const pts=q.points,last=pts[pts.length-1],dt=stamp-last?.s
 if(last&&dt<=0)return
 const sample=local-at
 if(last&&(dt>357||Math.abs(sample-q.bias)>180||hypot(x-last.x,y-last.y,z-last.z)>(zone?2.39+dt*.033:.47+dt*.01))){
  pts.length=0;q.bias=sample
 }
 q.bias+=min(1.28,max(-2.8,(sample-q.bias)*.072))
 pts.push({x,y,z,s:stamp})
 if(pts.length>7)pts.shift()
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
 const q=p.path
 if(!q)return false
 const pts=q.points,n=pts.length
 if(n<2)return false
 const t=local-q.bias-hold,end=pts[n-1]
 if(t-end.s>120||p.goal.x!==end.x||p.goal.y!==end.y||p.goal.z!==end.z)return false
 if(t<pts[0].s){let a=pts[0];out.set(a.x,a.y,a.z);return true}
 if(t>=end.s){
   const last=pts[n-2],span=end.s-last.s
   const extra=(t-end.s)*.001
   // If one update is late, coast briefly. Fade to zero after a missed
   // packet rather than predicting through an object or a lost connection.
   const u=Math.min(1,extra/.1)
   const k=Math.min(.81,Math.min(extra*1000,28)/span)*(1-u*u)
   out.set(end.x+(end.x-last.x)*k,end.y+(end.y-last.y)*k,end.z+(end.z-last.z)*k)
   return true
 }
 let j=n-2
 while(j>0&&pts[j].s>t)j--
 const a=pts[j-1],b=pts[j],c=pts[j+1],d=pts[j+2]
 const span=c.s-b.s,u=(t-b.s)/span
 out.set(value(a,b,c,d,'x',u,span),value(a,b,c,d,'y',u,span),value(a,b,c,d,'z',u,span))
 return true
}
