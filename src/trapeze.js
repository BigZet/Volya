import * as T from 'three'
import {V} from './geo'
import {pivot,pad,rope,swingPose} from './trapezeRules.js'
import {flyingKey} from './trapezeArt'
import {I,K} from './ui'
import {sfx} from './sound'
import {neutral} from './air'
import {wrap} from './flight'
import {Passenger} from './nevaRideMotion'
import {clamp} from './shared'
const {abs,exp,sin,cos,min,max,PI,hypot}=Math
const route=V(...pad)
const radius=.017,shaft=rope+.016
const arc=(angle,rate)=>{
 const c=cos(angle),s=sin(angle)
 return {angle,rate,x:pivot[0],y:pivot[1]-shaft*c+radius,z:pivot[2]-shaft*s,
  vx:0,dy:shaft*rate*s,vz:-shaft*rate*c}
}
const seat=o=>({id:'cage-bar',x:0,z:0,since:o.start})
const anchor=Object.freeze({id:null,bar:true})
const smooth=T.MathUtils.smoothstep

// The server decides the pump window. These offsets only affect the contact
// point. Remove small network discontinuities with a short Hermite remainder
// so the toes and bar are always evaluated at the same angle and velocity.
function swinging(o,time,correction){
 const p=swingPose(o,time)
 let x=p.x,v=time<o.time?0:p.v*3.33-.097*p.x
 if(correction){
  const {born,duration,offset,drift}=correction
  const t=clamp((time-born)*.001/duration,0,1),s=1-t
  x+=offset*s*s*(1+2*t)+drift*duration*t*s*s
  v+=-6*offset*t*s/duration+drift*s*(1-3*t)
 }
 return {id:'cage-bar',kind:'perch',w:.264,l:.034,yaw:0,speed:0,info:p,...arc(x,v)}
}
function approach(point,o,bird,p,v,heading,now,remote){
 const k=seat(o),track=new Passenger(point,k,bird,p,v,heading,now,false,remote)
 const d=p.distanceTo(point)
 const e=track.entry
 e.duration=remote&&now-o.start>471?0:clamp(.217+.245*d,.24,.473)
 e.rise=.069+.064*clamp(d,0,1)
 e.delay=e.below?.174:0
 e.dy=clamp(e.dy,-.291,.264)
 track.fly=track.progress<1
 return {k,track,bird}
}
function stepBar(r,q,d,now,dt){
 const a=r.track
 a.advance(q,r.k,dt,now,now)
 const load=d?.launch||0
 a.describe(d)
 if(d){
  d.perch=!a.fly;d.rooftop=false;d.supportRadius=radius
  if(a.fly){
   d.span=.669+.092*sin(a.progress*PI)
   d.brake*=.78
  }
  if(!a.launch)d.launch=load
 }
 return a
}
export function trapeze(g){
 let art=null,o=null,kick=0,strip=null,head,tip,needle,dots,seal,line,text='',last=0,clue='',end=0
 let me=null,friend=null,correction=null,free=null,shown=null,seen=-1
 const riding=()=>!!o&&o.rider===g.id
 function idle(now){
  const home=.012*sin(g.t*2.7)
  if(!free)return arc(home,.0324*cos(g.t*2.7))
  const t=(now-free.at)*.001
  if(t>3.78){free=null;return arc(home,.0324*cos(g.t*2.7))}
  const w=3.267,k=1.537
  const a=free.angle,b=(free.rate+k*a)/w
  const c=cos(w*t),s=sin(w*t),drop=exp(-k*t)
  const x=(a*c+b*s)*drop
  return arc(x+home*smooth(t,.31,2.4),w*(b*c-a*s)*drop-k*x)
 }
 function sample(now){
  shown=swinging(o,now,correction);seen=g.t
  return shown
 }
 function controls(){
  if(strip)return
  strip=document.createElement('section')
  strip.className='acrobat'
  strip.innerHTML='<header>'+I('feather',18)+'<span></span><i></i></header>'+
   '<div class="sweep"><em></em><em></em><b></b></div><strong></strong><footer></footer>'
  g.overlay.root.append(strip)
  head=strip.querySelector('header span');tip=strip.querySelector('strong')
  needle=strip.querySelector('.sweep b');line=strip.querySelector('.sweep')
  dots=strip.querySelector('header i');seal=strip.querySelector('footer')
 }
 function clean(){
  strip?.remove();strip=null;g.overlay.root.classList.remove('ridingSwing')
  text='';clue='';me=friend=null;shown=null;seen=-1;correction=null
 }
 function off(launch=true){
  if(o){
   const now=g.now(),q=swinging(o,now,correction)
   free={at:now,angle:q.angle,rate:q.rate}
   const p=g.players.get(o.rider)
   if(p)for(const d of [p.onScreen,p.motion])if(d?.platform?.id==='cage-bar')delete d.platform
  }
  if(riding()&&g.flight){
   const f=g.flight,a=me?.track
   f.perched=null
   f.drive.perch=false;f.drive.reach=f.drive.supportRadius=f.drive.launch=f.drive.impact=0
   delete f.drive.platform
   if(launch&&a&&g.s.zone===0){
    const inherit=a.velocity.clone()
    inherit.clampLength(0,1.56)
    f.v.set(0,0,0);f.land=f.glide=0;f.walk=f.fly=false
    f.takeoff(inherit)
    f.ignoreSeat=.39
    sfx('jump',g.b,.519)
   }
  }
  clean();o=null
 }
 function bind(){
  const f=g.flight
  if(!f||!o)return
  const now=g.now()
  me=approach(sample(now),o,g.b,f.p,f.v,f.heading,now,false)
  me.track.phase=f.fly&&f.drive.rate?f.drive.phase:1.75
  me.prevPitch=f.pitch
  f.seat=f.dock=f.perched=null
  neutral(f)
  f.land=f.rise=f.dash=f.glide=0
  f.fly=me.track.fly
  g.keys.clear();g.rail=null;g.senseEnd=0
 }
 function input(a){
  if(g.dialog||g.story||!riding())return
  const stamp=g.now()
  if(me?.track.launch||a!=='release'&&stamp<last+105)return
  if(a==='release'&&me?.track.spring())return
  last=stamp
  g.send({t:'trapeze',a,at:stamp})
  if(a==='peck')g.lastPeck=g.t
 }
 function pose(dt){
  const f=g.flight
  if(!me)bind()
  const t=g.now(),point=sample(t)
  const a=stepBar(me,point,f.drive,t,dt)
  if(a.launch&&a.load>=.99&&!me.sent){
   g.send({t:'trapeze',a:'release',at:t})
   me.sent=true
  }
  f.p.copy(a.p);f.v.copy(a.velocity)
  f.fly=a.fly;f.walk=f.fast=false;f.ground=point.y
  f.heading=wrap(a.heading);f.lean=0;f.step=0
  f.land=f.drive.landing;f.glide=f.drive.gliding;f.flaps=f.fly?.2:0
  f.perched=f.fly?null:anchor
  f.yaw=wrap(f.yaw+clamp(wrap(-f.yaw)*(1-exp(-5.575*dt)),-dt*4.68,dt*4.68))
  const tilt=Math.atan2(pad[1]-point.y-f.viewHeight,point.z-pad[2])*.63
  f.pitch=T.MathUtils.lerp(me.prevPitch,tilt,smooth(a.progress,0,1))
  f.drive.look=clamp(wrap(f.yaw-f.heading),-1.03,1.03)
  f.energy=Math.min(1,f.energy+.21*dt)
  if(a.contactThisFrame)sfx('land',g.b,.479)
 }
 function poseRider(p,obj){
  if(!o||o.rider!==p.id)return
  const now=g.now(),point=sample(now)
  if(!friend||friend.id!==p.id||friend.k.since!==o.start){
   friend=approach(point,o,p.bird,obj.position,V(),obj.rotation.y,now,true)
   friend.id=p.id
  }
  const dt=clamp((now-friend.track.at)*.001,.001,.099)
  const a=stepBar(friend,point,p.onScreen||p.motion,now,dt)
  obj.position.copy(a.p);obj.rotation.y=a.heading
  return a
 }
 function updatePanel(p,now){
  controls()
  const me=riding(),rider=g.players.get(o.rider)?.name||'Попугай'
  const state=[me,o.steps,p.bite,p.beat,p.aided,clue,g.players.size,rider].join('/')
  if(text!==state){
   text=state
   g.overlay.root.classList.toggle('ridingSwing',me)
   strip.classList.toggle('assistSwing',!me)
   strip.classList.toggle('swingReady',p.bite)
   strip.classList.toggle('swingPush',p.beat)
   line.classList.toggle('fed',p.aided)
   head.textContent=me?'Сломайте храповик':rider+' на качелях'
   dots.innerHTML=[0,1,2].map(n=>'<b class="'+(n<o.steps?'out':'')+'"></b>').join('')
   if(me){
    tip.innerHTML=p.bite?K('ЛКМ')+' Клюйте красную кнопку!':p.beat?K('Пробел')+' Взмах в центре!':clue||(p.v<0?'Назад… поймайте середину':'К двери… приготовьтесь клюнуть')
    seal.innerHTML=(p.aided?'Друг держит пружину!':K('Пробел')+' разгон '+K('P')+' удар у двери')+' <span>'+K('E')+' спрыгнуть</span>'
   }else{
    tip.innerHTML=p.aided?'Пружина зажата. Удар вдвое сильнее!':K('F')+' Свистните на подлёте к двери'
    seal.textContent='Голос даёт толчок и помогает выбить сразу два зубца'
   }
  }
  needle.style.left=(50+p.x*89.4)+'%'
  if(clue&&end<now)clue=''
 }
 function receive(m){
  if(m.t!=='trapeze')return
  if(m.o){
   const prev=riding()
   const now=g.now(),old=o?swinging(o,now,correction):idle(now)
   o=m.o
   const point=swinging(o,now,null)
   const offset=old.angle-point.angle,drift=old.rate-point.rate
   correction={born:now,duration:m.event==='start'?.287:.111,offset,drift}
   free=null
   if(m.event==='start'&&riding()&&!prev)bind()
   if(m.event==='start')sfx('catch')
   if(m.event==='snap'){
    kick=1;sfx('latch',0,.86);sfx('bell',o.steps-1,.74)
    g.effects?.burst(route,'sun',0,8,.53)
   }
   if(m.event==='assist')sfx('catch',0,.51)
   if(riding()&&['short','slow','push'].includes(m.event)){
    clue=m.event==='short'?'Клюйте, когда бегунок справа':m.event==='slow'?'Взмах нужен в центре':'Есть разгон!'
    end=g.now()+750
   }
  }else{
   if(m.event==='success'){kick=1;g.effects?.burst(route,'sun',0,15,.9);sfx('bell',2)}
   off()
  }
  return true
 }
 return {
  receive,riding,poseRider,
  load(w){if(!w.zone)art=flyingKey(w)},
  clear(){art=null;off(false);free=null;last=0},
  ready(){if(riding())bind()},
  state(){if(o&&(g.s.open||g.s.zone))off()},
  key(e,down){
   if(!riding()||g.dialog||g.story)return
   const cmd=({Space:'pump',KeyE:'release',KeyP:'peck',KeyZ:'release',Escape:'release'})[e.code]
   if(cmd){
    if(down&&!e.repeat)input(cmd)
    e.preventDefault();return true
   }
   if(['KeyQ','KeyL','KeyK','KeyJ','KeyB','KeyM','KeyU','KeyO','KeyT','KeyG'].includes(e.code))return true
  },
  pointer(e,down){if(riding()&&down&&e.button===0&&!g.dialog){input('peck');return true}},
  click(id){if(riding()&&['use','peck','ability'].includes(id)){input(id==='use'?'release':'peck');return true}},
  before(dt){if(riding()){pose(dt);return true}},
  verb(id){if(id==='swing')return o?'Подтолкнуть друга':'Прыгнуть на качели'},
  hide(id){if(riding())return true},
  moveLook(){if(riding())return true},
  frame(dt){
   if(!art)return
   const t=g.now(),q=o?(seen===g.t?shown:sample(t)):idle(t)
   const p={bite:false,...q.info,x:q.angle}
   kick*=exp(-13*dt)
   art(p,o?.steps||0,kick,g.s.open,dt)
   if(!o)return
   updatePanel(p,t)
  }
 }
}
