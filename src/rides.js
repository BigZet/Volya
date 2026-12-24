import * as T from 'three'
import {V,PI,group,mix,ao,rod,ring} from './geo'
import {sfx,sample,azimuth} from './sound'
import {prefs,I,K,toast,safe} from './ui'
import {cast,toward,wrap} from './flight'
import {neutral} from './air'
import {clamp} from './shared'
import {busAim,rideList,getRide,rideName,rideIcon,localPt,locate,footSpot,reachable,toyNames,punch,punchHit,busStops,rallyPoint,rcGates,stops,cabSays,cabLetters,trickNames,knobs,drive,turn} from './routeMath'
import {vehicle,hoop} from './motorpool'
import {pedestrians} from './avenue'
const {sin,cos,hypot,min,max,abs,atan2}=Math
const damp=T.MathUtils.damp
const fmt=n=>(n*.001).toFixed(1).replace('.',',')+' c'
const ease=t=>t*t*(3-2*t)
const speed=q=>Math.round(abs(q.speed)*3.6)+' км/ч'
const slalom=q=>q.id==='rc'&&rcGates[q.goal??0]
const mountLabel={deck:'Скейтборд',rc:'Радиомашинка',seat0:'Качели',seat1:'Качели'}
function foot(q,k,t){
 const p=locate(q,k.x,k.z)
 if(q.trickAt&&t<q.trickAt+355)p[1]+=.184*sin(PI*clamp((t-q.trickAt)/355,0,1))
 return p
}
export function rides(g){
 let fleet={},units={},pass={},jam={},objects={},sim={},mine=null,suggest=null
 let inWorld=false,lastInput=0,prevInput='',ignore=0,rideAge=0,nextSound=0,utter=0,bump=0,glance=0,magic=null,near=0,prevStop=-1,noPassenger=0,waiting=0
 let hud,footer,score,header,mini,hint,bar,rcRing,rallyGate
 const root=g.overlay.root
 let lastHud='',lastHint='',lastMini=null,lastUpdate=0
 const send=(a,data)=>g.send({t:'ride',a,...data})
 const busy=()=>!!mine
 const other=()=>g.party?.busy?.()||g.town?.busy?.()||g.forest?.busy?.()||g.darkroom?.active?.()||!!g.s.depart
 const onKey=k=>g.keys.has(k)
 function traffic(msg){
   if(g.s.zone!==1)return
   const active={}
   for(let item of msg.u)active[item.id]=item
   units=active;pass=msg.pass;jam=msg.jam||{}
   const m=pass[g.id]
   if(!g.active)return
   if(mine&&m?.id===mine.id){
    mine.confirmed=true;mine.x=m.x;mine.z=m.z;mine.tickets=m.tickets;mine.since=m.since;mine.sail=m.sail
   }else if(m&&!mine&&g.t>ignore&&inWorld){
    mount(m.id,false)
   }else if(mine?.confirmed&&!m)drop(true,false)
 }
 function receive(m){
   if(m.t==='traffic'){traffic(m);return true}
   if(m.t!=='ride')return
   if(m.a==='off'){drop(true,false);if(m.why)toast(m.why,'wind')}
   if(m.a==='whistle'){
    magic=m.code??null
    if(m.error)toast('Машина не узнала свист. Попробуйте ещё раз.','car',2050)
    if(m.ok&&mine){
      g.keys.clear()
      let yaw=fleet[mine.id]?.yaw
      if(Number.isFinite(yaw)){g.flight.yaw=yaw;g.flight.pitch=-.181}
    }
    sfx(m.ok?'power':m.error?'fail':'call',g.b,.66)
   }
   if(m.a==='horn'&&fleet[m.id]){
    const q=fleet[m.id],d=g.flight.p.distanceTo(q)
    if(d<36)sfx('busHorn',0,clamp(3/(1+d),.073,.733),azimuth(g,q))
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
   }
   rcRing=hoop(w.live,2.84,0xffc834)
   rallyGate=hoop(w.live,5.298,0xffd85d)
   rcRing.visible=rallyGate.visible=false
   w.people=pedestrians(w)
   hud=document.createElement('section')
   hud.className='pilot';hud.hidden=true
   hud.innerHTML='<div class="rideCard"><header></header><div class="rideCount"></div><div class="rideMini"></div></div><div class="rideShout"></div><footer></footer>'
   root.append(hud)
   footer=hud.querySelector('footer');header=hud.querySelector('header')
   score=hud.querySelector('.rideCount');mini=hud.querySelector('.rideMini');hint=hud.querySelector('.rideShout')
 }
 function clear(){
   inWorld=false
   mine=suggest=magic=null;g.mount=null
   root.classList.remove('onRide','canBoard')
   objects={};fleet={};units={};pass={};jam={};sim={}
   hud?.remove();hud=hint=null
   lastHud=lastHint='';lastMini=null;ignore=0;prevStop=-1
 }
 function mount(id,ask=true){
   if(!inWorld||mine||!fleet[id]||g.dialog||g.story||other())return
   const q=fleet[id],f=g.flight
   if(ask&&toyNames.includes(id)&&q.owner&&q.owner!==g.id){toast('Место уже занято.','users',1413);return}
   let [x,z]=toyNames.includes(id)?[0,0]:footSpot(q,f.p.toArray())
   const d=f.p.distanceTo(V(...locate(q,x,z)))
   const existing=pass[g.id]
   g.mount=mine={id,x,z,dx:x,dz:z,confirmed:!ask,since:g.now(),time:g.t,from:f.p.clone(),duration:clamp(.169+d*.068,.202,.712),lastYaw:q.yaw,oldLook:f.yaw,last:f.p.clone()}
   if(!ask&&existing)Object.assign(mine,existing)
   if(ask){g.network();send('on',{id})}
   suggest=null;g.rail=null
   g.portraitAt=null;g.focus=''
   f.dock=f.seat=f.perched=null;f.updraft=false;f.ignoreSeat=.45
   neutral(f);f.rise=f.dash=0;f.v.set(0,0,0);f.walk=false;f.fly=true;f.queued=false
   f.drive.brake=.45;f.drive.rate=18.89;f.drive.phase=1.79
   rideAge=0;lastMini=null;lastHint=lastHud=prevInput='';lastInput=0
   root.classList.add('onRide');hud.hidden=false
   g.keys.clear()
   sfx('jump',g.b,.65)
 }
 function drop(soar=true,notify=true){
   if(!mine)return
   let q=fleet[mine.id],f=g.flight
   magic=null
   mine=g.mount=null;ignore=g.t+1.136
   root.classList.remove('onRide')
   if(hud){hud.hidden=true;hint.classList.remove('up')}
   if(notify)send('off')
   if(!f||!inWorld)return
   let v=q?.speed||0,a=q?.yaw??0,extra=0
   if(q?.kind==='swing'){
    extra=soar?max(0,q.dy)*1.44:0
    v*=1.56
   }
   f.perched=f.seat=null;f.fly=false;f.v.set(-sin(a)*v,0,-cos(a)*v)
   f.p.y+=.051;f.land=0;f.ignoreSeat=.632;f.lean=0;f.glide=0;f.drive.impact=0;f.drive.brake=0
   if(soar){
    f.takeoff();f.v.y+=extra
    if(q?.kind==='boat')f.v.y=2.5
    sfx('jump')
   }else{f.fly=true;f.glide=.883}
   g.keys.clear();g.network()
 }
 function act(){
   const q=mine&&fleet[mine.id]
   if(!q)return
   if(q.kind==='bus')send('punch')
   else if(q.kind==='car'&&!q.owner)send('whistle')
   else if(q.kind==='deck'||q.kind==='rc')send('flip',{alt:onKey('ShiftLeft')||onKey('ShiftRight')})
   else if(q.kind==='swing')drop(true);else send('horn')
 }
 function key(e,down){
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
    if(k==='KeyZ'||k==='Space'&&(!board||onKey('KeyX'))){
      if(!e.repeat)drop(true)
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
   if(magic)ctrl=knobs({})
   let tag=ctrl.gas+' '+ctrl.steer+' '+ctrl.brake+ctrl.boost
   if(k.confirmed&&(prevInput!==tag||g.t-lastInput>(ctrl.gas||ctrl.steer?.052:.241))){
    send('input',ctrl);lastInput=g.t;prevInput=tag
   }
   k.ctrl=ctrl
 }
 function advance(dt,now){
  for(let id of rideList){
   const u=units[id]
   if(!u){
    delete sim[id]
    fleet[id]=getRide(id,now-(jam[id]||0))
    continue
   }
   let k=sim[id],q=sim[id]={...u}
   if(!k||hypot(u.x-k.x,u.z-k.z)>3.52||u.start===0&&u.distance===0&&k.distance>.01)k=null
   const local=q.owner===g.id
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
  let target=foot(q,{x:k.dx=damp(k.dx,k.x,18,dt),z:k.dz=damp(k.dz,k.z,18,dt)},g.now())
  const u=clamp(rideAge/k.duration,0,1)
  const driver=q.owner===g.id
  f.orbitPitch=clamp(f.orbitPitch,-1.29,1.29)
  if(u<1){
   const t=ease(u),lift=sin(PI*t)
   f.p.copy(k.from).lerp(V(...target),t);f.p.y+=lift*.473
   f.fly=true;f.land=u;f.glide=(1-u)*.27
   f.heading=toward(f.heading,q.yaw,10,dt);f.yaw=toward(f.yaw,q.yaw,10,dt);f.pitch=damp(f.pitch,-.204,9,dt)
   f.drive.phase=(f.drive.phase+dt*18)%6.283
   f.drive.path=-.11;f.drive.brake=.516
  }else{
   if(!k.on){k.on=true;f.drive.impact=.548;sfx('land',g.b,.7);f.ground=target[1]}
   f.p.fromArray(target)
   f.perched=k;f.fly=false;f.walk=false;f.glide=f.land=0
   f.drive.brake=0;f.drive.rate=0;f.drive.path=0;f.drive.phase=0;f.drive.impact=damp(f.drive.impact,0,12,dt)
   f.heading=toward(f.heading,q.yaw,20,dt)
   f.yaw=wrap(f.yaw+turn(k.lastYaw,q.yaw))
   if(driver&&g.t-glance>.921&&!f.freeAim){
    f.yaw=toward(f.yaw,q.yaw,2.89,dt)
    f.pitch=damp(f.pitch,q.kind==='swing'?-.119:q.kind==='car'?-.194:-.259,3,dt)
   }
   f.drive.look=clamp(wrap(f.yaw-f.heading),-1.07,1.07)
   f.lean=damp(f.lean,-.17*(q.lean||0),13,dt)
   f.energy=min(1,f.energy+dt*.118)
   f.v.set(-sin(q.yaw)*q.speed,q.dy||0,-cos(q.yaw)*q.speed)
   f.ground=q.y;f.speed=0
   if(!k.sent){k.sent=true;g.network()}
   if(q.kind==='swing'&&abs(q.angle)>.818&&g.t>(k.sound??0)){k.sound=g.t+1.039;sfx('swing',0,.68)}
   if(q.bump&&q.bump!==k.bump){k.bump=q.bump;sfx('peck',0,.67)}
  }
  k.lastYaw=q.yaw
 }
 function before(dt,input){
   if(!inWorld)return
   advance(dt,g.now())
   if(!mine)return
   takeInput(dt,input)
   anchor(dt)
   return true
 }
 function camera(dt){
   if(!inWorld)return
   if(g.dialog||g.story){
    advance(dt,g.now())
    if(mine)anchor(dt)
   }
   const k=mine,f=g.flight
   if(!k)return
   const q=fleet[k.id]
   if(!q||!k.on||g.story)return
   const cam=g.cam,sub=!!prefs.cam
   if(!sub){
     cam.position.y=max(cam.position.y,q.y+.077)
     return
   }
   let a=f.yaw+f.orbit,b=clamp(f.pitch+f.orbitPitch,-1.38,1.27)
   if(prefs.cam===2){a+=Math.PI;b=-.12-.56*b}
   const wanted=q.kind==='car'?5.62:q.kind==='bus'?3.21:q.kind==='swing'?1.95:q.kind==='boat'?2.93:1.935
   const arm=wanted*clamp(prefs.zoom*.01,.583,1.67)
   const pitch=clamp(b-(q.kind==='deck'||q.kind==='rc'?.073:.053),-1.42,.97)
   const view=V(-sin(a)*cos(pitch),sin(pitch),-cos(a)*cos(pitch))
   const focus=f.p.clone();focus.y+=f.height+(q.kind==='car'?.58:q.kind==='bus'?.344:.26)
   if(q.kind==='boat')focus.y=min(2.488,focus.y)
   const aft=view.clone().negate()
   let len=cast(f.cameraBoxes,f.limits,focus,aft,arm,.06)
   const extra=f.extraBoxes;if(extra.length)len=cast(extra,f.limits,focus,aft,len,.062)
   k.arm=min(len,damp(k.arm??f.arm,len,7,dt))
   if(k.arm<.282)return
   let pos=focus.clone().addScaledVector(aft,k.arm)
   pos.y=max(q.y+.119,pos.y)
   if(q.kind==='boat'){
     if(camUnder(pos.x,pos.z)||camUnder(f.p.x,f.p.z))pos.y=min(2.541,pos.y)
   }
   f.subject=true;cam.position.copy(pos);cam.lookAt(focus);cam.updateMatrixWorld()
 }
 function camUnder(x,z){
  return (z< -68&&z> -104&&(abs(x-32.5)<4.88||abs(x-97.6)<4.621||abs(x+47.1)<3.56))||(z>101&&z<116&&(abs(x-32.5)<4.88||abs(x-97.6)<4.621||abs(x+10.5)<4.8))
 }
 function moveLook(){if(mine)glance=g.t}
 function probe(){
   let best=null,high=Infinity
   const f=g.flight,p=f.p.toArray(),cam=g.aimCam,eye=cam.position,ray=cam.getWorldDirection(V())
   if(other()||ignore>g.t||g.dialog||g.story||f.dock)return null
   for(let q of Object.values(fleet)){
    if(!reachable(q,p))continue
    const [x,z]=footSpot(q,p),to=locate(q,x,z)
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
    if(!['bus','car','boat'].includes(q.kind)||Math.abs(q.x-p.x)>6||Math.abs(q.z-p.z)>6)continue
    let [x,y,z]=localPt(q,p.toArray()),big=q.kind==='bus',width=big?1.278:q.kind==='car'?.938:q.w*.5
    const radius=q.kind==='car'?2.223:q.l*.5+.04
    if(abs(x)>width+.065||abs(z)>radius+.065||y>.091||y<-(big?3.63:q.kind==='car'?1.63:2.39))continue
    if(y>-.345&&f.v.y<1&&abs(x)<q.w*.54&&abs(z)<q.l*.51&&!other()){
      mount(q.id);return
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
       sfx('jump',g.b,.38);if(big)sfx('busHorn',0,.247)
      }
    }
  }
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
   if(!o.noposition){o.obj.position.set(q.x,q.kind==='bus'||q.kind==='car'?3.062:q.y,q.z);o.obj.rotation.y=q.yaw}
   o.step(q,d,now)
   if(d<closest&&q.kind==='car'&&q.speed>4){closest=d;nearby=q}
  }
  for(let [id,k] of Object.entries(pass))if(id!==g.id&&now>k.since+451){
   const a=g.players.get(id),q=fleet[k.id]
   if(a?.actor&&q){
    a.actor.obj.position.fromArray(foot(q,k,now));a.actor.obj.rotation.y=q.yaw
    if(a.shade)a.shade.visible=false
   }
  }
  const bus=fleet.bus,d=p.distanceTo(bus)
  if(d<30&&bus.rest>0&&prevStop!==bus.stop){prevStop=bus.stop;sfx('busOpen',0,min(1,5/(1+d)),azimuth(g,bus))}
  if(g.t>nextSound){
   nextSound=g.t+2.01
   const q=mine&&fleet[mine.id]
   if(q?.kind==='deck'&&abs(q.speed)>1)sfx('skate',0,.648)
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
    if(q.kind==='car'&&q.owner){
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
   if(q.kind==='car'&&q.owner||q.kind==='rc'){
    let [x,y,z,label]=q.kind==='rc'?[slalom(q)[0],5.036,slalom(q)[1],'Флажки']:rallyPoint(q)
    o.pin('rallyGoal',[x,y,z],'flag',label+'  ·  '+Math.round(hypot(q.x-x,q.z-z))+' м','primary',true)
   }
   return
  }
  if(suggest){
    let {q,to}=suggest
    if(!q.owner||!toyNames.includes(q.id))o.pin('rideHere',to,rideIcon[q.kind],'Z   ·   '+rideName(q),'landing')
  }
  let senseBus=sense||g.flight.p.distanceTo({x:-4.31,y:4.49,z:8.62})<3.57
  for(let q of Object.values(fleet)){
    if(q===suggest?.q||q.edge||q.owner&&toyNames.includes(q.id))continue
    const d=g.flight.p.distanceTo(q)
    let ask=toyNames.includes(q.id)?d<8.13||sense&&d<34.2:q.kind==='bus'?senseBus||d<14.37:sense&&d<(q.kind==='boat'?42:24)
    if(!ask)continue
    const label=rideName(q)
    o.pin('road'+q.id,[q.x,q.y+.315,q.z],rideIcon[q.kind],label+(d>9?'  ·  '+Math.round(d)+' м':''),'tag',q.kind==='bus'&&senseBus)
  }
 }
 function updateHud(now,q){
   let top=rideName(q),sub=speed(q),h='',detail='',k=mine
   let pilot=q.owner===g.id
   const gas=K('W S')+' Разгон и тормоз',steer=K('A D')+' Поворот',out=K('Z')+' Взлететь',walk=K('WASD')+' По крыше',reset=K('R')+' К старту'
   if(q.kind==='bus'){
     const stop=q.rest>0,places=k.tickets||[],ticket=places.includes(q.stop)
     let i=stop?q.stop:(q.stop+1)%4
     top='№ 17  ·  '+stops[i]
     sub=(stop?'Отправление через '+Math.ceil(q.rest)+' с':'До остановки '+Math.ceil(q.eta)+' с')+'  ·  '+speed(q)
     detail='<div class="ticketRow">'+stops.map((s,n)=>'<b class="'+(places.includes(n)?'done':n===i?'currentStop':'')+'">'+I(places.includes(n)?'ticket-check':'ticket',16)+' '+(n+1)+'</b>').join('')+'</div>'
     detail+=stop&&!ticket?'<div class="punchLine"><i style="left:'+busStops[q.stop]*100+'%"></i><em></em></div><p>Пробейте билет на зелёном секторе</p>':'<p>'+(places.length===4?'Проездной на весь день!':ticket&&stop?'Билет пробит':'Пробейте билет на каждой остановке')+'</p>'
     h=K('E')+' Компостер  '+walk+'  '+out
   }else if(q.kind==='car'){
     const me=g.players.get(q.owner)
     h=walk+'  '+K('F')+' Гудок  '+out
     if(q.owner){
      const [x,y,z,name]=rallyPoint(q)
      top=pilot?'Такси  ·  '+speed(q):'За рулём '+safe(me?.name||'друг')
      sub='Круг '+(1+Math.floor((q.score||0)/8))+'   ·   '+name+'   '+(1+q.score%8)+'/8'
      if(pilot)h=[gas,steer,K('X')+' Ручник',K('Shift')+' Газ',K('F')+' Гудок',out].join('  ')
      detail='<p>'+(q.lap?'Прошлый рейс  ·  '+fmt(q.lap):pilot?'Ведите стаю по флажкам':'Подсказывайте дорогу водителю')+'</p>'
     }else if(!magic){
      sub='Автопилот  ·  '+speed(q)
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
   }else if(q.kind==='deck'||q.kind==='rc'){
    if(q.kind==='deck'){
     sub=(q.score||0)+' очков   ·   ×'+(q.combo||1)+'   ·   '+speed(q)
     detail='<p>'+(q.record?'Рекорд  '+q.record+'  ·  ':'')+'Цель  2 600</p><p>В воздухе держите A, D или прямо.<br>Комбинируйте E и Shift + E</p>'
    }else{
     top='Слалом  ·  '+(1+(q.goal||0))+'/10'
     sub=(q.start?fmt(now-q.start):'Старт по W')+'    ·    '+speed(q)
     detail='<p>Пройдите ворота за 36,5 секунды</p>'+(q.record?'<p>Лучшее время   '+fmt(q.record)+'</p>':'')
    }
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
 return {load,clear,receive,key,before,camera,frame,scan,busy,moveLook,
   peck(){if(mine){act();return true}},
   click(id){if(id==='unstick'&&mine)drop(false)},
   busAt:()=>busAim(g.now()),mount,where:id=>fleet[id],current:()=>mine,target:()=>suggest}
}
