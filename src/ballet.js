import {V} from './geo'
import {toast} from './ui'
import {sfx} from './sound'
import {axis,hand,stage,gate,pointTo,overRiver,sweep,orbit} from './balletRules'
import {smoke,displayArt} from './balletArt'
import {readyStunt} from './stunts'

export function ballet(g){
 const pointer=window.matchMedia('(pointer: coarse)').matches
 const badge=document.createElement('div')
 badge.className='airshow';badge.hidden=true
 g.overlay.root.append(badge)
 let routine=null,cast=[],art=null,trails=[],stamp='',tipUntil=0,started=false,glad=0,deckTime=0
 const titles=['Первая бочка','Отражение','Венок','По воде','Свеча','Поклон','Аплодисменты!']
 const active=()=>routine&&routine.i<6
 const exclusive=()=>g.dialog||g.story||g.mount||g.party?.busy()||g.town?.busy()||g.trapeze?.busy?.()||g.raid?.busy?.()
 function clear(){
  art=null;trails=[];cast=[];routine=null;stamp='';badge.hidden=true
  started=false;glad=tipUntil=deckTime=0
 }
 function load(w){if(w.zone===1)art=displayArt(w)}
 function key(e,down){
  if(!down||!/^Digit[1-4]$/.test(e.code)||e.altKey||e.ctrlKey||e.metaKey||exclusive()||g.s.depart)return
  if(g.rides?.painting?.()||e.code!=='Digit4'&&g.rides?.serving?.())return
  const k=+e.code[5]
  if(k===4&&g.s.zone!==1)return
  e.preventDefault()
  if(e.repeat)return true
  const f=g.flight
  if(k===4){g.network();g.send({t:'ballet'});return true}
  if(!f||!g.s.zone&&(!g.s.open||f.caged))return
  const failure=readyStunt(f,k)
  if(failure)g.overlay.label(failure,1.63)
  else if(failure===null){g.didRoll=true;g.network()}
  return true
 }
 function receive(m){
  if(m.t!=='ballet')return
  if(m.show){
   cast=m.show
   for(const t of trails)t.hide()
   if(cast.length&&!cast.some(([id])=>id===g.id)&&!started&&g.s.zone===1){
    started=true
    g.overlay.label('Стая рисует фигуры над Невой. 4 — присоединиться к балету.',3.43)
   }
  }
  if(m.pilot!==undefined){
   if(m.pilot&&m.pilot.i===0&&!active())g.overlay.label('Летите к первой ленте. На подлёте нажмите '+(m.pilot.lane?3:1)+'.',3.31)
   routine=m.pilot
   if(!routine)badge.hidden=true
  }
  if(m.duet){
   sfx('catch')
   toast(m.duet==='wreath'?'Двойная спираль! Каждый пролетел полкруга.':'Зеркальная пара! Бочки навстречу друг другу.','users-round')
  }
  if(m.hit||m.final){
   if(m.loc&&g.active&&g.flight.p.distanceTo(V(...m.loc))<62){
    g.effects.burst(V(...m.loc),'sun',g.b,28,2.4)
    if(m.final){
     for(const k of [-1,1])g.effects.burst(V(...stage).add(V(1,3,k*3.1)),'sun',2,27,3.8)
    }
   }
   if(m.hit===g.id||m.final===g.id){
    glad=g.t+.982;sfx(m.final?'catch':'ring',g.b,.77)
    if(m.final)g.overlay.label('Программа исполнена! В гардеробе появился шлем «Стрижи».',4.52)
   }
  }
  return true
 }
 function objective(){
  if(!active()||g.s.zone!==1)return
  const {i,lane}=routine
  const sign=hand(lane,i)
  const desc=i<2?'Держите W. На входе в ленту нажмите '+(sign>0?'1 для бочки влево':'3 для бочки вправо')+'.':
   ['Облетите столб на ¾ круга в радиусе 4–16 м, на высоте 9–30 м. В паре хватит двух встречных полукругов.',
    'Прижмите W и X у поверхности Невы между мостами. Пройдите 15 м на лапах, держите скорость.',
    'На скорости у воды нажмите 2 и наберите 2,3 м. Начните ниже 6 м между мостами.',
    'Вернитесь на «Китъ». Наведитесь на палубу и сядьте на неё с Z.'][i-2]
  return [(i+1)+' / 6   '+titles[i],desc,[]]
 }
 function frame(dt){
  if(!g.active)return
  const f=g.flight,p=f.p,city=g.s.zone===1
  f.balletShot=city&&active()&&f.fly
  const free=!exclusive()
  if(art){
   art(free?routine:null,g.now()*.001)
   for(let j=0;j<cast.length;j++){
    const [id,lane]=cast[j]
    const q=g.players.get(id)
    const trace=trails[j]??=smoke(g.world,lane)
    const visible=q&&(id!==g.id||f.subject)&&(id===g.id?f.fly:!!(q.flags&1))&&(id===g.id||q.goal.distanceTo(p)<142)
    trace.draw(q,g.t,visible)
   }
  }
  if(!free||!city||pointer){badge.hidden=true;return}
  const dx=p.x-stage[0],dz=p.z-stage[2]
  const close=dx*dx+dz*dz<110&&Math.abs(p.y-stage[1])<8.48
  let text='',bar=0,key='',row=''
  if(active()){
   const {i,m,lane,partner}=routine
   const target=pointTo(i,lane)
   const range=Math.round(p.distanceTo(V(...target)))
   const wind=hand(lane,i)
   key=i<2?wind>0?'1':'3':i===2?'W':i===3?'W X':i===4?'2':'Z'
   text=i<2?(wind>0?'Бочка влево':'Бочка вправо')+' · '+range+' м':
   i===2?Math.round(m*.01*orbit*180/Math.PI)+'° / 270°':
   i===3?'След · '+(m*sweep*.01).toFixed(1)+' м':
   i===4?'Свеча · '+(m*.0227).toFixed(1)+' м':'Сесть на «Китъ» · '+range+' м'
   row=(partner?'Дуэт':'Балет')+' · '+(lane?'лазурь':'коралл')+' · 4 выход'
   bar=m/100
  }else if(close){key='4';text='Балет над Невой';row='6 фигур   ·   Соло и в паре';deckTime+=dt}
  else if(!started&&overRiver(p.toArray())&&f.fly&&p.y>8){
   started=true;tipUntil=g.t+6.6
  }
  if(!text&&g.t<tipUntil&&!g.didRoll){key='4';text='Балет над Невой';row='1 и 3 — бочки  ·  2 — свеча'}
  badge.hidden=!text
  if(text){
   const next=key+text+row
   if(stamp!==next){
    stamp=next
    badge.innerHTML='<kbd>'+key+'</kbd><span><small>'+row+'</small><b>'+text+'</b></span><i></i>'
   }
   badge.style.setProperty('--extent',Math.max(0,Math.min(1,bar))*100+'%')
   badge.classList.toggle('scored',glad>g.t)
   badge.classList.toggle('azure',!!(active()&&routine.lane))
  }
 }
 function scan(overlay,sense){
  if(g.s.zone!==1||exclusive())return
  const f=g.flight,p=f.p
  if(!active()){
   const radius=p.distanceTo(V(...stage))
   if(sense&&radius<57||radius>9&&radius<28&&f.fly)overlay.pin('ballet',stage,'feather','Китъ  ·  4', 'marked')
   return
  }
  let {i,lane}=routine
  let pos=pointTo(i,lane),label=i<2?hand(lane,i)>0?'1 · влево':'3 · вправо':i===2?'Вираж':i===5?'Дирижабль':'Нева'
  if(i===2){
   const radius=Math.hypot(p.x-axis[0],p.z-axis[2])
   if(radius<17&&p.y>8&&p.y<31){
    label=radius<3.86?'Чуть дальше':'Держите круг'
    if(radius>4.032&&!sense)return
   }else if(p.y<9)label='Поднимитесь'
   else if(p.y>30)label='Снижайтесь'
  }else if((i===4||i===3)&&overRiver(p.toArray())&&p.y<6.87)return
  if(i===5)pos=[stage[0]+1.026,stage[1]+.19,stage[2]]
  const dist=p.distanceTo(V(...pos))
  if(i<2&&dist<5.4)return
  if(dist>1.34)overlay.pin('ballet',pos,'feather',label+' · '+Math.round(dist)+' м','ring',true)
 }
 return {key,load,clear,receive,frame,objective,scan}
}
