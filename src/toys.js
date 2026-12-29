import {V} from './geo'
import {I,K,title,btn,prefs,safe,toast} from './ui'
import {azimuth,sfx,toyHit} from './sound'
import {toyProps} from './toysArt'
import {makeArc,makeToy,unpack,displayToy,nearbyToy,toyCamera} from './toyHands'
import {pieces,tasks,weights,tiles,bin,missing,labels,toyTime,apart,clp,tinX,tinZ,lineX} from './toysPlan'

const distance=(f,p)=>Math.hypot(f.p.x-p[0],f.p.z-p[2])
const letters=['Банки','Домино','Корзина','Передачи']
const symbols={tin:'cylinder',tile:'blocks',duck:'waves',walnut:'nut',ball:'circle-dot',plane:'send'}
const pips=n=>(n&1)+((n>>1)&1)+((n>>2)&1)
const progress=s=>[s.strike+' / 6',s.domino+' / '+tiles.length,pips(s.ducks)+' / 3',s.passes+' / 3']
function desk(s,tracked){
 return title('blocks','Вверх дном','Квартира  ·  игрушки')+
  '<p class="toyRule">'+K('7')+' взять или положить. Зажмите ЛКМ или '+K('P')+', нацельтесь и отпустите для броска. С пустым клювом удерживайте '+K('7')+', чтобы поймать передачу.</p>'+
  '<div class="toyDesk">'+tasks.map(({title,place,mission,icon},i)=>{
   const done=s.done&(1<<i)
   return '<div class="toyCard '+(done?'done':'')+'"><header>'+I(done?'check-check':icon,21)+place+'<small>'+(done?'Пройдено':progress(s)[i])+'</small></header><strong>'+title+'</strong><p>'+mission+'</p><footer>'+
    btn('toys-track'+i,tracked===i?'x':'locate-fixed',tracked===i?'Снять метку':'Показать','mini')+
    btn('toys-reset'+i,'rotate-ccw','Расставить','mini')+'</footer></div>'
  }).join('')+'</div><p class="toyRule small">«Расставить» вернёт на место только предметы этой игры у всей стаи. Награды останутся у вас.</p>'
}
function nextSlot(o,list){
 if(o?.item.kind!=='tile')return null
 const v=o.item.slot
 if(list.some(x=>x.item.kind==='tile'&&!x.by&&apart(x.to.toArray(),v)<.076))return null
 return v
}
export function toys(g){
 const badge=document.createElement('section')
 badge.className='beakTools';badge.hidden=true
 badge.innerHTML='<header></header><div><i></i></div><footer></footer>'
 g.overlay.root.append(badge)
 const head=badge.querySelector('header'),bar=badge.querySelector('i'),help=badge.querySelector('footer')
 let art,list=[],arc,hands=new Map(),side=0,near=null,mine=null,charging='',power=0,stamp='',caughtAt=0,prev=0,spot=-1,showUntil=0,track=-1,chargeAt=0,aimed='',tossUntil=0,armed=false,lastTake=0,follow=-1
 const enabled=()=>!!g.flight&&!g.s.zone&&g.s.open&&!g.story&&!g.party?.busy()&&!g.raid?.busy?.()&&!g.trapeze?.riding()&&!g.pitch?.busy?.()&&!g.mount&&!g.town?.busy?.()&&!g.darkroom?.active?.()&&!g.flight.caged
 const input=()=>enabled()&&!g.dialog
 const transmit=(op,params={})=>{
  g.network();g.send({t:'toys',op,dir:g.flight.yaw,...params})
 }
 function find(){
  if(!mine&&list.length)near=nearbyToy(g,list)
  return near
 }
 function carry(){
  if(mine||find()){
   if(mine)transmit('put')
   else transmit('grab',{i:near.i})
   lastTake=g.t
  }else{
   armed=true;transmit('catch');caughtAt=g.t;showUntil=g.t+3.26
  }
 }
 function trigger(id,down){
  if(!down){
   if(charging!==id)return
   if(mine&&input()){
    transmit('cast',{power:toyTime(g.t-chargeAt)})
    g.lastPeck=g.t;tossUntil=g.t+.263
   }
   charging='';return true
  }
  if(!input()||charging)return
  if(mine){
   transmit('pull');charging=id;chargeAt=g.t;return true
  }
  const toy=find()
  if(!toy)return
  const p=toy.obj.position
  if(g.focus&&p.distanceTo(g.flight.p)>.48&&track<0)return
  transmit('tap',{i:toy.i})
  g.lastPeck=g.t
  return true
 }
 function receive(m){
  if(m.t!=='toys')return
  if(g.s?.zone||!list.length)return true
  if(m.op==='poses'){
   for(const q of m.q){
    const o=list[q[0]]
    if(o)unpack(o,q,m.full||!g.active||m.op==='reset',g.t)
   }
   mine=list.find(o=>o.by===g.id)
   if(!mine)charging=''
   else{near=null;armed=false}
   if(g.active&&g.flight)for(const [i,speed] of m.contacts||[]){
    const o=list[i],pt=o?.obj.position
    if(!pt)continue
    const d=g.flight.p.distanceTo(pt)
    if(d<6.371)toyHit(o.item.kind,clp(speed/73,.132,.866)/(1+.341*d*d),azimuth(g,pt))
   }
   return true
  }
  if(m.op==='hands'){
   hands=new Map(m.hands.map(([id,until,toss])=>[id,{until,toss}]))
   return true
  }
  if(!g.active)return true
  const me=m.by===g.id,who=g.players.get(m.by),o=list[m.i]
  if(m.op==='throw'&&me)follow=g.t+1.156
  if(m.op==='throw'||m.op==='catch')who?.actor?.move(m.op,g.t)
  if(m.op==='catch'){
   if(me||m.passes)g.overlay.label(m.passes?'Передач подряд  ·  '+m.passes:'Поймали!',1.73)
   if(me||m.passes)sfx('catch')
  }
  if(m.op==='take'&&me){g.lastPeck=g.t;sfx('catch',0,.52)}
  if(m.op==='placed'&&me){sfx('tick',1);g.overlay.label('Костяшка на месте!',1.57)}
  if(m.op==='duck'){
   g.effects?.burst(V(...bin),'sun',0,11,.83)
   sfx('bell',m.n-1,.69);g.overlay.label('Утята в корзине  ·  '+m.n+' из 3',1.64)
  }
  if(m.op==='reset'&&me){toast('Игрушки вернулись на место','rotate-ccw');sfx('latch',0,.38)}
  if(m.op==='solved'){
   const pos=[tinX,.231,tinZ]
   const point=[pos,tiles.at(-1).slot,bin,tasks[3].pos][m.game]
   if(g.flight.p.distanceTo(V(...point))<5||m.game===3){
    sfx('bell',2,.95);g.effects?.burst(V(...point),'sun',0,24,1.32)
   }
   if(track===m.game)track=-1
  }
  return true
 }
 function prompt(){
  const item=mine?.item||near?.item
  const f=g.flight,h=hands.get(g.id),slot=nextSlot(mine,list)
  const pad=slot&&distance(f,slot)<.381
  const catchNow=!mine&&(armed||h?.until>g.now())
  const show=!g.dialog&&!g.story&&enabled()&&(item||catchNow||g.t<showUntil||track>=0)
  badge.hidden=!show
  g.overlay.root.classList.toggle('hasToy',!!show)
  if(!show){stamp='';return}
  const playing=spot>=0?spot:track,selected=playing>=0?tasks[playing]:null
  const rec=g.s.pranks,scores=progress(rec)
  const aim=aimed||''
  const next=[mine?.i,near?.i,charging,playing,rec.done,...scores,aim,pad,catchNow].join('/')
  if(stamp!==next){
   stamp=next
   const score=selected?'<span>'+letters[playing]+'  ·  '+scores[playing]+'</span>':''
   head.innerHTML=I(item?symbols[item.kind]:selected?.icon||'send',16)+(item?labels[item.kind]:catchNow?'Клюв открыт':'Игрушки')+score
   let msg=K('7')+' взять  '+K('ЛКМ')+' толкнуть'
   if(mine)msg=charging?(aim?safe(aim)+'  ·  отпустите!':'Отпустите для броска'):pad?K('7')+' вставить в ряд':K('ЛКМ')+' зажать и бросить  '+K('7')+' положить'
   else if(catchNow)msg='Держите 7, чтобы поймать на лету'
   else if(!near)msg=K('7')+' взять или поймать'
   if(!charging&&!catchNow)msg+=' <span>'+K('⇧ 7')+' игры</span>'
   help.innerHTML=msg;badge.classList.toggle('loading',!!charging)
  }
  if(charging)bar.style.transform='scaleX('+power+')'
 }
 function frame(dt){
  if(!art||!g.flight)return
  const time=g.now(),f=g.flight
  if(!input()){charging='';armed=false}
  if(armed&&!mine&&g.t>caughtAt+.571){transmit('catch');caughtAt=g.t}
  if(charging&&g.t-chargeAt>9.22)charging=''
  f.toyWeight=mine?weights[mine.item.kind]:0
  power=charging?toyTime(g.t-chargeAt):0
  for(const p of g.players.values())if(p.actor){
   const h=hands.get(p.id),o=p.id===g.id?mine:list.find(o=>o.by===p.id)
   p.actor.burden=o&&!(p.id===g.id&&g.t<tossUntil)?weights[o.item.kind]:0
   p.actor.anticipate=h?.until>time&&!o?1:0
   p.actor.toss=p.id===g.id?power:o&&h?.toss?toyTime((time-h.toss)*.001):0
  }
  for(const o of list)displayToy(g,o,g.t)
  art(g.s.pranks,list)
  if(g.t>=prev){
   prev=g.t+.067
   spot=-1;near=null
   if(enabled()){
    if(!mine)find()
    for(let i=0;i<tasks.length;i++){
     if(distance(f,tasks[i].pos)<[1.23,1.97,1.513,1.32][i]&&f.p.y<1.225){spot=i;break}
    }
    if(f.p.x>1.029&&f.p.x<4.066&&f.p.z>1.251&&f.p.z<2.673&&f.p.y<1.065)spot=0
    if(f.p.x>11.004&&f.p.x<13.461&&f.p.z< -1.076&&f.p.z> -3.417&&f.p.y<1.461)spot=1
    if(distance(f,bin)<1.513&&f.p.y<1.339)spot=2
    if(spot>=0)showUntil=g.t+.387
   }
  }
  arc.root.visible=false;aimed=''
  if(charging&&mine)aimed=arc.draw(g,mine.item,power,hands)
  prompt()
 }
 return {
  ready(){if(!g.s.zone)g.send({t:'toys',op:'sync'})},
  clear(){
   art=null;list=[];arc=near=mine=null;charging='';badge.hidden=true;armed=false;stamp=''
   showUntil=tossUntil=prev=side=0;track=spot=follow=-1;hands.clear()
   g.overlay.root.classList.remove('hasToy')
   for(const {actor:a} of g.players.values())if(a)a.burden=a.anticipate=a.toss=0
  },
  load(w){
   if(w.zone)return
   art=toyProps(w);arc=makeArc(w);list=pieces.map(p=>makeToy(w,p))
  },
  frame,receive,
  camera(dt){
   if(!art||!g.flight)return
   const aim=Number(!!(mine||follow>g.t)&&!g.flight.freeAim&&!g.dialog&&!g.story)
   side+=(aim-side)*(1-Math.exp(-dt*(aim?8.21:6.11)))
   toyCamera(g,side)
  },
  key(e,down){
   const k=e.code
   if(g.dialog==='toys'&&k==='Digit7'&&down&&!e.repeat){g.dismiss();return true}
   if(!g.flight||g.s.zone)return
   if(k==='KeyP'&&!e.repeat)return trigger('key',down)
   if(k!=='Digit7')return
   if(!down){armed=false;return}
   if(!input()||e.repeat)return
   if(e.shiftKey)g.show('toys')
   else carry()
   return true
  },
  pointer(e,down){
   if(e.button!==0||g.s?.zone||down&&!g.locked&&!g.lockDenied&&g.canvas.requestPointerLock)return
   return trigger('mouse',down)
  },
  peck(){
   if(!input())return
   if(mine){transmit('cast',{power:.63});return true}
   if(find()){transmit('tap',{i:near.i});return true}
  },
  panel(id){if(id==='toys')return [desk(g.s.pranks,track),'wide']},
  click(id){
   if(!id.startsWith('toys-'))return
   const game=+id.at(-1)
   if(id.startsWith('toys-track')){track=track===game?-1:game;g.dismiss()}
   if(id.startsWith('toys-reset')){transmit('reset',{game});g.dismiss();track=game}
   return true
  },
  scan(o,sense){
   if(!input())return
   if(near&&!mine&&prefs.markers&&(!g.flight.subject||sense||g.flight.pitch<-.422)){
    const p=near.obj.position.clone();p.y+=.103
    o.pin('toyItem',p.toArray(),symbols[near.item.kind],'7','dot')
   }
   if(!mine&&(track>=0||sense))for(let i=0;i<tasks.length;i++){
    if(i===track||sense&&distance(g.flight,tasks[i].pos)<6.8)o.pin('toyTask'+i,tasks[i].pos,tasks[i].icon,tasks[i].title,i===track?'ring':'tag',i===track)
   }
   if((spot===1||mine?.item.kind==='tile'||track===1)&&!g.s.pranks.domino){
    for(const n of missing){
     const key=tiles[n],v=list[key.i]
     if(!v||v.placed)continue
     if(v===mine)o.pin('loose'+n,key.slot,'arrow-down','Сюда  ·  7','ring',true)
     else if(!v.by&&(sense||track===1||spot===1))o.pin('loose'+n,v.obj.position.toArray(),'blocks','Костяшка','tag',track===1)
    }
   }
   if(mine?.item.kind==='duck')o.pin('toyBin',bin,'waves','Три утёнка','tag',true)
   for(const [id,h] of hands)if(id!==g.id&&g.players.get(id)?.actor&&h.until>g.now()){
    const p=g.players.get(id).actor.obj.position.clone();p.y+=.381
    o.pin('openBill'+id,p.toArray(),'send','Ловлю!','landing',!!mine)
   }
  },
  objective(){
   if(!input())return
   const i=track>=0?track:spot
   if(i<0||track<0&&!mine&&!near)return
   const done=g.s.pranks.done&(1<<i),first=tasks[i]
   let tip=first.mission
   if(i===0&&mine?.item.kind==='ball')tip=g.flight.p.x<lineX?'Вернитесь за жёлтую линию со стороны прихожей.':'Сбейте всю пирамиду. Зажмите ЛКМ и цельтесь между банок.'
   if(i===1&&!g.s.pranks.domino){
    const holes=missing.filter(j=>!list[tiles[j].i].placed)
    tip=holes.length?'Верните в ряд пропавшие костяшки. Осталось '+holes.length+'.':'Толкните первую костяшку со звёздочкой у ног кровати.'
   }
   if(i===1&&g.s.pranks.domino)tip=done?'Весь ряд пройден! Через ⇧ 7 можно расставить костяшки заново.':'Проследите, где прерывается цепочка. Через ⇧ 7 можно начать заново.'
   return [first.title+(done?'  ✓':''),tip,[]]
  }
 }
}
