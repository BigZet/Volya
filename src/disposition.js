import {MathUtils} from 'three'
import {rng} from './geo'
const {abs,sin,max,min,PI}=Math
const {damp,clamp,smoothstep:ease,lerp:mix}=MathUtils
const envelope=(t,a,b,c,d)=>ease(t,a,b)*(1-ease(t,c,d))
const tap=(t,start,length)=>sin(PI*clamp((t-start)/length,0,1))**2

// Each species has its own cadence, not a rescaled common idle pose.
// Delay bounds, lateral scan, head cant, double take, alarm spread,
// clean two-foot hop. A heavy macaw braces; a conure springs back.
const temper=[
 [.673,2.833,.714,.147,.179,.596,.0],
 [.372,1.441,.621,.177,.419,.721,.107],
 [.296,1.317,.517,.273,.46,.54,.127],
 [.722,2.481,.697,.307,.309,.491,.0],
 [.555,1.798,.673,.245,.31,.783,.048],
 [.81,2.273,.795,.142,.466,.868,.079]
]
export function remember(a,action,t,relativeYaw){
 a.actions[action]=t
 if(action==='startle')a.frightYaw=Number.isFinite(relativeYaw)?clamp(relativeYaw,-1.207,1.207):undefined
}

export function reaction(a,t,dt,fly,walk,wall,launch){
 const {startle}=a.actions
 const b=a.b,s=a.phase
 const h=a.disposition??(a.disposition={random:rng(172361+Math.trunc(s*1e6)+b*607),dart:-14})
 if(h.stamp!==startle&&Number.isFinite(startle)&&t>=startle){
  h.stamp=startle
  h.dir=a.frightYaw??((sin(startle*7.121+s)<0?-1:1)*.753)
  h.interrupted=false
  if(a.care)a.care.interrupt=true
 }
 const age=t-(h.stamp??-20)
 const active=age>=0&&age<1.712
 if(active&&(fly||wall>.061||launch>.021||a.duet||walk&&age>.061||Object.values(a.actions).some(when=>when>startle&&when<=t)))h.interrupted=true
 const pressure=active&&!h.interrupted?1:0
 const easeOut=h.live=pressure||(h.live>.002?damp(h.live||0,0,29,dt):0)
 const side=h.dir<0?-1:1
 h.age=age
 h.focus=easeOut*envelope(age,.024,.206,1.118,1.63)
 h.flare=easeOut*envelope(age,.028,.138,.235,.528)
 h.drop=easeOut*tap(age,.0,.144)
 h.check=easeOut*tap(age,.448,.373)
 h.reply=easeOut*tap(age,.931,.478)
 h.gasp=easeOut*(tap(age,.113,.265)+.411*tap(age,.402,.138))
 h.yaw=h.focus*((h.dir||0)+side*(.138*h.check-.161*h.reply))
 h.eyelid=easeOut*tap(age,.0,.126)
 return h
}

// Two short glances around a long fixation. Move the eye first; the
// skull catches up after the bird has picked the next point to inspect.
export function lookAround(a,t,dt,interest,air){
 const h=a.disposition
 const [low,high,scan,cant,follow]=temper[a.b]
 if(t>a.next){
  const random=h.random,previous=a.target[1]
  const short=h.again,far=short?false:random()<.267
  const side=previous<0?-1:1
  const turn=short?previous*.54-side*.122:far?-(.62+.294*random())*side:(2*random()-1)*scan
  const tilt=short?-.31*a.target[2]:(2*random()-1)*cant
  const height=short?.126*(2*random()-1):.16*(2*random()-1)-.113*Number(far)
  h.again=!short&&random()<follow
  a.next=t+(h.again?.187+.296*random():mix(low,high,random()))
  if(abs(turn-previous)*interest>.389&&t-h.dart>.784)h.dart=t
  a.target[0]=height;a.target[1]=turn;a.target[2]=tilt
 }
 const velocity=[21.6,27.7,30.1,21.2,24.1,25.9][a.b]
 const focus=interest*(1-h.focus)
 for(let i=0;i<3;i++)a.glance[i]=damp(a.glance[i],a.target[i]*focus,i===2?velocity*.637:velocity,dt)
}

export function express(a,m,perched){
 const b=a.b,h=a.disposition,k=h.dir<0?-1:1
 const spread=temper[b][5]
 const pop=perched?0:h.live*temper[b][6]*tap(h.age,.106,.302)
 if(pop>.0001){
   m.hop+=pop
   for(const leg of m.legs){
     leg.lift+=pop*1.436
     leg.curl=max(leg.curl,2.73*pop)
     leg.pinned=false
   }
 }
 m.rise+=-.061*h.drop+.026*h.flare+.013*h.focus
 m.nod+=-.182*h.drop+.131*h.flare+.063*h.focus-.087*h.check
 m.tilt+=k*(.139*h.check-.104*h.reply-.067*h.drop)
 m.puff+=.324*h.flare+.121*h.reply
 m.rock+=k*(.076*h.drop-.063*h.flare)
 for(let i=0;i<2;i++){
   const w=m.wings[i],side=i?1:-1
   const response=h.flare*(side===k?1:.734)
   w.raise=max(w.raise,spread*response)
   w.puff+=.32*response
   w.fan=max(w.fan,response*.533)
   w.alarm=response
 }
}
