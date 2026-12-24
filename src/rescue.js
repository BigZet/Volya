import {I,K,sub,btn,title} from './ui'
import {sfx} from './sound'
import {V} from './geo'
import {sites} from './shared'
import {cords,equipped,fallTime,basket} from './rescueRules'
import {recoveryScenery} from './rescueArt'
import {tuner} from './tuner'
const outer=(x,y)=>Math.round(x*10)/10+' м'
const end=(o,label)=>'<div class="row">'+btn('journal','book-open','К записям')+btn('close','wind',label||'В путь','gold')+'</div>'
export function rescue(g){
 const radio=tuner(g)
 let art=null
 const data=()=>g.s.reserve
 function load(w){if(w.zone===2)art=recoveryScenery(w)}
 function clear(){art=null}
 function closeTo(id){
   return g.flight.p.distanceTo(V(...sites[id].pos))
 }
 function journal(path){
   const s=g.s,o=s.reserve
   path.section('Чужой позывной','Спасательная экспедиция')
   path('Полевой дневник','book-open','На столе в домике на дереве есть бортовые записи смотрителя. Узнайте, куда спешил Бруно.',o.log,['tideBook'])
   path('На дежурстве','backpack','К югу от лагуны из воды торчит каменная арка. Разберитесь, как достать спасательную сумку из-под свода.',o.sling,['tideArch'])
   path('Я вас слышу  ·  '+(o.transmit?3:o.receiver.stage)+'/3','radio-tower','Подлетите к гроту с северной стороны и найдите радио под картой. Подстройте волну и разберите голос Бруно.',o.transmit,['northLog'])
 }
 function objective(){
   const s=g.s,o=s.reserve
   if(s.zone!==2||s.finished||!s.temple||equipped(o))return
   if(!o.log)return ['Полевой дневник','В домике на дереве под лампой лежат записи смотрителя.',['tideBook']]
   const south=!o.sling,north=!o.transmit
   const nearby=closeTo('tideArch')<32
   if(south&&nearby&&o.opened){
      if(o.drop)return ['Ловите сумку','Пройдите низко над водой возле сумки. Летите с зажатой S, чтобы замедлиться.',[]]
      const count=cords.filter((_,i)=>o.straps>>i&1).length
      return ['Под аркой  ·  '+count+'/3','Найдите три узла под сводом. Подлетите вплотную и клюньте мышью или P.',[]]
   }
   if(north&&(closeTo('northLog')<37||!south))return ['Маяк-17  ·  '+o.receiver.stage+'/3','Облетите гору. Вход в грот с севера, за радиомачтой. Приёмник на столе под картой.',['northLog']]
   if(south&&(!north||nearby))return ['Спасательный пост','Загляните в ящик наверху каменной арки.',['tideArch']]
   return ['Разделите поиски','У моря осталась сумка спасателей. Под северным перевалом работает радио.',['northLog','tideArch']]
 }
 function facts(arcs){
   const o=data()
   if(o.log)arcs.push(['Запись смотрителя','Бруно учился у спасателей. Кольцо № 17 — его позывной. Позавчера он заметил пропажу Плюши и ушёл за ней в туман.'])
   if(o.sling)arcs.push(['Сумка спасателей','На боку сумки приклеено крошечное золотое перо. Теперь у нас есть грелка для птенца.'])
   if(o.transmit)arcs.push(['Приём!','Бруно и Плюша на вершине над станцией. Поднимайтесь к флагу. Птенец не решается слететь к маме в долину.'])
 }
 function panel(id){
   const o=data()
   if(id==='tidePage')return [title('book-open','Записи смотрителя','Фёдор Климов · пост № 17')+
     '<p>«Позавчера Плюша полетела за мамой, но налетел туман. Как же она замёрзла за ночь… Бруно нашёл её по крику и всё время сидит рядом. Слышал их с перевала».</p>'+
     '<p>«На двоих одно перо и то моё! Напарники нужны. Пусть один достанет <b>сумку с грелкой на юге</b>. Второй поймает позывной Бруно на <b>северной станции</b>. Вход в грот за мачтой».</p>'+
     '<p class="caption">Помочь можно и в одиночку. Летите в любую сторону, когда будете готовы.</p>'+end(o,'На поиски'),'medium']
   if(id==='untie')return [title('backpack','Спасательная сумка','Морской пост · распоряжение дежурного')+
     '<p>«Если начался прилив, тяните за красную ленту. Если она оборвалась, теперь это ваша проблема».</p>'+
     '<p><b>Лента оборвалась.</b> Три верёвки удерживают сумку под сводом. Подлетите к цветным петлям и клюньте каждую. '+K('P')+' или левая кнопка мыши.</p>'+
     '<p>Сумка упадёт на воду. Пролетите над ней вплотную и подхватите лапками. Один игрок может ловить, пока другой развязывает узлы.</p>'+end(o,'К стропам'),'medium']
   if(id==='rescueBag')return [title('backpack','Сумка у нас','Морской пост')+
     '<p>Грелка уцелела, меховая подкладка сухая. Для слётка в самый раз.</p>'+end(o,o.transmit?'На перевал':'К приёмнику'),'medium']
   return radio.panel(id)
 }
 function scan(hud,sense){
   const o=data()
   if(g.s.zone!==2||!o.opened||o.sling||g.story||g.dialog||g.party.busy()||g.field.active()||g.darkroom.active()||closeTo('tideArch')>39)return
   const f=g.flight,now=g.now()
   if(o.drop){
     const p=basket(o.drop,now),dist=f.p.distanceTo(V(...p))
     hud.pin('lifeBag',p,'backpack',dist<2?'Летите ниже':'Сумка  ·  '+outer(dist),'ring',true)
     return
   }
   let list=cords.map(({p,name},i)=>({p,name,i,d:f.p.distanceTo(V(...p))})).filter(a=>!(o.straps>>a.i&1)).sort((a,b)=>a.d-b.d)
   for(let {p,name,d,i} of list)hud.pin('knot'+i,p,'scissors',d<1.6?'P  ·  Перекусить':name+'  ·  '+outer(d),d<1.6?'landing':'ring',i===list[0].i)
 }
 function state(prev){
   radio.state(prev)
   const o=data(),b=prev.reserve
   if(g.s.zone!==2||!b||!g.flight)return
   if(o.log&&!b.log&&g.track?.includes('tideBook'))g.track=null
   if(o.transmit&&!b.transmit&&g.track?.includes('northLog'))g.track=null
   if(o.opened&&!b.opened&&g.track?.includes('tideArch'))g.track=null
   if(o.sling&&!b.sling&&closeTo('tideArch')<31){
     g.effects.burst(V(...basket(o.drop,g.now())),'sun',1,24,1.62);sfx('catch')
   }
   if(b.straps!==o.straps&&closeTo('tideArch')<33){
      const index=cords.findIndex((_,i)=>((b.straps^o.straps)>>i)&1)
      if(index>=0)g.effects.burst(V(...cords[index].p),'sun',g.b,12,1.04)
      sfx('peck')
   }
 }
 function frame(dt){
   if(!art)return
   art(g,data(),g.now())
   radio.frame()
 }
 function verb(id){
   if(id==='tideBook')return 'Раскрыть дневник'
   if(id==='northLog')return data().transmit?'Вспомнить позывной':'Включить приёмник'
   if(id==='tideArch')return 'Прочесть инструкцию'
 }
 return {...radio,load,clear,frame,objective,journal,facts,scan,state,panel,verb}
}
