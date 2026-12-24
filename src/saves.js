import {$,get,set,title,face,I,safe,mmss,toast,showBox} from './ui'
import {birds,zoneNames} from './shared'
import {levelOf} from './progression'

export function saves(){return get('travel',[]).filter(q=>q&&typeof q.name==='string'&&q.code&&q.token&&birds[q.bird])}
export function archive(net,g,force=false){
 if(!net?.token||!g?.s?.start||!g.stats)return
 let list=saves()
 const previous=list.find(q=>q.token===net.token)
 if(!force&&previous&&Date.now()-previous.time<14000&&previous.zone===g.s.zone&&!!previous.finished===!!g.s.finished&&previous.bird===g.b)return
 const meta={time:Date.now(),code:net.code,name:net.name||'Кеша',token:net.token,zone:g.s.zone,finished:g.s.finished,
 bird:g.b,skin:g.skin,level:levelOf(g.stats.xp),duration:Math.trunc(g.stats.played),open:g.s.open}
 list=list.filter(q=>q.token!==meta.token);list.unshift(meta)
 set('travel',list.slice(0,16))
}
export function notebooks(){
 const games=saves()
 const rows=games.map((d,i)=>{
   const stamp=new Date(d.time)
   let date=stamp.toLocaleDateString('ru-RU',{day:'numeric',month:'short'})+' · '+stamp.toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'})
   const name=d.finished?'Свободный полёт':d.open?zoneNames[d.zone]:'Клетка'
   return '<div class="record"><button data-do="load'+i+'">'+face(d.bird,'',d.skin)+'<div><strong>'+safe(d.name)+' · '+name+'</strong><small>'+date+' · '+Math.floor(d.duration/60)+' мин · ур. '+d.level+'</small></div><aside>'+safe(d.code)+'</aside>'+I('play',19)+'</button></div>'
 }).join('')
 showBox(title('book-marked','Путешествия','Сохранённые стаи')+'<div class="records">'+rows+'</div><p class="caption">Выберите птицу и продолжите с места остановки. Для друзей используйте пятизначный код комнаты. Прогресс и вещи привязаны к серверу, где создана стая.</p>','medium')
}
