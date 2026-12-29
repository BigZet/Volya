import {I,K,safe} from './ui'
import {chapter,paint,clock,rank,booklet,glyphs,species,pennants,caches,bells,coordinate,depth,PI,TAU,
 near,delta,heading,clamp,along,add,distance,horizontal,length,nowSeconds,pulleys,cableGoal,parcel,runGates,
 fitsScan,lineGap} from './diveRules'
import {latchNear,eyelet,liftDelay} from './diveTowing'
import {frameFish,resident} from './diveFishLogic'
import {trimZone} from './divePhysics'
import {samplePoint,senders} from './diveChart'
import {prowler,current} from './diveSound'
const {abs}=Math
const mint='#89f3d9',gold='#ffd07e',ink='#e6ece8',red='#ff9979'
export const digit=n=>n.toFixed(1).replace('.',',')
export const metres=n=>(n<10?digit(n):Math.round(n))+' м'
export const percent=v=>Math.round(clamp(v)*100)+'%'
export const meter=(v,warning=false)=>'<div class="dvBar'+(warning?' dvWarn':'')+'"><i style="width:'+percent(v)+'"></i></div>'
const keys=(...entries)=>entries.map(([key,label])=>'<span>'+K(key)+' '+label+'</span>').join('')
const part=(ic,label,word='')=>'<span>'+I(ic,15)+label+(word?'<b>'+word+'</b>':'')+'</span>'
const nearFirst=q=>(a,b)=>distance(a.q,q)-distance(b.q,q)
const room=(q,k,n)=>abs(n-q[k])
const actor=(s,id)=>s.crew.find(w=>w.id===id)
const ownName=(d,id)=>safe(actor(d,id)?.name||'Борт')
const correct=(u,q,deltaY=0)=>{
 const dif=delta(heading(u.q,q),u.yaw)
 const dy=q[1]+deltaY-u.q[1]
 const r=horizontal(u.q,q)
 if(Math.abs(dif)>.428&&r>1.17)return K(dif>0?'A':'D')+(dif>0?' Левее':' Правее')
 if(Math.abs(dy)>.821&&r<5.13)return dy>0?K('Пробел')+' Выше':K('X')+' Глубже'
 if(r>1.42)return K('W')+' Вперёд'
 if(Math.abs(dy)>.48)return dy>0?K('Пробел')+' Выше':K('X')+' Глубже'
 return K('Z')+' Замрите'
}

export function helmReadings(d,u,now){
 const pressure=depth(u.q)
 const moving=length(u.v)
 const label=u.brake?'Стоп':u.turbo?'Турбо':u.hot>now?'Нагрев':'Заряд'
 const icon=u.brake?'anchor':u.turbo?'bolt':u.hot>now?'triangle-alert':'fuel'
 const charge=label+' · '+percent(u.charge)
 const title='<span style="--boat:'+paint(u.slot)+'">'+I('ship-wheel',17)+' Борт 0'+(u.slot+1)+'</span>'
 const telemetry='<div>'+part('waves','Глубина',digit(pressure)+' м')+part('gauge','Ход',digit(moving)+' м/с')+'</div>'
 const battery='<footer class="'+(u.hot>now?'dvDanger':'')+'">'+part(icon,charge)+meter(u.charge,u.hot>now)+'</footer>'
 return '<header>'+title+part('timer',clock(now-d.started))+'</header>'+telemetry+battery
}

export function actionKeys(d,u,mode){
 const hot=d.phase==='free'?[['F','Поиск'],['R','Снимок']]:d.phase==='bottles'&&d.marks.length<3?[['F','Эхолот']]:
  u.line?.type==='cargo'?[['R / G','Трос'],['Q','Бросить']]:u.line?.type==='capstan'?[['Q','Отпустить']]:[['Q','Магнит']]
 return keys(['WASD','Руль'],['Пробел','Вверх'],['X','Вниз'],['Z','Стоп'],...hot,
  ['Tab','Карта'],['V',mode===1?'Селфи':mode===2?'За бортом':'Рубка'],['J',d.trip?'Атлас':'Журнал'])
}

