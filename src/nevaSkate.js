import * as T from 'three'
import {K} from './ui'
import {sfx,azimuth,deckSound} from './sound'
import {trickNames,turn} from './routeMath'
import {skate} from './nevaPlan'
import {acts,beat,stunt,station,gate,entryDistance,boardIds,deckTop,skateShow,pumpCenter,trickCenter,pumpRange,trickRange,spanAt,flipLift,wheelRise,finishRun} from './nevaSkateRules'
const {abs,min,max,sin,cos,hypot,PI}=Math
const clip=(v,l=0,h=1)=>max(l,min(h,v))
const ease=t=>t*t*(3-2*t)
const fit=T.MathUtils.damp
const lanePaint=['#ffc062','#62e1e2']
const good='#7bf4bd'
const signText=['A + E','D + E','E','Shift + A + E','Shift + D + E','Shift + E']
const stance=(q,now)=>clip(.062+min(.217,abs(q.speed)*.022)+spanAt(q,now)*.906)
const detached=(q,now)=>q.trickAt?sin(PI*clip((now-q.trickAt)/335)):0
const momentum=(q,k,n,d)=>fit(k[n]||0,q[n]||0,17.42,d)
export function deckStep(u,k,dt,now,stamp){
 const q={...u}
 if(q.sk){
  skateShow(q,now)
  return q
 }
 if(!k||k.sk&&k.sk.start+31000>now)return q
 const d=min(.068,dt),ahead=clip((now-stamp)*.001+.01,0,.087)
 const targetX=q.x+(q.vx||0)*ahead
 const targetZ=q.z+(q.vz||0)*ahead
 const xd=k.x+(k.vx||0)*d,zd=k.z+(k.vz||0)*d
 const lim=q.edgeHop?14.187:14.19
 q.x=clip(fit(xd,targetX,23.24,d),-31-lim,-31+lim)
 q.z=clip(fit(zd,targetZ,23.24,d),17.28,41.72)
 const floorY=skate(q.x,q.z)+deckTop
 const fly=(q.edgeHop||q.height>.001)&&!q.rail
 if(fly){
  const next=fit(k.y+(k.dy||0)*d,q.y+q.dy*ahead,27.81,d)
  q.y=max(floorY,next)
  q.height=q.y-floorY
 }else if(!q.rail)q.y=floorY
 q.yaw=k.yaw+turn(k.yaw,q.yaw)*(1-Math.exp(-27*d))
 for(const m of ['lean','angle','bankAngle','slide','vx','vz','dy','edgeRoll','speed'])q[m]=momentum(q,k,m,d)
 return q
}
export function deckFoot(q,t){return q.y+wheelRise(q)+flipLift(q,t)}
function scoreStrip(sk){
 return '<div style="display:flex;gap:4px;margin:9px 0 3px">'+Array.from({length:acts},(_,i)=>{
  const mark=sk.marks[i],color=mark===3?good:mark===2?'#ffc062':mark===1?'#98c4cd':mark===0?'#e68469':'#2f5455'
  return '<i style="height:5px;border-radius:4px;background:'+color+';flex:1"></i>'
 }).join('')+'</div>'
}
export function skateRide(g,popup){
 let cue=null,slider,track,label,up,last='',signals=[{},{}],marker=0,scene
 const lifted=[],remote=[]
 function begin(w,hud){
  scene=w
  cue=document.createElement('div')
  cue.hidden=true
  cue.style.cssText='position:absolute;left:50%;bottom:clamp(74px,13.4vh,126px);width:min(360px,59vw);padding:11px 20px 14px;transform:translateX(-50%);background:linear-gradient(112deg,#061e1ef1,#082929dc);border:1px solid #d6ffe237;box-shadow:0 6px 24px #060f152f;border-radius:15px;pointer-events:none;color:#fff4d9'
  cue.innerHTML='<div style="display:flex;align-items:center;justify-content:space-between;font:750 14px Manrope;letter-spacing:.1px"><span></span><b style="font:650 13px Unbounded"></b></div><div style="position:relative;background:#afddd42f;margin-top:12px;height:7px;border-radius:5px"><i style="position:absolute;inset:0 25%;border-radius:8px"></i><em style="position:absolute;display:block;width:4px;height:17px;border-radius:5px;background:white;top:-5px;transform:translateX(-50%);box-shadow:0 0 6px #000b"></em></div>'
  hud.append(cue)
  slider=cue.querySelector('em');track=cue.querySelector('i');label=cue.querySelector('span');up=cue.querySelector('b')
 }
 function clear(){
  after()
  cue?.remove()
  cue=slider=track=label=up=scene=null
  last='';marker=0;signals=[{},{}]
  if(g.flight)g.flight.drive.skate=g.flight.drive.skateAir=0
 }
 function receive(m){
  if(m.event==='ready'){sfx('bell',1,.415);popup('Вторая дорожка свободна. Позовите друга!')}
  if(m.event==='come')popup('К вам на рампу  ·  F на второй доске')
  if(m.event==='stage')popup('Осталось до конца проката  ·  '+m.wait+' с')
  if(m.event==='here'){
   marker=g.t+17
   popup('К началу дорожки. Притормозите на X.')
  }
  if(m.event==='go'){marker=0;sfx('bell',0,.583);popup(m.n===2?'Ласточка и тень  ·  Парный прокат':'Одиночная тренировка')}
  if(m.event==='rail'){sfx('catch',0,.53);popup('Грайнд  ·  '+(m.cm/100).toFixed(2).replace('.',',')+' м   +'+m.points)}
  if(m.event==='pumpOk'){sfx('trick',0,.261)}
  if(m.event==='timing'&&m.late)popup('Чуть раньше! Трюк в верхней точке')
  if(m.event==='pump'&&m.late)popup('Оттолкнитесь до вылета')
  if(m.event==='mark'){
   if(m.paired||m.perfect){
    const words=m.paired?'Синхронно  ·  '+(m.gap*.001).toFixed(2).replace('.',',')+' с':m.duo?'Свой трюк засчитан':'Чистая посадка'
    popup(words+'   +'+m.pts)
    sfx('catch',0,.63)
   }else{
    popup(m.miss===1?'Разгон на пробел до вылета':m.miss===2?'Трюк на E в верхней точке':'Нужен '+trickNames[m.goal].toLowerCase()+'  ·  '+signText[m.goal])
   }
  }
  if(m.event==='final'){
   if(m.win){popup('Ласточка и тень  ·  '+m.pairs+' синхронных трюков');sfx('power',1,.65)}
   else popup('Прокат  ·  '+m.score+' очков')
  }
 }
 function updateMeter(q,now){
  if(!cue)return
  const sk=q?.sk,b=sk&&beat(sk,now)
  cue.hidden=!b||b.prelude||b.final
  if(cue.hidden)return
  const pumped=q.pumped===b.i,flipped=q.flipped===b.i,goal=stunt(sk.seed,b.i,sk.lane)
  const trick=b.inAir||pumped
  const center=trick?-trickCenter:pumpCenter
  const span=trick?trickRange:pumpRange
  const shift=clip(.5+(center-b.until)/(span*4))
  const ok=flipped&&goal===q.trick&&pumped,window=shift>=.25&&shift<=.75
  const text=flipped?ok?'Чисто!':pumped?'Сверьте трюк':'Без толчка':trick?trickNames[goal]:b.until<1000?'Отталкивайтесь':'Полоса разгона'
  const response=flipped?trickNames[q.trick]:trick?signText[goal]:'Пробел'
  const paint=flipped?ok?good:'#ffb887':window?good:lanePaint[sk.lane]
  const key=text+response+paint
  if(last!==key){
   label.textContent=text;up.textContent=response;up.style.color=paint
   track.style.background=window?good:paint+'ad'
   last=key
  }
  slider.style.left=(shift*100)+'%'
 }
 function boardFx(q,now){
  const s=signals[station(q)],d=g.flight.p.distanceTo(q)
  if(d>22)return
  const v=clip(abs(q.speed)*.114)
  const w=clip(1.532/(1.59+d)),pan=azimuth(g,q)
  if((q.rail||q.height<.039||!q.height)&&v>.07&&now>(s.roll||0)){
   s.roll=now+clip(184-40*v,127,219)
   deckSound(q.rail?'rail':'roll',abs(q.speed),v*w*(q.rail?.316:.347),pan)
  }
  if(s.take!==q.take||s.land!==q.land){
   if(q.take&&abs(q.take-now)<261||q.land&&abs(q.land-now)<261){
    const hit=q.land>=q.take
    deckSound('pop',abs(q.speed),w*(hit?.531:.36),pan)
    if(hit&&d<13&&q.sk?.marks?.at(-1)===3&&scene?.skateStage){
     scene.skateStage.salute?.(now)
    }
   }
   s.take=q.take;s.land=q.land
  }
  if(s.trick!==q.trickAt){
   if(abs(q.trickAt-now)<226)sfx('trick',1,.32*w,pan)
   s.trick=q.trickAt
  }
 }
 function frame(fleet,mine,now,dt){
  const ride=mine&&fleet[mine.id]
  if(ride?.kind!=='deck'&&g.flight?.drive)g.flight.drive.skate=g.flight.drive.skateAir=0
  updateMeter(ride,now)
  for(const id of boardIds){
   const q=fleet[id]
   if(q?.owner)boardFx(q,now)
  }
  scene?.skateStage?.frame(fleet,ride,now,dt,g)
 }
 function motion(q,f,k,now,dt){
  f.drive.skate=fit(f.drive.skate||.062,stance(q,now),17.76,dt)
  f.drive.skateAir=detached(q,now)
  if(k.landAt!==q.land&&q.land&&now-q.land<181)f.drive.impact=.81
  k.landAt=q.land
  const anticipating=q.sk?beat(q.sk,now).until:Infinity
  if(anticipating<405&&anticipating>0)f.drive.impact=max(f.drive.impact,.47*sin(anticipating*PI/405))
  f.lean=fit(f.lean,q.bankAngle||-.148*q.lean,9.3,dt)
 }
 function prepare(fleet,now){
  for(const id of boardIds){
   const q=fleet[id]
   if(!q?.owner||q.owner===g.id)continue
   const p=g.players.get(q.owner)
   if(!p)continue
   for(const pose of [p.motion,p.onScreen])if(pose){
    pose.skate=stance(q,now)
    pose.skateAir=detached(q,now)
    remote.push(pose)
   }
  }
 }
 function balance(a,q,t,surface){
  if(!a?.actor||!q)return
  const obj=a.actor.obj
  const lift=clip(surface.gap/.112)
  const swing=surface.bodyPitch*(1-.38*lift)
  const lean=surface.bodyRoll*(1-.329*lift)
  lifted.push([obj,obj.rotation.order,obj.rotation.x,obj.rotation.z])
  obj.rotation.order='YXZ'
  // Whole-body lean belongs to the rig. The root alone follows the exact
  // tangent under both feet until a kick-flip actually separates them.
  obj.rotation.x=swing+.031*lift*sin((q.edgeRoll||0)*PI)
  obj.rotation.z=lean
 }
 function after(){
  for(const pose of remote)pose.skate=pose.skateAir=0
  remote.length=0
  for(const [obj,order,x,z] of lifted){
   obj.rotation.order=order
   obj.rotation.x=x;obj.rotation.z=z
  }
  lifted.length=0
 }
 function camera(k,q,f,cam,dt,now){
  const sk=q.sk
  if(!sk||!sk.start||now<sk.start-980||!sk.duet)return false
  const b=beat(sk,now)
  if(b.complete)return false
  const air=q.edgeRoll||0
  const x=q.x
  const crop=max(0,(abs(x+31)-8)/6)
  const across=.262+(sk.lane===0?.108:-.108)
  const dz=1.816+crop*.188-air*.472
  const focusX=x+(q.vx||0)*.009
  const focusY=q.y+f.height*.674+.093
  const camX=x-2.116-.147*air
  // The spectator camera looks along both lanes, with a constant screen
  // direction even as the leading bird rotates through a half turn.
  const blend=ease(clip(min(now-sk.start+980,finishRun-b.t)/776))
  const target=new T.Vector3(focusX,focusY,19.5+across)
  const pos=new T.Vector3(camX,focusY+1.062+.421*crop-air*1.013,19.5+dz)
  pos.y=max(pos.y,skate(camX,pos.z)+.611)
  if(!k.sideCamera)k.sideCamera=cam.position.clone()
  k.sideCamera.lerp(pos,1-Math.exp(-dt*32.87))
  const prior=cam.quaternion.clone()
  cam.position.lerp(k.sideCamera,blend);cam.lookAt(target)
  cam.quaternion.slerp(prior,1-blend);cam.updateMatrixWorld()
  f.subject=true;return true
 }
 function scan(o,q){
  if(q.sk)return
  if(marker>g.t||entryDistance(q)<8.26&&abs(q.speed)<.74)
   o.pin('programGate',gate(q),'flag',entryDistance(q)>7.68?'К началу дорожки':'F   ·   Ласточка и тень','tag')
 }
 function ui(q,now,speed){
  const sk=q.sk
  const out=K('Z')+' Взлететь',reset=K('R')+' К старту'
  if(!sk){
   const grind=q.rail?'Баланс на A и D  ·  '+abs(q.z-q.railStart||0).toFixed(1).replace('.',',')+' м':'В прыжке E или Shift + E. Меняйте наклон на A и D.'
   return {top:q.name,sub:(q.score||0)+' очков   ·   ×'+(q.combo||1)+'  ·  '+speed,
    detail:'<p>'+(q.record?'Рекорд  '+q.record+'  ·  ':'')+'Цель  2 600</p><p>'+grind+'</p><p style="color:#ffdc91">'+K('F')+' Ласточка и тень  ·  1–2</p>',
    h:[K('WASD')+' Разгон и поворот',K('X')+' Тормоз',K('Пробел')+' Прыжок',K('E')+' Трюк',reset,out].join('  ')}
  }
  let top=sk.duet?'Ласточка и тень  ·  Дуэт':'Ласточка и тень',sub,detail,h
  if(!sk.start){
   sub='Зовём второго'
   detail='<p>Друг садится на вторую доску и нажимает F. Можно разогреться одному.</p><p>До тренировки  ·  '+Math.ceil((sk.from[0]+15100-now)*.001)+' с</p>'
   h=K('F')+' Начать одному  '+reset+'  '+out
  }else{
   const b=beat(sk,now)
   const target=stunt(sk.seed,b.i,sk.lane)
   const next=trickNames[target]
   const value=sk.duet?'Вместе  '+sk.pairs+'/4':'Чисто  '+sk.count+'/4'
   sub=b.prelude?'Старт через '+Math.ceil(-b.t*.001):b.final?'Итог  ·  '+sk.score+' очков':(b.i+1)+'/6   ·   '+next
   const goal=b.final?(sk.duet?'Одновременно   '+sk.pairs:'Удачные трюки   '+sk.count)+' из 6':'Сначала '+K('Пробел')+', затем '+K(signText[target])
   const detail2=b.final?'Нажмите F после остановки, чтобы выйти.':b.prelude?'Доска идёт сама. Ловите белую черту в центре шкалы.':value+'  ·  '+sk.score+' очков'
   detail=scoreStrip(sk)+'<p>'+goal+'</p><p>'+detail2+'</p>'
   h=[K('Пробел')+' Оттолкнуться',K(signText[target])+' Трюк',reset,out].join('  ')
  }
  return {top,sub,detail,h}
 }
 return {begin,receive,clear,frame,after,balance,motion,camera,ui,scan,prepare}
}
