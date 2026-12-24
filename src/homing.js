import {I,K,btn,sub,title,safe,mmss} from './ui'
import {V} from './geo'
import {sfx} from './sound'
import {homingCast} from './homingArt'
import {travel,tasks,segment,seats,signNames,signIcons,signKeys,restNames,perchAt,airFrame,route,tutorTurn} from './homingRules'
import {equipped} from './rescueRules'
import {distance} from './reserveRules'

const {sin,cos}=Math
const away=m=>m>9?Math.round(m)+' м':m.toFixed(1).replace('.',',')+' м'
const logId=k=>k===seats?'tree':k?'rest'+k:'highNest'
const lessonKey=(n,ic,k)=>'<span class="birdSign '+k+'">'+(ic?I(ic,21):'')+'<b>'+n+'</b></span>'
function legend(){
 return Object.keys(signNames).map(k=>'<div>'+I(signIcons[k],23)+'<span>'+signNames[k]+'</span>'+K(signKeys[k])+'</div>').join('')
}
export function homing(g){
  let actors,root,line='',seenNew=0,snap='',remembered=0
  let cheerAt=0,endOnce=false
  const data=()=>g.s.reserve
  const ending=()=>g.s.zone===2&&g.dialog==='win'&&g.s.finished
  const meeting=()=>g.s.zone===2&&g.dialog==='plush'
  const engaged=()=>g.s.zone===2&&!g.s.finished&&equipped(data())
  const at=point=>g.flight.p.distanceTo(V(...point))
  const myClass=o=>o.train===1&&o.tutors.includes(g.id)
  const site=o=>perchAt(o.stops)
  const target=o=>o.stops<seats&&(o.departed||o.train===2&&!o.calm)&&o.stops>=0?o.stops+1:o.stops
  function load(w){
     if(w.zone!==2)return
     actors=homingCast(w)
     root=document.createElement('div')
     root.id='underWing';root.hidden=true;g.overlay.root.appendChild(root)
  }
  function clear(){
     actors?.clear();actors=null
     root?.remove();root=null;line='';snap='';endOnce=false
  }
  function journal(path){
    const o=data()
    path.section('Первый полёт Плюши','Финал')
    path('Вызов принят','bird','Слетку холодно. С двумя находками поднимитесь на вершину над радиостанцией. Присядьте рядом с Бруно и начните урок.',o.train,['highNest'])
    path('Мы понимаем друг друга  ·  '+o.lesson+'/3','heart','Запомните последовательность знаков Плюши и повторите по очереди. Можно сесть вместе или дать уроки одному.',o.train===2,['highNest'])
    path('Перелёт  ·  '+o.stops+'/'+seats,'wind','Сядьте у красного флажка и позовите на F. Летите с Плюшей. В каждой половине перелёта ей нужен один зов в радиусе десяти метров. Не успели — пригладьте перья на C рядом с ней.',o.stops===seats,[logId(o.stops)])
    path('Воссоединение','birdhouse','Закончите перелёт и позовите маму Плюши у её родного гнезда на капоке.',g.s.finished,['tree'])
  }
  function facts(arcs){
    const o=data()
    if(o.train)arcs.push(['Плюша','Друзья Бруно нашлись. Плюша — маленький неразлучник. Она повторяет за мамой все движения. Трижды правильно ответьте ей, чтобы она узнала в вас своих.'])
    if(o.train===2)arcs.push(['От флажка к флажку','Старая спасательная тропа до капока. Теперь на каждой стоянке хватает места всей стае. Держитесь возле Плюши, ей это впервые.'])
    if(g.s.finished)arcs.push(['У нас получилось','На снегу больше никто не ждёт помощи. Северная станция замолчала, а у водопада спорят, кто сегодня собирает маракуйю. Бруно зовёт всех на ветку.'])
  }
  function objective(){
    if(!engaged())return
    const o=data(),k=o.stops
    if(!o.train)return ['Флажок на вершине','Гнездо прямо над гротом. Облетите гору, сядьте у края и поговорите с Бруно.',['highNest']]
    if(o.train===1){
       const learn=myClass(o)
       return ['Родной язык  ·  '+(o.lesson+1)+'/3',learn?'Запомните жесты Плюши. Когда она закончит, повторите их по порядку.':'Сядьте рядом и нажмите E. Можно помогать по очереди.',['highNest']]
    }
    if(o.departed)return ['Под крылом  ·  '+(k+1)+'/'+seats,'Летите с Плюшей. Отзывайтесь на F дважды за перелёт.',[]]
    if(o.calm)return ['Передышка','Сядьте у флажка и почистите перья на C. Плюша повторит за вами и успокоится.',[logId(k)]]
    if(k===seats)return ['Наконец дома','Сядьте в гнезде и позовите маму Плюши на F.',['tree']]
    const next=restNames[k+1]
    const departure=!g.flight.fly&&at(site(o))<3.12?'Позовите Плюшу на F.':'Сядьте рядом с Плюшей и позовите на F.'
    return [restNames[k]+'  ·  '+k+'/'+seats,departure+' Следующая остановка — '+next+'.',[logId(k)]]
  }
  function scan(hud,sense){
    if(!engaged()||g.story||g.dialog||g.party.busy()||g.darkroom.active()||g.field.active())return
    const o=data(),k=o.stops
    if(o.train!==2)return
    if(o.departed){
       const now=g.now(),pt=travel(o,now).p,d=at(pt)
       const next=perchAt(k+1)
       if(at(next)>2){
         const target=next.slice();target[1]+=1.442
         hud.pin('comeHome',target,'flag-triangle-right',restNames[k+1],'primary',true)
       }
       if(d>.83){
          const tag=pt.slice();tag[1]+=.268+Math.min(2,d*.074)
          hud.pin('littleOne',tag,'heart',d<12?'Плюша  ·  '+away(d):away(d),'ring',true)
       }
    }else if(at(site(o))<4.51&&k<seats){
       const q=perchAt(k+1);q[1]+=.69
       hud.pin('takeoff',q,'flag-triangle-right',restNames[k+1],'tag',false)
    }
  }
  function show(html,kind){
     if(!root)return
     root.hidden=!html
     if(line!==html){
       root.innerHTML=html;line=html;root.className=kind
     }
  }
  function listen(o,now){
     const view=segment(o,now),plan=tasks(o.seed,o.lesson)
     const turn=tutorTurn(o),mine=turn===g.id
     const can=mine&&!view.demo
     const name=safe(g.players.get(turn)?.name||'Напарник')
     const mode=view.demo?view.act?signNames[view.act]:'Смотрите на Плюшу':!mine?'Отвечает '+name:'Ваш ответ'
     const index=view.demo?view.n:o.gesture
     const pin=plan.map((a,i)=>{
       const active=i===index
       const after=i<index&&!view.demo
       const visible=after||active&&view.demo||o.errors>=3&&can&&active
       let html=visible?signKeys[a]:after?'✓':(i+1)
       return lessonKey(html,visible?signIcons[a]:null,(active?'now ':'')+(after?'hit ':''))
     }).join('')
     const keys=Object.keys(signNames).map(a=>K(signKeys[a])+' '+signNames[a]).join(' &nbsp; ')
     return '<strong>'+I(view.demo?'eye':mine?'bird':'users',20)+mode+'</strong><div class="speakKeys">'+pin+'</div>'+
       '<small>'+keys+' &nbsp; '+K('E')+' Ещё раз</small>'
  }
  function beforeMotion(o,now){
     const k=o.stops
     if(o.departed){
       const a=airFrame(o,now)
       if(a.t<=0)return ['<strong>'+I('wind',20)+' Взлёт через '+Math.ceil((o.departed-now)/1000)+'</strong><small>Взлетайте за Плюшей. Смотрите на метку с сердечком.</small>','rise']
       const q=travel(o,now),near=at(q.p)<10
       const i=a.phase
       let waiting=!a.open?'Заход на посадку':!g.flight.fly?'Взлетайте':!near?'Подлетите ближе':o.echoes[i]?(i===1?'Садимся':'Ждите второй знак'):'Позовите на F'
       if(a.t<.1)waiting='Набирайте высоту'
       return ['<strong>'+I('heart',20)+waiting+'</strong><div class="callLine">'+[0,1].map(j=>'<i class="'+(o.echoes[j]?'ok':j===i?'at':'')+'">'+I(o.echoes[j]?'check':'audio-lines',17)+' '+(j+1)+'</i>').join('')+'</div><div class="echoTime"><b style="width:'+Math.round(Math.min(1,Math.max(0,a.t))*100)+'%"></b></div>','soar']
     }
     if(at(site(o))<3.12){
       const land=g.flight.fly
       return ['<strong>'+I(land?'arrow-down':o.calm?'feather':'audio-lines',21)+(land?'Сядьте рядом на Z':o.calm?'Пригладьте перья на C':k===seats?'Позовите маму на F':'Позовите Плюшу на F')+'</strong><small>'+(land?'Наведите взгляд на край гнезда или перекладину.':o.calm?'Плюша восстановит силы.':k===seats?'Это был её первый большой перелёт.':'В воздухе позовите её ещё дважды. Держитесь в пределах 10 м.')+'</small>','rest']
     }
  }
  function frame(dt){
    if(!actors)return
    const o=data(),now=g.now()
    actors.frame(g,dt,o,now,ending())
    if(ending()||meeting()){
       for(const p of g.players.values())if(p.actor){
          p.actor.obj.visible=false
          if(p.shade)p.shade.visible=false
       }
       if(g.bill)g.bill.visible=false
       if(!endOnce&&ending()){actors.cheer(g);endOnce=true}
    }else endOnce=false
    if(!engaged()||g.story||g.dialog||g.field.active()||g.darkroom.active()||g.party.busy()){show('');return}
    if(myClass(o)){show(listen(o,now),'teach');return}
    if(o.train===2){
      const talk=beforeMotion(o,now)
      if(talk){show(...talk);return}
    }
    show('')
  }
  function state(prev){
    const o=data(),p=prev?.reserve
    if(g.s.zone!==2||!p||!g.flight)return
    if(equipped(o)&&!equipped(p)&&g.track?.some(x=>['northLog','tideArch'].includes(x)))g.track=null
    if(o.train!==p.train&&o.train===2&&g.track?.includes('highNest'))g.track=null
    if(o.stops!==p.stops){
      if(g.track?.includes(logId(p.stops)))g.track=null
      if(at(site(o))<16)sfx('step',2,.72)
    }
    if(!g.s.finished&&o.lesson!==p.lesson){
       if(at(route[0])<11){
         actors?.cheer(g)
         const pt=V(...perchAt(0));pt.y+=.139
         g.effects?.burst(pt,'heart',2,8,.56);sfx('catch',2,.41)
       }
    }else if(p.gesture<o.gesture&&o.tutors.includes(g.id)){sfx('power',2,.16)}
    if(o.departed&&o.echoes.filter(Boolean).length>p.echoes.filter(Boolean).length){
       let p=travel(o,g.now()).p
       if(at(p)<16){sfx('call',2,.43);g.effects?.burst(V(...p),'heart',2,3,.61)}
    }
  }
  function welcome(){
     return [title('bird','Первый полёт Плюши','Бруно · кольцо № 17')+
       '<p>«Слушайте, она перестала дрожать! Сумка с тёплой подкладкой — гениально. Только Плюша пока боится лететь с незнакомцами».</p>'+
       '<p><b>Дайте ей знак.</b> Плюша покажет движения. Когда она закончит, повторите их по памяти. Если рядом друзья, пригласите их сесть и нажать '+K('E')+'. Отвечайте по очереди.</p>'+
       '<div class="courtLegend">'+legend()+'</div><p class="caption">Нужно три удачных ответа. На месте можно попросить повтор на E.</p>'+
       btn('plushBegin','heart','Познакомиться','gold'),'familyPanel']
  }
  function victory(){
     const s=g.s,o=s.reserve
     const stats=[[o.bestCalls+'/12','Зов в полёте'],[o.island.best.reduce((v,k)=>v+k[0],0),'Ходов в храме'],[o.homeCrew.length,'Спасатели']]
     return [title('sun','На воле!','Вместе до капока  ·  '+mmss(s.end-s.start))+
      '<p>Мама обошла Плюшу кругом, поправила ей одно перо и наконец перестала ворчать. Бруно повесил свою рацию на ветку.</p>'+
      '<p>«Мы в расчёте. А если услышите в эфире семнадцатый — залетайте. Маракуйя за мной».</p>'+
      '<div class="flockStats">'+stats.map(([n,key])=>'<span><b>'+n+'</b><small>'+key+'</small></span>').join('')+'</div>'+
      '<p class="caption">Стая остаётся вместе. Сфотографируйте Бруно на O, сыграйте партию на L или вернитесь в Петербург на U.</p>'+
      '<div class="row">'+btn('continue','wind','Остаться в лесу','gold')+btn('journal','book-open','Дневник')+'</div>','familyPanel finished17']
  }
  function panel(id){
     if(id==='plush')return welcome()
     if(id==='win'&&ending())return victory()
  }
  function click(id){
     if(id!=='plushBegin')return
     g.dismiss();g.network();g.send({t:'tutor',a:'join'})
     return true
  }
  function camera(){
     if(!actors||!(ending()||meeting()))return
     const begin=meeting(),cam=g.cam
     const y=begin?33.339:6.47
     let angle=.16*sin(g.t*.237)
     let x=begin?-23.8:0,z=begin?-111:-10,sign=begin?1:-1
     const radius=begin?1.472:2.089
     cam.position.set(x-.19+radius*sin(angle),y+(begin?.378:.461),z+sign*radius*cos(angle))
     cam.fov=begin?35.4:35.5
     const shift=g.width<871?0:Math.min(1.13,g.width/g.height*.392)*(begin?.448:.727)
     cam.lookAt(x+(begin?-.27:-.08)+sign*shift,y+.172,z-.041)
     cam.updateProjectionMatrix()
     cam.updateMatrixWorld(true)
  }
  function verb(id){
    const o=data()
    if(id==='highNest')return o.train===1?o.tutors.includes(g.id)?'Показать жесты ещё раз':'Помочь Бруно':o.train===2?'Маршрут перелёта':'Поговорить с Бруно'
  }
  return {load,clear,facts,journal,panel,click,frame,state,camera,scan,objective,verb,cast:()=>actors}
}
