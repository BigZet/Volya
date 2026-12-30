import {MathUtils} from 'three'
import {footing} from './sway'
import {macawStance} from './hock'
import {clamp} from './shared'
import {strideLength,boundWeight} from './gait'

const {sin,cos,atan2,PI,min,max,abs,hypot}=Math
const {damp,lerp,smoothstep:ease}=MathUtils
const circle=2*PI
const footSpeed=[.843,.934,1,.892,.874,1]
const advance=[.061,.026,.034,.029,.03,.021]
const pelvis=[.101,.082,.088,.079,.084,0]
const wrap=u=>u-Math.floor(u)
// The IK targets are in local feet coordinates. These lengths convert
// them to the *actual* metres travelled by each species, independently
// of the size and coordinate conventions of the source mesh.
const height=[.614*.535,.25389,.201655,.292774,.33722,.248]
const ankle=[macawStance*.535,.0243288,.0226393,.02186296,.0235222,.042*.762]
const sideUnit=[.077*.535,...ankle.slice(1,5),.037*.762]
const deepUnit=[.612*.535,...height.slice(1,5).map(v=>1.06*v),.362*.762]
export {ankle,sideUnit,deepUnit}

// The root can start moving halfway through a gait cycle. Begin with
// one foot under the body, loading the other one in place, rather than
// jumping straight to opposite ends of a full stride. At the end keep
// the planted foot fixed until its mate has found a comfortable stance.
function settle(a,gait,walk,dt,flight,air){
 const {manner:m,b}=a
 const prevX=gait.x,prevZ=gait.z,prevYaw=gait.heading
 const canWalk=air<.017&&!a.duet&&!a.care&&!a.tricks?.busy&&!flight?.climb&&(!flight?.launch||walk)&&!gait.turning
 const changed=footing(a,gait,canWalk?flight?.platform:null)
 if(gait.rail)gait.heading+=gait.axis
 gait.runDX=gait.x-prevX;gait.runDZ=gait.z-prevZ
 if(changed)gait.active=gait.returning=false
 const active=canWalk&&walk
 const start=active&&!gait.active
 const stop=canWalk&&!walk&&gait.active
 gait.start=start
 gait.resume=start&&gait.returning
 if(start){
   // The velocity integrator has already moved the centre of mass before
   // this frame. Keep the initial stance where it was on the last frame.
   const step=!changed&&hypot(gait.x-prevX,gait.z-prevZ)<.056&&abs(prevYaw-gait.heading)<.31
   gait.beginX=step?prevX:gait.x;gait.beginZ=step?prevZ:gait.z
   gait.beginYaw=step?prevYaw:gait.heading
   const liftLeft=(flight?.across||0)<-.06||abs(flight?.across||0)<.06&&(flight?.yawSpeed||0)>1
   const first=liftLeft?.701:.201
   if(!gait.returning||gait.halt>.147)gait.bias=first-a.stride/circle
 }
 if(stop){
   const [l,r]=m.legs
   const metric=leg=>(leg.lastLift||0)*.36+hypot((leg.lastX||0)*sideUnit[b],(leg.lastZ||0)*deepUnit[b])
   gait.leading=metric(l)>metric(r)?-1:1
   gait.halt=0
   gait.returning=true
   for(const leg of m.legs){
     leg.fromX=leg.lastX||0
     leg.fromZ=leg.lastZ||0
     leg.fromYaw=leg.lastYaw||0
     leg.fromLift=leg.lastLift||0
     leg.fromToe=leg.lastToe||0
     leg.backRaise=clamp(hypot(leg.fromX*sideUnit[b],leg.fromZ*deepUnit[b])/height[b]*4.43+.263*abs(leg.fromYaw),0,.722)
   }
 }
 gait.active=active
 if(!canWalk||active)gait.returning=false
 if(gait.returning){
   gait.halt+=dt
   if(gait.halt>.211)gait.returning=false
 }
 gait.canWalk=canWalk
 gait.dt=dt
}

