import {I,K,safe,face} from './ui'
import {gameName,gameColors,timeText,playerSort,timeRace,formatValue,cageLocked} from './partyRules.js'
import {clamp} from './partyTracks.js'
import {sfx} from './sound'

const html=(el,v='')=>{if(el._party!==v){el._party=v;el.innerHTML=v}}
const num=(el,value)=>{let v=''+value;if(el.textContent!==v)el.textContent=v}
export const keyCap=(k,word)=>'<span class="pButtonHint">'+K(k)+' '+word+'</span>'
export const metric=(icon,value,title='')=>'<span>'+I(icon,16)+'<strong>'+value+'</strong>'+(title?'<small>'+title+'</small>':'')+'</span>'
export class MatchHUD{
 constructor(m){
  this.m=m
  this.g=m.g
  this.root=this.g.overlay.root
  this.el=document.createElement('div')
  this.el.id='partyOverlay'
  this.el.innerHTML='<div class="pStatus"><span class="pEyebrow"></span><strong class="pMain"></strong><span class="pSubText"></span><div class="pGauge"><i></i></div></div>'+
    '<div class="pTimer"><i></i><strong></strong></div><div class="pStand"></div>'+
    '<div class="pStatusLine"></div><div class="pCross"></div><div class="pCue"></div><div class="pToast"></div>'+
    '<div class="pCockpit"><div class="pPilotNow"></div><div class="pMeters"></div></div>'+
    '<div class="pHelp"></div><button class="pOpen" data-do="party">'+K('L')+' Матч</button>'+
    '<div class="pDetail"></div>'
  this.el.hidden=true
  this.root.append(this.el)
  for(let cl of ['pStatus','pEyebrow','pMain','pSubText','pGauge','pTimer','pStand','pStatusLine','pCross','pCue','pToast','pCockpit','pPilotNow','pMeters','pHelp','pDetail'])this[cl]=this.el.querySelector('.'+cl)
  this.timerLabel=this.pTimer.firstChild
  this.timerValue=this.pTimer.lastChild
  this.offer=document.createElement('button')
  this.offer.className='pInvitation'
  this.offer.dataset.do='party'
  this.offer.hidden=true
  this.root.append(this.offer)
  this.showLink()
 }
 showLink(){
  const available=!cageLocked(this.g.s)
  let buttons=this.root.querySelector('.hotkeys')
  if(!buttons)return
  if(!buttons.querySelector('[data-do="party"]')){
   buttons.insertAdjacentHTML('beforeend','<button class="pPartyLink" data-do="party" title="Игры стаи">'+K('L')+' Игры</button>')
  }
  let el=buttons.querySelector('.pPartyLink')
  if(el)el.hidden=!available
 }
 invitation(){
  const {a,g,me}=this.m
  const lobby=a?.phase==='lobby'
  this.offer.hidden=!lobby
  if(!lobby)return
  const mode=gameName(a.mode),host=a.members.find(x=>x.id===a.host)
  const phrase=me?a.host===g.id?'Вы собираете стаю':'Вы в составе':safe(host?.name)+' зовёт играть'
  this.offer.style.setProperty('--tone',mode.tone)
  html(this.offer,I(mode.icon,21)+'<span><b>'+mode.name+' · '+a.members.length+'/'+g.players.size+'</b><small>'+phrase+'</small></span>'+K('L'))
 }
 start(){
  const {a}=this.m,mode=gameName(a.mode)
  this.el.hidden=false
  this.root.classList.add('party-playing')
  this.el.className='pIs-'+a.mode
  this.el.style.setProperty('--tone',mode.tone)
  for(let el of [this.pCue,this.pToast,this.pDetail,this.pCross,this.pStand]){
   el.getAnimations().forEach(x=>x.cancel());el._party=null;el.h=null;el.replaceChildren();el.hidden=false
  }
  this.last=-1;this.lastCountdown='';this.nextUpdate=0;this.flashAt=0;this.messageUntil=0;this.timerT=0
  html(this.pCue);html(this.pToast);html(this.pStatusLine);html(this.pDetail);html(this.pCross)
  this.pCross.className='pCross';this.pDetail.className='pDetail'
  this.pStatus.className='pStatus'
  this.pTimer.className='pTimer'
  this.g.overlay.root.classList.remove('hiddenUI')
  this.invitation()
 }
 stop(){
  this.el.hidden=true
  this.root.classList.remove('party-playing','party-blind','party-photo','party-quiet')
  for(let el of [this.pDetail,this.pToast,this.pStand,this.pCue,this.pCross]){el._party=null;html(el)}
  this.invitation()
 }
 toast(text,icon='sparkles',color='#ffe48b',duration=1300){
  if(!this.m.busy())return
  this.pToast.style.setProperty('--light',color)
  this.messageUntil=this.g.now()+duration
  html(this.pToast,I(icon,18)+' '+safe(text))
  this.pToast.getAnimations().forEach(a=>a.cancel())
  this.pToast.animate([{opacity:0,transform:'translate(-50%,8px)'},{opacity:1,transform:'translate(-50%,0)',offset:.11},{opacity:1,transform:'translate(-50%,0)',offset:.74},{opacity:0,transform:'translate(-50%,-11px)'}],{duration,fill:'forwards'})
 }
 time(word,ms,parts=false,red=false){
  const value=timeText(ms,parts)
  num(this.timerLabel,word);num(this.timerValue,value)
  this.pTimer.classList.toggle('red',red)
 }
 action(word,desc,pct,sub){
  const {a}=this.m,mode=gameName(a.mode)
  html(this.pEyebrow,I(mode.icon,16)+(sub||mode.name))
  num(this.pMain,word)
  html(this.pSubText,desc)
  this.pGauge.hidden=pct==null
  if(pct!=null)this.pGauge.firstChild.style.transform='scaleX('+clamp(pct)+')'
 }
 line(word){html(this.pStatusLine,word)}
 control(hints){html(this.pHelp,hints)}
 scores(value,tail=''){
  const {a,g}=this.m
  const rows=playerSort(a)
  html(this.pStand,rows.map((m,i)=>{
   const score=m.left||m.offline?'—':value?value(m):timeRace(a.mode)?m.time?timeText(m.time):m.score+'/'+a.data.total:formatValue(a.mode,m.score)
   return '<span class="'+(m.id===g.id?'own':'')+'" style="--pilot:'+gameColors[m.place%6]+'">'+
      '<i>'+(m.offline?I('signal',12):m.bot?I('cpu',12):i+1)+'</i><b>'+safe(m.name)+'</b><em>'+score+'</em></span>'
   }).join('')+tail)
 }
 count(now,label,headline=''){
  const a=this.m.a
  const n=a.phase==='ready'?Math.max(1,Math.ceil((a.end-now)/1000)):a.phase==='live'&&now-a.from<660?0:-1
  if(this.last===n)return
  this.last=n
  if(n===-1||n>3){html(this.pCue);return}
  if(n>0)sfx('switch',0,.66)
  else sfx('power',0,.8)
  html(this.pCue,'<span>'+(n||safe(label||'Старт!'))+'</span>'+(headline?'<b>'+safe(headline)+'</b>':''))
  this.pCue.getAnimations().forEach(a=>a.cancel())
  this.pCue.animate([{opacity:0,transform:'translate(-50%,-50%) scale(1.13)'},{opacity:1,transform:'translate(-50%,-50%) scale(1)',offset:.13},{opacity:1,transform:'translate(-50%,-50%) scale(.96)',offset:.63},{opacity:0,transform:'translate(-50%,-52%) scale(.82)'}],{duration:n?960:640,fill:'forwards'})
 }
 meter(now){
  const {g,a,me}=this.m,f=g.flight
  const pct=Math.ceil(f.energy*100)
  html(this.pPilotNow,face(g.b,'',g.skin)+'<div><strong>'+safe(me.name)+'</strong><div class="pEnergy"><i style="width:'+pct+'%"></i></div></div>')
  this.pPilotNow.classList.toggle('low',pct<20)
  let speed=Math.round(3.6*f.v.length()),height=Math.max(0,f.p.y)
  html(this.pMeters,metric('wind',speed,'км/ч')+metric('arrow-up',a.zone?Math.round(height):height.toFixed(1).replace('.',','),'м'))
 }
 update(now){
  if(now>this.nextUpdate){
   this.nextUpdate=now+85
   this.meter(now)
   this.m.game?.hud?.(this,now)
  }
  this.m.game?.time?.(this,now)
 }
 destroy(){this.el.remove();this.offer.remove()}
}
