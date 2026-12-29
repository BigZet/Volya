import * as T from 'three'
import {V,PI,group,mix,ao,rod,ring} from './geo'
import {sfx,sample,azimuth} from './sound'
import {prefs,I,K,toast} from './ui'
import {cast,toward,wrap} from './flight'
import {neutral} from './air'
import {clamp} from './shared'
import {busAim,rideList,getRide,rideName,rideIcon,localPt,locate,footSpot,reachable,toyNames,punch,punchHit,busStops,rallyPoint,rcGates,stops,cabSays,cabLetters,trickNames,knobs,drive,turn} from './routeMath'
import {vehicle,hoop} from './motorpool'
import {pedestrians} from './avenue'
import {tramRail,tramStops} from './nevaTramRoute'
import {curling} from './nevaCurl'
import {portraitLabel} from './nevaPostcard'
import {paintDesk} from './nevaPaint'
import {gullCounter} from './nevaGulls'
import {cabRide} from './nevaCabRide'
import {school} from './nevaCabSchool'
import {sealRun} from './nevaTaxi'
import {sealLane} from './nevaTaxiRules'
import {skateRide,deckStep} from './nevaSkate'
import {Passenger} from './nevaRideMotion'
import {followLeaves} from './nevaLeafContact'
import {contact,contactPoint,walkable} from './nevaFooting'
const {sin,cos,hypot,min,max,abs,atan2}=Math
const damp=T.MathUtils.damp
const fmt=n=>(n*.001).toFixed(1).replace('.',',')+' c'
const ease=t=>t*t*(3-2*t)
const speed=q=>Math.round(abs(q.speed)*3.6)+' км/ч'
const slalom=q=>q.id==='rc'&&rcGates[q.goal??0]
const mountLabel={deck:'Скейт «Нева»',deckB:'Скейт «Волна»',rc:'Радиомашинка',seat0:'Качели',seat1:'Качели'}
export function rides(g){
 let fleet={},units={},pass={},jam={},objects={},sim={},mine=null,suggest=null
 let inWorld=false,lastInput=0,prevInput='',ignore=0,rideAge=0,nextSound=0,utter=0,bump=0,glance=0,magic=null,near=0,prevStop=-1,noPassenger=0,waiting=0
 let hud,footer,score,header,mini,hint,bar,rcRing,rallyGate
 const root=g.overlay.root
 let lastHud='',lastHint='',lastMini=null,lastUpdate=0
 const send=(a,data)=>g.send({t:'ride',a,...data})
 const curl=curling(g,send,popup)
 const paint=paintDesk(g)
 const gulls=gullCounter(g)
 const cab=cabRide(g,popup)
 const taxi=sealRun(g,send,popup)
 const skate=skateRide(g,popup)
 let sharedAt=0,sampleDelta=.016,sampleNow=0
 const tracks=new Map(),restores=[]
 const previous=V()
 const busy=()=>!!mine
 const other=()=>g.party?.busy?.()||g.town?.busy?.()||g.forest?.busy?.()||g.darkroom?.active?.()||!!g.s.depart
 const onKey=k=>g.keys.has(k)
 function traffic(msg){
   if(g.s.zone!==1)return
   const active={}
   for(let item of msg.u)active[item.id]=item
   units=active;pass=msg.pass;jam=msg.jam||{}
   sharedAt=msg.at
   cab.traffic(msg)
   curl.traffic(msg.curl)
   taxi.traffic(msg.taxi,msg.at)
   if(g.world)g.world.skipLift=msg.skipLift
   const m=pass[g.id]
   if(!g.active)return
   if(mine&&m?.id===mine.id){
    mine.confirmed=true;mine.x=m.x;mine.z=m.z;mine.u=m.u||0;mine.v=m.v||0
    mine.tickets=m.tickets;mine.since=m.since;mine.sail=m.sail
   }else if(m&&!mine&&g.t>ignore&&inWorld){
    mount(m.id,false)
   }else if(mine?.confirmed&&!m)drop(true,false)
 }
 function receive(m){
   if(m.t==='pigment')return paint.receive(m)
   if(m.t==='gulls')return gulls.receive(m)
   if(m.t==='traffic'){traffic(m);return true}
   if(m.t!=='ride')return
   if(m.a==='curl')curl.receive(m)
   if(m.a==='taxi')taxi.receive(m)
   if(m.a==='skate')skate.receive(m)
   if(m.a==='drift'||m.a==='tour')cab.receive(m)
   if(m.a==='off'){drop(true,false);if(m.why)toast(m.why,'wind')}
   if(m.a==='whistle'){
    magic=m.code??null
    if(m.error)toast('Машина не узнала свист. Попробуйте ещё раз.','car',2050)
    if(m.ok&&mine){
      g.keys.clear()
      glance=g.t-1
    }
    sfx(m.ok?'power':m.error?'fail':'call',g.b,.66)
   }
   if(m.a==='horn'&&fleet[m.id]){
    const q=fleet[m.id],d=g.flight.p.distanceTo(q)
    if(q.id==='boat0')g.world?.boats?.[0]?.whistle?.(g.now())
    if(d<36)sfx(q.kind==='tram'?'tramBell':q.kind==='boat'?'boatHorn':'busHorn',0,clamp(3/(1+d),.073,.733),azimuth(g,q))
   }
   if(m.a==='trick'){sfx('catch');popup(trickNames[m.n]+(m.pts?'  ×'+m.mult+'   +'+m.pts:''))}
   if(m.a==='fall'){sfx('fail');popup('Не докрутили! Попробуйте раньше.')}
   if(m.a==='ticket'){sfx('catch');popup('Билетик на руках  ·  '+stops[m.n])}
   if(m.a==='miss'){sfx('peck');popup('Мимо. Ещё раз!')}
   if(m.a==='check'){sfx('bell',m.n%3,.64);g.effects?.burst(g.flight.p,'sun',g.b,8,1.51)}
   return true
 }
 function popup(msg){
  if(!hint)return
  hint.textContent=msg;hint.classList.add('up');utter=g.t+1.87
 }
 function load(w){
   if(w.zone!==1)return
   inWorld=true
   let time=g.now()
   for(let id of rideList){
    fleet[id]=getRide(id,time)
    const o=vehicle(w,fleet[id]);if(o){objects[id]=o;if(!o.noposition)o.obj.visible=false}
    if(id==='tram'&&o)curl.load(o.roof)
   }
   rcRing=hoop(w.live,2.84,0xffc834)
   rallyGate=hoop(w.live,5.298,0xffd85d)
   rcRing.visible=rallyGate.visible=false
   w.people=pedestrians(w,g)
   paint.begin(w)
   gulls.begin(w)
   cab.begin(w)
   hud=document.createElement('section')
   hud.className='pilot';hud.hidden=true
   hud.innerHTML='<div class="rideCard"><header></header><div class="rideCount"></div><div class="rideMini"></div></div><div class="rideShout"></div><footer></footer>'
   root.append(hud)
   skate.begin(w,hud)
   footer=hud.querySelector('footer');header=hud.querySelector('header')
   score=hud.querySelector('.rideCount');mini=hud.querySelector('.rideMini');hint=hud.querySelector('.rideShout')
 }
 function clear(){
   inWorld=false
   tracks.clear();restores.length=0
   if(mine&&g.flight?.drive)delete g.flight.drive.platform
   sampleNow=0
   curl.clear()
   taxi.clear()
   paint.clear()
   gulls.clear()
   skate.clear()
   cab.clear()
   mine=suggest=magic=null;g.mount=null
   root.classList.remove('onRide','canBoard')
   objects={};fleet={};units={};pass={};jam={};sim={}
   hud?.remove();hud=hint=null
   lastHud=lastHint='';lastMini=null;ignore=0;prevStop=-1
 }
 function mount(id,ask=true,touch=false){
   if(!inWorld||mine||!fleet[id]||g.dialog||g.story||other())return
   const q=fleet[id],f=g.flight
   if(ask&&toyNames.includes(id)&&q.owner&&q.owner!==g.id){toast('Место уже занято.','users',1413);return}
   let [x,z]=toyNames.includes(id)?[0,0]:footSpot(q,f.p.toArray())
   const existing=pass[g.id]
   const now=g.now()
   g.mount=mine={id,x,z,confirmed:!ask,since:now,time:g.t,lastYaw:q.yaw}
   if(!ask&&existing)Object.assign(mine,existing)
   if(ask){g.network();send('on',{id})}
   const track=mine.track=new Passenger(q,mine,g.b,f.p,f.v,f.heading,now,touch)
   mine.duration=track.duration
   track.phase=f.fly&&f.drive.rate?f.drive.phase:1.75
   suggest=null;g.rail=null
   g.portraitAt=null;g.focus=''
   f.dock=f.seat=f.perched=null;f.updraft=false;f.ignoreSeat=.45
   const {orbit,orbitPitch,heading,freeAim}=f
   neutral(f);Object.assign(f,{orbit,orbitPitch,heading,freeAim})
   f.rise=f.dash=0;f.walk=false;f.fly=track.fly;f.queued=false
   f.drive.phase=track.phase;f.drive.rate=f.fly?17.31:0
   rideAge=0;lastMini=null;lastHint=lastHud=prevInput='';lastInput=0
   root.classList.add('onRide');hud.hidden=false
   g.keys.clear()
   if(!touch)sfx('jump',g.b,.65)
 }
 function hopOff(){
   if(!mine||mine.track.launch)return
   if(!mine.on||!mine.track.spring())drop(true)
 }
 function drop(soar=true,notify=true){
   if(!mine)return
   const q=fleet[mine.id],f=g.flight,track=mine.track
   const inherited=track.velocity.clone()
   taxi.release()
   if(f?.drive){
    delete f.drive.platform
    f.drive.skate=f.drive.skateAir=f.drive.launch=f.drive.rooftop=0
   }
   magic=null
   mine=g.mount=null;ignore=g.t+1.136
   root.classList.remove('onRide')
   if(hud){hud.hidden=true;hint.classList.remove('up')}
   if(notify)send('off')
   if(!f||!inWorld)return
   if(q?.kind==='swing'){
    inherited.x*=1.56;inherited.z*=1.56
    inherited.y=max(0,inherited.y)*1.44
   }
   if(q?.kind==='seal')inherited.y=max(0,inherited.y)*.831
   f.perched=f.seat=null;f.fly=f.walk=f.fast=false;f.v.set(0,0,0)
   f.land=0;f.lean=0;f.glide=0;f.drive.impact=0;f.drive.brake=0
   f.drive.groundSpeed=f.drive.strideSpeed=f.drive.reach=0
   if(soar){
    inherited.y=max(-1.716,min(7.441,inherited.y))
    f.takeoff(inherited)
    sfx('jump',g.b,.638)
    if(q?.kind==='boat'&&camUnder(q.x,q.z))f.v.y=min(f.v.y,2.5)
   }else{f.fly=true;f.glide=.883;f.v.copy(inherited)}
   f.ignoreSeat=.632
   g.keys.clear();g.network()
 }
 function act(){
   const q=mine&&fleet[mine.id]
   if(!q)return
   if(q.kind==='bus')send('punch')
   else if(q.kind==='tram')curl.tap()
   else if(q.kind==='car'&&!q.owner)send('whistle')
   else if(q.kind==='car'&&q.owner===g.id){
    if(hypot(q.speed,q.slide||0)<1.07)send('tour')
    else popup('Сначала притормозите до полной остановки')
   }
   else if(q.kind==='deck'||q.kind==='rc')send('flip',{alt:onKey('ShiftLeft')||onKey('ShiftRight'),axis:Number(onKey('KeyD'))-Number(onKey('KeyA'))})
   else if(q.kind==='swing')hopOff();else send('horn')
 }
 function key(e,down){
    if(inWorld&&!mine&&!other()&&paint.key(e,down))return true
    if(inWorld&&!mine&&!other()&&gulls.key(e,down))return true
    if(inWorld&&curl.key(e,down,mine))return true
    if(inWorld&&taxi.key(e,down))return true
    if(!inWorld||!down||g.dialog||g.story||e.ctrlKey||e.altKey||e.metaKey)return
    const k=e.code
    const catchIt=()=>{e.preventDefault();return true}
    if(!mine){
     if(ignore>g.t||other())return
     if(!e.repeat&&(k==='KeyZ'||k==='KeyE'&&!g.focus&&suggest?.d<2.96)&&suggest){
       mount(suggest.q.id);return catchIt()
     }
     return
    }
    let q=fleet[mine.id]
    if(!q)return
    if(magic&&cabSays.includes(k)){
     if(!e.repeat)send('whistle',{v:cabSays.indexOf(k)})
     return catchIt()
    }
    const board=q.kind==='deck'||q.kind==='rc'
    if(q.kind==='deck'&&k==='KeyF'){if(!e.repeat)send('program');return catchIt()}
    if(k==='KeyZ'||k==='Space'&&(!board||onKey('KeyX'))){
      if(!e.repeat)hopOff()
      return catchIt()
    }
    if(k==='KeyE'||k==='KeyP'){if(!e.repeat)act();return catchIt()}
    if(k==='Space'&&board){if(!e.repeat){send('jump');sfx('trick',0,.74)}return catchIt()}
    if(k==='KeyR'&&toyNames.includes(q.id)){if(!e.repeat)send('reset');return catchIt()}
    if(k==='KeyF'&&q.kind!=='swing'){if(!e.repeat)send('horn');return catchIt()}
    if(['KeyQ','KeyO','KeyL','KeyT'].includes(k)){
     if(!e.repeat)popup('Чтобы взлететь, нажмите Z')
     return catchIt()
    }
 }
 function takeInput(dt,input){
   const k=mine,q=k&&fleet[k.id]
   if(!q)return
   let ctrl=knobs({gas:input.forward,steer:input.right,brake:input.down,boost:input.run})
   if(magic||k.track.launch)ctrl=knobs({})
   if(q.kind==='seal')ctrl.press=taxi.held()
   let tag=ctrl.gas+' '+ctrl.steer+' '+ctrl.brake+ctrl.boost
   if(q.kind==='seal')tag+=String(ctrl.press)
   if(k.confirmed&&(prevInput!==tag||g.t-lastInput>(ctrl.gas||ctrl.steer?.052:.241))){
    send('input',ctrl);lastInput=g.t;prevInput=tag
   }
   k.ctrl=ctrl
 }
 function advance(dt,now){
  for(let id of rideList){
   const seal=sealLane(id)
   if(seal>=0){fleet[id]=taxi.where(seal,now,dt);continue}
   const u=units[id]
   if(!u){
    delete sim[id]
    fleet[id]=id.startsWith('cab')?cab.ai(id,now,jam):getRide(id,now)
    continue
   }
   let k=sim[id],q=sim[id]={...u}
   if(!k||hypot(u.x-k.x,u.z-k.z)>3.52||u.start===0&&u.distance===0&&k.distance>.01)k=null
   const local=q.owner===g.id
   if(q.kind==='car'){
    fleet[id]=sim[id]=cab.step(u,k,dt,now,local,mine)
    continue
   }
   if(q.kind==='deck'){
    fleet[id]=sim[id]=deckStep(u,k,dt,now,sharedAt)
    continue
   }
   if(k){
     const d=min(dt,.08)
     const bias=(local?.041:.024)*q.speed
     let sn=sin(q.yaw),cs=cos(q.yaw)
     const x=u.x-sn*bias,z=u.z-cs*bias
     // Integrate wheel motion between the authoritative packets. Server
     // corrections are blended over a few frames to avoid stepping at 20 Hz.
     const move=min(1,hypot(x-k.x,z-k.z)/(.001+abs(q.speed)*d))
     const vx=-sn*q.speed*d*move,vz=-cs*q.speed*d*move
     const rate=local?18:14
     q.x=damp(k.x+vx,x,rate,d);q.z=damp(k.z+vz,z,rate,d)
     q.y=damp(k.y,u.y,33,d)
     q.yaw=toward(k.yaw,u.yaw,21,d)
     if(q.kind==='swing'){
      q.angle=damp(k.angle+q.rate*d,u.angle+q.rate*.035,21,d)
      q.y=5.86-2.105*cos(q.angle);q.z=3.25-2.105*sin(q.angle)
     }
   }
   fleet[id]=q
  }
 }
 function anchor(dt){
  const k=mine,q=k&&fleet[k.id],f=g.flight
  if(!q)return
  rideAge+=dt
  if(!k.confirmed&&rideAge>1.5){drop(false);return}
  const track=k.track,now=g.now()
  track.advance(q,k,dt,now,sharedAt)
  const driver=q.owner===g.id||q.kind==='seal'&&q.speed>.076
  f.orbitPitch=clamp(f.orbitPitch,-1.29,1.29)
  f.p.copy(track.p);f.v.copy(track.velocity)
  f.fly=track.fly;f.walk=track.walk;f.fast=track.fast
  f.perched=track.fly?null:k;f.heading=track.heading
  f.ground=track.surface.y
  track.describe(f.drive)
  f.glide=f.drive.gliding;f.land=f.drive.landing
  f.speed=f.drive.groundSpeed
  if(track.walk)f.step+=track.rate*dt
  const head=q.kind==='seal'?toward(k.lookYaw??q.yaw,q.viewYaw??q.yaw,9.163,dt):q.kind==='car'&&q.owner?cab.force(k,q.yaw,q.speed,dt,q):q.yaw
  // Follow the turn of the support without snapping the player's view to
  // its yaw when touching it, even when landing facing the wrong way.
  const increment=turn(k.lookYaw??k.lastYaw,head)
  f.yaw=wrap(f.yaw+clamp(increment,-dt*5.61,dt*5.61));k.lookYaw=head
  if(driver&&g.t-glance>.921&&!f.freeAim){
   f.yaw=wrap(f.yaw+clamp(turn(f.yaw,head)*(1-Math.exp(-4.019*dt)),-dt*3.794,dt*3.794))
   const level=q.kind==='seal'?(prefs.cam?-.251:-.097-.157*(q.ride?.h||0)):-.259
   f.pitch=damp(f.pitch,q.kind==='swing'?-.119:q.kind==='car'?-.194:level,3,dt)
  }
  f.drive.look=clamp(wrap(f.yaw-f.heading),-1.07,1.07)
  if(track.fly){
   f.lean=damp(f.lean,0,9.11,dt)
  }else{
   if(track.contactThisFrame){
    k.on=true;sfx('land',g.b,.37+.39*track.entry.shock)
   }
   const inward=q.kind==='car'?clamp(-(q.bankAngle||0)*1.823-.095*(q.lean||0),-.27,.27):-.17*(q.lean||0)
   f.lean=damp(f.lean,q.kind==='seal'?q.bankAngle||0:inward,13,dt)
   f.energy=min(1,f.energy+dt*.118)
   if(q.kind==='deck')skate.motion(q,f,k,now,dt)
   if(!k.sent){k.sent=true;g.network()}
   if(track.load>=1){drop(true);return}
   if(q.kind==='swing'&&abs(q.angle)>.818&&g.t>(k.sound??0)){k.sound=g.t+1.039;sfx('swing',0,.68)}
   if(q.bump&&q.bump!==k.bump){
    k.bump=q.bump
    if(q.kind==='car'){
     k.pulse=clamp((q.jolt||0)*.087,0,.883)
     if(g.now()-q.bump<434)sfx('cabBump',0,k.pulse)
    }else sfx('peck',0,.67)
   }
   if(q.signalStop&&g.t>(k.crossing??0)){
    k.crossing=g.t+6.461
    popup('Разводка моста. Дождитесь зелёного.')
   }
  }
  k.lastYaw=q.yaw
 }
 function before(dt,input){
   if(!inWorld)return
   sampleDelta=dt;sampleNow=g.now()
   previous.copy(g.flight.p)
   advance(dt,sampleNow)
   skate.prepare(fleet,sampleNow)
   if(!mine){paint.before(input);return}
   takeInput(dt,input)
   anchor(dt)
   return true
 }
 function camera(dt){
   if(!inWorld)return
   paint.camera(dt,mine||other())
   if(g.dialog||g.story){
    sampleNow=g.now();sampleDelta=dt
    advance(dt,sampleNow)
    if(mine)anchor(dt)
   }
   const k=mine,f=g.flight
   if(!k)return
   const q=fleet[k.id]
   if(!q||!k.on||g.story)return
   const cam=g.cam,sub=!!prefs.cam
   if(prefs.cam===1&&q.kind==='deck'&&skate.camera(k,q,f,cam,dt,g.now()))return
   if(!sub){
     cam.position.y=max(cam.position.y,q.y+.077)
     if(q.kind==='seal'){
      // When the shoulders breach, look over the crown. The rear seat is
      // higher to preserve an unobstructed view past the other passenger.
      const elevation=.648+(.793*max(0,q.tilt))+(k.z>0?.208:0)
      const cap=camUnder(q.x,q.z)?2.257:8
      cam.position.y=min(cap,max(cam.position.y,q.y+elevation))
      cam.updateMatrixWorld()
     }
     return
   }
   let a=f.yaw+f.orbit,b=clamp(f.pitch+f.orbitPitch,-1.38,1.27)
   if(q.kind==='tram'){
    k.aimMix=damp(k.aimMix||0,curl.aiming()?1:0,9,dt)
    b=mix(b,Math.min(b,-.531),k.aimMix)
   }
   if(prefs.cam===2){a+=Math.PI;b=-.12-.56*b}
   if(q.kind==='car')k.follow=damp(k.follow??6.32,6.32+abs(q.speed)*.077+abs(q.angle||0)*.818,4.16,dt)
   const wanted=q.kind==='car'?k.follow:q.kind==='tram'?3.63:q.kind==='bus'?3.21:q.kind==='swing'?1.95:q.kind==='boat'?2.93:q.kind==='seal'?3.18:q.kind==='deck'?2.82:1.935
   const arm=wanted*clamp(prefs.zoom*.01,.583,1.67)
   const pitch=clamp(b-(q.kind==='car'?.138:q.kind==='deck'||q.kind==='rc'?.073:.053),-1.42,.97)
   const view=V(-sin(a)*cos(pitch),sin(pitch),-cos(a)*cos(pitch))
   const focus=f.p.clone();focus.y+=f.height+(q.kind==='car'?.344:q.kind==='bus'?.344:.26)
   if(q.kind==='car'&&k.pulse&&prefs.sway){
    k.pulse=damp(k.pulse,0,9.69,dt)
    focus.y+=.16*k.pulse*sin(g.t*53.03)
   }
   if(q.kind==='boat')focus.y=min(2.488,focus.y)
   if(q.kind==='seal')focus.y=min(2.331,focus.y-.051)
   const aft=view.clone().negate()
   let len=cast(f.cameraBoxes,f.limits,focus,aft,arm,.06)
   if(q.id==='boat0'&&g.world?.boats?.[0]?.hood)len=cast([g.world.boats[0].hood],f.limits,focus,aft,len,.052)
   const extra=f.extraBoxes;if(extra.length)len=cast(extra,f.limits,focus,aft,len,.062)
   k.arm=min(len,damp(k.arm??f.arm,len,7,dt))
   if(k.arm<.282)return
   let pos=focus.clone().addScaledVector(aft,k.arm)
   pos.y=max(q.y+.119,pos.y)
   if(q.kind==='boat'||q.kind==='seal'){
     if(camUnder(pos.x,pos.z)||camUnder(f.p.x,f.p.z))pos.y=min(q.kind==='seal'?2.257:2.541,pos.y)
   }
   f.subject=true;cam.position.copy(pos);cam.lookAt(focus);cam.updateMatrixWorld()
 }
 function camUnder(x,z){
  return (z< -68&&z> -104&&(abs(x-32.5)<4.88||abs(x-97.6)<4.621||abs(x+47.1)<3.56))||(z>101&&z<116&&(abs(x-32.5)<4.88||abs(x-97.6)<4.621||abs(x+10.5)<4.8))
 }
 function moveLook(){if(mine)glance=g.t;else if(inWorld&&paint.locked())return true}
 function probe(){
   let best=null,high=Infinity
   const f=g.flight,p=f.p.toArray(),cam=g.aimCam,eye=cam.position,ray=cam.getWorldDirection(V())
   if(other()||ignore>g.t||g.dialog||g.story||f.dock||g.rail?.label===portraitLabel)return null
   for(let q of Object.values(fleet)){
    if(!reachable(q,p))continue
    if(q.kind==='seal'&&!taxi.canBoard(q.id,g.now()))continue
    const [x,z]=footSpot(q,p),to=contactPoint(q,x,z,sampleNow)
    const delta=V(...to).sub(eye),ang=delta.normalize().dot(ray),d=f.p.distanceTo(V(...to))
    if(ang<.025&&d>2.37)continue
    let weight=d*.395+3.77*(1-ang)
    if(q.owner&&toyNames.includes(q.id))weight+=4
    if(weight<high){best={d,q,to,ang};high=weight}
   }
   return best
 }
 function trafficSafety(){
  const f=g.flight,p=f.p
  if(g.dialog||g.story||mine||f.seat||f.dock||g.t<ignore)return
  for(let q of Object.values(fleet)){
    if(!walkable(q)||Math.abs(q.x-p.x)>6||Math.abs(q.z-p.z)>6||q.edge)continue
    let [x,y,z]=localPt(q,p.toArray()),big=q.kind==='bus'||q.kind==='tram',width=big?1.278:q.kind==='car'?.938:q.w*.5
    const radius=q.kind==='car'?2.223:q.l*.5+.04
    if(abs(x)>width+.065||abs(z)>radius+.065||y>.091||y<-(big?3.63:q.kind==='car'?1.63:2.39))continue
    if(f.v.y<.34&&abs(x)<q.w*.531&&abs(z)<q.l*.514&&!other()){
      const top=contact(q,x,z,sampleNow)
      const depth=top.y-p.y,fall=previous.y-p.y
      if(depth>=-.015&&depth<max(.104,fall+.061)&&fall>-.035&&fall<2.1){
       mount(q.id,true,true);return
      }
    }
    if(y<-.039&&(abs(z)>radius*.46||abs(x)>.48)&&!other()){
      const side=x<0?-1:1
      const c=cos(q.yaw),s=sin(q.yaw)
      const shift=(width-abs(x)+.111)*side
      f.moveAxis(0,shift*c);f.moveAxis(2,-shift*s)
      if(g.t>bump){
       bump=g.t+1.24
       if(!f.fly)f.takeoff()
       f.v.set(c*side*2.32,3.72,-s*side*2.32)
       if(!f.fly)f.fly=true
       sfx('jump',g.b,.38);if(big)sfx(q.kind==='tram'?'tramBell':'busHorn',0,.247)
      }
    }
  }
 }

 // Run before the remote rig solves its ankles. Replacing the root after
 // that solve would appear as two sliding feet whenever a bus turned.
 function pose(p,obj){
   if(!inWorld)return g.trapeze?.poseRider?.(p,obj)
   const k=pass[p.id],q=k&&fleet[k.id],d=p.onScreen||p.motion
   let track=tracks.get(p.id)
   if(!q){
    if(track)tracks.delete(p.id)
    if(d?.platform)delete d.platform
    return
   }
   const now=sampleNow||g.now()
   if(!track||track.id!==q.id||track.since!==k.since){
    track=new Passenger(q,k,p.bird,obj.position,V(),obj.rotation.y,now,false,true)
    tracks.set(p.id,track)
   }
   track.advance(q,k,sampleDelta,now,sharedAt)
   obj.position.copy(track.p);obj.rotation.y=track.heading
   if(d){
    const load=d.launch||0
    track.describe(d)
    d.launch=load
    if(track.fly)d.skate=d.skateAir=0
   }
   return track
 }
 function rider(p,q,track,now){
   if(!p?.actor||!q||!track)return
   track.shade(p)
   if(track.fly)return
   const obj=p.actor.obj,surface=track.surface
   if(q.kind==='deck')skate.balance(p,q,now,surface)
   else if(surface.bodyPitch||surface.bodyRoll){
    restores.push([obj,obj.rotation.order,obj.rotation.x,obj.rotation.z])
    const u=ease(clamp(track.age/.096,0,1))
    obj.rotation.set(surface.bodyPitch*u,track.heading,surface.bodyRoll*u,'YXZ')
   }
 }
 function after(){
   skate.after()
   for(const [obj,order,x,z,position,yaw] of restores){
    obj.rotation.set(x,yaw??obj.rotation.y,z,order)
    if(position)obj.position.copy(position)
   }
   restores.length=0
 }

 function frame(dt){
  if(!inWorld)return
  const now=g.now(),p=g.flight.p
  let closest=49,nearby=null
  for(let [id,o]of Object.entries(objects)){
   const q=fleet[id]
   const d=p.distanceTo(q)
   o.obj.visible=d<134
   if(!o.obj.visible)continue
   if(!o.noposition){o.obj.position.set(q.x,q.kind==='tram'?tramRail:q.kind==='bus'||q.kind==='car'?3.062+(q.road||0):q.y,q.z);o.obj.rotation.y=q.yaw}
   o.step(q,d,now)
   if(d<closest&&q.kind==='car'&&q.speed>4){closest=d;nearby=q}
  }
  if(mine)rider(g.players.get(g.id),fleet[mine.id],mine.track,now)
  for(const [id,track] of tracks){
   const player=g.players.get(id)
   if(!player||!pass[id])tracks.delete(id)
   else rider(player,fleet[track.id],track,now)
  }
  followLeaves(g,pass,mine,restores)
  curl.update(now,mine)
  taxi.frame(dt,now,pass)
  skate.frame(fleet,mine,now,dt)
  g.world.studio?.frame(g,dt)
  paint.frame(dt,mine||other())
  gulls.frame(dt,mine||other())
  cab.frame(fleet,mine,now)
  const bus=fleet.bus,d=p.distanceTo(bus)
  if(d<30&&bus.rest>0&&prevStop!==bus.stop){prevStop=bus.stop;sfx('busOpen',0,min(1,5/(1+d)),azimuth(g,bus))}
  if(g.t>nextSound){
   nextSound=g.t+2.01
   const q=mine&&fleet[mine.id]
   if(q?.kind==='car'&&q.owner)nextSound=g.t+.354
   else if(q?.kind==='rc'&&abs(q.speed)>1)sfx('toyCar',0,.592)
   else if(min(d,closest)<26)sfx('bus',0,min(.621,4.153/(1+min(d,closest))),azimuth(g,closest<d&&nearby?nearby:bus))
  }
  if(!mine)trafficSafety()
  suggest=mine?null:probe()
  root.classList.toggle('canBoard',!!suggest)
  if(suggest)g.rail=null
  rallyGate.visible=rcRing.visible=false
  if(mine){
    const q=fleet[mine.id]
    if(q.kind==='car'&&q.owner&&!q.school){
      const [x,y,z]=rallyPoint(q)
      rallyGate.visible=true;rallyGate.position.set(x,3.114,z)
      rallyGate.rotation.y=atan2(p.x-x,p.z-z)
    }
    if(q.id==='rc'){
      const [x,z]=slalom(q)
      rcRing.visible=true;rcRing.position.set(x,3.22,z)
      rcRing.rotation.y=atan2(p.x-x,p.z-z)
    }
    if(g.t>utter)hint.classList.remove('up')
    if(magic&&now>magic.until)magic=null
    if(g.t-lastUpdate>.072||magic||q.kind==='bus'&&q.rest>0){updateHud(now,q);lastUpdate=g.t}
  }
 }
 function scan(o,sense){
  if(!inWorld||g.dialog||g.story||other())return
  if(mine){
   let q=fleet[mine.id]
   if(q.kind==='seal')taxi.scan(o,q)
   if(q.kind==='deck')skate.scan(o,q)
   if(q.kind==='car'&&q.owner&&q.school){
    if(!q.school[0])o.pin('rallyGoal',[school[0],4.22,school[1]],'flag','Восьмёрка  ·  Старт','primary',true)
    return
   }
   if(q.kind==='car'&&q.owner||q.kind==='rc'){
    let [x,y,z,label]=q.kind==='rc'?[slalom(q)[0],5.036,slalom(q)[1],'Флажки']:rallyPoint(q)
    o.pin('rallyGoal',[x,y,z],'flag',label+'  ·  '+Math.round(hypot(q.x-x,q.z-z))+' м','primary',true)
   }
   return
  }
  g.world.studio?.scan(g,o,sense)
  paint.scan(o,sense)
  gulls.scan(o,sense)
  if(suggest){
    let {q,to}=suggest
    if(!q.owner||!toyNames.includes(q.id))o.pin('rideHere',to,rideIcon[q.kind],'Z   ·   '+rideName(q),'landing')
  }
  let senseBus=sense||g.flight.p.distanceTo({x:-4.31,y:4.49,z:8.62})<3.57
  for(let q of Object.values(fleet)){
    if(q===suggest?.q||q.edge||q.owner&&toyNames.includes(q.id))continue
    const d=g.flight.p.distanceTo(q)
    let ask=toyNames.includes(q.id)?d<8.13||sense&&d<34.2:q.kind==='tram'?d<19||sense&&d<87:q.kind==='bus'?senseBus||d<14.37:q.kind==='seal'?d<8.33||sense&&d<37:sense&&d<(q.kind==='boat'?42:24)
    if(!ask)continue
    const label=rideName(q)
    o.pin('road'+q.id,[q.x,q.y+.315,q.z],rideIcon[q.kind],label+(d>9?'  ·  '+Math.round(d)+' м':''),'tag',q.kind==='bus'&&senseBus)
  }
 }
 function updateHud(now,q){
   let top=rideName(q),sub=speed(q),h='',detail='',k=mine
   const gas=K('W S')+' Разгон и тормоз',steer=K('A D')+' Поворот',out=K('Z')+' Взлететь',walk=K('WASD')+' По крыше',reset=K('R')+' К старту'
   if(q.kind==='tram'){
     top='№ 6 · '+tramStops[q.rest>0?q.stop:q.next].name
     sub=(q.rest>0?'До отправления '+Math.ceil(q.rest):'До остановки '+Math.ceil(q.eta))+' с · '+speed(q)
     const display=curl.ui(now)
     detail=display.detail;h=display.h
   }else if(q.kind==='seal'){
     const display=taxi.ui(now,q,pass)
     top=display.top;sub=display.sub;detail=display.detail;h=display.h
   }else if(q.kind==='bus'){
     const stop=q.rest>0,places=k.tickets||[],ticket=places.includes(q.stop)
     let i=stop?q.stop:(q.stop+1)%4
     top='№ 17  ·  '+stops[i]
     sub=(stop?'Отправление через '+Math.ceil(q.rest)+' с':'До остановки '+Math.ceil(q.eta)+' с')+'  ·  '+speed(q)
     detail='<div class="ticketRow">'+stops.map((s,n)=>'<b class="'+(places.includes(n)?'done':n===i?'currentStop':'')+'">'+I(places.includes(n)?'ticket-check':'ticket',16)+' '+(n+1)+'</b>').join('')+'</div>'
     detail+=stop&&!ticket?'<div class="punchLine"><i style="left:'+busStops[q.stop]*100+'%"></i><em></em></div><p>Пробейте билет на зелёном секторе</p>':'<p>'+(places.length===4?'Проездной на весь день!':ticket&&stop?'Билет пробит':'Пробейте билет на каждой остановке')+'</p>'
     h=K('E')+' Компостер  '+walk+'  '+out
   }else if(q.kind==='car'){
     h=walk+'  '+K('F')+' Гудок  '+out
     if(q.owner){
      const display=cab.ui(q,now,k)
      top=display.top;sub=display.sub;h=display.h;detail=display.detail
     }else if(!magic){
      sub=q.parked?'У стадиона':q.bump&&!q.speed?'Зажигание выключено':'Автопилот  ·  '+speed(q)
      detail='<p>Попробуйте изобразить брелок голосом</p>'
      h=K('E')+' Увести машину  '+h
     }else{
      let listen=now<magic.show
      top='Сигнал брелока'
      sub=listen?'Запомните порядок':'Повторите по памяти  ·  '+fmt(max(0,magic.until-now))
      detail='<div class="rideNotes">'+magic.input.map((n,i)=>'<b class="'+(magic.n>i?'good':'')+'">'+(listen||magic.n>i?cabLetters[n]:'·')+'</b>').join('')+'</div>'
      h=K('W A S D')+' Повторить  '+out
     }
   }else if(q.kind==='swing'){
     sub=q.duo?'Идеальная пара!':Math.round(abs(q.angle)*180/PI)+'°   ·   '+speed(q)
     const suggest=q.rate>.03?'W':q.rate<-.03?'S':'W'
     const sync=min(1,(q.combo||0)/34)
     detail='<div class="swingLine"><i style="left:'+(50+q.angle*37.64)+'%"></i></div><p>Раскачивайтесь в такт   '+K(suggest)+'</p><p>Вдвоём в противофазе   '+Math.round(100*sync)+'%</p>'
     h=K('W S')+' Вес вперёд и назад  '+K('X')+' Тормоз  '+K('Пробел')+' Катапульта'
   }else if(q.kind==='deck'){
     const display=skate.ui(q,now,speed(q))
     top=display.top;sub=display.sub;h=display.h;detail=display.detail
   }else if(q.kind==='rc'){
     top='Слалом  ·  '+(1+(q.goal||0))+'/10'
     sub=(q.start?fmt(now-q.start):'Старт по W')+'    ·    '+speed(q)
     detail='<p>Пройдите ворота за 36,5 секунды</p>'+(q.record?'<p>Лучшее время   '+fmt(q.record)+'</p>':'')
    h=[gas,steer,K('Пробел')+' Прыжок',K('E')+' Трюк',reset,out].join('  ')
   }else{
     sub='В пути  ·  '+fmt(now-k.since)
     detail='<p>'+(k.sail?'Дайте гудок, чтобы отметиться!':'Прокатитесь по реке 19 секунд')+'</p>'
     h=walk+'  '+K('F')+' Гудок  '+out
   }
   const change=top+sub
   if(change!==lastHud){header.innerHTML=I(rideIcon[q.kind],20)+top;score.innerHTML=sub;lastHud=change}
   if(detail!==lastMini){mini.innerHTML=detail;lastMini=detail;bar=mini.querySelector('.punchLine em')}
   if(bar)bar.style.left=(punch(now,0)*100)+'%'
   if(h!==lastHint){footer.innerHTML=h;lastHint=h}
 }
 return {load,clear,receive,key,before,camera,frame,scan,busy,moveLook,after,pose,
   painting:()=>!!(inWorld&&!mine&&!other()&&paint.here()),
   serving:()=>!!(inWorld&&!mine&&!other()&&gulls.inShop()),
   peck(){if(mine){act();return true}if(inWorld&&!other()){if(gulls.peck())return true;paint.peck()}},
   click(id){if(id==='unstick'&&mine)drop(false)},
   busAt:()=>busAim(g.now()),mount,where:id=>fleet[id],current:()=>mine,target:()=>suggest}
}