function place(leg,a,k,gait,stance,pivot,rail){
 const obj=a.obj,b=a.b,width=sideUnit[b],length=deepUnit[b]
 if(!obj||!gait.canWalk||(!gait.active&&!gait.returning)){
   leg.pinned=false;leg.releasing=leg.blend=0
   leg.lastWX=leg.lastWZ=null
   leg.lastX=leg.lastZ=leg.lastYaw=leg.lastToe=leg.lastLift=0
   return
 }
 const {x,z,heading}=gait
 const right=cos(heading),left=sin(heading)
 let lock=false
 if(gait.returning){
   const delay=gait.leading===k?0:.101
   const t=clamp((gait.halt-delay)/.109,0,1),release=1-ease(t,0,1)
   const arc=sin(PI*t)**1.047
   leg.pinned=leg.pinned&&t===0
   leg.x=leg.fromX*release;leg.z=leg.fromZ*release
   leg.yaw=leg.fromYaw*release
   leg.lift=leg.fromLift*release+arc*leg.backRaise*(1-leg.fromLift)
   leg.toe=leg.fromToe*release+.21*sin(2*PI*t)*leg.backRaise
   leg.curl=lerp(leg.curl,rail?1-.874*arc:.098*arc,leg.backRaise)
   leg.releasing=0
   if(leg.pinned){
     const u=leg.pinX-x,v=leg.pinZ-z
     leg.x=(u*right-v*left-k*ankle[b])/width
     leg.z=(u*left+v*right)/length
     leg.fromX=leg.x;leg.fromZ=leg.z
   }
   lock=leg.pinned
 }else{
   if(gait.start){
     const dx=k*ankle[b]+(gait.resume?width*leg.lastX:0),dz=gait.resume?length*leg.lastZ:0
     const r=cos(gait.beginYaw),l=sin(gait.beginYaw)
     leg.pinX=gait.beginX+r*dx+l*dz
     leg.pinZ=gait.beginZ+r*dz-l*dx
     leg.facing=gait.beginYaw+(gait.resume?leg.lastYaw:0)
     leg.pinned=true
     leg.releasing=0
     if(gait.resume&&leg.lastLift>.046){
       leg.pinned=false;leg.blend=1
       leg.resumeLift=leg.lastLift;leg.resumeYaw=leg.lastYaw
       leg.resumeToe=leg.lastToe;leg.resumeCurl=leg.lastCurl
     }else leg.blend=0
   }
   if(leg.blend>0){
    // A quick change of mind halfway through the stopping step does not
    // teleport the raised foot back to the floor.
    leg.blend=max(0,leg.blend-gait.dt/.076)
    const u=leg.pinX-x,v=leg.pinZ-z,w=ease(leg.blend,0,1)
    leg.x=lerp(leg.x,(u*right-v*left-k*ankle[b])/width,w)
    leg.z=lerp(leg.z,(u*left+v*right)/length,w)
    leg.yaw=lerp(leg.yaw,leg.resumeYaw,w)
    leg.lift=max(leg.lift,w*leg.resumeLift)
    leg.toe=lerp(leg.toe,leg.resumeToe,w)
    leg.curl=lerp(leg.curl,leg.resumeCurl||0,w)
    if(leg.lift>.047)stance=false
   }
   if(leg.pinned||leg.releasing){
     // Reproject the last world contact into the new frame as the
     // bird accelerates or turns. Relax it only after the toes lift.
     const u=leg.pinX-x,v=leg.pinZ-z
     const side=(u*right-v*left-k*ankle[b])/width,back=(u*left+v*right)/length
     const da=leg.facing-heading,turn=atan2(sin(da),cos(da))
     const offset=hypot((side-leg.x)*width,(back-leg.z)*length)
     const canHold=k*side>-.83&&abs(side)<1.334&&abs(back)<.201&&abs(turn)<1.13&&
       offset<height[b]*(pivot?.246:.154)
     const snapped=offset>height[b]*.497
     if(leg.pinned&&stance&&canHold){
       leg.x=side;leg.z=back;leg.yaw=clamp(turn,-.713,.713)
       lock=true
     }else if(!snapped){
       if(leg.pinned){
         leg.releasing=1
         leg.recover=stance?clamp(offset/height[b]*5.85,.356,.684):.213
         leg.delay=(stance?.083:.057)*(.96+.161*abs(turn))
       }
       leg.releasing=max(0,leg.releasing-gait.dt/leg.delay)
       const t=1-leg.releasing,blend=1-ease(t,0,1)
       const arc=sin(PI*t)**.814
       leg.x=lerp(leg.x,clamp(side,k>0?-.981:-1.894,k>0?1.894:.981),blend)
       leg.z=lerp(leg.z,clamp(back,-.24,.24),blend)
       leg.yaw=lerp(leg.yaw,clamp(turn,-.741,.741),blend)
       leg.lift=max(leg.lift,leg.recover*arc)
       if(rail)leg.curl*=1-.841*leg.recover*arc
     }else leg.releasing=0
   }
   if(!lock&&leg.lastWX!=null&&!gait.start){
     // Every free foot has finite reach per beat. A reversal of input
     // should redirect the recovery arc, not move the ankle across the
     // entire body between two frames.
     const dx=k*ankle[b]+width*leg.x,dz=length*leg.z
     const u=x+right*dx+left*dz-leg.lastWX,v=z+right*dz-left*dx-leg.lastWZ
     const distance=hypot(u,v)
     const limit=height[b]*gait.dt*(6.81+1.53*leg.lift)
     if(distance>limit&&distance<height[b]*.52){
       const amount=(distance-limit)/distance
       leg.x-=amount*(u*right-v*left)/width
       leg.z-=amount*(u*left+v*right)/length
       const q=gait.dt*18.6
       leg.yaw=clamp(leg.yaw,leg.lastYaw-q,leg.lastYaw+q)
     }
   }
   if(stance&&!lock&&!leg.releasing){
      const dx=k*ankle[b]+width*leg.x,dz=length*leg.z
      leg.pinX=x+right*dx+left*dz
      leg.pinZ=z+right*dz-left*dx
      leg.facing=heading+leg.yaw
      lock=true
   }
 }
 leg.pinned=lock
 const dx=k*ankle[b]+width*leg.x,dz=length*leg.z
 leg.lastWX=x+right*dx+left*dz
 leg.lastWZ=z+right*dz-left*dx
 leg.lastX=leg.x;leg.lastZ=leg.z;leg.lastYaw=leg.yaw
 leg.lastLift=leg.lift;leg.lastToe=leg.toe;leg.lastCurl=leg.curl
}

