import * as T from 'three'
import {V} from './geo'
import {I,K,toast,prefs,safe} from './ui'
import {sfx} from './sound'
import {toward,wrap} from './flight'
import {clamp} from './shared'
import {refresh} from './dialogs'
import {billPoint} from './care'
import {roofPlan,teaPanel,homeBook} from './roostPanel'
import {stargazer} from './stargazer'
import {studio} from './roostStudio'
import {who,buttonAt,fitsTea} from './buttons'
import {frontDoor,designerAt,roomNames,byHome,inDen,stuff,nearItem,itemPoint,restPoint,guest,fixedAt,verbs} from './roostRules'
import {chartAt,review,pin,ropeMode,fits,cordNames,pinIcons,pinNames,dyes,loomComplete,charts,metres} from './loomRules'
const {sin,PI}=Math
const vacant=g=>!g.mount&&!g.party?.busy()&&!g.raid?.busy()&&!g.town?.busy()&&!g.rides?.painting?.()&&!g.story
export function roost(g){
 const bar=document.createElement('div')
 bar.hidden=true;bar.className='wovenTip'
 g.overlay.root.append(bar)
 let w=null,loft={crew:[],riders:[],tea:null},from=null,wave=null,plan=null,prevText='',occ=null,lastTable=-1
 const voice=new Map(),tmp=V()
 const here=()=>g.flight.p.toArray()
 const companion=()=>guest(loft.crew,g.id)
 const sitting=()=>guest(loft.riders,g.id)
 function send(op,d={}){
  if(g.active&&g.flight)g.network()
  g.send({...d,t:'roost',op,round:g.s.roost.round})
 }
 const editor=studio(g,send),scope=stargazer(g,send)
 function clear(){
  bar.hidden=true;editor.leave()
  w=from=wave=plan=occ=null;lastTable=-1;voice.clear()
  loft={crew:[],riders:[],tea:null}
 }
 function aim(id){
  const pl=g.players.get(id)
  if(!pl?.actor)return null
  return billPoint(pl.actor,tmp)
 }
 function load(world){
  w=world.roost||null
  if(w){w.focus=g.id;w.aim=aim;w.crew=loft.crew;w.riders=loft.riders}
 }
 function enter(){
  if(!w)return
  const p=here()
  if(inDen(p)){editor.enter();return}
  if(ropeMode(p)){g.show('loom');return}
  g.show('roost')
 }
 function releaseSeat(up){
  send('leave')
  loft.riders=loft.riders.filter(q=>q.id!==g.id)
  resetSeat(up)
 }
 function resetSeat(up){
  from=null
  const f=g.flight
  if(!f)return
  f.perched=null;f.drive.supportRadius=f.drive.reach=0
  const surface=f.below(f.p.clone().addScaledVector(V(0,1,0),.108))
  if(surface>f.p.y&&surface<f.p.y+.116)f.p.y=f.ground=surface+.002
  f.ignoreSeat=.39;f.ground=f.below()
  f.fly=f.p.y>f.ground+.049;f.drive.perch=false
  f.land=.12
  if(up)f.flap()
 }
 function seat(dt,q){
  const f=g.flight,t=g.now(),item=fixedAt(g.s.roost,q.item)
  if(!item||!inDen(here())){releaseSeat(false);return}
  if(!from||from.start!==q.start){
   g.keys.clear();g.rail=null;g.senseEnd=0
   from={p:f.p.clone(),heading:f.heading,t0:t,start:q.start}
   f.dock=f.seat=f.perched=null;f.queued=false;f.stroke=-1
   f.v.set(0,0,0);f.land=f.rise=f.dash=f.glide=0
  }
  const time=T.MathUtils.smoothstep(t,from.t0,from.t0+467)
  const a=stuff[item.t].action,branch=a==='sway'||a==='rail',dst=restPoint(item,t,q.slot)
  f.p.set(...dst).lerp(from.p,1-time)
  const air=time<.956
  f.p.y+=.138*sin(time*PI)
  f.ground=f.p.y;f.walk=f.fast=false;f.fly=air
  f.heading=toward(f.heading,item.r*.5*PI+PI,6.42,dt)
  f.lean=0;f.land=air?time:0;f.flaps=air?.36:0
  f.perched=!air&&branch?{bar:true,id:null}:null
  Object.assign(f.drive,{phase:time*8.342,rate:air?17:0,span:air?.571:1,brake:0,impact:0,look:clamp(wrap(f.yaw-f.heading),-1.11,1.11),
   reach:branch?time:0,supportRadius:branch?.021:0,cruise:0,path:0,groundSpeed:0,verticalSpeed:0,landing:air?time:0,surf:0,launch:0})
  f.energy=Math.min(1,f.energy+dt*.273)
  return true
 }
 function before(dt,input){
  if(!w)return
  const q=sitting()
  if(q)return seat(dt,q)
 }
 function idle(){
  const s=g.s.roost,now=g.now()
  for(let q of loft.riders){
   const item=fixedAt(s,q.item),p=g.players.get(q.id)
   if(!item||!p?.actor||now-q.start<509)continue
   const info=stuff[item.t],bathing=info.action==='bath'
   if(!bathing&&info.action!=='nap'&&info.action!=='rug')continue
   const beat=Math.floor((now-q.start-509)/(bathing?5670:8090)),tag=q.start+'-'+beat
   if(voice.get(q.id)===tag)continue
   voice.set(q.id,tag);p.actor.move(bathing?'bathe':'rest',g.t)
   if(bathing){
    if(inDen(here()))sfx('water',0,.42)
    g.effects.burst(p.actor.obj.position,'puff',4,7,.531)
   }
  }
 }
 function updateWave(){
  if(!w)return
  if(wave&&g.t>wave.until){wave=null;if(g.dialog==='loom')refresh(g)}
  w.hot=wave?.i??null
 }
 function receive(m){
  if(m.t!=='roost')return
  const seated=sitting()
  loft={crew:m.crew,riders:m.riders,tea:m.tea}
  if(!w||!g.flight||!g.active)return true
  const iHere=here(),home=byHome(iHere),mine=m.who===g.id
  w.crew=loft.crew;w.riders=loft.riders
  if(seated&&!sitting())resetSeat(false)
  if(m.op==='pick'&&mine&&g.dialog==='loom'){g.dismiss();sfx('catch')}
  if(m.op==='table'&&mine&&loft.tea&&home){
   occ=null;lastTable=loft.tea.item
   g.show('buttons')
  }
  if(m.op==='teaMove'&&home)sfx(loft.tea?.game?.win>=0?'open':'peck',g.b,.64)
  if(m.op==='craft'&&home){
   sfx('tick',1,.67)
   if(mine)editor.crafted()
  }
  if(m.op==='bloom'&&home){
   const item=fixedAt(g.s.roost,m.item)
   if(item){g.effects.burst(V(...itemPoint(item,true)),'sun',2,14,1.13);sfx('bell',1,.641)}
  }
  if(m.op==='star'&&home){sfx('open',g.b,.839);toast((mine?'Вы':g.players.get(m.who)?.name||'Попугай')+' · Созвездие найдено! +3 пряжи','star')}
  if(m.op==='sit'&&home)sfx('step',1,.513)
  if(home&&m.op==='ping'&&m.round===g.s.roost.round){
   wave={i:m.i,until:g.t+4.539}
   if(!mine)toast((g.players.get(m.who)?.name||'Попугай')+' указывает на № '+(m.i+1),'map-pin',1662)
   sfx('tick',1,.559)
  }
  if(home&&['loop','tied','check','won'].includes(m.op)){
   const ch=charts[m.round]||chartAt(g.s.roost),p=V(...pin(ch,m.i))
   g.effects.burst(p,'sun',g.b,12,.973);sfx('bell',m.i%3,.621)
   if(m.op==='check')g.overlay.label('Все нити на месте. Проверьте сумму шагов и пересечения на 6.',3.1)
   if(m.op==='won'){
    plan=null;wave=null
    sfx('open')
    for(let i=0;i<ch.n;i++)g.effects.burst(V(...pin(ch,i)),'sun',i%3,14,2.081)
   }
  }
  if(g.dialog==='loom')refresh(g)
  if(g.dialog==='buttons'){
   if(!loft.tea||loft.tea.item!==lastTable){g.dismiss();return true}
   occ=null;refresh(g)
  }
  return true
 }
 function state(prev){
  if(!w)return
  editor.state(prev);scope.state(prev)
  if(prev?.roost?.round!==g.s.roost.round){wave=plan=null}
  if(g.dialog==='loom'||g.dialog==='roost')refresh(g)
 }
 function panel(k){
  if(!w)return
  if(k==='newsroom'||k==='stargazer')return scope.panel(k)
  if(k==='loom')return roofPlan(g,loft,plan,wave?.i)
  if(k==='buttons')return teaPanel(g,loft.tea,occ)
  if(k==='roostDesign')return editor.panel()
  if(k==='roost')return homeBook(g.s.roost)
 }
 function dismiss(id){
  if(id==='roostDesign')editor.leave()
  if(id==='buttons'){send('stand');occ=null;lastTable=-1}
 }
 function tea(k){
  if(!loft.tea)return
  const {game,players,series}=loft.tea
  if(k==='ringBot'||k==='ringAgain'){send(k==='ringAgain'?'again':'bot');return true}
  if(!k.startsWith('ringTo')&&!k.startsWith('ringBox'))return
  if(game.win!==-1||game.turn!==players.indexOf(g.id))return true
  const j=+k.at(-1),origin=k.startsWith('ringBox')?-j-1:j
  if(origin>=0&&fitsTea(game,occ,origin)){
   send('play',{from:occ,to:origin,step:game.step,series});occ=null
  }else if(who(buttonAt(game,origin))===game.turn)occ=occ===origin?null:origin
  refresh(g);return true
 }
 function spool(k){
  if(!k.startsWith('spool-'))return
  const s=g.s.roost,c=chartAt(s),i=+k.split('-')[2]
  if(k==='spool-trial'&&!plan)plan={strand:companion()?.strand??0,paths:s.paths.map(v=>v.slice())}
  if(k==='spool-real')plan=null
  if(k.startsWith('spool-pick-')){
   if(plan)plan.strand=i
   else{send(companion()?.strand===i?'release':'pick',{i});return true}
  }
  if(k.startsWith('spool-back-')){
   if(plan){if(plan.paths[i].length>1)plan.paths[i].pop()}
   else{send('back',{i});return true}
  }
  if(k.startsWith('spool-dot-')){
   if(plan){
    if(fits(c,plan.paths,plan.strand,i))plan.paths[plan.strand].push(i)
    else sfx('fail',1,.164)
   }else{send('ping',{i});return true}
  }
  refresh(g);return true
 }
 function click(k,e){
  if(!w)return
  if(k==='homeRoute'){g.atlas.waypoint(frontDoor,'Мансарда');g.dismiss();return true}
  if(g.dialog==='roostDesign')return editor.click(k,e)
  if(g.dialog==='newsroom'||g.dialog==='stargazer')return scope.click(k,e)
  if(g.dialog==='loom')return spool(k)
  if(g.dialog==='buttons')return tea(k)
  if(k==='loftOpen'){enter();return true}
 }
 function key(e,down){
  if(!w||!down||e.altKey||e.ctrlKey&&!e.code.startsWith('Control')||e.metaKey)return
  const k=e.code
  if(g.dialog==='roostDesign'&&editor.key(e))return true
  if(['loom','roostDesign','roost'].includes(g.dialog)&&k==='Digit6'){
   e.preventDefault();if(!e.repeat)g.dismiss();return true
  }
  if(g.dialog||!vacant(g))return
  if(sitting()){
   if(['KeyW','KeyS','KeyA','KeyD','KeyZ','KeyE','Space','KeyX','Digit6'].includes(k)){
    if(!e.repeat)releaseSeat(k==='Space')
    if(k==='Digit6'&&!e.repeat)editor.enter()
    return !['KeyW','KeyS','KeyA','KeyD'].includes(k)
   }
   if(['KeyQ','KeyL'].includes(k)){g.overlay.label('Сперва встаньте на E.',1.61);return true}
  }
  if(e.repeat)return
  if(k==='Digit6'){e.preventDefault();enter();return true}
  if(!['KeyF','KeyE','Backspace'].includes(k))return
  const pt=here(),s=g.s.roost
  if(ropeMode(pt)){
   if(k==='KeyE'){g.show('loom');return true}
   if(k==='Backspace'&&companion()){e.preventDefault();send('back',{i:companion().strand});return true}
   return
  }
  if(!inDen(pt))return
  const item=nearItem(s,pt),a=item&&stuff[item.t].action
  if(k==='KeyF'&&a==='garden'){send('use',{id:item.id});return}
  if(k!=='KeyE')return
  if(!item){editor.enter();return true}
  if(a==='news')g.show('newsroom')
  else if(a==='sky')scope.open(item)
  else send('use',{id:item.id})
  return true
 }
 function peck(){
  if(!w||g.dialog||!vacant(g))return
  if(companion()&&ropeMode(here())){
   send('back',{i:companion().strand});g.lastPeck=g.t
   return true
  }
 }
 function objective(){
  if(!w||!g.flight||!vacant(g))return
  const p=here(),s=g.s.roost
  if(ropeMode(p)){
   if(loomComplete(s))return ['Ткацкая артель','Готовы все 15 узоров. Ваша пряжа ждёт в мастерской под крышей.',[]]
   const c=chartAt(s)
   return ['Узор '+(s.round+1)+' · '+c.title,'На 6 выберите нить. Пролетайте через колышки, чтобы соединить их. Считайте промежутки по внешнему кругу.',[]]
  }
  if(inDen(p))return ['Мансарда · '+roomNames[s.name],'6 — расстановка мебели. Пряжу можно заработать, пролетая через колышки на крыше.',[]]
 }
 function scan(overlay,sense){
  if(!w||!g.flight||g.dialog||!vacant(g)||!sense&&!prefs.markers)return
  const pt=here()
  if(!byHome(pt))return
  if(!ropeMode(pt)&&!inDen(pt)){
   overlay.pin('homeEntrance',frontDoor,'house','Дом стаи','ring',true);return
  }
  if(inDen(pt)&&sense){
   overlay.pin('homeDesk',designerAt,'scissors','Мастерская · 6','ring',false)
   for(let q of g.s.roost.items){
    if(metres(pt,itemPoint(q,true))>3.394)continue
    overlay.pin('homeItem'+q.id,itemPoint(q,true),stuff[q.t].icon,stuff[q.t].title,'ring',false)
   }
  }else if(ropeMode(pt)&&wave)overlay.pin('skyPeg',pin(chartAt(g.s.roost),wave.i),'map-pin','Сюда!','ring',false)
 }
 function frame(){
  if(!w)return
  editor.update();updateWave();scope.frame()
  if(loft.riders.length)idle()
  const p=here()
  bar.hidden=!!(g.dialog||!vacant(g)||(!inDen(p)&&!ropeMode(p)))
  if(bar.hidden)return
  const s=g.s.roost
  let text=''
  if(ropeMode(p)){
   const m=companion(),c=chartAt(s)
   if(!m){
    text=K('6')+' '+(loomComplete(s)?'Посмотреть узор':'Начать плести')+' <small>Клюв и нити</small>'
   }else{
    const j=m.strand,r=s.paths[j],a=review(c,s.paths),n=c.shape[j][r.length]
    text='<strong style="color:#'+dyes[j].toString(16)+'">'+cordNames[j]+'</strong>'
    if(!m.tied&&n!=null)text+=' Через № '+(r.at(-1)+1)+' <small>подхватите нить</small>'
    else if(n!=null)text+=' '+I(pinIcons[n],19)+pinNames[n]+' <small>'+c.marks.flatMap((_,i)=>fits(c,s.paths,j,i)?[i+1]:[]).join(' · ')+'</small>'
    else text+=a.paid[j]?' Готово':' Исправьте путь'
    text+=' <span>'+a.cost[j]+' / '+c.length[j]+'</span> '+K('P')+' назад '+K('6')+' схема'
   }
  }else if(sitting())text=I('heart',17)+' '+K('E')+' встать '+K('Пробел')+' взлететь'
  else{
   const item=nearItem(s,p)
   text=item?K('E')+' '+verbs[stuff[item.t].action]+' <small>6  ·  мебель</small>':K('6')+' Обставить дом <small>'+s.bank+' пряжи</small>'
  }
  if(prevText!==text){prevText=text;bar.innerHTML=text}
 }
 return {receive,load,clear,key,click,peck,objective,scan,frame,state,panel,dismiss,before,view:editor.view,destroy:editor.destroy,open:enter,resting:()=>!!sitting()}
}
