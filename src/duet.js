import * as T from 'three'
import {V,group,oval,mat,dispose} from './geo'
import {clamp} from './shared'
import {cast,wrap} from './flight'
import {careSignal} from './care'

const {sin,cos,abs,min,max,PI,hypot}=Math
const {smoothstep,lerp}=T.MathUtils
const meter=(t,a,b,c,d)=>smoothstep(t,a,b)*(1-smoothstep(t,c,d))
const tap=(t,start,length)=>sin(PI*clamp((t-start)/length,0,1))**2
const duration={hug:3.71,heart:2.964,share:2.728,preen:4.218,dance:6.42}
const origin=V(),ray=V()
const world=(g,p)=>p.id===g.id?g.flight.p:p.actor.obj.position
const heading=(g,p)=>p.id===g.id?g.flight.heading:p.actor.obj.rotation.y
const settled=(g,p)=>p.id===g.id
 ?!g.flight.fly&&!g.flight.walk&&!g.flight.seat?.cling&&!(g.flight.drive?.climb>.03)
 :!((p.onScreen?.flags??p.flags)&3)&&!((p.onScreen||p.motion)?.climb>.03)
const rail=(g,p)=>p.id===g.id?!!(g.flight.seat||g.flight.perched&&!g.flight.perched.id):!!(p.flags&32)&&!p.motion?.rooftop

// Bill height and forward distance from the feet, on a level surface
// and on a branch. The last column is the neutral head pivot distance.
const floor=[
 [.224,.16,.059],[.173,.109,.041],[.139,.084,.03],
 [.205,.117,.049],[.213,.101,.041],[.156,.192,.084]]
const branch=[
 [.244,.139,.042],[.193,.094,.027],[.153,.077,.024],
 [.223,.112,.043],[.23,.1,.041],[.157,.17,.063]]

function routeClear(g,p,q){
 const f=g.flight
 if(!f.boxes||!f.limits)return true
 const a=world(g,p),b=world(g,q)
 origin.copy(a);origin.y+=.123
 ray.subVectors(b,a)
 const length=ray.length()
 return cast(f.boxes,f.limits,origin,ray.normalize(),length,.027)>=length-.001
}
function compatible(g,p,q,mode){
 if(!q?.actor||p===q||!settled(g,q)||!settled(g,p))return false
 const a=world(g,p),b=world(g,q),on=rail(g,p)
 if(on!==rail(g,q)||abs(a.y-b.y)>(on?.05:.036))return false
 const dx=b.x-a.x,dz=b.z-a.z,d=hypot(dx,dz)
 const rows=on?branch:floor
 const range=rows[p.actor.b][1]+rows[q.actor.b][1]+(on?.201:.394)
 if(d<.106||d>(mode==='dance'?.858:range))return false
 if(on){
  // The birds may sidestep along a shared branch, never from one
  // parallel wire to another or through the bars of a flight cage.
  if(abs(dx*sin(heading(g,p))+dz*cos(heading(g,p)))>max(.048,d*.248))return false
  if(abs(wrap(heading(g,p)-heading(g,q)))>.864)return false
 }
 return routeClear(g,p,q)
}