// Estimate the last footprint while the running bird is decelerating.
// Choose it once, in support coordinates. A late steering command can
// turn the bird over the toes but cannot drag them across the floor.
function plantForLaunch(leg,gait,b,k){
 const t=gait.wind,side=sideUnit[b],depth=deepUnit[b],foot=k*ankle[b]
 if(t<(b===5?.218:.042)||leg.lastWX==null){
   leg.plant=null
   return false
 }
 const c=cos(gait.heading),s=sin(gait.heading)
 let arc=leg.plant
 if(!arc){
   const dx=leg.lastWX-gait.x,dz=leg.lastWZ-gait.z
   const q=max(.01,gait.windStep),end=(1-t)*.887/q
   const x=dx-end*gait.runDX,z=dz-end*gait.runDZ
   const u=(x*c-z*s-foot)/side,v=(z*c+x*s)/depth
   const keep=leg.pinned&&k*u>-.702&&abs(u)<1.207&&abs(v)<.192
   const lead=leg.lastLift>.073||gait.bounding>.54
   const from=b===5?max(.137,t-q*(lead?.863:.249)):max(0,t-q*(lead?.92:.326))
   const to=b===5?(lead?.719:.826):.844
   const target=b===5?(.843-t)*.926/q:(.848-t)*.901/q
   const dx1=keep?0:foot*c+gait.runDX*target-dx
   const dz1=keep?0:-foot*s+gait.runDZ*target-dz
   const lift=keep?0:clamp(hypot(dx1,dz1)/height[b]*2.33,.293,.856)
   arc=leg.plant={x:leg.lastWX,z:leg.lastWZ,dx:dx1,dz:dz1,from,to,lift,keep,
    startLift:leg.lastLift,startToe:leg.lastToe,startYaw:leg.lastYaw}
 }
 const phase=(arc.keep||t+gait.windStep>=.999)?1:clamp((t-arc.from)/max(.001,arc.to-arc.from),0,1)
 // Clear the loaded foot early. A late start makes the ankle cover
 // almost a whole stride during the last two frames of the crouch.
 const travel=phase*(.119+phase*(2.762-1.881*phase))
 const shift=b===5?ease(phase,.084,.916):lerp(travel*ease(phase,.042,.148),1,ease(phase,.839,.944))
 const a=arc.x+arc.dx*shift,bx=arc.z+arc.dz*shift
 const dx=a-gait.x,dz=bx-gait.z
 leg.x=(dx*c-dz*s-foot)/side;leg.z=(dz*c+dx*s)/depth
 leg.lift=arc.startLift*(1-shift)+sin(PI*phase)**(b===5?1:1.101)*arc.lift*(1-.573*arc.startLift)
 leg.toe=arc.startToe*(1-shift)+.237*sin(2*PI*phase)*arc.lift
 leg.yaw=arc.startYaw*(1-shift)
 leg.curl=.167*leg.lift
 leg.take=phase>.9?1:1-.89*sin(PI*phase)
 leg.pinned=phase>=1
 leg.pinX=leg.lastWX=a;leg.pinZ=leg.lastWZ=bx;leg.facing=gait.heading+leg.yaw
 leg.lastX=leg.x;leg.lastZ=leg.z;leg.lastYaw=leg.yaw
 leg.lastLift=leg.lift;leg.lastToe=leg.toe;leg.lastCurl=leg.curl
 return true
}

