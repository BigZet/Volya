import {MathUtils} from 'three'
import {clamp} from './shared'
const {abs,PI,max,sin}=Math
const {damp,smoothstep}=MathUtils
const hold=(t,a,b,c,d)=>smoothstep(t,a,b)*(1-smoothstep(t,c,d))
const tap=(t,start,length)=>sin(PI*clamp((t-start)/length,0,1))**2

// A greeting is a one-wing salute; the "flap" action still uses both
// wings. The same amplitudes drive the scapulae, main feathers and feet.
export function manner(a,t,dt,quiet,perched,air,walk,wave,flapping,call,dance,love,peck,preen){
 const m=a.manner??(a.manner={wings:[{},{}],legs:[{},{}]})
 const s=a.phase,b=a.b,still=a.still
 const grounded=(1-air)*(1-walk)*(1-peck)*(1-preen)
 const time=still+1.123*s
 const cycle=time%32.17
 const nap=a.snooze,ageNap=nap?.age??-40
 const side=nap?.side??(s>PI?1:-1)*(Math.floor(time/32.17)%2===0?1:-1)
 const yawn=(tap(ageNap,.038,1.079)+.53*tap(ageNap,5.206,.713))*grounded
 const napLift=hold(ageNap,.82,1.405,4.994,5.634)*grounded
 const ease=quiet?smoothstep(still,1.536,2.38)*(perched?1:.74):0
 // Idle birds alternate feet. A bird stretches one wing and the leg on
 // the same side, then shakes its coat before dozing on the other foot.
 const extend=hold(cycle,6.51,7.44,8.084,8.75)*ease+.537*tap(ageNap,5.513,.773)*grounded
 const sleepy=max(napLift,hold(cycle,15.11,15.87,20.13,20.95)*ease)
 const tuck=max(hold(ageNap,.638,1.046,5.126,5.494)*grounded,hold(cycle,14.42,14.96,21.04,21.46)*ease)
 const twitch=(tap(cycle,10.06,.762)+.419*tap(cycle,10.85,.56))*ease
 const scratch=(tap(cycle,24.21,.475)+.63*tap(cycle,24.89,.57))*ease
 m.nap=damp(m.nap||0,sleepy,quiet?9:17,dt)
 m.yawn=damp(m.yawn||0,yawn,22,dt)
 m.doze=damp(m.doze||0,napLift,20,dt)
 m.fluff=damp(m.fluff||0,twitch+.291*napLift+.273*yawn,16,dt)
 m.puff=m.fluff
 m.unfold=damp(m.unfold||0,extend*side,quiet?11:21,dt)
 m.tuck=damp(m.tuck||0,-tuck*side,quiet?9:19,dt)
 m.flick=damp(m.flick||0,scratch*side,24,dt)
 m.shiver=twitch*sin(t*34+s)
 // A short second nod follows eye contact. Do not queue reactions for
 // every frame of the same network gesture.
 const who=a.regard?.id
 if(who!=null&&m.who!==who&&t-(m.hello??-20)>2.24){
   m.hello=t;m.friend=Math.sign(a.regard.yaw)||1
 }
 m.who=who
 const age=t-(m.hello??-5)
 m.reply=grounded*(tap(age,.084,.331)+.681*tap(age,.484,.413))
 m.listen=grounded*(tap(age,.46,.98)+tap(cycle,2.831,1.357)*ease)*(m.friend||side)
 const salute=hold(wave,.03,.277,.967,1.31)*grounded
 const drum=hold(flapping,0,.148,.783,1.14)*grounded
 const bop=sin((t-(a.actions.dance??0))*11.6)
 const loveTime=t-(a.actions.heart??-9)
 const coo=(tap(loveTime,.268,.583)+.83*tap(loveTime,.972,.729))*grounded
 const fancy=b===4?1.31:b===2?.831:1
 m.helloWing=salute
 m.drum=drum
 m.beat=bop*dance
 m.coo=coo
 m.greet=salute*sin(19*wave)
 m.nod=-.149*m.reply-.113*coo-.134*m.flick+.04*m.shiver+.357*m.yawn+.027*m.nap*sin(t*3.591+s)
 m.tilt=(.154*m.listen+.172*m.nap*side+.158*m.unfold+.096*salute)*fancy
 m.rock=.091*m.unfold+.069*m.shiver-.064*salute-.035*m.nap*side
 m.rise=grounded*(.009*call+.025*m.puff-.034*m.nap-.016*coo+.019*m.yawn)
 m.stow=clamp(m.tuck+.73*m.unfold-.223*salute,-1,1)
 m.loft=0
 for(let i=0;i<2;i++){
  const w=m.wings[i],k=i?1:-1
  const spread=max(0,k*m.unfold)
  w.wash=0
  w.brush=0
  w.stretch=spread
  w.salute=k>0?salute:0
  w.fan=drum
  w.flick=k>0?m.greet:0
  w.puff=grounded*(.779*m.puff+.64*love+.412*call+(.65+.35*k*bop)*dance)
  w.shiver=m.shiver*k
  w.raise=clamp(salute*(k>0?.759:0)+.652*spread+drum,0,1)
  w.flutter=sin(t*3.8+s+.897*k)+.272*sin(t*8.15+1.732*s+k)
  m.loft=max(m.loft,w.raise)
 }
 return m
}
