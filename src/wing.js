import {cast} from './flight'
import {V} from './geo'
import {candidateScore,readLeader,aimWing} from './wingLine'
import {safe,toast,K} from './ui'

// Optional free-flight formation. Players may pilot or catch one wing.
// A per-room star topology avoids lock-on cycles. No position snapping.
export function wing(g){
 let lines=[],trail=null,hint='',pilot=null,stale=0,tipAt=0,pause=0,linked=0
 const unavailable=()=>!g.s.zone||g.tow?.busy()||g.party?.busy?.()||g.mount||g.story||g.dialog&&g.dialog!=='emote'||g.pitch?.busy?.()||g.town?.busy?.()
 function reset(){
  if(g.flight)g.flight.pairZoom=false
  pilot=null;trail=null;hint='';stale=0;linked=0
 }
 function stop(reason=''){
  const active=pilot||lines.some(x=>x[1]===g.id)
  reset();lines=[]
  if(active){g.send({t:'wing'});pause=g.t+1}
  if(reason)g.overlay.label(reason)
 }
 const lineOf=id=>lines.find(x=>x[0]===id)
 const front=id=>lines.some(x=>x[1]===id)
 const visible=(f,pt)=>{
  const direction=V(pt.x-f.p.x,pt.y-f.p.y,pt.z-f.p.z)
  const origin=V(f.p.x,f.p.y+.138,f.p.z)
  const d=direction.length()
  return d<.124||cast(f.boxes,f.limits,origin,direction.normalize(),d,.027)>d-.11
 }
 function choose(){
  const f=g.flight
  if(!f?.fly||g.players.size<2)return null
  let best=null,score=Infinity
  for(let p of g.players.values()){
   if(p.id===g.id||g.tow?.busy(p.id)||!p.actor||!(p.flags&1)||lineOf(p.id))continue
   let n=candidateScore(f,p)
   if(n<score&&visible(f,p.goal)){score=n;best=p}
  }
  return best
 }
 function request(){
  if(pilot||front(g.id)){stop('Свободный полёт');return}
  if(unavailable())return g.overlay.label('Лететь строем можно в городе и в лесу во время свободного полёта.')
  const f=g.flight,mate=choose()
  if(!mate||!f.fly)return g.overlay.label('Взлетите, посмотрите на летящего друга и нажмите K рядом с ним.')
  const side=(f.p.x-mate.goal.x)*Math.cos(mate.turn)-(f.p.z-mate.goal.z)*Math.sin(mate.turn)
  g.network()
  g.send({t:'wing',pilot:mate.id,side:side<0?-1:1})
 }
 function key(e,down){
  if(!down||e.repeat||g.dialog||g.story||e.altKey||e.metaKey)return
  if(e.code==='KeyK'){
   e.preventDefault();request();return true
  }
  if(!pilot)return
  if(['KeyS','KeyX','ControlLeft','ControlRight','KeyQ','KeyE','KeyZ','KeyL','KeyU'].includes(e.code)){stop();return}
  if(e.code==='KeyA'||e.code==='KeyD'){
   g.send({t:'wing',pilot,side:e.code==='KeyA'?-1:1});return true
  }
 }
 function receive(m){
  if(m.t==='wings'){
   lines=m.lines
   const line=lineOf(g.id)
   if(!line){
    if(pilot){reset();pause=g.t+1}
   }else if(pilot!==line[1]){
    reset();pilot=line[1];linked=g.t
    toast('Вы в строю. A и D меняют сторону, S возвращает ручное управление.','wind',3900)
   }
   return
  }
  if(m.t!=='frame'||!pilot||m.zone!==g.s.zone)return
  const data=m.people.find(row=>row[0]===pilot)
  if(!data)return
  const [,x,y,z,yaw,,,,stamp]=data
  const age=stamp?Math.min(.2,Math.max(0,(m.at-stamp)*.001)):0
  trail=readLeader(trail,x,y,z,yaw,stamp||m.at||Date.now(),g.t-age)
 }
 function before(dt,input){
  const f=g.flight
  f.pairZoom=false
  if(!pilot)return
  const mate=g.players.get(pilot),line=lineOf(g.id)
  if(!mate||!line||unavailable()||!f.fly||f.dock||input.down||input.forward<-.08||f.severelyTired)return stop()
  if(!trail){
   if(g.t-linked>.56)stop()
   return
  }
  if(trail.lost||g.t-trail.time>.53)return stop('Друг скрылся из виду. Свободный полёт.')
  if(!visible(f,mate.goal))stale+=dt
  else stale=0
  if(stale>.41)return stop('Впереди препятствие. Свободный полёт.')
  f.pairZoom=true
  aimWing(trail,f,line[2],g.t,dt,input,mate.bird,mate)
 }
 function frame(){
  if(!g.active)return
  if(!g.s.zone||unavailable()||!g.flight?.fly){
   if(pilot)stop()
   hint='';return
  }
  if(pilot){
   const mate=g.players.get(pilot),line=lineOf(g.id)
   if(!mate||!line){stop();return}
   const time=line[4]?'В строю':line[3]+' / 12 с'
   hint=time+' · '+safe(mate.name)+'　'+K('A')+K('D')+' Крыло　'+K('K')+' Выйти'
  }else if(front(g.id))hint='Вы ведёте стаю　'+K('K')+' Распустить строй'
  else if(g.t>tipAt){
   const mate=g.t>pause&&choose()
   hint=mate&&!g.focus?K('K')+' Лететь вместе · '+safe(mate.name):''
   tipAt=g.t+.233
  }
 }
 function clear(){reset();lines=[];pause=tipAt=0}
 return {clear,frame,before,key,receive,request,tip:()=>hint}
}