function shape(leg,phase,flight){
 const swing=phase<flight
 const t=swing?phase/flight:(phase-flight)/(1-flight)
 const lift=swing?sin(PI*t)**1.427:0
 leg.half=t
 // Match the backward speed of the supporting pad at both ends.
 leg.carry=swing?ease(t,0,1)-.5-t*(1-t)*(1-2*t)*min(.734,flight/(1-flight)):.5-t
 // The toes peel off first at the back pad, close at the highest
 // point, then fan slightly with the heel lower than the front claws.
 leg.digit=swing?sin(circle*(t+.012))*lift**.74:0
 leg.reachBase=swing?ease(t,.47,.984):1-ease(t,0,.505)
 leg.clear=swing?ease(t,.0,.157)*(1-ease(t,.836,1)):0
 leg.weight=swing?0:sin(PI*t)
 leg.free=lift
}

// Coordinates of the lip in the frame of this particular foot. A palm
// must remain on the ledge; the four toes need not. Work in metres up
// to this point so a lovebird can use a narrower sill than a macaw.
function ledge(leg,k,b,flight,air){
 leg.lip=.35
 if(!flight||b===5||!(flight.lip<.136)||flight.climb||flight.invert||
    flight.perch&&flight.supportRadius>0||flight.platform||leg.tuck>.14)return
 const amount=air>.5?1-ease(flight.landingTime??2,.014,.146):1
 if(!amount)return
 const angle=flight.lipYaw||0
 const x=-sin(angle),z=-cos(angle),width=sideUnit[b],length=deepUnit[b]
 const sx=k*ankle[b]+width*leg.x,sz=length*leg.z
 const gap=flight.lip-x*sx-z*sz
 const palm=height[b]*.043
 const pull=max(0,palm-gap)*amount
 if(pull){
   leg.x-=pull*x/width
   leg.z-=pull*z/length
 }
 if(gap>height[b]*.177)return
 const s=sin(leg.yaw),c=cos(leg.yaw)
 const dx=k*(x*c-z*s)*(b?1.09/1.06:1),dz=x*s+z*c
 const size=hypot(dx,dz)
 leg.lip=(gap+pull)/size
 leg.edgeX=dx/size;leg.edgeZ=dz/size
 leg.hook=amount*(1-ease(max(leg.lift,leg.extend,leg.rest,air),.011,.437))
}

// A branch has no intrinsic direction. The nearest outward-facing axis
// flips by half a revolution during a reversal. Keep the two pads on the
// old side until the corresponding turn, and change sides in a short hop.
function pivotBranch(gait,flight,dt,b){
 const rail=!!(flight?.perch&&flight.supportRadius>0)
 const axis=rail?flight.rodYaw||0:0
 const grade=rail?flight.grade||0:0
 const delta=axis-gait.previous
 if(rail&&gait.rail&&abs(delta)>1.721){
  gait.turning=true
  gait.turnSide=delta>0?-1:1
  gait.turnTime=0
 }
 gait.previous=axis
 gait.rail=rail
 if(!rail)gait.turning=false
 let turn=1
 if(gait.turning){
   const span=[.203,.163,.149,.182,.194,.176][b]
   turn=min(1,gait.turnTime/span)
   gait.turnTime+=dt
   if(turn>=1)gait.turning=false
 }
 const u=ease(turn,.061,.935)
 gait.axis=axis+(gait.turnSide||0)*PI*(1-u)
 gait.grade=grade*(2*u-1)
 gait.bounce=gait.turning?sin(PI*turn)**1.421:0
 gait.release=gait.turning?ease(turn,0,.203)*(1-ease(turn,.751,1)):0
}

