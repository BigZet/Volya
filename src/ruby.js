import * as T from 'three'
import {V,PI,group,glow} from './geo'
import {cutRuby} from './museumGuard'
import {I,K,toast,prefs,safe} from './ui'
import {sfx} from './sound'
import {heights} from './flight'
import {billPoint} from './care'
import {left,guards,slot,hallAt,district,rubyNames,jewels,distance,homeCup,lineBetween,lightAmount,onTray,totalBits,curtains,worldAt,middleDoor,wing} from './museumPlan'

const blank=()=>({watch:[],riders:['','',''],alarms:[null,null,null],locks:[0,0,0]})
const free=g=>!g.dialog&&!g.story&&!g.party?.busy()&&!g.mount&&!g.town?.busy()
export function ruby(g){
 let info=blank(),heat=0,display=0,status='',carried=[],museum,alarmAt=0
 const ui=document.createElement('div')
 ui.className='owlLamp';ui.hidden=true
 g.overlay.root.append(ui)
 const mine=()=>info.riders.indexOf(g.id)
 function load(w){
  if(w.zone!==1)return
  museum=w.museum
  if(museum)museum.watch=info
  for(let i=0;i<3;i++){
   const jewel=cutRuby(w.live,.043)
   jewel.visible=false
   carried.push(jewel)
  }
 }
 function clear(){
  info=blank();heat=display=alarmAt=0;status='';ui.hidden=true
  carried=[];museum=null
 }
 function receive(m){
  if(m.t==='rubyLight'){
   heat=m.heat/16
   if(heat>.5&&g.t>alarmAt){sfx('tick',1,.687);alarmAt=g.t+.73}
   return true
  }
  if(m.t!=='ruby')return
  info=m
  if(museum)museum.watch=info
  const audible=m.who===g.id||m.to===g.id||g.flight&&district(hallAt(g.flight.p.toArray()))===0
  if(!audible||!g.active)return true
  switch(m.op){
   case'chip':sfx('tick',1,.618);break
   case'take':case'pass':sfx('catch',g.b,.584);break
   case'cup':
    sfx('bell',m.n,1)
    g.effects.burst(V(...worldAt(homeCup)),'sun',g.b,24,1.43)
    break
   case'lost':if(m.who===g.id){heat=0;if(m.reason==='alarm')g.overlay.flash()}break
   case'distraction':if(m.who===g.id)g.overlay.label('Сова повернулась на свист. У стаи четыре секунды!',2.5);break
  }
  return true
 }
 function key(e,down){
  if(!down||e.repeat||e.code!=='KeyF'||!free(g)||!museum)return
  if(district(hallAt(g.flight.p.toArray()))!==0)return
  g.network();g.send({t:'ruby',op:'call'})
  // Let the usual voice and social call play as well.
 }
 function peck(){
  if(!free(g)||!museum)return
  const pt=hallAt(g.flight.p.toArray())
  if(district(pt)!==0)return
  if(mine()<0&&!jewels.some(q=>distance(q,pt)<1.86)&&distance(pt,homeCup)>2.18)return
  g.lastPeck=g.t;g.network();g.send({t:'ruby',op:'peck'})
  return true
 }
 function frame(dt){
  if(!museum||!g.active)return
  const f=g.flight,p=hallAt(f.p.toArray())
  const room=district(p),idx=slot(p),state=g.s.museum
  for(let n=0;n<carried.length;n++){
   const o=carried[n],id=info.riders[n],q=id&&g.players.get(id),bird=q?.actor?.obj
   o.visible=!!(bird&&bird.visible&&museum.rooms[0].visible)
   if(!o.visible)continue
   const size=heights[q.bird]*.137
   o.scale.setScalar(size)
   billPoint(q.actor,o.position,size*.754)
   o.rotation.y=g.t*1.94;o.rotation.z=PI*.05*Math.sin(5.18*g.t)
  }
  let live=room===0&&free(g)&&state.stones!==7
  ui.hidden=!live
  if(!live){display=heat=0;return}
  const owner=mine()
  const lit=idx>=0&&!(state.stones&1<<idx)&&lightAmount(idx,p,g.now(),info.alarms)>.13
  display=T.MathUtils.damp(display,heat,lit?19.74:11.2,dt)
  if(idx<0)heat=0
  const ally=owner<0&&info.riders.some(Boolean)
  const n=info.locks.findIndex(a=>a>0)
  const note=lit?'Вас заметили':owner>=0?'В клюве «'+rubyNames[owner]+'»':n>=0?'Замок · '+info.locks[n]+' из 3':ally?'Прикройте товарища':'В тени'
  const extra=owner>=0?onTray(p)?K('P')+' Положить рубин':K('P')+' Передать другу':K('F')+' Отвлечь сову'
  const id=note+extra
  if(status!==id){
   status=id
   ui.innerHTML=I(lit?'eye':owner>=0?'gem':'eye-off',20)+'<div><b>'+note+'</b><i><em></em></i></div><div>'+extra+'</div>'
  }
  ui.style.setProperty('--beam',Math.round(display*100)+'%')
  ui.classList.toggle('danger',lit||heat>.53)
 }
 function scan(overlay,sense){
  if(!museum||!free(g))return
  const pt=hallAt(g.flight.p.toArray()),r=district(pt)
  const state=g.s.museum
  if(r!==0||state.stones===7)return
  const n=mine()
  function marker(p,txt,icon,id=0,far=true){
   const q=p.slice();q[1]+=.68
   overlay.pin('ruby'+id,worldAt(q),icon,txt,'ring',far)
  }
  if(n>=0){
   if(onTray(pt)){marker(homeCup,'P  ·  Положить рубин','gem');return}
   for(let j=2;j>=0;j--){
    const c=curtains[j]
    if(state.stones&1<<j||pt[2]>=c.z-.117)continue
    marker([left+c.x,c.y-.594,c.z],'К чашке','arrow-up')
    return
   }
   marker(homeCup,'Чашка рубинов','gem');return
  }
  for(let j=0;j<3;j++){
   const q=jewels[j]
   if(state.stones&1<<j)continue
   const c=curtains[j],mate=g.players.get(info.riders[j])
   if(mate){
    const target=hallAt(mate.goal.toArray())
    marker(target,'F  ·  Отвлечь сову','wind',j+3,false)
    continue
   }
   if(pt[2]>c.z+.139){
    if(!lineBetween(pt,[left+c.x,c.y,c.z+.16],state.stones))continue
    marker([left+c.x,c.y-.653,c.z],rubyNames[j]+' · проход','arrow-up')
   }else marker(q,distance(q,pt)<1.673?'P  ·  Замок  '+info.locks[j]+'/3':'«'+rubyNames[j]+'»','gem')
   return
  }
 }
 function objective(){
  if(!museum||!g.flight)return
  const p=hallAt(g.flight.p.toArray()),s=g.s.museum
  if(district(p)!==0)return
  if(s.stones===7)return ['Все рубины на месте','Выйдите через восточную дверь. '+(s.beam===3?'Рычаги у часов готовы.':'В дальнем крыле кабинет призм.'),[]]
  return ['Караул  ·  '+totalBits(s.stones)+' / 3',mine()>=0?
   'Не задерживайтесь в луче. Пронесите камень через проходы к чашке и нажмите P. Или передайте его другу рядом.':
   'Клюньте оправу камня трижды на P. Прячьтесь от света. Напарник может свистнуть на F и отвлечь сову.',[]]
 }
 return {load,clear,frame,objective,receive,peck,key,scan}
}