function dancer(g,p,on,role){
 const actor=p.actor
 if(!actor.stepsRoot){
   const stage=actor.stepsRoot=group(actor.obj)
   stage.add(actor.root)
   if(actor.anchors)stage.add(actor.anchors)
 }
 const [h,r,neck]=(on?branch:floor)[actor.b]
 const pos=world(g,p)
 return {p,actor,role,h,r,neck,on,base:pos.clone(),origin:heading(g,p),goal:V(),
  shift:V(),facing:0,turn:0,side:0,mix:0,touch:0,beat:0,foot:0,rotate:0}
}
function endPair(pair){
 for(const d of pair.members)if(d.actor.duet===d){
   d.actor.duet=null
   d.actor.stepsRoot.position.set(0,0,0)
   d.actor.stepsRoot.rotation.y=0
 }
 if(pair.seed)dispose(pair.seed)
}
function seed(parent){
 const g=group(parent)
 const husk=mat(0x925429,.716),stripe=mat(0xffeaaa,.716)
 oval(g,0,0,0,.0054,.0042,.0123,husk,12)
 for(let k of [-1,1])oval(g,.00221*k,.0024,-.0017,.00121,.0018,.0095,stripe,10).rotation.y=-.078*k
 return g
}
function pointPlan(d,face,mode){
 const to=wrap(face-d.origin)
 const cheek=d.role<0&&(mode==='preen'||mode==='hug')
 d.side=cheek?(d.on?-(Math.sign(to)||1):1):0
 const offset=d.side*(mode==='preen'?1.278:1.04)
 const look=d.on?clamp(to,-1.167,1.167):mode==='dance'?to*.27:0
 d.turn=wrap(to-look)
 d.facing=clamp(look+offset,-1.201,1.201)
 const body=d.origin+d.turn,head=body+d.facing
 const neck=d.neck+(mode==='dance'?0:.007)
 const jaw=cheek?.016:d.r-d.neck
 const side=d.side*.035
 d.radial=V(-sin(body)*neck-sin(head)*jaw+side*cos(head),0,-cos(body)*neck-cos(head)*jaw-side*sin(head))
 d.y=d.base.y+d.h+(cheek?.017:0)
}
// Each contact starts with two short steps and a turn. Only the visual
// skeleton moves; terrain, camera heading and network position stay put.
function plan(g,pair){
 const [a,b]=pair.members
 const axis=b.base.clone().sub(a.base);axis.y=0
 const distance=axis.length();axis.normalize()
 pair.axis=axis
 const face=Math.atan2(-axis.x,-axis.z)
 pointPlan(a,face,pair.mode);pointPlan(b,face+PI,pair.mode)
 const goal=a.base.clone().add(a.radial).lerp(b.base.clone().add(b.radial),.5)
 goal.y=min(a.y,b.y)+.313*abs(b.y-a.y)
 const dance=pair.mode==='dance'
 for(const d of pair.members){
  d.goal.copy(goal)
  d.shift.copy(goal).sub(d.base).sub(d.radial);d.shift.y=0
  if(dance){
    const radii=a.r+b.r
    const step=clamp((distance-radii-.139)*.5,-.136,.174)
    d.shift.copy(axis).multiplyScalar(d.role*step)
  }
  if(d.on){
   const along=d.shift.dot(axis)
   d.shift.copy(axis).multiplyScalar(along)
  }
  if(d.shift.length()>(d.on?.157:.241))return false
  d.height=dance?0:goal.y-d.y
  d.mode=pair.mode
 }
 if(pair.mode==='share'&&pScene(a))pair.seed=seed(pScene(a))
 return true
}
function pScene(d){return d.actor.obj.parent}

// Reuse the reliable action messages, including the server-selected
// friend for food and hugs. A second dance request keeps the same beat.
export function duetCue(g,{a:mode,id,target}){
 if(mode==='eat'){
   const actor=g.players.get(id)?.actor
   if(actor)careSignal(actor,g.t,target)
   return
 }
 if(g.story||g.mount||!Object.hasOwn(duration,mode))return
 const p=g.players.get(id)
 if(!p?.actor||!settled(g,p))return
 const pairs=g.duetPairs??(g.duetPairs=new Set())
 if(p.actor.duet?.mode===mode){
   if(mode==='dance'){
    const pair=p.actor.duet.pair
    pair.encore=Math.max(pair.encore||0,.963)
    pair.length=min(12.776,pair.length+1.594)
   }
   return
 }
 if(p.actor.duet)return
 let q
 if(mode==='hug'||mode==='share'){
   q=g.players.get(target)
   if(!compatible(g,p,q,mode)||q.actor.duet)return
 }else{
   let winner=Infinity
   for(const candidate of g.players.values()){
    if(candidate.actor?.duet||!compatible(g,p,candidate,mode))continue
    const distance=world(g,p).distanceToSquared(world(g,candidate))
    if(distance<winner){winner=distance;q=candidate}
   }
   if(!q)return
 }
 const on=rail(g,p)
 const pair={mode,start:g.t,length:duration[mode],members:[dancer(g,p,on,1),dancer(g,q,on,-1)]}
 if(!plan(g,pair))return
 for(const d of pair.members){d.actor.duet=d;d.pair=pair}
 pairs.add(pair)
}

