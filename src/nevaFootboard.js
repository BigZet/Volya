import {tramRail,tramX,tramStops} from './nevaTramRoute'
import {motionRamp} from './streetTiming'

const H=Math.PI/2,turnSize=.59,gate=3.384
const wait=.24,crossing=3.84,shift=wait+crossing+turnSize
const board=tramRail+.855
const clamp=t=>Math.max(0,Math.min(1,t))
const smooth=t=>{t=clamp(t);return t*t*(3-2*t)}
const mix=(a,b,t)=>a+(b-a)*t
// Distances from the centreline. In order: pavement, kerb, roadway,
// four iron treads and both feet safely on the saloon floor.
const stepIn=[
 [3.721,3.204],[3.031,3.074],[2.369,3.074],[1.773,3.074],
 [1.312,tramRail+.203],[1.084,tramRail+.366],[.856,tramRail+.529],
 [.628,tramRail+.692],[.395,board],[.083,board]
]
export function footPlan(steps,start=wait,duration=crossing){
 const n=steps.length
 const at=i=>steps[Math.max(0,Math.min(i,n-1))]
 const root=[]
 for(let j=0;j<=n;j++){
  const a=at(j-1),b=at(j)
  root.push([.5*(a[0]+b[0]),.5*(a[1]+b[1])])
 }
 const coord=(j,axis)=>root[Math.max(0,Math.min(j,n))][axis]
 function center(j,v,axis){
  const u=coord(j,axis),w=coord(j+1,axis)
  const a=j===0?0:.5*(w-coord(j-1,axis))
  const b=j===n-1?0:.5*(coord(j+2,axis)-u)
  return mix(u,w,v*v*(3-2*v))+v*(1-v)*(a*(1-v)-b*v)
 }
 return (t,s,z)=>{
  const progress=clamp((t-start)/duration)*n
  const j=Math.min(n-1,Math.floor(progress)),v=progress-j
  const up=at(j-1),down=at(j+1),plant=at(j)
  const moving=j%2,other=1-moving
  const arc=Math.sin(v*Math.PI),dy=down[1]-up[1]
  const lift=arc*arc*(.096+Math.min(.123,Math.abs(dy)*.495))
  const advance=smooth(dy>0?(v-.132)/.859:dy<0?v/.857:v)
  const rise=smooth(dy>0?v/.69:dy<0?(v-.302)/.698:v)
  const pulse=smooth(progress)*smooth(n-progress)
  const adjacent=v<.5?at(j)[1]-at(j-2)[1]:at(j+2)[1]-at(j)[1]
  const slope=mix(Math.abs(dy),Math.abs(adjacent),smooth(Math.abs(v-.5)))
  const legs=[]
  legs[moving]={z:(mix(up[0],down[0],advance)-center(j,v,0))*s,
    y:mix(up[1],down[1],rise)+lift,roll:arc*(.154-.329*v)}
  legs[other]={z:(plant[0]-center(j,v,0))*s,y:plant[1],roll:0}
  const crouch=(.024+.066*Math.min(1,slope*3.2))*pulse
  return {x:center(j,v,0),y:center(j,v,1)-crouch,z,
    steps:legs,lean:slope*.35*pulse,
    phase:Math.PI*progress,stride:pulse*(.667-slope*.716),turn:0,rest:progress<=0?.71:0}
 }
}
const enter=footPlan(stepIn),exit=footPlan(stepIn.slice().reverse())
function cross(t,stop,arrive){
 const s=stop.side,q=(arrive?enter:exit)(t,arrive?-1:1,stop.z+(arrive?gate:-gate))
 q.rail=(1.346-q.x)*(arrive?-1:1)
 q.x=tramX+s*q.x
 q.yaw=(arrive?-1:1)*s*H
 return q
}
export function walk(t,duration,metres){
 const r=.377,v=metres/(duration-r)
 const a=motionRamp(v,r,duration,t)
 return {u:a.metres/metres,stride:Math.sqrt(a.speed/v),phase:a.metres*Math.PI*2/1.421}
}
// An alighting passenger walks back along the stop and becomes the next
// waiting passenger. Their appearance and trajectory live across visits.
export function tramPlatform(index,t){
 const stop=tramStops[index],s=stop.side
 if(t<wait+crossing)return cross(t,stop,false)
 const run=4.978
 const move=walk(t-shift,run,2*gate)
 const turn=smooth((t-wait-crossing)/turnSize),turn2=smooth((t-shift-run)/turnSize)
 return {x:tramX+s*3.721,y:3.204,z:stop.z+gate*(2*move.u-1),yaw:s*H*(1-turn-turn2),
   turn:turn2>0?turn2:turn,turnBy:-s*H,stride:move.stride,phase:move.phase,rest:Math.max(0,t-shift-run-turnSize)}
}
// The passenger walks along the aisle, catches a hanging strap, follows
// the moving floor, then reaches the far door just as it opens.
export function tramSaloon(q){
 const stop=tramStops[q.stop],dest=tramStops[q.next],s=stop.side,k=dest.side
 if(q.elapsed<wait+crossing)return cross(q.elapsed,stop,true)
 const z=.287,walk1=2.418,walk2=2.819
 const a=walk(q.elapsed-shift,walk1,gate-z),b=walk(walk2+turnSize-q.eta,walk2,gate+z)
 const u=smooth((q.elapsed-wait-crossing)/turnSize),v=1-smooth(q.eta/turnSize)
 const x=mix(.083*s,-.023,a.u)+(.023+.083*k)*b.u
 const dz=mix(gate,z,a.u)-(z+gate)*b.u
 const hold=smooth((q.elapsed-shift-walk1+.209)/.667)*smooth((q.eta-walk2-turnSize-.079)/.659)
 const yaw=Math.PI+s*H*(1-u)-k*H*v
 return {x:tramX+x,y:board+q.bob+q.bankAngle*x-q.tilt*dz,z:q.z+dz,
   yaw,turn:v>0?v:u,turnBy:-(v>0?k:s)*H,stride:Math.max(a.stride,b.stride),phase:a.phase+b.phase,
   sway:q.ax,hold,rest:0,indoor:true}
}
