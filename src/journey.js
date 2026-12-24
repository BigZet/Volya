import {zoneNames} from './shared'
import {I,K,toast,title,btn,safe} from './ui'
import {refresh} from './dialogs'
import {sfx} from './sound'
const labels=['Дом смотрителя','Над Невой','Старый сад']
const icons=['house','ship-wheel','tree-palm']
const guides=[
 'Дособерите ключ, выручите мышей или пройдите другим путём.',
 'Рыбак на пирсе, коты за каналом и опустевший чердак.',
 'Дом на дереве, тёплая лагуна и проход за водопадом.'
]
export function journey(g){
 let stamp=''
 function panel(id){
   if(id!=='journey')return
   const s=g.s,t=s.trip,team=g.players.size>1,waiting=t&&!s.ready[g.id]
   const cards=zoneNames.map((name,i)=>{
     const locked=i>s.reached&&t?.to!==i,here=s.zone===i,selected=t?.to===i,ok=!here&&!locked&&(!t||selected&&waiting)
     const tip=locked?i===1?'Найдите выход из квартиры.':'Пройдите кольца и отыщите траулер «Заря».':i===0&&s.secret&&s.escape?.triple?'Покажите друзьям диафильм или сыграйте на проигрывателе.':guides[i]
     const verb=here?'Вы здесь':locked?'Закрыто':selected?s.ready[g.id]?'Вы готовы':'Летим!':team?'Предложить':'Лететь сюда'
     return '<button data-do="trip'+i+'" class="voyageCard '+(here?'here':locked?'closed':selected?'currentStop':'')+'" '+(ok?'':'disabled')+'>'+
      '<div class="voyageImage vPic'+i+'"><span>'+I(icons[i],16)+labels[i]+'</span></div>'+
      '<strong>'+name+'</strong><p>'+tip+'</p>'+
      '<b>'+I(here?'locate-fixed':locked?'lock-keyhole':selected?'check':'route',18)+verb+'</b></button>'
   }).join('')
   const voters=[...g.players.values()].map(x=>'<span class="'+(s.ready[x.id]?'in':'')+'">'+I(s.ready[x.id]?'check':'hourglass',16)+' '+safe(x.name)+'</span>').join('')
   const voting=t?'<div class="voyageDecision"><div><b>'+safe(t.name)+' предлагает перелёт · '+zoneNames[t.to]+'</b><div class="voyageCrew">'+voters+'</div></div>'+btn('stopJourney','x','Остаться')+'</div>':''
   const extra=s.legacyWin&&!s.band?'В этом сохранении открыты все места из прежнего путешествия. Начните поиски Бруно в Петербурге на почтамте.':team?'Перенесётся вся стая. Каждому нужно согласиться. Всё сделанное сохранится.':'Прогресс хранится в комнате. Сюда можно вернуться с друзьями.'
   stamp=signature()
   return [title('route','Перелёты','Карта путешествия · U')+'<div class="voyageCards">'+cards+'</div>'+voting+'<p class="caption">'+extra+'</p>','wide voyage']
 }
 function key(e,down){
   if(!down||e.repeat||g.story||e.altKey||e.metaKey||e.ctrlKey||g.dialog==='chat')return
   if(g.dialog==='journey'&&e.code==='KeyZ'&&g.s.trip){e.preventDefault();click('stopJourney');return true}
   if(e.code!=='KeyU'||g.dialog&&!['journey','pause','atlas','journal','win'].includes(g.dialog))return
   if(g.party.busy()||g.pitch.busy()||g.town.busy()||g.mount||g.darkroom.active?.())return
   e.preventDefault()
   if(g.dialog==='journey')g.dismiss()
   else g.show('journey')
   return true
 }
 function click(id){
   if(id==='journey'){g.show('journey');return true}
   if(id==='stopJourney'){g.send({t:'stay'});g.dismiss();return true}
   if(g.dialog!=='journey'||!/^trip[012]$/.test(id))return
   g.send({t:'journey',to:+id.at(-1)});g.dismiss();return true
 }
 function signature(){return [g.s.depart,...Object.keys(g.s.ready),g.s.reached,g.players.size].join('|')}
 function frame(){
   if(g.dialog==='journey'&&stamp!==signature())refresh(g)
 }
 function ready(){
   if(g.s.legacyWin&&!g.s.band&&g.s.zone===2&&g.t<5)toast('С возвращением! Исследуйте лес или нажмите U для перелёта в Петербург.','route',8300)
 }
 function state(prev){
   if(g.s.reached===2&&prev.reached!==2&&g.s.zone===1)sfx('catch')
 }
 return {panel,key,frame,click,ready,state}
}