// A stride is the *pair* of footfalls. Stance travels linearly backwards
// in the local frame. During a bound the two contacts become synchronous
// and stance shortens enough to cover the same distance at sprint speed.
export function stride(a,dt,flight,steps,across,along,rate,air,grip,reach,fast,launch,walk){
 const m=a.manner,b=a.b,rail=!!flight?.perch
 const h=height[b],turn=flight?.yawSpeed||0
 const v=flight?.groundSpeed??strideLength(b,undefined,rail)*rate/circle
 const pivot=!rail?ease(abs(turn)*h*.165-v*.624,.013,.105):0
 const speed=hypot(v,rail?0:abs(turn)*h*.165)
 const distance=strideLength(b,speed,rail)
 const hop=boundWeight(b,v,rail)*(1-pivot)
 const forward=across*(1-pivot),out=along*(1-pivot)
 const gait=a.footCycle??(a.footCycle={})
 // A running departure still covers ground while the wing rises.
 // Finish the final stride at that speed. Hold the last planted pad
 // in world coordinates until the physical upward impulse arrives.
 const running=flight?.launch&&!rail&&v>.044&&gait.active
 if(running){walk=true;steps=1}
 const wind=running?flight.launch:0
 gait.windStep=wind-(gait.wind||0)
 gait.wind=wind
 const setting=wind+gait.windStep>=.999?1:ease(wind,.366,.764)
 pivotBranch(gait,flight,dt,b)
 if(gait.turning)steps=0
 const bound=m.bounding=damp(m.bounding||0,hop,23,dt)
 gait.bounding=bound
 settle(a,gait,walk,dt,flight,air)
 if(gait.canWalk&&!gait.returning&&!walk)steps=0
 const u=wrap(a.stride/circle+(gait.bias||0))
 const stretched=ease(rate,11,28),swing=lerp(.396,.445,stretched)
 const coast=clamp(1-h*.314/max(.001,distance),.543,.891)
 shape(gait,u,coast)
 const tall=steps*bound*lerp(.121,.271,ease(v,.86,3.54))*(rail?.552:1)
 m.hop=(a.inAir?0:gait.free*tall*(1-setting))+.069*gait.bounce
 m.crouch=steps*bound*.068*gait.weight
 const toeOff=steps*bound*ease(u,coast,1)
 // On a committed approach the pads, not the folded toes, meet the
 // branch. Keep them extended through the first frame after touchdown.
 if(a.inAir)gait.openForLanding=flight?.landingTime<.079&&m.surf<.2&&(b===5||!flight.surf)
 const flex=gait.openForLanding?(a.inAir?ease(flight.landingTime,.008,.079):0):1
 const tucked=air*(1-reach)*(1-.949*m.push)*flex
 const reachOut=air*reach
 let step=0
 for(let i=0;i<2;i++){
  const k=i?1:-1,leg=m.legs[i],w=m.wings[i]
  shape(leg,wrap(u+(i?0:.5)),swing)
  const lift=lerp(leg.free,gait.free*.47,bound)
  const rest=max(0,k*m.tuck),dance=max(0,k*m.beat)
  const stretch=max(0,k*m.unfold),salute=k>0?0:.27*m.helloWing
  const extend=reachOut*clamp(1+.108*k*(1-reach),0,1)
  const free=lerp(leg.clear,gait.clear,bound)
  const travel=steps*distance*lerp(leg.carry*(1-swing),gait.carry*(1-coast),bound)
  const reachAngle=lerp(.849,.758,grip)
  // During a pivot the feet walk opposite arcs. The curled toes lead
  // the swing, then fan out before the pad touches.
  const phi=pivot*clamp(turn*.362,-1,1)*reachAngle
  const angleShift=phi*leg.carry*steps
  const side=travel*forward+k*ankle[b]*(cos(angleShift)-1)
  const dz=-travel*out-k*ankle[b]*sin(angleShift)
  leg.lift=lift*steps*(1-setting)+.641*dance+(.351+.054*k)*gait.bounce
  leg.toe=lerp(leg.digit,gait.digit*.734,bound)*steps*(1-.641*grip)*(1-setting)
  leg.setDown=steps*leg.reachBase*(1-bound)*(1-grip)*max(out,0)
  const held=max(rest+salute,stretch)
  // Straighten the toes before withdrawing a resting or stretching foot.
  // Closing around air comes later, once the pad clears the branch.
  const freePad=rail?ease(held,.052,.25):1
  leg.rest=(rest+salute)*freePad
  leg.extend=stretch*freePad
  if(rail)leg.lift+=.329*ease(held,.007,.13)*(1-ease(held,.155,.532))
  leg.tuck=tucked
  leg.reach=extend
  leg.point=extend*(1-m.surf)*a.transfer.footClear
  leg.kick=m.push*.46+air*(m.push*.29+launch*.233+m.surf*.457)
  leg.yaw=angleShift-.168*leg.toe*k
  leg.hold=0
  leg.loadRadius=0
  leg.scratch=0
  leg.ceiling=leg.wall=leg.barRadius=leg.barLift=leg.barSpin=0
  leg.x=clamp(side/sideUnit[b],k>0?-.772:-1.683,k>0?1.683:.772)+k*.118*lift*steps
  leg.z=clamp(dz/deepUnit[b],-.196,.196)
  leg.swing=k*leg.lift
  leg.take=steps*lerp(leg.weight,gait.weight,bound)
  leg.curl=clamp(max(grip*a.transfer.touch*(1-free*steps)*(1-.921*max(dance,salute)),.978*tucked,
    .991*rest,.625*stretch,.228*leg.point,.361*max(0,leg.toe),.221*abs(leg.kick)),0,1)
  if(rail){
    const release=ease(held,0,.126)*(stretch>rest?.981:1-ease(held,.37,.796))
    leg.curl*=1-.963*max(gait.release,release)
  }
  if(air>0&&m.push>.061)leg.curl*=1-.906*ease(m.push,.114,.811)
  const locking=leg.lift<.0217/h&&m.hop<.006&&leg.rest<.009&&leg.extend<.009
  if(!plantForLaunch(leg,gait,b,k))place(leg,a,k,gait,locking,pivot,rail)
  if(leg.lift>0||setting)leg.toe=clamp(leg.toe,-1.338*leg.lift,1.284*leg.lift)
  ledge(leg,k,b,flight,air)
  step+=k*(gait.returning?leg.lift:lift*steps)
  w.bound=steps*bound*(rail?.62:1)
  w.loft=gait.free
  w.swing=u
  w.speedUp=ease(v,.48,3.2)
  w.raise=max(w.raise,(.381+.483*w.speedUp)*w.bound*(.73+.27*gait.free)+.063*toeOff,
    gait.bounce*(.614+.113*k*(gait.turnSide||0)))
 }
 // Briefly fix the head in space while each planted toe carries the body
 // past it. Catch up with a short forward thrust, twice per complete stride.
 const weight=steps*(1-bound)*(1-grip)*(1-air)
 const carry=weight*cos(circle*(u-.472))
 m.pelvis=pelvis[b]*carry*out
 m.translate-=weight*advance[b]*max(0,out)
 m.transfer=steps*(1-bound)*sin(circle*(u-.015))+(gait.returning?.37*step:0)
 const p=wrap(u*2+.032)
 m.lead=steps*(1-bound)*(ease(p,.08,.473)-p-.201)*.5*distance/h*.672
 m.leadX=m.lead*forward;m.leadZ=m.lead*out
 m.nod-=.036*m.crouch/.068+.033*steps*bound*gait.free
 return step
}

