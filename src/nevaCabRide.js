import * as T from 'three'
import {K,I,safe} from './ui'
import {sfx} from './sound'
import {turn,cabCircuits,getRide,rallyPoint} from './routeMath'
import {cleanDrift,driveCab} from './nevaCabRules'
import {navigate} from './nevaCabNavigation'
import {schoolPath} from './nevaCabSchool'
import {cabFx} from './nevaCabFx'

const {min,max,sin,cos,hypot,abs,round,exp,PI,sign}=Math
const clip=(x,l=0,h=1)=>max(l,min(h,x))
const damp=T.MathUtils.damp
const kmh=q=>round(3.6*hypot(q.speed,q.slide||0))
const chrono=ms=>Math.floor(ms/60000)+'∶'+String(Math.floor(ms*.001)%60).padStart(2,'0')+','+String(Math.floor(ms*.01)%100).padStart(2,'0')
const glyph=turn=>turn===2?'↶':turn===1?'↱':turn===-1?'↰':'↑'
function steering(q,nav,now){
 if(q.school){
  const [stage,i,dir,pct]=q.school
  const action=!stage?'На стартовую клетку':(dir===1?'По часовой стрелке':'Против часовой стрелки')
  const detail=!stage?'Два круга восьмёркой  ·  +360':(i===0?'Синий столб':'Красный столб')+'  ·  '+pct+'%'
  return '<div style="font:720 13px/1.53 Manrope;margin:11px 0;color:'+(i===0?'#84dafa':'#ffb295')+'">'+
    (stage?(dir===1?'↻ ':'↺ '):'')+action+'<br><span style="color:#fff">'+detail+'</span></div>'
 }
 const [x,y,z,name]=rallyPoint(q)
 const distance=round(nav?.distance??hypot(x-q.x,z-q.z))
 const turn=nav?.turn??0,lead=round(nav?.lead??distance)
 const warning=q.signalStop
 let note=turn===2?'Развернитесь':turn?(lead>2?(lead+' м  ·  '):'')+(turn>0?'Направо':'Налево'):'Прямо'
 if(warning)note='Разводка моста'
 const color=warning?'#ff8b79':turn&&lead<18?'#ffcf6a':'#83f0d7'
 return '<div style="display:flex;align-items:center;gap:11px;margin:9px 0 7px"><span style="display:grid;place-items:center;min-width:37px;aspect-ratio:1;border:1px solid '+color+';border-radius:11px;font:700 29px/1 Arial;color:'+color+'">'+(warning?'!':glyph(turn))+'</span><div style="font:650 13px/1.44 Manrope;color:#fafff7"><b style="color:'+color+'">'+note+'</b><br>'+name+'  ·  '+distance+' м</div></div>'
}
function gauge(q,k,pilot){
 const chain=max(1,q.driftChain||0),sum=q.drift||0
 const angle=Math.round(abs(q.angle||0)*180/PI)
 const side=sign(q.angle||0)
 const assist=!!q.pair
 const lit=assist?'#7ce4bc':q.pending?'#ffcf6a':'#9bc7ba'
 const status=q.pending?'+'+q.pending+'  ·  '+angle+'°'+(assist?'  +67%':''):sum.toLocaleString('ru')+(sum<cleanDrift?' / 1 200':'')
 const target=clip((q.angle||0)*.62+.5,.013,.987)
 let hint
 if(q.pending){
  if(assist)hint='Стая держит поворот!'
  else if(pilot)hint='Отпустите ручник и выровняйте руль'
  else hint=K(side>0?'D':'A')+(side>0?' Смещайтесь вправо':' Смещайтесь влево')
 }else if(!pilot)hint='В повороте переходите на внутренний край крыши'
 else if(kmh(q)<4)hint='На стоянке E меняет маршрут и сбрасывает круг'
 else if(sum>=cleanDrift&&q.bestDrift)hint='Рекорд за рулём  ·  '+q.bestDrift
 else hint='В повороте прижмите X и удерживайте газ'
 const bar='<div style="height:5px;border-radius:4px;background:#d7efe840;position:relative;margin:8px 0 9px"><i style="position:absolute;background:#fff2;inset:0 40%"></i><i style="position:absolute;left:'+(target*100).toFixed(1)+'%;top:50%;width:9px;aspect-ratio:1;background:'+lit+';transform:translate(-50%,-50%);border-radius:50%"></i></div>'
 return '<div style="display:flex;align-items:center;justify-content:space-between;font:780 12px Manrope;color:'+lit+'"><b>ЗАНОС'+(chain>1?'   ·   СЕРИЯ '+chain:'')+'</b><span>'+status+'</span></div>'+bar+
   '<p style="font-size:12px;max-width:244px">'+hint+'</p>'
}
function panel(g,q,now,k,nav){
 const pilot=q.owner===g.id,driver=g.players.get(q.owner)
 const speed=kmh(q),gear=q.speed<-.26?'R':speed<1?'P':speed<25?'1':speed<49?'2':speed<72?'3':'4'
 const top=q.school?'Восьмёрка  ·  '+q.school[0]+'/2':pilot?cabCircuits[q.route||0]+'  ·  '+(1+(q.score||0)%8)+'/8':'За рулём '+safe(driver?.name||'друг')
 const sub='<span style="display:inline-grid;place-items:center;vertical-align:1px;border-radius:5px;padding:1px 5px;color:#0a2524;font:800 12px Manrope;background:'+(q.hand?'#ffac72':'#f6d47f')+'">'+gear+'</span> '+speed+' км/ч'
 const timer='<span style="font:700 13px Manrope;color:#d9ebe5;float:right;line-height:2;margin-left:12px;font-variant-numeric:tabular-nums">'+chrono(max(0,now-(q.start||now)))+'</span>'
 let h=K('A D')+' Баланс '+K('W S')+' По крыше '
 if(pilot){
  h=K('W S')+' Газ и тормоз  '+K('A D')+' Руль  '+K('X')+' Ручник  '+K('Shift')+' Разгон '
  if(speed<4)h+=K('E')+' Маршрут '
 }
 h+=K('F')+' Гудок  '+K('Z')+' Взлететь'
 const detail=steering(q,nav,now)+gauge(q,k,pilot)+(q.school&&q.schoolTime?'<p>Восьмёрка   '+chrono(q.schoolTime)+'</p>':q.lap?'<p>Прошлый круг   '+chrono(q.lap)+'</p>':'')
 return {top,sub:sub+timer,detail,h}
}
function predict(u,k,dt,now,stamp,local,mine){
 const q={...u}
 const d=clip(dt,0,.071)
 if(!k||!u.owner&&!k.owner&&abs(u.speed)<.032)return q
 const age=clip((now-stamp)*.001,0,.162)
 const ctrl=local?mine?.ctrl:null
 if(ctrl&&age<.128){
  const n=Math.ceil(age/.012)
  for(let i=0;i<n;i++)driveCab(q,age/n,ctrl,now)
 }else{
  q.x+=age*(-sin(q.yaw)*q.speed+cos(q.yaw)*(q.slide||0))
  q.z+=age*(-cos(q.yaw)*q.speed-sin(q.yaw)*(q.slide||0))
  q.yaw+=age*(q.spin||0)
 }
 const rate=local?21.75:18.23
 const cs=cos(k.yaw),sn=sin(k.yaw)
 const vx=-sn*k.speed+cs*(k.slide||0),vz=-cs*k.speed-sn*(k.slide||0)
 const err=hypot(q.x-k.x,q.z-k.z)
 const step=min(d,err/max(.01,hypot(vx,vz)))
 q.x=damp(k.x+vx*step,q.x,rate,d)
 q.z=damp(k.z+vz*step,q.z,rate,d)
 q.y=damp(k.y,q.y,29,d)
 const drift=k.yaw+(k.spin||0)*step
 q.yaw=drift+turn(drift,q.yaw)*(1-exp(-20.1*d))
 for(const key of ['ax','tilt','bankAngle','bob','spin','bend','slide','skid','angle','lean'])q[key]=damp(k[key]||0,q[key]||0,23,d)
 return q
}
export function cabRide(g,popup){
 let effect,at=0,pace={},route,next=0
 function begin(w){
  effect=cabFx(w)
 }
 function clear(){
  effect=route=null;pace={};at=next=0
  if(g.world)g.world.carAudio=null
 }
 function traffic(msg){at=msg.at;pace=msg.pace||{}}
 function ai(id,now,jam){
  const motion=pace[id]
  const dt=motion?clip(now-at,0,320)*(1-motion[0]):0
  const q=getRide(id,now-(jam[id]||0)-dt)
  if(motion){
   q.speed*=motion[0];q.ax=motion[1]
   q.stoplight=Number(motion[0]<.071||q.ax<-.493)
   q.tilt=q.ax*.00318;q.bankAngle*=motion[0]*motion[0]
  }
  return q
 }
 function frame(fleet,mine,now){
  if(!effect)return
  const current=mine&&fleet[mine.id]
  const q=current?.kind==='car'&&current.owner?current:null
  if(!q){route=null;next=0}
  else if(q.school){route=schoolPath(q);next=0}
  else if(now>next||route?.gate!==q.score||route?.tour!==q.route){
   route=navigate(q,rallyPoint(q),now)
   route.gate=q.score;route.tour=q.route
   next=now+151
  }
  effect(fleet,g,now,q,route)
  let sound=q,dist=q?0:26
  if(!q)for(const car of Object.values(fleet)){
   if(car.kind!=='car'||!car.owner)continue
   const d=g.flight.p.distanceTo(car)
   if(d<dist){dist=d;sound=car}
  }
  g.world.carAudio=sound?{q:sound,d:dist}:null
 }
 function receive(m){
  if(m.a==='tour'){
   popup('Маршрут  ·  '+cabCircuits[m.n])
   sfx('bell',m.n,.426)
  }else if(m.a==='drift'){
   if(m.lost){popup('Срыв заноса  ·  −'+m.lost);return}
   popup((m.figure?'Восьмёрка за '+chrono(m.figure):m.pair?'Парный занос':'Занос')+'  +'+m.points+(m.mult>1?'  ·  Серия '+m.mult:''))
   sfx('catch',0,.597)
  }
 }
 function force(k,yaw,vel,dt,q){
  const drift=clip((q.angle||0)*.577,-.389,.389)
  const tilt=clip((q.spin||0)*.071,-.176,.176)
  const target=yaw+drift+tilt
  const a=k.lookYaw??target
  return a+turn(a,target)*(1-exp(-11.67*dt))
 }
 return {begin,clear,frame,receive,traffic,ai,force,
  step:(u,k,dt,now,local,mine)=>predict(u,k,dt,now,at,local,mine),
  ui:(q,now,k)=>panel(g,q,now,k,route)
 }
}
