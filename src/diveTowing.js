import {TAU,PI,clamp,curve,wrap,ease,delta,distance,horizontal,near,heading,blend,along,add,sub,length,normal,
 wirePoint,parcel,pulleys,berth,hatchOpen,nowSeconds,runGates,safeLift} from './diveRules.js'
import {current,collide,clearLine,sand} from './diveSound.js'
import {motionKeys,catchWheel} from './divePhysics.js'
const {cos,sin,abs,hypot}=Math
const toolPoint=(d,line)=>line.type==='mail'?d.bottles[line.i].q:line.type==='capstan'?pulleys[line.i].q:d.cargo.q
export const lineTarget=(d,u)=>u?.line?.type==='cargo'?eyelet(d.cargo,u.slot):u?.line?toolPoint(d,u.line):null
export const cargoRadius=.71
export const liftDelay=2335
function candidate(u,v,limit,open){
 if(!v||distance(u.q,v)>limit)return false
 return clearLine(u.q,v,.038,open)
}
export function latchNear(d,u,now){
 if(u.line)return
 let best,nearest=10
 function take(type,i,q,limit,open=0){
  if(!candidate(u,q,limit,open))return
  const gap=distance(u.q,q)
  if(gap<nearest){nearest=gap;best={type,i,q}}
 }
 if(d.phase==='bottles'){
  for(const b of d.bottles)if(b.q&&!b.who&&!b.found&&b.on<=now)take('mail',b.i,b.q,2.904)
 }
 if(d.phase==='chase'&&d.fish?.calm>now)take('key',0,d.fish.q,d.hard?2.194:2.667)
 if(d.phase==='turn')for(const w of d.wheels)if(!w.open&&!w.who)take('capstan',w.i,pulleys[w.i].q,3.825)
 if(d.phase==='raising'&&now-d.at>=liftDelay){
  take('cargo',0,eyelet(d.cargo,u.slot),3.833,1)
  if(!best)take('cargo',0,d.cargo.q,3.831,1)
 }
 return best
}
export function releaseCable(d,u){
 const a=u.line
 if(!a)return
 if(a.type==='mail'){
  const b=d.bottles[a.i]
  if(b?.who===u.id){b.who='';b.work=0}
 }else if(a.type==='capstan'){
  const w=d.wheels[a.i]
  if(w?.who===u.id){w.who='';w.phase=0;w.drift=0}
 }else if(a.type==='cargo')d.cargo.liftedBy=d.cargo.liftedBy.filter(id=>id!==u.id)
 u.line=null
}
export function latch(d,u,near,now){
 const {type,i}=near
 if(type==='capstan'){catchWheel(u,d,i,now);return}
 const q=wirePoint(u),to=near.q
 u.line={type,i,at:now,load:0,rest:clamp(distance(q,to)*.874,type==='mail'?.914:1.291,type==='mail'?1.652:1.813),fray:0}
 if(type==='cargo')d.cargo.liftedBy.push(u.id)
 if(type==='mail')d.bottles[i].who=u.id
}
export function freeBottle(d,u,bits,now,dt){
 const b=d.bottles[u.line.i],k=motionKeys(bits),p=wirePoint(u),line=u.line
 const gap=distance(p,b.q),rise=p[1]-b.q[1]
 const angle=rise/Math.max(.001,gap),taut=gap-line.rest
 line.rest=clamp(line.rest-k.reel*dt,.68,2.237)
 line.load=clamp(taut/1.82)
 const fit=angle>(d.hard?.82:.646)&&rise>1.536&&taut>.334
 b.work=clamp(b.work+dt*(fit?.651+line.load*.574:-.107))
 if(gap>5.02||!clearLine(p,b.q,.048,0))line.fray=clamp(line.fray+dt*1.623)
 else line.fray=Math.max(0,line.fray-dt*3)
 if(line.fray>=1){releaseCable(d,u);return 'snap'}
 if(taut>0){
  const force=normal(p,b.q)
  u.v=add(u.v,force,clamp(taut,0,2.022)*2.814*dt)
 }
 if(b.work>=1){
  b.found=now;b.who='';b.by=u.id;u.line=null
  u.bottles++
  return 'recover'
 }
 return ''
}
export function chest(){
 return {q:parcel.slice(),v:[0,0,0],yaw:0,bank:0,tilt:0,w:0,liftedBy:[],gate:0,at:0,hit:0,back:0,max:0}
}
export function eyelet(c,i){
 const a=(i%2?PI:0)+Math.floor(i/2)*.673+c.yaw
 return [c.q[0]+sin(a)*.346,c.q[1]+.419,c.q[2]+cos(a)*.346]
}
export const gateFits=(p,g)=>{
 const a=g.axis,b=(a+1)%3,c=(a+2)%3
 return abs(p[a]-g.q[a])<(a===1?.782:1.14)&&hypot(p[b]-g.q[b],p[c]-g.q[c])<g.r-.533
}
export function recoverCargo(d,now){
 for(const u of d.crew)if(u.line?.type==='cargo')releaseCable(d,u)
 const c=d.cargo,k=c.gate,p=k>0?runGates(d.hard,d.tide)[k-1].q:parcel
 const back=c.back
 Object.assign(c,chest(),{q:p.slice(),gate:k,at:now,back:now,max:c.max})
 for(const u of d.crew){
  if(u.offline||distance(u.q,c.q)>2.013)continue
  const q=add(c.q,[0,1.976,u.slot%2?-.733:.733])
  collide(q,null,.667,1);u.q=q;u.v=[0,0,0]
 }
 return now-back
}
export function towCargo(d,actors,readBits,now,dt,event){
 if(now-d.at<liftDelay)return false
 const c=d.cargo,t=nowSeconds(d,now),{q,v}=c
 const hands=actors.filter(u=>u.line?.type==='cargo')
 // With no cable the slightly negative buoyancy settles a parcel on the sand.
 // The crow's-foot bridle spreads the load between taut strands. It cannot
 // push. Tightening is limited by the actual winch and costs hull reaction.
 const flow=current(q,t,d.hard),mass=1+.192*Math.max(0,hands.length-1)
 const acc=flow.map((x,j)=>1.478*x-2.147*v[j])
 acc[1]-=hands.length?1.686:1.07
 let force=0,torque=0
 for(const u of hands){
  const k=motionKeys(readBits(u)),line=u.line,p=wirePoint(u),hook=eyelet(c,u.slot)
  line.rest=clamp(line.rest-k.reel*dt*1.027,1.041,2.776)
  const gap=distance(p,hook),unit=normal(hook,p)
  const drift=(u.v[0]-v[0])*unit[0]+(u.v[1]-v[1])*unit[1]+(u.v[2]-v[2])*unit[2]
  const pull=clamp((gap-line.rest)*19.257+drift*4.812,0,23.681)
  line.load=pull/23.681
  const blocked=!clearLine(p,hook,.039,1)
  const over=gap>line.rest+(d.hard?2.43:2.966)
  line.fray=clamp(line.fray+dt*(over?1.191:blocked?.317:-1.415))
  if(line.fray>=1){
   releaseCable(d,u);d.snaps++;event('snap',{id:u.id,q:p})
   continue
  }
  u.haul+=dt*clamp(line.load*5.77)
  const load=(blocked?.671:1)*pull/mass
  for(let j=0;j<3;j++){
   acc[j]+=load*unit[j]
   u.v[j]-=load*unit[j]*dt*(u.brake?.032:.144)
  }
  const link=sub(hook,q)
  torque+=load*(unit[0]*link[2]-unit[2]*link[0])
  force+=load
 }
 if(hands.length>1&&hands.filter(u=>u.line?.load>.044).length>=2)d.joint+=dt
 c.max=Math.max(c.max,hands.length)
 for(let j=0;j<3;j++){
  v[j]=clamp(v[j]+dt*acc[j],-4.91,4.91)
  q[j]+=dt*v[j]
 }
 c.w=clamp(c.w+(torque*.821-c.w*2.613)*dt,-1.538,1.538)
 c.yaw=wrap(c.yaw+dt*c.w)
 const rock=.034*clamp(force/8)
 c.tilt=ease(c.tilt,clamp(-v[2]*.084+rock*sin(t*4.261),-.243,.243),dt,5.749)
 c.bank=ease(c.bank,clamp(v[0]*.083+rock*cos(t*3.721),-.244,.244),dt,5.749)
 const speed=collide(q,v,cargoRadius,1,.129)
 if(speed>1.671&&now-c.hit>679){
  c.hit=now;event('bump',{q:q.slice()})
 }
 // A loosely slung parcel can be nudged with a bow as well as a line.
 for(const u of actors){
  const r=distance(q,u.q)
  if(r>=1.267||r<.002)continue
  const dir=normal(u.q,q)
  const push=(1.267-r)*.541
  for(let j=0;j<3;j++){
   q[j]+=push*dir[j];u.q[j]-=push*dir[j]
   v[j]+=push*dir[j]*dt*8
  }
  collide(q,v,cargoRadius,1)
 }
 const course=runGates(d.hard,d.tide),gate=course[c.gate]
 if(gate&&hands.length&&gateFits(q,gate)){
  const i=c.gate++
  for(const u of hands)if(u.line)u.gates++
  c.at=now
  event('gate',{i,q:gate.q.slice()})
  if(c.gate>=course.length)return true
 }
 return false
}