function limitSweep(l,dt,speed,eta){
 // A floor ray can lose its shelf, or signal water contact at once.
 // Allow each leg enough time to sweep clear of the lower abdomen.
 // A genuine impact deadline always takes priority.
 const fraction=eta==null?0:dt/max(dt,eta-.009)
 const move=max(dt*8.46*speed,l.previousTuck*fraction)
 const reach=max(dt*10.4*speed,l.previousPoint*fraction)
 const curl=max(dt*11.3*speed,l.previousGrip*fraction)
 l.tuck=clamp(l.tuck,l.previousTuck-move,l.previousTuck+move)
 l.point=clamp(l.point,l.previousPoint-reach,l.previousPoint+reach)
 l.curl=clamp(l.curl,l.previousGrip-curl,l.previousGrip+curl)
}

// A dry perch has to come out of the closed fist before the leg can
// trail behind the bird. The two rear digits unload slightly earlier.
// Retraction follows the first stroke, with the feet responding to air
// pressure and roll below the centre of mass, independently of the tail.
export function flightFeet(a,flight,weather,m,dt){
 const r=a.transfer,g=a.footCycle,b=a.b,flow=r.flow
 // The wall and ceiling weights decay during the first few strokes.
 // Start the folding clock at release. A fractional remnant of contact
 // must not start a second take-off when it finally drops to zero.
 const hanging=max(m.cling.weight||0,a.tricks.ceiling||0)
 const air=a.inAir&&!a.tricks.hop&&(b!==5||!hanging)
 const time=g.aloft=air?(g.aloft||0)+dt:0
 const speed=flow.speed||1,phase=a.clock
 const power=(1-(a.glide||0))*(flow.hold??1)
 const glance=clamp(r.turn*.578+.322*flow.slip,-1,1)
 const gust=clamp(.661*weather.across+.349*flow.rudder+.248*weather.ripple,-1,1)
 // The tarsus hangs slightly lower in a slow float. A loaded downstroke
 // tucks both feet higher; a crosswind deflects the leeward foot first.
 const brake=clamp(flight?.brake||0,0,1)
 const float=1-ease(flight?.cruise??1,.231,.794)
 const beat=sin(phase-.611)*power
 const press=clamp(flow.inertia||0,-1,1)
 const gustLoad=abs(weather.ripple)+.577*abs(weather.rise)
 const drift=clamp(.917*gust-.62*glance-.221*weather.across,-1,1)
 const goal=air?.042+.16*(a.glide||0)+.384*float+.377*brake+.191*gustLoad-
   .221*press-.127*beat+.093*weather.wave*abs(gust):0
 g.heat=damp(g.heat||0,goal,25*speed,dt)
 g.airReach=damp(g.airReach||0,g.heat,31*speed,dt)
 g.sweep=damp(g.sweep||0,air?drift:0,15*speed,dt)
 g.drift=damp(g.drift||0,g.sweep,29*speed,dt)
 const weight=ease(time,.05/speed,.156/speed)*(1-.91*m.surf)
 const wind=r.windup
 const eta=flight?.landingTime??2
 const rod=flight?.supportRadius>0
 const girth=rod?ease(flight.supportRadius,.004,.021):0
 const first=.266+.022*girth
 const aiming=air&&!hanging&&m.surf<.029&&eta<.247&&rod
 const settle=air&&!hanging&&m.surf<.029&&eta<.221&&!rod&&b!==5&&flight?.clearance<.438
 const bias=sin(1.71*(a.phase||0)+.536)
 const meet=aiming?(1-ease(eta,.113,.246))*ease(eta,.002,.058):0
 const retreat=air&&a.sway?.retreat
 // A short hop has no cruise interval. Start opening again while the
 // feet still trail, instead of snapping both legs all the way up.
 const strideTime=time*speed
 const transit=air&&rod?ease((time+eta)*footSpeed[b],.195,.438):1
 const springing=air&&r.departing&&b!==5&&!retreat
 const leave=springing?ease(strideTime,.003,.065):1
 for(let j=0;j<2;j++){
   const k=j?1:-1,l=m.legs[j]
   // Clear the rear nail as the pad passes over the perch. The toes
   // fan first, extend forward, then settle almost normal to the bark.
   if(air&&b!==5&&!retreat&&!hanging){
     l.tuck*=leave*(.31+.69*transit)
     if(aiming)l.tuck=min(l.tuck,ease(eta,.047,.227))
     l.curl*=(.097+.903*leave)*(.37+.63*transit)
     l.point*=.742+.258*transit
   }
   if(settle&&!retreat){
     // A shallow floor prediction is updated at a lower frequency than
     // the pose. Ease the reach back before touchdown, never through it.
     const t=eta*footSpeed[b]
     if(r.footClear>.0001)l.point*=ease(t,.019,.106)/r.footClear
     l.tuck*=ease(t,.016,.072)
     l.curl*=ease(t,.019,.103)
   }
   if(meet>0){
     l.lift+=meet*((b===5?.512:.451)+.251*abs(flight.grade||0))
     l.curl*=1-.792*meet
     if(b!==5&&r.footClear>.0001)l.point*=ease(eta,.003,.084)/r.footClear
   }
   if(retreat&&l.flare){
     // Carry the foot past a missed landing in one sweep. Retracting
     // immediately pushes the hind toe through the bark on a late abort.
     const from=l.flare,w=retreat.retain
     l.point=lerp(l.point,retreat.rebound?0:from.point,w)
     l.reach=lerp(l.reach,from.reach,w)
     l.curl=lerp(l.curl,retreat.rebound?0:from.curl,w)
     l.tuck=lerp(l.tuck,retreat.rebound?0:from.tuck,w)
     l.lift=lerp(l.lift,retreat.rebound?0:from.lift,w)+(.437+.044*k)*sin(PI*w)
   }else if(aiming){
     const from=l.flare??(l.flare={})
     from.point=l.point;from.reach=l.reach
     from.curl=l.curl;from.tuck=l.tuck;from.lift=l.lift
   }
   if(air&&!rod&&!hanging&&!retreat&&b!==5&&l.previousTuck!=null){
     limitSweep(l,dt,speed,!flight?.surf&&eta<.135?eta:null)
   }
   l.previousTuck=air?l.tuck:null;l.previousPoint=l.point;l.previousGrip=l.curl
   if(!air){
     l.runOut=!!(wind&&g.active)
     if(l.runOut){
      l.leaveX=l.x;l.leaveZ=l.z;l.leaveYaw=l.yaw
      l.leaveLift=l.lift;l.leaveToe=l.toe
     }
   }else if(l.runOut){
     const last=1-ease(time,.003,.121/speed)
     l.x=lerp(l.x,l.leaveX,last);l.z=lerp(l.z,l.leaveZ,last)
     l.yaw=lerp(l.yaw,l.leaveYaw,last)
     l.lift=lerp(l.lift,l.leaveLift,last)
     l.toe=lerp(l.toe,l.leaveToe,last)
     if(!last)l.runOut=false
   }
   l.peel=g.rail?ease(wind,.523,.993):0
   l.toeKick=l.kick*(air?(b===5?1-Math.exp(-41*time*speed):ease(time*speed,.001,.083)):1)
   if(retreat?.rebound)l.toeKick*=ease(retreat.age,0,.068)
   const flex=weight*(1-l.hold)*(1-(l.wall||0))
   const drag=k*clamp((b===5?0:.027*bias)+.268*g.sweep+.131*glance+.067*weather.ripple+.107*weather.across,-.389,.389)
   const edge=clamp(g.airReach+drag,-.192,1.196)
   l.airReach=edge*flex
   l.crosswind=flex*g.drift
   l.airPitch=flex*(.19*edge-.114*press+.052*beat+.078*weather.back)
   // A resting or occupied foot retains its own pose. Only the free
   // part of the movement follows the airflow under the tail.
   const free=b===5||!air?0:clamp(1-max(l.hold,l.wall,l.ceiling),0,1)
   l.hockDt=dt
   l.poseTuck=l.tuck*(1-free)
   l.flightTuck=free*l.tuck
   l.trailHock=free*ease(l.tuck,.047,.459)
   const ready=ease(strideTime+k*.006*bias,.026,.173)
   const timing=eta*footSpeed[b]+k*.0032*bias
   const closed=settle?ease(timing,.058,.143):eta<.254?ease(timing,.042,.137):1
   let claw=free*(1-m.surf)*ready*closed*(.407+.593*transit)
   if(air&&!rod&&!retreat&&b!==5){
     const prior=l.airClasp||0
     claw=clamp(claw,prior-dt*min(21.6,18*speed),prior+dt*11*speed)
   }
   l.airClasp=retreat?.rebound?claw*ease(retreat.age,.054,.181):
     retreat?lerp(claw,l.previousClasp||0,retreat.retain):claw
   if(!retreat)l.previousClasp=claw
   // In the last few frames the pads start to pre-shape, independently
   // of the wing. Contact wraps the toes first, then the nail tips seat.
   l.wrapping=0
   if(aiming&&free&&eta<.067){
     const close=1-ease(timing,.002,.051)
     l.curl=lerp(l.curl,first,close)
   }else if(!air&&flight?.perch&&rod&&l.arrivalRadius&&b!==5&&!g.active&&!r.windup&&
           !l.hold&&!l.extend&&!l.rest&&!l.wall&&!l.ceiling&&a.landingAge<.192){
     // One foot leads by a few ms. A thin wire takes more travel
     // around the underside and starts spreading the long toes sooner.
     const age=(a.landingAge-k*.00146*bias)*footSpeed[b]
     const press=ease(age,-.005,.057-.024*girth)
     const grip=first+(.866-first)*press+.134*ease(age,.032,.157)
     l.curl=lerp(grip,l.curl,ease(age,.145,.16))
     l.wrapping=2.617*l.curl*(1-l.curl)
   }
   if(aiming){
     l.arrivalCurl=l.curl
     l.arrivalRadius=a.support
   }else if(retreat?.rebound&&l.arrivalRadius&&b!==5){
     const retained=1-ease(retreat.age,.002,.079)
     l.curl=lerp(l.curl,min(1,l.arrivalCurl*a.support/l.arrivalRadius),retained)
   }else if(air||!flight?.perch||!rod||a.landingAge>.195)l.arrivalRadius=0
   l.relax=flex*ease(l.tuck,.327,.974)*clamp(.191*edge+.043*gustLoad-.032*beat,0,.331)
 }
}