function animate(d,pair,t,w){
 const role=d.role,dance=d.mode==='dance',giver=role>0
 const active=meter(t,.415,.873,pair.length-.944,pair.length-.441)*w
 const beat=sin((t-.623)*11.8)*active
 const footTime=(t<1?t:pair.length-t)*16.84
 const stepping=min(1,abs(sin(PI*d.mix))*1.56)
 const nibble=sin(t*16.288)
 d.foot=stepping*sin(footTime)*role
 d.dance=dance?active:0
 d.beat=d.dance*beat*role
 d.rotate=0;d.drape=0;d.nibble=0;d.rest=0;d.skip=0;d.kiss=0;d.eat=0
 let tilt=d.height*2.83,roll=0,gap=.0011
 if(dance){
   const kick=tap(t,.861,1.049)+tap(t,4.412,.976)
   const spin=meter(t,2.369,3.988,20,21)
   d.rotate=d.on?0:spin*PI*2*role
   d.skip=d.on?0:.036*kick
   d.drape=(d.on?.24:.57)*kick
   tilt=.184*beat+.089*active
   roll=-.153*role*beat
 }else if(d.mode==='preen'){
   d.nibble=giver?(.54+.46*nibble)*active:0
   d.rest=giver?0:active
   d.drape=giver?0:.391*active
   roll=giver?.137+.048*nibble:-.318*d.side
   gap+=giver?.006*(1-nibble):0
 }else if(d.mode==='hug'){
   d.rest=active;d.drape=active*(giver?.686:.219)
   roll=giver?-.224:.229*d.side
   tilt+=.049*sin(t*5)
 }else if(d.mode==='heart'){
   d.kiss=active*(tap(t,.792,.376)+tap(t,1.426,.46))
   gap+=.0096*(1-d.kiss)
   roll=.19*role+.132*d.kiss
   tilt-=.041*d.kiss
 }else{
   const delivery=smoothstep(t,1.036,1.469)
   d.eat=active*(giver?1-delivery:delivery)
   d.nibble=.722*d.eat
   gap+=.006-.0032*tap(t,1.11,.42)
   tilt+=(giver?.063:-.045)*d.eat
 }
 d.arc=clamp(tilt,-.49,.409)
 d.roll=roll
 d.touch=dance?0:active
 d.gap=gap
 d.thrust=active*(d.mode==='preen'&&giver?.0042*cos(t*16.288):0)
}
export function duetStep(g){
 const pairs=g.duetPairs
 if(!pairs?.size)return
 for(const pair of pairs){
  const t=g.t-pair.start
  let valid=!g.story&&!g.mount
  for(const d of pair.members){
   if(g.players.get(d.p.id)?.actor!==d.actor||!settled(g,d.p)||rail(g,d.p)!==d.on||
      d.base.distanceToSquared(world(g,d.p))>.0029)valid=false
  }
  if(!valid&&pair.abort==null)pair.abort=t
  const w=pair.abort==null?1:1-smoothstep(t-pair.abort,0,.197)
  if(t>pair.length||!w){endPair(pair);pairs.delete(pair);continue}
  const blend=meter(t,.019,.741,pair.length-.791,pair.length-.035)*w
  for(const d of pair.members){
    d.mix=blend
    animate(d,pair,t,w)
    if(pair.abort!=null)d.rotate=wrap(d.rotate)*w
    d.bodyAngle=d.turn*blend+d.rotate
  }
  if(pair.seed){
    const [a,b]=pair.members,u=smoothstep(t,1.027,1.515)
    pair.seed.position.copy(a.goal).addScaledVector(pair.axis,(u-.5)*.021)
    pair.seed.position.y+=.007*sin(u*PI)
    pair.seed.rotation.set(t*3.79,.718,t*2)
    const size=meter(t,.611,.981,1.525,1.981)*w
    pair.seed.scale.setScalar(size*1.28)
    pair.seed.visible=size>.04
  }
 }
}
