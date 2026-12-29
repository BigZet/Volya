import {I,K,safe} from './ui'
import {sfx} from './sound'
import {keyCap} from './partyHud'
import {stamp} from './partyArenaView'
import {clamp} from './partyTracks.js'
import {Cabinet} from './partyCabinet'
import {VaultSet} from './partyVaultArt'
import {vaultArrows,vaultColors,vaultDirections,vaultIcon,vaultLoot,vaultRoll} from './partyVault.js'

const arrows={KeyW:0,KeyD:1,KeyS:2,KeyA:3,ArrowUp:0,ArrowRight:1,ArrowDown:2,ArrowLeft:3,KeyZ:4,Backspace:4}
const mint='#99efcf',gold='#ffd48c',red='#ffb29c'
const who=(a,me,seat)=>seat.map(i=>i===me.place?'Вы':safe(a.members[i].name)).join(' и ')
export class VaultView extends Cabinet{
 start(){
  const {m}=this,{a}=m,d=a.data
  this.open('pBank',{energy:1.923,edge:1.537,env:.521,bounce:1.161,key:0xffe6c6,fov:22})
  this.round=-1
  for(const u of a.members){
   const b=this.makeBird(u,0,-1.15,.202,u.bird===0?.241:u.bird===2?.194:.215)
   b.label.classList.add('pClerk')
  }
  this.heads=d.pos.map((_,i)=>{
   const card=this.note('pStageSign pBankTag')
   card.style.setProperty('--pin',vaultColors[i])
   this.listen(card,()=>this.order('pin',{index:i}))
   return card
  })
  this.votes=d.pos.map(()=>this.note('pStageSign pVaultChoices'))
  this.lever=this.note('pTurnBar','<i></i>')
  this.prize=this.note('pStageSign pTreasure')
  this.roundSetup()
  this.set=new VaultSet(this)
 }
 roundSetup(){
  const {a}=this.m
  this.round=a.round
  this.revision=-1;this.walls=null;this.lastAsk=0
  this.set?.reset()
  this.fetch(this.g.now())
 }
 listen(node,handler){
  node.addEventListener('pointerdown',e=>{
   if(e.button===0&&!this.g.dialog){e.stopPropagation();e.preventDefault();handler()}
  },{signal:this.signal.signal})
 }
 fetch(now){
  const {m}=this,d=m.a.data
  if(d.revision===this.revision||this.lastAsk>now)return
  this.lastAsk=now+620
  if(this.walls){this.walls=null;this.set?.sheets()}
  m.input('read',{round:this.round,revision:d.revision})
 }
 state(){
  if(this.m.a.round!==this.round)this.roundSetup()
  this.fetch(this.g.now())
 }
 event(e){
  const {m,g}=this,{a,hud:h}=m,d=a.data
  switch(e.what){
   case'vault-sheet':
    if(e.revision===d.revision&&e.round===this.round){
     this.walls=e.sheets;this.revision=e.revision;this.set?.sheets()
    }
    break
   case'vault-pin':
    sfx('latch',0,.61)
    h.toast('Доска '+(e.i+1)+(e.on?' · Зажим на один ход':' · Зажим снят'),'magnet',gold,760)
    break
   case'vault-roll':
    for(const p of this.bodies)p.bird.move('peck',g.t)
    sfx(e.revert?'switch':'ball',0,.66)
    break
   case'vault-stuck':
    h.toast('Все орехи упёрлись в стенки','hand',red,1260)
    sfx('fail',0,.37)
    break
   case'vault-hint':
    h.toast('Записка из банка · '+vaultDirections[e.dir],'circle-help',mint)
    sfx('page',0,.59)
    break
   case'vault-shift':
    h.toast('Передали доску активной птице','hand-heart',mint,1830)
    break
   case'vault-open':
    for(const p of this.bodies)p.bird.move('heart',g.t)
    sfx('power',0,.78);sfx('open',0,.4)
    h.toast(e.score===3?'Чистая работа!':'Сейф открыт!','lock-keyhole-open',mint,1600)
    break
  }
 }
 key(code,repeat){
  const dir=arrows[code]
  const pin=/^(Digit|Numpad)[1-3]$/.test(code)
  if(dir!=null||pin||['Space','KeyF','KeyQ','KeyE'].includes(code)){
   if(!repeat){
    if(dir!=null)this.order('vote',{dir})
    else if(pin)this.order('pin',{index:Number(code.at(-1))-1})
    else if(code==='KeyF')this.order('hint')
    else if(code==='KeyQ'){
     const d=this.m.a.data,k=d.seats.findIndex((s,i)=>s.includes(this.m.me.place)&&!(d.seal&1<<i))
     if(k>=0)this.order('pin',{index:k})
    }else this.primary()
   }
   return true
  }
  return this.startKeys(code,repeat)
 }
 order(action,data={}){
  const {m}=this,{a}=m,d=a.data
  if(a.phase!=='live'||d.clearAt||this.g.now()<d.busy||this.g.dialog)return
  m.input(action,{round:this.round,step:d.step,...data})
 }
 primary(){this.order('agree')}
 peck(){this.primary()}
 help(){
  return 'Все орехи катятся в одну сторону до ближайшей стенки. Нужно, чтобы все остановились на золотых замках одновременно. WASD или стрелки предлагают наклон. Пробел принимает предложение друга. Когда все за один ход, рычаг сработает. Повторите стрелку для отмены. Если стены друга скрыты, его стрелка покажет путь. Клавиша с номером вашей доски удержит её орех один ход. На каждой доске один зажим. Z возвращает ход, F даёт подсказку.'
 }
 preview(i){
  const {m,walls}=this,d=m.a.data
  const proposed=m.me.vote>=0?m.me.vote:d.lead
  if(proposed<0)return null
  if(proposed===4)return d.previous?.[i]
  if(d.clamp&1<<i)return d.pos[i]
  return walls?.[i]?vaultRoll(walls[i],d.pos[i],proposed,d.w):d.previews[i]?.[1]
 }
 perches(dt){
  const {m,bodies}=this,{a,me}=m,d=a.data
  const {metric}=this.set
  const seats=d.seats.map(s=>s.slice())
  const live=a.members.filter(u=>!u.offline&&!u.left)
  for(const p of bodies){
   const u=a.members[p.i]
   if(!u||u.offline||u.left){this.placeBird(p,null,dt);continue}
   const assigned=seats.findIndex(s=>s.includes(p.i))
   const board=assigned<0?p.i%d.count:assigned,s = seats[board]
   const x=live.length===1?-.681:metric.x(board)+((Math.max(0,s.indexOf(p.i))-(s.length-1)*.5)*.564)
   const face=u.vote===1?1:u.vote===3?-1:x<0?1:-1
   this.placeBird(p,{x,y:-1.167,z:.213,fly:false,face,still:true,lay:u.vote>=0,corner:.183},dt)
   p.shade.visible=false
   p.label.hidden=true
  }
 }
 frame(now,dt){
  const {m,g}=this,{a,me}=m,d=a.data
  this.fetch(now)
  if(g.locked)g.release()
  this.frameBox(6.39,3.682,.038,0,.026)
  this.perches(dt)
  this.set.update(now,dt)
  const {metric}=this.set
  const busy=d.busy>now,cleared=!!d.clearAt
  for(let i=0;i<d.count;i++){
   const top=this.heads[i],bottom=this.votes[i]
   const seat=d.seats[i],mine=seat.includes(me.place),secret=!this.walls?.[i]
   const own=who(a,me,seat)
   const spent=d.seal&1<<i,pin=d.clamp&1<<i
   const icon=pin?'magnet':spent?'badge-minus':secret?'lock-keyhole':'key-round'
   const cap=K(String(i+1))+I(icon,13)
   const name=mine&&seat.length===1?(d.count===liveCount(a)?'Вы':'Ваша доска'):own
   top.classList.toggle('own',mine)
   top.classList.toggle('held',!!pin)
   top.hidden=bottom.hidden=cleared
   if(cleared)continue
   stamp(top,cap+' <b>'+name+'</b>')
   top.title=pin?'Снять зажим':spent?'Зажим использован':mine?'Зажать орех на один ход':'Здесь работает напарник'
   this.placeLabel(top,metric.x(i),metric.y+metric.span*.5+.198,.024)
   const chips=seat.map(k=>{
    const u=a.members[k]
    const v=u.vote
    return '<span class="'+(v<0?'wait':'')+'">'+(v>=0?vaultArrows[v]:busy?I('move',12):'···')+'</span>'
   }).join('')
   const pass=d.pos[i]===d.goal[i]
   const letter=pass?I('circle-check',14):secret?I('lock-keyhole',14):pin?I('magnet',14):''
   bottom.classList.toggle('good',pass)
   stamp(bottom,letter+chips)
   this.placeLabel(bottom,metric.x(i)+metric.span*.39,-1.094,.324)
  }
  this.lever.hidden=!d.release||busy||cleared
  if(!this.lever.hidden){
   this.placeLabel(this.lever,0,-1.249,.121)
   this.lever.firstElementChild.style.width=(100*clamp(1-(d.release-now)/785))+'%'
  }
  this.prize.hidden=!cleared
  if(cleared){
   this.placeLabel(this.prize,0,-.741,.617)
   stamp(this.prize,I('gift',17)+' '+vaultLoot[a.round-1][1])
  }
 }
 prompt(now){
  const {m}=this,{a,me}=m,d=a.data
  if(d.clearAt)return 'Добыча получена!'
  if(a.phase==='ready')return 'Закатите все орехи к замкам за один общий ход'
  if(d.busy>now)return d.motion?.dir===4?'Возвращаем ход':'Орехи катятся до стенки'
  if(me.trust)return 'Предложите ход на '+K('WASD')+', чтобы вернуть доску'
  if(d.release>now)return (d.lead===4?'Откат':vaultArrows[d.lead]+' '+vaultDirections[d.lead])+' · '+K('Пробел')+' сейчас'
  if(d.lead>=0){
   if(me.vote<0)return vaultArrows[d.lead]+' Предложение стаи · '+K('Пробел')+' согласиться'
   return 'Ваш ход '+vaultArrows[me.vote]+' · совпало '+d.totalVotes+' из '+d.awaiting
  }
  if(d.help?.step===d.step){
   return 'Подсказка · '+vaultArrows[d.help.dir]+' '+(d.help.dir===4?'Вернитесь на шаг':'До замка '+d.help.dist+' ход.')
  }
  if(d.complete)return 'Не потеряйте замок · цифра доски удержит орех на один ход'
  if(!d.spent)return K('WASD')+' Катите орехи до стенки · цель '+I('key-round',15)+' на всех досках'
  if(this.walls?.some(x=>!x))return 'Тёмная доска у напарника · предложите общий наклон'
  return K('WASD')+' Выберите наклон · '+K('Z')+' отменить ход'
 }
 hud(h,now){
  const {m}=this,{a}=m,d=a.data
  h.action(vaultLoot[a.round-1][0],'Замки '+d.complete+' из '+d.count,d.complete/d.count,'Сейф '+a.round+' из '+a.total)
  const votes=d.lead>=0
  const title=votes?vaultArrows[d.lead]+' '+d.totalVotes+' из '+d.awaiting:'Ходы · '+d.spent
  stamp(h.pStand,'<i>'+I(votes?vaultIcon[d.lead]:'key-round',24)+'</i><div><b>'+title+'</b><small>План '+d.par+' · подсказки '+(2-d.clues)+'</small></div>')
  h.line(this.prompt(now))
  h.control(keyCap('WASD','наклон')+keyCap('Пробел','согласие')+keyCap(d.count===3?'1 2 3':'1 2','зажим')+keyCap('Z','назад')+keyCap('F','подсказка'))
 }
 time(h,now){
  const {a}=this.m,ready=a.phase==='ready'
  h.time(ready?'Старт':a.data.clearAt?'Открыто':'Охрана',a.end-now+999,false,!ready&&a.end-now<17000&&!a.data.clearAt)
  h.count(now,'К делу!')
 }
}
const liveCount=a=>a.members.filter(y=>!y.offline&&!y.left).length
