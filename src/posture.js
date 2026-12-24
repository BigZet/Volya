import * as T from 'three'
import {clamp} from './shared'

const {sin,cos,abs,exp,max,min,PI}=Math
const {damp,lerp,smoothstep}=T.MathUtils
const xform=new T.Euler(),target=new T.Quaternion(),inverse=new T.Quaternion()
function move(a,name,to,response,dt,from=0){
 const current=damp(a[name]??from,to,response,dt)
 return a[name]=Math.abs(current-to)<.00008?to:current
}
function pulse(elapsed,len){
 const u=clamp(elapsed/len,0,1)
 return sin(PI*u)**2
}
function seek(a,b){
 const d=b-a
 return Math.atan2(sin(d),cos(d))
}
// Body attitude, eyes and feathers all sample the same flight step. Eye
// stabilization is computed in world space after roll and body pitch.
export function pose(a,t,dt,fly,walk,fast,pitch,lean,gliding,landing,flight){
 const t0=a.actions,b=a.b,s=a.phase
 const since=key=>t-(t0[key]??-30)
 const show=since('wave')<1.25||since('flap')<1.03
 const dive=flight?.path??clamp(pitch,-1.32,1.32)*.78
 const speed=flight?.cruise??(fast?1.14:fly?.83:0)
 const look=move(a,'incline',clamp(pitch,-1.38,1.38),14,dt)
 const turn=move(a,'sight',clamp(flight?.look||0,-1.03,1.03),13,dt)
 if(fly){a.landingAge=0;a.touchPhase=a.clock}
 else a.landingAge=(a.landingAge??3)+dt
 const settling=1-smoothstep(a.landingAge,.046,.219)
 const air=move(a,'air',fly?1:0,fly?11.2:16.7,dt)
 const flare=move(a,'flare',fly?landing:settling*.251,fly?16:21,dt)
 // Keep the coverts open until the toes meet the branch. On touchdown
 // unload the hand-wing, then tuck the elbow and settle the tail.
 const spread=move(a,'open',fly?clamp(flight?.span??1,.29,1):show?1:Math.min(a.open,.712*settling),fly?17:16,dt)
 const slide=move(a,'glide',Math.max(gliding,!fly?settling*.87:0),flight?22:8.6,dt)
 const perched=(!flight||flight.perch)&&!fly
 const grip=move(a,'grip',perched?1:0,perched?19:27,dt,perched?1:0)
 const steps=move(a,'walking',walk&&!fly?1:0,21,dt)
 a.stride=(a.stride??0)+dt*(flight?.strideSpeed??(fast?28:18))
 let step=sin(a.stride)*steps
 const across=move(a,'stepAcross',flight?.across||0,18,dt)
 const along=move(a,'stepAlong',flight?.along??1,18,dt,1)
 const stride=cos(a.stride)*steps
 const stepX=-across*stride,stepZ=along*stride
 const headLead=steps*(.62*abs(sin(a.stride))+.38*sin(a.stride*2))*Math.max(0,along)
 const phase=flight?.phase
 if(Number.isFinite(phase)&&fly){
    if(flight.remote){
     if(a.lastStroke!==phase){a.goalPhase=phase;a.lastStroke=phase}
     a.goalPhase+=(flight.rate??0)*dt
     a.clock+=(flight.rate??0)*dt
     a.clock+=seek(a.clock,a.goalPhase)*(1-exp(-25*dt))
    }else a.clock=phase
 }else if(!fly&&settling>.05&&!show)a.clock+=dt*6.85*settling
 else if(!flight||!fly||show)a.clock+=dt*(fast?22.4:15.8)*[1,1.31,1.57,1.12,1.05,1][b]
 const flap=sin(a.clock)*(1-slide)
 const age=since('peck')
 // First lean forward, then reach, close the bill, and recover.
 const peck=smoothstep(age,.01,.123)*(1-smoothstep(age,.154,.341))
 const call=pulse(since('call'),.79)
 const grooming=since('preen')
 const nibble=.5+.5*cos(grooming*13.61)
 const preen=smoothstep(grooming,.021,.596)*(1-smoothstep(grooming,1.743,2.32))*(1-air)*(1-steps)*(.865+.135*nibble)
 const dance=pulse(since('dance'),4.3)*(1-.72*air),shake=pulse(since('wave'),1.33)
 const love=pulse(since('heart'),2.1)
 const beat=sin(t*11.6)*dance
 const quiet=perched&&!walk&&!show&&!a.regard&&Math.min(age,grooming,since('dance'),since('call'),since('heart'))>1.7&&abs(turn)<.172&&abs(look)<.47
 a.still=quiet?(a.still||0)+dt:0
 const restTime=(a.still+s*.67)%20.67
 const cozy=smoothstep(restTime,9.4,9.94)*(1-smoothstep(restTime,14.9,15.48))
 const restLeg=move(a,'restLeg',quiet?cozy*(s>PI?1:-1):0,quiet?8:13.7,dt)
 let bank=move(a,'roll',-lean*(.12+.80*air)*(1-.54*flare),12.5,dt)+beat*.18+.044*step+.012*air*flap
 let attitude=move(a,'path',clamp(dive,-1.14,1.02),10.7,dt)
 const lowSpeed=1-smoothstep(speed,.1,.67)
 const trim=move(a,'trim',lowSpeed*.262+.095*(flight?.brake||0),9.2,dt)
 // A parrot on a branch can carry its tail below its feet. On level
 // ground the bird pivots at the hip, with its long feathers held clear.
 const flat=1-grip
 const levelRest=[-.367,-.487,-.367,-.33,-.367,-.105][b]
 const branchRest=[-.148,-.072,-.053,-.087,-.085,-.105][b]
 const scanning=Math.sin(t*1.824+s)+.42*Math.sin(t*3.16+s*6)
 const rest=lerp(levelRest,branchRest,grip)-steps*flat*(.088+.02*abs(step))+.009*scanning
 const stoop=peck*(1-air)
 const compression=stoop*lerp([.155,.133,.135,.147,.107,0][b],.044,grip)
 const balance=flat*(1-air)
 const stretch=balance*(.016*steps+.029*headLead)
 let level=-[.868,1.069,1.096,1.054,1.086,.7][b]
 let flying=level+attitude*(.741-.495*flare)+trim+.549*flare
 const feed=lerp(-[.944,1.041,1.081,1.033,1.084,.624][b],branchRest-.495,grip)
 const tilt=lerp(lerp(rest+.05*grip*settling,feed,peck),clamp(flying,-1.64,-.141)-peck*.066,air)-.028*abs(step)+beat*.073
 const squash=move(a,'squash',flight?.impact??0,26,dt)
 const breath=sin(3.65*t+s)
 const bob=-.023*abs(restLeg)+.00425*breath+.017*abs(step)+.064*abs(beat)-air*.014*flap-.064*squash-compression
 const thrust=air*(.025+.04*smoothstep(speed,.16,1.15))
 const wingPitch=(attitude*(.65-.45*flare)+.416*flare+.045*trim)*air+.137*settling*(1-air)
 if(t>a.next){
   a.next=t+.36+Math.random()*2.35
   a.target=[(Math.random()-.5)*.28,(Math.random()-.5)*1.3,(Math.random()-.5)*.29]
 }
 const watch=a.regard
 const receive=(1-air)*(1-preen)*(1-dance)*(1-peck)*(1-smoothstep(abs(turn),.084,.482))*(1-smoothstep(abs(look),.295,.831))
 const meet=move(a,'meet',watch?receive:0,watch?14.42:7.74,dt)
 if(watch)a.watch=watch
 const gaze=a.watch
 const interest=(1-.888*meet)*(1-.91*air)*(1-.97*preen)*(1-.68*steps)*(1-.91*peck)*(1-.6*abs(turn))
 for(let i=0;i<3;i++)a.glance[i]=damp(a.glance[i],a.target[i]*interest,20,dt)
 const desired=(1-air)*(.41*look*(1-.839*peck)+.028*breath-.103*balance-.069*steps+.052*scanning)+air*(attitude*.54+look*.19-.26+.076*flare)
 const up=clamp(desired-tilt,-.576,.928)+tilt
 const nod=lerp(up,gaze?.pitch||0,meet)+a.glance[0]*.84+call*.159+beat*.133-.666*preen-peck*(.991-.65*air)
 const yaw=clamp(lerp(turn*(1-.83*preen),gaze?.yaw||0,meet)+a.glance[1]+1.237*preen+shake*sin(t*12.1)*.26,-1.107,1.233)
 const roll=.338*preen-.073*restLeg+meet*(gaze?.roll||0)+bank*(.17+.144*air)+a.glance[2]+.027*sin(t*2+s)+.178*sin(t*6)*shake+.277*love
 const pose=a.pose??(a.pose={q:new T.Quaternion(),ready:false})
 const q=pose.q
 target.setFromEuler(xform.set(nod,yaw,roll,'ZXY'))
 inverse.setFromEuler(xform.set(tilt,0,bank,'ZXY')).invert()
 target.premultiply(inverse)
 // Avoid a kink on cross-fades between emotes and abrupt landing.
 const maxAngle=lerp(1.297+.147*preen,.964,air)
 const len=2*Math.acos(Math.min(1,Math.abs(target.w)))
 if(len>maxAngle)target.slerp(inverse.identity(),1-maxAngle/len)
 if(!pose.ready){pose.ready=true;q.copy(target)}
 else q.slerp(target,1-exp(-(fly?21:30)*dt))
 return Object.assign(pose,{restLeg,nibble,grip,balance,compression,stretch,stepX,stepZ,settling,step,beat,show,peck,call,preen,love,dance,shake,bank,tilt,bob,thrust,wingPitch,flap,spread,air,attitude,slide,flare,squash})
}
