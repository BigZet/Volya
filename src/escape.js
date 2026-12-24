import {ticket} from './escapeTicket'
import {guide,housePlaces} from './escapeWayfinding'
import {film} from './escapeFilm'
import {homeDisplay,envelope} from './escapeMonitor'
import {journal,objective} from './escapeJournal'
import {platter} from './escapePlatter'
import {workshop} from './escapeForge'
import {delivery} from './escapeDelivery'
import {shaft} from './escapeShaft'
import {balcony,reminder} from './escapeBalcony'
import {posts,stationName,chartOf,match,clockOf} from './escapeRules.js'
import {escapeHint} from './escapeShared.js'
import {scopePanel,scopeClick,scopeKey,scopeFrame} from './escapeScope'
import {chartPanel,chartClick,sightClick} from './escapeChart'
import {clockKey} from './escapeDial'
import {clockPanel,clockClick,clockFrame,waiting,letter} from './escapeClock'
import {messages,$,toast} from './escapeUI'
import {sites} from './shared'
import {sfx} from './sound'

export function escape(g){
 let local={tips:{}},held=new Set(),notes=[],lastSay=0,paintPending=false,firstChat=false
 let controller=null,lastDialog=''
 const sections=[film,balcony,shaft,delivery,workshop,platter]
 const isOurs=(id)=>typeof id==='string'&&id.startsWith('escape')
 function send(a,v){
  const id=g.s.escape?.stations?.[g.id]
  if(id)g.send({t:'escape',a,v,id})
 }
 function say(msg){
  const now=performance.now()
  if(!msg?.trim())return false
  if(now-lastSay<490){toast('Подождите полсекунды и повторите.','message-circle',1100);return false}
  lastSay=now;g.send({t:'chat',text:msg.slice(0,128)})
  return true
 }
 function voucher(copy=false){
  if(!g.s.escape?.triple||local.ticketBusy)return
  if(g.t<(local.ticketAt||0)){toast('Билет уже отправлен в альбом.','book-image');return}
  const room=local
  room.ticketBusy=true
  ticket(g,copy).then(saved=>{
   if(saved)room.ticketAt=g.t+6
  }).catch(()=>toast('Не удалось сохранить билет. Повторите у часов.','book-image')).finally(()=>{room.ticketBusy=false})
 }
 function aim(ids){
  g.atlas?.clearPin()
  g.track=ids;g.trackName=ids.map(i=>sites[i]?.title).filter(Boolean).join(' · ')
  if(g.dialog)g.dismiss()
 }
 function context(id=g.dialog){
  const s=g.s,x=s.escape
  return {g,s,x,n:Math.max(1,g.players.size),id:x?.stations?.[g.id]||id,dialog:id,send,say,aim,paint,held,local,notes}
 }
 function show(ctx){
  if(!ctx.x||ctx.s.zone)return
  const {x,id}=ctx
  if(ctx.dialog==='escapeReminder'&&!x.ready)return {html:reminder(ctx)}
  for(let section of sections){
   const screen=section.panel?.(ctx)
   if(screen)return {html:screen,controller:section}
  }
  if(posts.includes(id)){
   if(x.ready)return {html:letter(ctx)}
   if(x.decoded)return {html:clockPanel(ctx),controller:{click:clockClick,frame:clockFrame,key:clockKey}}
   if(local.pencil)return {html:chartPanel(ctx),controller:{click:chartClick}}
   if(id==='escapeScope')return {html:scopePanel(ctx),controller:{click:scopeClick,frame:scopeFrame,key:scopeKey}}
   if(id==='escapePC')return {html:chartPanel(ctx),controller:{click:chartClick}}
   return {html:waiting(ctx),controller:{click:sightClick}}
  }
 }
 function render(id){
  const display=show(context(id))
  if(!display)return ''
  controller=display.controller
  return display.html
 }
 function chatPosition(){
  const box=$('#esMessages')
  return box&&box.scrollHeight-box.scrollTop-box.clientHeight>6?box.scrollTop:-1
 }
 function updateChat(top=chatPosition()){
  const chat=$('#esMessages')
  if(!chat)return
  chat.innerHTML=messages(context())
  chat.scrollTop=top<0?chat.scrollHeight:top
 }
 // Preserve text typed into flock chat when a teammate changes a dial.
 function paint(){
  const body=$('#esBody')
  if(!isOurs(g.dialog)||!body)return
  const input=$('#esType'),before=document.activeElement
  const draft=input?.value,focused=input&&before===input
  const region=$('#modal .box'),scroll=region.scrollTop
  const reading=chatPosition(),html=render(g.dialog)
  if(!html){g.dismiss();return}
  body.innerHTML=html;region.scrollTop=scroll
  const after=$('#esType')
  if(after){
   if(draft)after.value=draft
   if(focused)after.focus({preventScroll:true})
  }
  updateChat(reading)
 }
 const module={
  load(w){
   if(w.zone!==0)return
   local={tips:{}}
   homeDisplay(w);envelope(w)
   for(const section of sections)section.load?.(w,g,local)
   const tube=w.scopeTube,fork=w.scopeFork
   let axes
   const ax=tube?.rotation.x??-.167,ay=fork?.rotation.y??2.22
   w.tick((t,dt,s,p)=>{
    const x=s.escape
    if(!x)return
    const alarm=x.decoded||Object.values(x.stations).includes('escapeClock')
    if(!alarm)axes=undefined
    else if(w.alarmHands){
     axes??=w.alarmHands.map(hand=>hand.rotation.z)
     for(let i=0;i<3;i++){
      const delta=-x.hands[i]*Math.PI/6-axes[i]
      axes[i]+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-dt*18))
      w.alarmHands[i].rotation.z=axes[i]
     }
    }
    if((local.lens||local.mount)&&tube&&fork){
     const remote=local.mount
     const focus=g.dialog==='escapeScope'?local.lens:remote&&remote.until>g.t&&x.stations[remote.by]==='escapeScope'?remote:null
     const open=focus&&!x.decoded
     tube.rotation.x+=((ax+(open?Math.atan((focus.y-.5)*.89):0))-tube.rotation.x)*(1-Math.exp(-dt*8))
     fork.rotation.y+=((ay-(open?Math.atan((focus.x-.5)*1.68):0))-fork.rotation.y)*(1-Math.exp(-dt*8))
    }
   })
  },
  clear(){
   for(const section of sections)section.clear?.(g,local)
   held.clear();paintPending=false;lastDialog='';controller=null;notes=[]
  },
  ready(){
   if(!g.s.zone&&g.s.escape?.stations?.[g.id])send('leave')
  },
  hint(){
   if(g.s.zone||!g.s.escape)return
   for(const section of sections){
    const hint=section.hint?.(context())
    if(hint)return hint
   }
   const x=g.s.escape
   if(x.ready)return objective(context())
   return escapeHint(g.s,g.b,g.players.size,g.id)
  },
  journal(path){journal(context(),path)},
  verb(id){
   if(g.s.zone||!g.s.open||!g.s.escape)return
   if(!g.s.escape.ready&&['window','panel','post','phone','vent'].includes(id))return 'Проверить путь'
   for(const section of sections){
    const txt=section.verb?.(context(),id)
    if(txt)return txt
   }
   if(posts.includes(id)){
    const x=g.s.escape
    if(x.ready)return 'Прочитать записку Бруно'
    return x.decoded?'Настроить часы':id==='escapePC'?'Открыть пеленгатор':id==='escapeScope'?'Посмотреть в трубу':'Осмотреть часы'
   }
  },
  panel(id){
   if(!isOurs(id))return
   local.tips.open=''
   const at=g.s.escape?.stations?.[g.id]
   if(at&&g.track?.includes(at)&&!(at==='bench'&&g.s.parts.length<3)){
    g.track=null;g.trackName=''
   }
   const body=render(id)
   if(body){lastDialog=id;firstChat=true;return ['<div id="esBody">'+body+'</div>','esBox']}
  },
  state(prev){
   if(g.s.zone||!g.s.escape)return
   const x=g.s.escape,a=prev.escape||{}
   if(x.triple&&!a.triple&&!prev.zone&&a.ready)voucher()
   if(!a.ready&&x.ready){g.track=null;g.trackName='';sfx('bell',0,.77)}
   if(x.decoded!==a.decoded||x.count!==a.count||a.ready!==x.ready){
    if(g.track?.some(id=>posts.includes(id))){g.track=null;g.trackName=''}
    local.tips.open=''
   }
   if(!isOurs(g.dialog))return
   if(g.dialog==='escapeReminder'&&x.ready){g.dismiss();return}
   if(!x.stations[g.id]&&a.stations?.[g.id]){g.dismiss();return}
   // Keep pointer capture when the cartographer draws while the optical
   // observer is dragging the landscape or holding a focus control.
   if(x.stations[g.id]==='escapeScope'&&!local.pencil&&!x.decoded&&a.decoded===x.decoded&&a.count===x.count&&JSON.stringify(x.stations)===JSON.stringify(a.stations))return
   if(JSON.stringify(x)===JSON.stringify(a)&&prev.music===g.s.music&&!(g.dialog==='escapeBench'&&(prev.parts?.length!==g.s.parts.length||JSON.stringify(prev.freight)!==JSON.stringify(g.s.freight))))return
   if(a.hands&&x.hands&&!match(a.hands,x.hands))sfx('peck',0,.43)
   if(controller?.state?.(context(),prev))return
   paint()
  },
  receive(m){
   if(m.t==='chat'){
    notes.push({name:m.name,msg:m.text})
    if(notes.length>36)notes.shift()
    if(isOurs(g.dialog))updateChat()
   }
   if(m.t==='info'&&isOurs(g.dialog))paintPending=true
   if(m.t==='esPan'){
    if(!g.s.zone&&m.by!==g.id)local.mount={by:m.by,x:m.u/255,y:m.v/255,until:g.t+3.5}
    return true
   }
   if(m.t==='esSuccess'){
    if(!g.s.zone)sfx('catch',0,.64)
    return true
   }
   if(m.t==='esLeave'){
    if(isOurs(g.dialog))g.dismiss()
    return true
   }
   for(const section of sections)if(section.receive?.(context(),m))return true
  },
  places(point){housePlaces(g,point)},
  scan(ov,sense){
   if(g.s.zone||!g.s.escape)return
   if(g.s.escape.film?.lit)film.scan(context(),ov,sense)
   guide(g,ov,sense,module.hint)
  },
  click(id,e){
   if(!g.dialog&&!g.s.zone&&g.s.escape?.film?.lit&&film.freeClick(context(),id))return true
   if(!isOurs(g.dialog)||typeof id!=='string'||!id.startsWith('escape.'))return
   const [,op,a,b,c]=id.split('.'),tips=local.tips
   if(op==='souvenir'){voucher(true);return true}
   if(op==='type'){
    const input=$('#esType')
    if(say(input?.value)&&input){input.value='';input.focus({preventScroll:true})}
    return true
   }
   if(op==='hints'||op==='backhint'||op==='morehint'){
    if(op==='hints'){tips[a]||=1;tips.open=tips.open===a?'':a}
    if(op==='morehint')tips[a]=Math.min(9,(tips[a]||0)+1)
    if(op==='backhint')tips[a]=Math.max(1,(tips[a]||1)-1)
    paint();return true
   }
   if(op==='pencilOpen'&&posts.includes(g.s.escape?.stations?.[g.id])&&!g.s.escape.decoded){
    local.pencil=true;paint();return true
   }
   if(op==='track'){aim(a.split(','));return true}
   if(op==='route'){
    g.atlas?.clearPin()
    local.route=a;send('choose',a);g.track=null;g.trackName='';g.dismiss()
    return true
   }
   controller?.click?.(context(),op,a,b,c,e)
   return true
  },
  dismiss(id){
   if(!isOurs(id))return
   const ctx=context(id)
   controller?.dismiss?.(ctx)
   send('leave')
   held.clear();lastDialog='';controller=null;local.tips.open='';local.pencil=false;delete local.dial
  },
  key(e,down){
   if(!g.dialog&&!g.s.zone&&g.s.escape?.film?.lit&&film.freeKey(context(),e,down))return true
   if(!down)held.delete(e.code)
   if(!isOurs(g.dialog))return
   if(e.target.id==='esType'){
    if(down&&e.code==='Enter'){e.preventDefault();if(!e.repeat)module.click('escape.type')}
    if(down&&e.code==='Escape'){e.preventDefault();e.target.blur()}
    return true
   }
   if(down&&!e.repeat&&e.code==='Enter'&&g.dialog!=='escapeCall'&&$('#esType')&&e.target.tagName!=='BUTTON'){
    e.preventDefault();$('#esType').focus();return true
   }
   if(e.code==='Escape'||e.ctrlKey||e.metaKey||e.altKey)return
   if(controller?.key?.(context(),e.code,down&&!e.repeat,e)){
    e.preventDefault()
    if(down)held.add(e.code)
    return true
   }
  },
  view(){if(isOurs(g.dialog))return controller?.view?.(context())},
  frame(dt){
   if(g.s.zone||!g.s.escape)return
   if(!isOurs(g.dialog)){
    if(lastDialog)module.dismiss(lastDialog)
    return
   }
   if(firstChat){firstChat=false;updateChat(-1)}
   if(paintPending){paintPending=false;paint()}
   controller?.frame?.(context(),dt)
  }
 }
 document.addEventListener('click',e=>{
  if(!isOurs(g.dialog)||e.target.closest('button'))return
  const control=e.target.closest('#esBody svg [data-do^="escape."]')
  if(control){e.preventDefault();module.click(control.dataset.do,e)}
 },{signal:g.signal.signal})
 window.addEventListener('blur',()=>held.clear(),{signal:g.signal.signal})
 return module
}