export function makeOrder(d,u,now,atlas=false){
 const n=d.marks.length,a=u.line,q=u.q,chapterId=chapter(d.phase)
 const marks=[]
 const latch=latchNear(d,u,now)
 let task='',cue='',extra='',bar='',hazard=false,calibration='',target=null
 function mark(q,icon,text='',color=gold,prime=false,offset=.42,tag=''){
  const dest={q,icon,text,color,prime,offset,tag}
  if(prime)target=dest
  marks.push(dest)
 }
 if(d.phase==='bottles'){
  const count=d.bottles.filter(b=>b.found).length
  if(n<3){
   const ready=fitsScan(d.marks,q,d.hard)
   const gap=n===1?(d.hard?6.14:4.29):d.hard?4.07:2.791
   const range=n===1?horizontal(q,d.marks[0].q):n===2?lineGap(d.marks[0].q,d.marks[1].q,q):gap
   const suggested=samplePoint(d,u)
   extra='Замеры · '+n+' / 3'
   const first=d.crew.filter(v=>!v.offline).length>1?'Эхолот есть на каждом борту. Кто начнёт?':'Щёлкните эхолотом прямо у пристани. Потом идите прямо на W.'
   task=!n?first:ready?'Достаточно далеко. Отметьте новую точку эхолотом.':n===1?'Идите вперёд. Для второго замера нужно отойти ещё на '+metres(Math.max(0,gap-range))+'.':
    'Уйдите вбок от линии замеров ещё на '+metres(Math.max(0,gap-range))+'. Вместе точки должны дать треугольник.'
   if(suggested)mark(suggested,'radar','Замер '+(n+1),mint,true,.12)
   cue=ready?(u.sonar>now?I('radio',17)+' Эхо · '+digit((u.sonar-now)/1000)+' с':K('F')+' Эхолот · замер '+(n+1)):
    suggested?correct(u,suggested):K('Tab')+' Открыть карту'
   if(n)bar=meter(range/gap)
  }else{
   const bottles=d.bottles.filter(b=>!b.found&&b.q&&b.on<=now).sort(nearFirst(q))
   const pick=bottles.find(v=>!v.who)
   for(const b of bottles){
    const focus=a?b.who===u.id:b===pick
    const icon=b.who?'anchor':'mail'
    mark(b.q,icon,focus||atlas?'Письмо '+rank(b.i):'',b.who?mint:senders[b.i],focus,.432)
   }
   extra='Письма · '+count+' / '+d.bottles.length
   if(a){
    const b=d.bottles[a.i],rise=q[1]-b.q[1]-.183
    const straight=rise/Math.max(.05,Math.hypot(rise,horizontal(q,b.q)))>(d.hard?.82:.646)
    const sideways=!straight&&horizontal(q,b.q)>1.71
    hazard=a.fray>.13
    task=hazard?'Трос сейчас лопнет! Вернитесь к бутылке.':sideways?'Подойдите ближе по горизонтали. Трос должен смотреть вниз.':
     b.work>.19?'Держите натяжение. Горлышко уже выходит из песка.':'Всплывайте и выбирайте трос. Тяните вертикально.'
    cue=hazard||sideways?correct(u,b.q,1.81):K('Пробел')+' + '+K('R')+' Тянуть'
    bar=meter(b.work,hazard)
   }else if(!pick){
    task=bottles.length?'Стая тянет почту. Можно подождать над палубой «Дубка».':'Ловим отражения от стекла. Смотрите на карту.'
   }else if(latch){
    task='Магнит поймает горлышко. Затем всплывайте с зажатым R.'
    cue=K('Q')+' Подцепить письмо '+rank(latch.i)
   }else{
    task='Подойдите к любой бутылке на дне ближе чем на три метра. Над ней легче тянуть.'
    cue=correct(u,pick.q,1.37)
   }
  }
 }
 if(d.phase==='chase'){
  const [k,site,bell]=d.answer,f=d.fish
  const gap=distance(q,f.q),ready=f.calm>now
  const who=species[k].name
  extra=caches[site].name+' · Звон '+rank(bell)
  mark(f.q,'key-round',who,ready?mint:gold,true,.722)
  if(ready&&f.bell){
   task=latch?'Быстро снимайте ключ с колечка!':f.bell.who===u.id?'Рыбка плывёт к звону. Стойте на месте, затем заберите ключ магнитом.':
    ownName(d,f.bell.who)+' подал сигнал. Перехватите рыбку с ключом.'
   cue=latch?K('Q')+' Забрать ключ':distance(f.bell.q,q)<1.132?K('Z')+' Ждать рыбку':correct(u,f.q)
   bar=meter((f.calm-now)/(d.hard?5039:7593))
   if(distance(f.bell.q,q)>1.83)mark(f.bell.q,'bell','Звон',mint,false,.11)
  }else{
   task=gap>9.713?'Разыщите рыбку у тайника. Подойдите на девять метров, чтобы звон был слышен.':
    'Приманите рыбку. Мы выяснили, что нужен '+bells[bell].toLowerCase()+' колокол.'
   cue=gap>9.713?correct(u,f.q):K(''+(bell+1))+' Позвонить · '+rank(bell)
  }
 }
 if(d.phase==='turn'){
  const own=a?.type==='capstan'?d.wheels[a.i]:null
  const choices=d.wheels.filter(w=>!w.open&&!w.who).sort((a,b)=>distance(q,pulleys[a.i].q)-distance(q,pulleys[b.i].q))
  const pick=own||choices[0]
  extra='Палуба · '+d.wheels.filter(w=>w.open).length+' / 2'
  for(const w of d.wheels)if(!w.open){
   const p=pulleys[w.i]
   mark(p.q,'settings',p.name,w.who?mint:gold,w===pick,.3)
  }
  if(own){
   const zone=trimZone(d.hard),desired=own.sign>0?'A':'D',below=own.drift<0
   const good=abs(own.drift)<=zone
   const val=own.spin/cableGoal(d.hard)
   extra=pulleys[own.i].name+' · '+percent(val)
   hazard=!good||own.phase<0
   task=!good?'Верните метку в зелёную полосу. Храповик удержит оборот.':own.phase<0?'В другую сторону! Сейчас трос разматывается.':
    'Огибайте ось. Удерживайте глубину в зелёной полосе.'
   cue=good?K(desired)+' Крутить · '+percent(val):below?K('Пробел')+' Всплывайте':K('X')+' Глубже'
   const left=percent(.5-zone*.23)
   calibration='<div class="dvTrim"><span>'+K('X')+'</span><div><i style="left:'+left+';right:'+left+'"></i><b style="left:'+percent(.5-own.drift*.23)+'"></b></div><span>'+K('Пробел')+'</span></div>'
   bar=meter(val,own.phase<0)
  }else if(pick){
   task='Две лебёдки на палубе поднимут створки трюма. Над каждой можно кружить отдельно.'
   cue=latch?K('Q')+' Зацепиться · '+pulleys[latch.i].name:correct(u,pulleys[pick.i].q)
  }else task='Обе лебёдки заняты. Дождитесь открытия люка над серединой палубы.'
 }
 if(d.phase==='raising'){
  const course=runGates(d.hard,d.tide),cargo=d.cargo,goal=course[cargo.gate]
  const towing=a?.type==='cargo',go=goal?.q
  extra='Груз · '+cargo.gate+' / '+course.length
  if(goal)mark(go,'circle-dashed',goal.name,gold,towing,.05)
  const lifted=cargo.liftedBy.length
  mark(cargo.q,'package','Чемодан',mint,!towing,.683)
  if(!towing){
   const above=cargo.gate===0&&horizontal(q,parcel)>1.263
   const waiting=now-d.at<liftDelay
   task=waiting?'Открываем люк. Подойдите к центру палубы.':lifted?'Помогите тащить. Чемодан можно держать несколькими тросами сразу.':
    above?'Сначала встаньте над люком у середины палубы. Потом нырните к посылке.':'Приблизьтесь к посылке на три метра. Наведите магнит сверху.'
   cue=latch?K('Q')+' Зацепить чемодан':above?correct(u,add(parcel,[0,4.747,0])):correct(u,cargo.q,1.757)
  }else if(goal){
   const dy=go[1]-cargo.q[1],above=dy>.64,below=dy<-.64,flat=horizontal(cargo.q,go)
   const height=abs(dy)<.281?'Высота верная':(dy>.01?'Выше на ':'Глубже на ')+metres(abs(dy))
   extra=goal.name+' · '+(cargo.gate+1)+' / '+course.length
   hazard=a.fray>.164
   task=hazard?'Трос трётся о препятствие. Сблизьтесь с грузом или ослабьте трос на G.':
    cargo.gate===0?'Тяните строго вверх. Дождитесь, пока чемодан пройдёт через верхнее кольцо.':
    'Ведите через ворота сам чемодан. '+height+'.'
   cue=hazard?K('G')+' Ослабить трос':cargo.gate===0&&flat<1.53?K('Пробел')+' + '+K('R')+' Всплыть':
    flat<2.66&&above?K('Пробел')+' Выше':flat<2.66&&below?K('X')+' Глубже':
    correct(u,go,1.545)
   calibration='<div class="dvCable">'+part('anchor',digit(a.rest)+' м')+part('package',metres(distance(cargo.q,go)))+part('users-round','Тросы '+lifted)+'</div>'
   bar=meter(hazard?a.fray:a.load,hazard)
  }
 }
 if(d.phase==='free'){
  const caught=d.album.filter(v=>v.by).length
  const group=d.album.filter(v=>!v.by).map(v=>({i:v.i,...resident(v.i,nowSeconds(d,now))})).sort(nearFirst(q))
  const focus=frameFish(u,d,now)
  const i=focus?.i??group[0]?.i
  const flash=d.crew.some(v=>!v.offline&&v.sonar>now-3468)
  for(const fish of group)if(fish.i===i||flash||atlas){
   const animal=species[fish.i]
   mark(fish.q,'fish',animal.name,animal.color,fish.i===i,.824)
  }
  extra='Снимки · '+caught+' / 5'
  if(caught===5){
   task='Готово! Все пять соседей на месте. Посмотрите атлас и сохраните ваши снимки до выхода.'
   cue=K('J')+' Бортовой атлас'
  }else if(focus){
   const {r,front,height,fish,ready}=focus
   const title=species[i].name
   const shot=u.frame>0
   task=ready?title+' в кадре. Держите спуск на R, тормоз на Z поможет не дрейфовать.':
    r<1.347?'Слишком близко. Дайте задний ход, чтобы в объектив попал и хвост.':
    r>=6.123?'Идите ближе к рыбке, но не спугните её.':height>=2.391?'Почти у цели. Сравняйте глубину с рыбкой.':
    front>=.544?'Поверните батискаф носом к рыбке.':length(u.v)>=1.531?'Погасите скорость на Z.':'Смените угол. Что-то перекрывает кадр.'
   cue=ready?K('Z')+' + '+K('R')+' Снять · '+title:r<1.347?K('S')+' Назад':correct(u,fish.q)
   if(ready||shot)bar=meter(u.frame)
  }else{
   task='Найдите рыбку и наведите на неё нос лодки. Нужен плавный ход на одной глубине.'
   cue=group.length?correct(u,group[0].q):K('F')+' Найти рыб'
  }
 }
 for(const v of d.crew){
  if(v.offline)continue
  if(v.id!==u.id&&distance(q,v.q)<18.713&&distance(q,v.q)>1.232)mark(v.q,'ship-wheel',v.name,paint(v.slot),false,1.234,'mate')
  if(v.flag){
   const {q:p,i}=v.flag
   mark(p,pennants[i][0],pennants[i][1],paint(v.slot),false,.97,'flag')
  }
 }
 const paw=prowler(d,now)
 if(paw.slam<0&&paw.slam>-2.017&&distance(q,paw.q)<12.284&&!u.line){
  hazard=true;cue=K('Z')+' Держитесь! Лапа у стекла'
 }
 const panel='<header>'+I(chapterId?.[2]||'anchor',17)+'<span>'+chapterId?.[1]+'</span><b>'+extra+'</b></header>'+
   '<p>'+task+'</p>'+calibration+bar
 return {marks,target,hazard,panel,cue}
}
