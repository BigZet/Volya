// An approach is a trajectory for the feet. Preserve lateral momentum
// until the flare, with the beak free to continue looking at the branch.
import {Vector3,MathUtils} from 'three'
import {planforms} from './airSense'
import {halfSpan} from './wingClearance'
import {localTo} from './airspace'
const {abs,min,max,hypot,sin,cos,atan2,PI,sqrt}=Math
const {clamp,smoothstep}=MathUtils
const zero=new Vector3()
export function thickness(line){
 if(line?.data?.broadTop===true)return 0
 if(!line)return 0
 if(line.radius>0)return clamp(line.radius,.005,.14)
 if(line.data?.length===6)return clamp((line.data[4]-line.data[1])*.5,.006,.088)
 if(/трос|провод|верёв|шнур|струн|антенн|леск|канат/i.test(line.label))return .009
 if(/перил|поруч|ветк|ветв|бамбук|жёрд|переклад|рейк|сук/i.test(line.label))return .023
 return 0
}
// Quintic Hermite basis. The initial slope is the *incoming* velocity
// at acquisition, not the chord to the perch. The legs absorb the last
// few millimetres. Neither endpoint has an acceleration discontinuity.
function flyThrough(d,t,q){
 const r=1-t,t2=t*t,t3=t2*t,r3=r*r*r
 const slope=t*r3*(1+3*t),cushion=-t3*r*(4-3*t)
 const u=t3*(10+t*(6*t-15))
 q.lerpVectors(d.from,d.to,u)
 q.addScaledVector(d.entry,slope)
 const arch=64*r3*t3
 q.y+=d.rise*arch-cushion*d.sole
 if(d.tilt)q.addScaledVector(d.tilt,t2*r3)
 return q
}
function centreLine(d,t,q){
 if(d.entry)return flyThrough(d,t,q)
 // Taper the vertical acceleration at foot contact. Both ends are
 // position-continuous, with no slide after the claws have closed.
 const u=t*(d.pace+t*(3-2*d.pace+t*(d.pace-2)))+.82*(3-d.pace)*t**4*(1-t)**2
 // If the rising end lies directly in the path, gain height before
 // carrying the full horizontal speed over the end of the rail.
 const delay=d.high?.168+.832*smoothstep(t,.031,.67):1
 q.lerpVectors(d.from,d.to,u*delay)
 if(d.high||d.choice?.vault)q.y=d.from.y+(d.to.y-d.from.y)*(d.choice?.vault?min(1,3.8*u):u)
 q.y+=d.rise*sin(PI*u)
 q.addScaledVector(d.bend||zero,t*(1-t)*(1-t))
 return q
}
// A broad shoulder to the arc, highest just before the bird opens
// its feet. The correction carries no velocity at either endpoint.
function arcWeight(d,t){
 const k=t*(1-t)
 if(!d.entry)return k*k*(d.high?23.6-15.2*t:6.4+19.2*t)
 // On a long glide reserve height for the flare. A correction at
 // half-distance would be spent before reaching the raised tip.
 const w=smoothstep(d.duration,.341,.969),u=t*t*t,late=u*(1-u)
 return 64*(k*k*k*(.53+.94*t)*(1-.438*w)+.724*w*late*late*late)
}
export function approachPoint(d,t,q){
 centreLine(d,t,q)
 if(d.detour)q.addScaledVector(d.detour,arcWeight(d,t))
 return q
}
// Sweep the whole body through each segment rather than testing spaced
// points. A wire, a thin pane or a door jamb can fall between two samples.
function intersects(b,a,q,h){
 let lo=0,hi=1
 for(let k=0;k<3;k++){
  const origin=k===0?a.x:k===1?a.y:a.z
  const delta=(k===0?q.x:k===1?q.y:q.z)-origin
  const lower=b[k]-(k===1?h:.06),upper=b[k+3]+(k===1?-.012:.06)
  if(abs(delta)<1e-8){
   if(origin<=lower||origin>=upper)return false
   continue
  }
  const u=(lower-origin)/delta,v=(upper-origin)/delta
  lo=max(lo,min(u,v));hi=min(hi,max(u,v))
  if(hi-lo<1e-7)return false
 }
 return hi>0&&lo<1
}
// Clip the swept body against the tilted strip beneath the rail's
// upper tangent. In these coordinates the top of the rail is always
// at y=0. Endpoints matter, so a safe pass around the tip stays valid.
function throughRod(r,to,p,q){
 const x=p.x-to.x,z=p.z-to.z,y=p.y-to.y
 const dx=q.x-p.x,dz=q.z-p.z,dy=q.y-p.y
 const u=x*r.x+z*r.z,du=dx*r.x+dz*r.z
 const h=y-u*r.grade,dh=dy-du*r.grade
 if(h>=-.00027&&h+dh>=-.00027)return false
 const pad=r.rad+.127*r.h
 let start=0,end=1
 for(let k=0;k<3;k++){
   const base=k===0?u:k===1?h:x*r.z-z*r.x
   const step=k===0?du:k===1?dh:dx*r.z-dz*r.x
   const low=k===0?r.lo:k===1?-.77*r.h-r.rad:-pad
   const high=k===0?r.hi:k===1?-.00027:pad
   if(abs(step)<1e-8){
     if(base<=low||base>=high)return false
     continue
   }
   const a=(low-base)/step,b=(high-base)/step
   start=max(start,min(a,b));end=min(end,max(a,b))
   if(start>=end)return false
 }
 return true
}
function clear(f,d,rail){
 const limits=f.limits,q=new Vector3(),p=d.from.clone()
 const n=max(rail?19:9,Math.ceil(d.distance/(f.zone?.18:.064)))
 for(let i=1;i<=n;i++){
  const t=i/n
  approachPoint(d,t,q)
  const h=f.height*(.844+.153*smoothstep(t,.68,.99))
  if(rail&&throughRod(rail,d.to,p,q))return false
  if(q.x<limits[0]+.06||q.x>limits[3]-.06||q.z<limits[2]+.06||q.z>limits[5]-.06||
   q.y<limits[1]-.001||q.y+h>limits[4]||q.y+.018<f.world.terrain?.(q.x,q.z))return false
  const span=max(abs(p.x-q.x),abs(p.z-q.z))+.061
  for(const b of localTo(f.boxes,p,span)){
   if(f.rods.has(b)||b[4]<=min(p.y,q.y)+.012||b[1]>=max(p.y,q.y)+h)continue
   if(intersects(b,p,q,h))return false
  }
  p.copy(q)
 }
 return true
}
// The end of a tilted perch can be well above the requested point.
// Treat the rail as a finite segment. In the horizontal contact
// frame, intersect it with two discs, one for the toes, one for the
// sweep of the primaries. Only the interval inside the disc matters.
function railFrame(f,d,all=false){
 const l=d.choice?.line,axis=l?.delta,rad=thickness(l)
 if(!axis||!rad||d.choice.toes||d.choice.cling||d.choice.ceiling||d.distance<.074)return null
 const span=hypot(axis.x,axis.z)
 if(span<.032)return null
 if(!all&&abs(axis.y)<.022&&d.from.y>=d.to.y-.033&&(!d.entry||d.entry.y>-.041))return null
 const x=axis.x/span,z=axis.z/span
 const t=d.choice.t??clamp(((d.to.x-l.start.x)*x+(d.to.z-l.start.z)*z)/span,0,1)
 const grade=axis.y/span,h=f.height,wing=d.span*halfSpan[f.b]
 const dx=d.from.x-d.to.x,dz=d.from.z-d.to.z
 const v=dx*z-dz*x
 const course=atan2((v<0?-1:1)*(dx*x+dz*z),abs(v))
 return {x,z,grade,lo:-span*t,hi:span*(1-t),h,rad,wing,
   pad:rad+.223*h,course,duration:d.duration,side:-Math.sign(v)||1,
   // A bank in free flight lowers the inside wing. During a leap the
   // only comparable exposure is flying over the raised longitudinal tip.
   roll:d.entry?smoothstep(abs(grade),.062,.524):
     .59*smoothstep(abs(grade),.511,.733)*smoothstep(abs(course),.91,1.446)}
}
function clearance(r,x,z,y,eta){
 const u=x*r.x+z*r.z,v=x*r.z-z*r.x
 const free=smoothstep(eta,.012,.124)
 const sweep=smoothstep(eta,.051,.207)
 let rise=0
 for(let j=0;j<2;j++){
   const width=j?r.rad+r.wing*(.382+.437*sweep):r.pad
   if(abs(v)>=width||u>r.hi+width||u<r.lo-width)continue
   let centre=u,d2=width*width-v*v
   if(j){
     // The wing's reach across the bird is much larger than its
     // chord. Clip an ellipse in the instantaneous flight direction.
     const theta=r.course*(1-smoothstep(1-eta/r.duration,.323,.876))
     const left=cos(theta),along=sin(theta)
     const fwd=min(width,r.rad+r.h*.441+r.wing*.119)
     const area=left*left*fwd*fwd+along*along*width*width
     centre+=v*left*along*(width*width-fwd*fwd)/area
     d2=width*width*fwd*fwd*(area-v*v)/(area*area)
     if(d2<=0)continue
   }
   const reach=sqrt(d2)
   const a=max(r.lo,centre-reach),b=min(r.hi,centre+reach)
   if(b<=a)continue
   const low=min(a*r.grade,b*r.grade),high=max(a*r.grade,b*r.grade)
   if(low>y+r.h+r.rad)continue
   const margin=j?-r.h*(.413-(.164+.557*r.roll)*sweep):.062*r.h
   const need=high+margin
   rise=max(rise,(need>0?need*free:need)-y)
 }
 return rise
}
function requiredLift(d,r){
 const q=new Vector3()
 const n=clamp(Math.ceil(d.distance/.056),19,46)
 let up=0
 for(let i=1;i<n;i++){
   const t=i/n
   approachPoint(d,t,q)
   const gap=clearance(r,q.x-d.to.x,q.z-d.to.z,q.y-d.to.y,d.duration*(1-t))
   if(gap<.002)continue
   const w=arcWeight(d,t)
   // Near the endpoints preserve the original departure and arrival.
   // An overlap at the starting point cannot justify a metre-high hop.
   const load=smoothstep(t,.036,.201)*smoothstep(1-t,0,.108)
   up=max(up,load*(gap+.007)/max(.088,w))
 }
 return up
}
function arcSafe(f,d){
 const r=railFrame(f,d)
 if(!r)return clear(f,d)
 let up=requiredLift(d,r)
 if(up<.002&&clear(f,d,r))return true
 const headroom=max(0,f.limits[4]-f.height-max(d.from.y,d.to.y))
 const cap=min(headroom,.63,.104+d.duration*.839,d.distance*.81)
 const reach=min(.532,r.wing*.933+r.rad,.067+d.distance*.421)
 if(!d.entry&&up>min(cap,.214)){
   d.high=true
   const lifted=requiredLift(d,r)
   const steep=d.to.y-d.from.y>d.distance*.415&&abs(r.grade)>.436
   if(lifted+(steep?-.084:.023)<up)up=lifted
   else d.high=false
 }
 const direct=d.detour=new Vector3(0,min(cap,up),0)
 const safe=clear(f,d,r)
 if(up<=cap+.004&&safe)return true
 // A low ceiling, leaf or balcony may rule out the higher approach.
 // Curve away from the rising tip, trying the nearer side first.
 const down=clamp(r.grade,-.614,.614)
 let best=null,loss=Infinity
 if(safe){best=direct;loss=max(0,up-cap)}
 for(const k of [.63,1,-1]){
   const w=reach*abs(k),across=r.side*k*reach
   const bend=d.detour=new Vector3(-r.z*across-r.x*down*w,0,r.x*across-r.z*down*w)
   const lift=requiredLift(d,r)
   bend.y=min(cap,lift)
   if(!clear(f,d,r)){
     bend.y=0
     if(!clear(f,d,r))continue
   }
   const cost=max(0,lift-bend.y)
   if(cost<loss){best=bend;loss=cost}
   if(cost<.003)break
 }
 d.detour=best
 if(!best||loss>=.041)d.high=false
 return !!best&&loss<.041
}
const wrap=x=>atan2(sin(x),cos(x))
// A bird turning back across the shaft sweeps the raised end with
// its tail, while the feet can already be well clear of the branch.
// Measure the part of the fan reaching the finite uphill segment.
// Length, foreshortening and drop in metres from the animated tip
// paths during a flare. The fan narrows towards the pair of rectrices.
const tailLength=[.432,.328,.148,.187,.232]
const retract=[.088,.118,.043,.051,.056]
const tailDrop=[.234,.213,.082,.107,.142]
const fanWidth=[.044,.047,.044,.055,.061]
function tailRoom(f,d,r){
 if(!tailLength[f.b])return -1
 const b=f.b,dx=d.from.x-d.to.x,dz=d.from.z-d.to.z
 const side=dx*r.x+dz*r.z
 const uphill=Math.sign(r.grade)||Math.sign(side)||1
 const face=atan2(-r.z,r.x)
 const sign=cos(d.angle-face)<0?-1:1
 const goal=d.yaw??(sign>0?face:face+PI)
 if(d.yaw==null&&sign*(dx*r.z-dz*r.x)<=0)return -1
 if(side*uphill<-.082)return -1
 // Follow the same rate-limited yaw as the landing controller. The
 // feet follow the arc, but the plume trails the rotating pelvis.
 const p=d.from.clone(),q=new Vector3()
 const n=41,dt=d.duration/n
 let yaw=f.heading||0,required=0
 for(let j=1;j<n;j++){
   const t=j/n
   approachPoint(d,t,q)
   const v=atan2(p.x-q.x,p.z-q.z)
   const progress=smoothstep(t,.29,.93)
   const target=v+wrap(goal-v)*(1-Math.exp(-5*progress))
   if(d.yaw==null)yaw+=clamp(wrap(target-yaw)*(1-Math.exp(-12.8*dt)),-dt*9.21,dt*9.21)
   else yaw+=wrap(goal-yaw)*(1-Math.exp(-9.3*dt))
   p.copy(q)
   if(t<.289||t>.916)continue
   const x=q.x-d.to.x,z=q.z-d.to.z,y=q.y-d.to.y
   const along=sin(yaw)*r.x+cos(yaw)*r.z
   const cross=sin(yaw)*r.z-cos(yaw)*r.x
   if(along*uphill<-.142)continue
   const reach=tailLength[b]-retract[b]*smoothstep(t,.362,.889)
   const shelf=(b===0?.016:b===1?.022:.046)-tailDrop[b]*smoothstep(t,.243,1.016)
   for(let i=0;i<5;i++){
     const u=.49+.124*i,s=u*reach
     const a=x*r.x+z*r.z+s*along
     const across=x*r.z-z*r.x+s*cross
     const w=fanWidth[b]*(1-.45*smoothstep(u,.689,1))+r.rad+.013
     if(abs(across)>w||a>r.hi+w||a<r.lo-w)continue
     const high=clamp(a+.47*w*uphill,r.lo,r.hi)*r.grade
     const fall=.18*r.h+(shelf-.18*r.h)*clamp((u-.367)/.633,0,1)
     const need=high+.017-y-fall
     if(need<=0)continue
     const weight=1-smoothstep(t,.851,.952)
     required=max(required,weight*need/max(.21,arcWeight(d,t)))
   }
 }
 return required
}
// When crossing the shaft tail-first, the inside wrist and tips
// pass the upper end on the stroke preceding the final flare.
function raisedEnd(d,r){
 const grade=abs(r.grade),uphill=Math.sign(r.grade)
 const strength=smoothstep(grade,.104,.316)*smoothstep(r.wing,.307,.455)
 if(!strength)return 0
 const q=new Vector3()
 const span=1.018*r.wing+r.rad
 const tip=uphill>0?r.hi:-r.lo
 let lift=0
 for(let i=7;i<=26;i++){
   const t=i/31
   approachPoint(d,t,q)
   const x=q.x-d.to.x,z=q.z-d.to.z
   const gap=x*r.z-z*r.x
   if(abs(gap)>=span)continue
   const along=uphill*(x*r.x+z*r.z)
   const high=min(tip,along+sqrt(span*span-gap*gap))
   const need=high*grade+.217*r.h-(q.y-d.to.y)
   const contact=smoothstep(t,.237,.369)*smoothstep((1-t)*d.duration,.061,.183)
   const extent=1-smoothstep(abs(gap)/span,.861,1)
   lift=max(lift,contact*extent*need/max(.21,arcWeight(d,t)))
 }
 return min(lift*.81,.141)*strength
}
function protectTail(f,d){
 const r=railFrame(f,d,true)
 if(!r)return
 const demand=tailRoom(f,d,r)
 if(demand<0)return
 const pressure=demand>=.008?min(.39,demand+.019):0
 const room=max(0,f.limits[4]-f.height-max(d.from.y,d.to.y))
 const cap=min(room,.63,.104+d.duration*.839,d.distance*.81)
 const lower=abs(r.grade)>.027?Math.sign(r.grade):0
 const direct=d.detour
 const margin=direct?max(0,.393-hypot(direct.x,direct.z)):.373
 const offset=lower?min(margin,d.distance*.443,pressure*.71/(.18+abs(r.grade))):0
 // Take height out of the correction by moving towards the low
 // end. If a wall rules out that side, keep trying steeper arcs.
 for(const drift of offset>.001?[offset,offset*.58,0]:[0]){
   const bend=(direct||zero).clone()
   bend.x-=r.x*lower*drift
   bend.z-=r.z*lower*drift
   bend.y=min(cap,bend.y+max(.29*pressure,pressure-abs(r.grade)*drift))
   d.detour=bend
   const lift=raisedEnd(d,r)
   if(!pressure&&lift<.002)break
   bend.y=min(cap,bend.y+lift)
   if(clear(f,d,r))return
 }
 d.detour=direct
}
function paced(f,d,travel){
 protectTail(f,d)
 if(!d.detour||d.entry)return d
 // A detour is real distance. A short leap around a post cannot be
 // made at the cadence of a straight hop over the floor.
 const extra=.621*hypot(d.detour.x,d.detour.z)+.394*max(0,d.detour.y-.481*d.distance)
 const shift=min(.167,.371*d.duration,extra/travel)
 if(shift<.018)return d
 d.duration+=shift
 const phase=.224-(d.phase/(2*PI))%1
 d.cycles=clamp(phase+Math.round(d.duration/(planforms[f.b][0]*1.04)-phase),.413,4.72)
 return d
}
export function planApproach(f,to,yaw,choice){
 const from=f.p.clone(),axis=to.clone().sub(from)
 const distance=axis.length(),speed=hypot(f.v.x,f.v.z)
 const maxD=choice?(f.zone?11.46:3.94):f.zone?3.38:1.85
 if(distance>maxD||!Number.isFinite(distance))return null
 const limit=max(0,f.limits[4]-max(from.y,to.y)-f.height-.009)
 const perch=!(f.fly||choice?.cling)
 const rise=min(limit,perch?clamp(.048+distance*.218,.06,f.zone?.72:.253):clamp(distance*.155,.031,f.zone?.62:.236))
 const span=perch?.448+.552*smoothstep(distance,.116,.736):1
 const travel=f.caged?1.52:f.zone===1?10.94:f.zone===2?7.04:3.14
 let duration=clamp(.19+distance/(travel+.147*speed),.243,1.08)
 axis.normalize()
 const along=f.v.dot(axis)
 const pace=clamp(along*duration/max(.08,distance),f.fly?.985:1.04,1.72)
 const bend=f.v.clone().addScaledVector(axis,-along).multiplyScalar(duration)
 bend.y=clamp(bend.y,-.32*rise,1.12*rise)
 bend.clampLength(0,distance*1.17)
 const phase=f.drive.phase||0
 const guided=f.fly&&!choice?.vault&&!choice?.ceiling&&!choice?.cling
 if(guided){
  // Let a fast bird spend longer dissipating speed. Approaching a branch
  // from below or after a hover needs more time to build thrust.
  const carrier=clamp(speed/travel,0,1.65)
  const approach=.184+distance/(travel*(.677+.311*carrier))
  const catchTime=along>.12?1.793*distance/along:1.75
  duration=clamp(min(approach,catchTime),.19,1.287)
 }
 if(choice?.toes)duration=clamp(choice.eta*1.12+.071,.128,.296)
 const period=planforms[f.b][0]
 const ideal=duration/(period*1.04)
 const delta=.224-(phase/(2*PI))%1
 const cycles=clamp(delta+Math.round(ideal-delta),.413,4.72)
 const d={from,to,span,angle:f.yaw,yaw,choice,duration,speed,rise,bend,pace,distance,phase,cycles,time:0,
  wasGliding:f.glide||0,startRate:f.drive.rate||0}
 if(choice?.vault)d.rise=min(limit,max(.246,rise))
 if(guided){
   // A narrow up-and-over arc is enough for the toe pads to clear the
   // branch. An incoming dive should not instantly turn into a climb.
   const ratio=clamp(distance/(.032+duration*speed),.12,1)
   const pad=(f.zone?.042:.014)+min(.048,.014*distance)
   const height=to.y-from.y
   const high=smoothstep(height,-.32,.37)
   d.rise=min(limit,(pad+high*min(f.zone?.127:.069,distance*.089))*smoothstep(distance,.042,.499))
   d.sole=min(.041,.061*duration)
   d.entry=f.v.clone().multiplyScalar(duration)
   // At very close range an outstretched foot arrests the last part of
   // the turn. Keep a late tap from carrying the bird through the target.
   const runway=distance*2.166+.058
   d.entry.clampLength(0,runway)
   const n=d.entry.dot(axis)
   if(n<-.67*distance)d.entry.addScaledVector(axis,-.67*distance-n)
   const az=f.bankVelocity||0
   if(abs(az)>.015&&ratio>.35){
    const t=.5*duration*duration*az
    d.tilt=new Vector3(t*f.v.z,0,-t*f.v.x).clampLength(0,distance*1.46)
   }
 }
 if(!choice||arcSafe(f,d))return paced(f,d,travel)
 d.detour=null
 if(d.entry){
  // When the pilot asks to alight inside a single wingspan, a wide
  // brake may already be obstructed. Try a short, folded approach
  // before discarding the incoming velocity. The landing pose still
  // raises both wrists when the feet come over the upper tangent.
  if(choice.line&&d.distance<.884){
   d.span=min(d.span,.297+.483*smoothstep(distance,.257,.894))
   if(arcSafe(f,d))return paced(f,d,travel)
   d.detour=null
  }
  d.tilt=null
  d.rise=0
  if(arcSafe(f,d))return paced(f,d,travel)
  d.detour=null
  // An unsafe approach is declined. Never tunnel through a pane by
  // replacing a failed airborne turn with a straight teleport.
  d.entry.multiplyScalar(.47)
  return arcSafe(f,d)?paced(f,d,travel):null
 }
 bend.set(0,0,0)
 if(arcSafe(f,d))return paced(f,d,travel)
 d.detour=null
 d.rise=0
 return arcSafe(f,d)?paced(f,d,travel):null
}
