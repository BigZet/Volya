import {equipped} from './rescueRules'
import {travel} from './homingRules'
import {sites,dist} from './shared'
import {I,K,sub,btn,title,toast} from './ui'
import {fieldProgress,sightings,landmark,altars} from './reserveRules'

const todo=o=>sightings.filter((q,i)=>o.observed[i]<3).map(v=>v.id)
const card=(a,b)=>'<div class="row">'+btn('journal','notebook-tabs','В дневник')+btn('close','wind',a,'gold')+'</div>'
export function reserve(g){
 function objective(){
   const s=g.s
   if(s.zone!==2)return
   const o=s.reserve
   if(s.finished)return ['Вольная стая','Исследуйте заповедник вместе. В путешествие можно вернуться через U.',[]]
   if(!o.nest)return ['В сердце долины','Найдите большое гнездо у водопада.',['tree']]
   if(!o.shrine)return ['Сквозь водопад','Нырните сквозь левую завесу воды и осмотрите лицо на стене.',['rune']]
   const n=fieldProgress(o)
   if(n<3)return ['Голоса в лесу  ·  '+n+'/3','Сделайте по три снимка на полевые камеры. В поисках можно разделиться.',todo(o)]
   if(!s.temple)return ['Острова  ·  '+o.island.stage+'/3','Откройте таблицы в храме. Другие птицы могут встать у соседних алтарей.',altars]
 }
 function journal(path){
   const s=g.s,o=s.reserve
   path.section('Вести из Старого сада','Дело Бруно')
   path('Покинутое гнездо','birdhouse','Ищите гнездо на стволе у протоки, там ещё тёплые перья.',o.nest,['tree'])
   path('Лик Солнца','sun','На рисунке Бруно отмечен проход сквозь водопад. Отыщите его за капоком.',o.shrine,['rune'])
   for(let [i,q] of sightings.entries()){
     path(q.name+'  ·  '+o.observed[i]+'/3','aperture','В объективе — '+q.nameBird.toLowerCase()+'. W и S меняют масштаб. A и D наводят резкость. На последнем кадре попросите друга крикнуть рядом.',o.observed[i]===3,[q.id])
   }
   path('Мосты Солнца  ·  '+o.island.stage+'/3','landmark','Эти три птицы принесли подвески от алтарей в храме. Восстановите путь по островам.',s.temple,altars)
   g.rescue.journal(path)
   g.homing.journal(path)
   path.section('У самого синего моря','Для всей стаи')
   path('Ловля в лагуне','fish','Прокатитесь по южному побережью и поищите рыбу на тёплом пирсе.',s.alley.fishList.some(i=>i>=6),['reefRod'])
 }
 function facts(arcs){
   const s=g.s,o=s.reserve
   if(o?.nest)arcs.push(['Тёплые перья','У гнезда на капоке нашли разорванный конверт. Краска ещё не высохла. «Я должен помочь одной малышке. Спросите у Солнца».'])
   if(o?.shrine)arcs.push(['Три голоса','Под водой скрыт каменный рельеф. На нём три птицы, и каждая держит в клюве знак. Установленные смотрителем фотоловушки ещё работают.'])
   if(o)for(let i=0;i<3;i++)if(o.observed[i]===3)arcs.push([sightings[i].nick,sightings[i].motif])
   g.rescue.facts(arcs)
   g.homing.facts(arcs)
 }
 function panel(id){
   if(id==='nestCard')return [title('feather','Гнездо ещё тёплое','Старый сад · письмо Бруно')+
    '<p>«Вы успели! Я бы слетал за вами сам, но тут кое-кто потерял маму. Этой крохе даже на нижнюю ветку без помощи не забраться».</p>'+
    '<p>«У меня за спиной прямо сейчас шумит вода. Спросите у Солнца, куда я полетел».</p>'+
    '<p class="caption">Вместо подписи — две маленькие горы, как на рисунке у маяка.</p>'+card('К водопаду'),'medium']
   if(id==='sunFace')return [title('sun','Три подвески','За водопадом')+
    '<p>Кто-то оставил рисунок в расщелине прямо под каменным лицом. Три птицы унесли подвески из храма. Без них карту не прочитать.</p>'+
    '<p>На веранде, у тёплого причала и на вершине храма стоят полевые камеры. Снимите каждую птицу в трёх позах. Вдвоём можно разделиться или помочь друг другу, позвав птицу.</p>'+
    card('На поиски'),'medium']
 }
 function hide(id){
   if(g.s.zone!==2)return
   const o=g.s.reserve
   if(id==='highNest'&&(!equipped(o)||o.stops>0))return true
   if(id.startsWith('rest')&&id!=='rest'+o.stops)return true
   if(id==='tideBook'&&!g.s.temple)return true
   if((id==='northLog'||id==='tideArch')&&!o.log)return true
   if(altars.includes(id)&&fieldProgress(o)<3&&!g.track?.includes(id))return true
 }
 return {objective,journal,facts,panel,hide,brunoAt(){if(g.s.zone===2&&equipped(g.s.reserve))return travel(g.s.reserve,g.now(),true).p},busy:()=>g.field?.active(),verb(id){if(id==='tree'&&!g.s.finished)return 'Заглянуть в гнездо';if(id==='rune')return 'Осмотреть рельеф'}}
}
