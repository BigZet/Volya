import * as T from 'three'
import {I,K,safe,toast} from './ui'
import {sfx} from './sound'
import {V} from './geo'
import {clamp} from './shared'
import {banks,supplies,recipes,crewLabels,fish,rodPoint,tug,netCenter,okNet,powerAt,strike,schoolName,formatFish,resultTitles,resultHints} from './quayRules'
import {quayScene} from './quayScene'

const {max,min,abs,sin,round,ceil,floor}=Math
const {damp}=T.MathUtils
const pct=v=>clamp(v*100,0,100).toFixed(2)+'%'
const hold=new Set(['KeyE','Space'])
const left=new Set(['KeyA','ArrowLeft']),right=new Set(['KeyD','ArrowRight'])
export function quay(g){
 let w,scene,s,slot=-1,frameKey='',saved=null,tip=0,holding='',nextSound=0
 const ready=()=>s?.phase==='ready',busy=()=>!!w&&!!s&&slot>=0
 const send=(a,v)=>g.send({t:'angling',a,v})
 let steer={left:false,right:false,angle:0,net:0,power:0,prev:NaN,step:0}
 const hud=document.createElement('div')
 hud.className='quayHud'
 hud.hidden=true
 g.overlay.root.append(hud)
 const name=i=>safe(g.players.get(s?.ids?.[i])?.name||'Друг')
 const hasNet=()=>s?.ids[1]?slot===1:slot===0
 const turn=()=>slot===0&&(s.phase==='fight'||ready())||s.phase==='net'&&hasNet()
 const axis=()=>s.phase==='net'?'net':'angle'
 function clear(){
    leave();s=null;w=scene=null
 }
 function load(world){
    if(!banks[world.zone])return
    w=world;scene=quayScene(w)
 }
 function leave(){
    if(slot>=0&&g.flight){
       const f=g.flight
       f.fly=false;f.walk=false;f.dock=f.perched=f.seat=null;f.lean=0
       f.v.set(0,0,0);f.ignoreSeat=.32;g.rail=null
       f.pitch=-.221
       if(saved){f.yaw=f.heading=-banks[w.zone].sign*Math.PI*.5;f.energy=saved.energy}
       saved=null
    }
    slot=-1;hud.hidden=true;frameKey='';holding=''
    g.overlay.root.classList.remove('fishing')
    Object.assign(steer,{left:false,right:false,step:0,prev:NaN,angle:0,net:0,power:0})
 }
 function board(i){
    slot=i;g.keys.clear()
    const f=g.flight
    if(!saved)saved={energy:f.energy}
    f.reset(rodPoint(w.zone,i));g.rail=null
    f.heading=f.yaw=-banks[w.zone].sign*Math.PI*.5-(w.zone===2?.3:0)
    f.orbit=f.orbitPitch=0;f.freeAim=false
    steer.angle=s.aim;steer.net=s.hoop;steer.prev=NaN
    g.overlay.root.classList.add('fishing');hud.hidden=false;g.looked=true
    g.network()
 }
 function receive(m){
    if(m.t!=='quay')return
    if(!w||!g.active)return true
    const prev=s
    s=m.v
    if(!s||s.zone!==w.zone){leave();s=null;return true}
    const i=s.ids.indexOf(g.id)
    if(slot!==i){if(i<0)leave();else board(i)}
    const current=g.now()
    if(s.phase!==prev?.phase){
      const vol=busy()?1:clamp((8-g.flight.p.distanceTo(V(...banks[w.zone].deck)))/10,0,.56)
      const clip={cast:'line',wait:'water',strike:'nibble',fight:'reel',net:'water',result:s.result==='caught'?'power':'fail'}
      if(vol>.039&&clip[s.phase])sfx(clip[s.phase],0,vol)
      if(busy()){
        steer.step=0;steer.prev=NaN;steer.angle=s.aim;steer.net=s.hoop;steer.power=0
        if(s.phase==='cast'||s.phase==='net'||s.phase==='result')holding=''
        if(s.phase==='wait')tip=current+1367
        if(s.phase==='fight')nextSound=current+1112
      }
    }
    if(slot>0)steer.angle=s.aim
    if(!hasNet())steer.net=s.hoop
    if(!busy())return true
    if(prev&&s.misses>prev.misses)sfx('water')
    if(prev&&s.help>prev.help)sfx('bubbles')
    return true
 }
 function emit(force=false){
   if(!turn())return
   const u=steer[axis()]
   if(force||steer.prev!==u&&g.t>=steer.step){
     steer.step=g.t+.048;steer.prev=u;send('axis',Math.round(u*10000)*.0001)
   }
 }
 function pull(down,kind){
    if(!busy())return
    if(!down){
     if(holding===kind){emit(true);holding='';steer.power=0;send('release')}
     return true
    }
    if(holding)return true
    if(slot!==0&&s.phase==='fight'){
      send('help');return true
    }
    if(slot!==0&&!(s.phase==='net'&&hasNet()))return true
    if(ready())steer.power=g.now()
    emit(true);holding=kind;send('hit')
    return true
 }
 function pointer(e,down){
   if(!busy()||e.button!==0)return
   e.preventDefault()
   return pull(down,'click')
 }
 function key(e,down){
   if(!busy()||g.dialog)return
   const k=e.code
   if(['Escape','Enter','KeyH','KeyT'].includes(k)||e.altKey||e.metaKey||e.ctrlKey)return
   e.preventDefault()
   if(e.repeat)return true
   if(left.has(k))steer.left=down
   else if(right.has(k))steer.right=down
   else if(hold.has(k))pull(down,k)
   else if(k==='KeyR'&&down)send('quit')
   else if(k==='KeyQ'&&down&&ready()&&!slot)send('lure')
   else if(k==='KeyF'&&down){
      if(slot>0&&s.phase==='fight')send('help')
      else if(!slot&&(ready()||s.phase==='result'))send('give')
   }
   return true
 }
 function peck(){
    if(!busy())return
    pull(true,'beak');g.later(()=>pull(false,'beak'),ready()?844:294);return true
 }
 function before(dt){
    if(!busy())return
    const f=g.flight
    f.walk=f.fly=f.fast=false;f.lean=f.land=f.glide=0
    f.heading=f.yaw=-banks[w.zone].sign*Math.PI*.5-(w.zone===2?.3:0)-steer.angle*.34
    f.pitch=damp(f.pitch,-.354-.031*sin(g.t*6.1),9,dt)
    f.drive.look=damp(f.drive.look||0,0,15,dt)
    f.drive.strideSpeed=f.drive.cruise=f.drive.brake=0
    f.energy=min(1,f.energy+dt*.088)
    if(turn()){
      const key=axis(),speed=ready()?.566:s.phase==='fight'?2.766:2.183
      steer[key]=clamp(steer[key]+dt*speed*(Number(steer.right)-Number(steer.left)),ready()?-.456:-1,ready()?.486:1)
      emit()
    }
    return true
 }
 function camera(dt){
    if(!busy())return
    g.flight.subject=true
    scene.view(g.cam,s,g,dt)
 }
 function template(){
    const first=slot===0
    const role=first&&s.ids.length===1?'Соло':crewLabels[slot]
    const bank=banks[w.zone]
    const withCast=ready()
    let n=recipes[s.lure],count=g.stats.bag[supplies[s.lure]]||0
    let bait=n[0]+(s.lure&&first?' × '+count:'')
    const helpers=s.ids.length>1
    const head='<header>'+I('fish',22)+'<strong>'+bank.caption+'</strong><span>'+role+'</span></header>'
    const row=first?helpers?'У сачка '+name(1):'Друг может присоединиться на пирсе':'Удочка у '+name(0)+(slot>=2?' · Сачок у '+name(1):'')
    const extra=helpers&&first&&(ready()||s.phase==='result')?K('F')+' передать удочку':''
    const prize=s.phase==='result'&&s.result==='caught'
    let controls=K('R')+' встать'
    if(withCast&&first)controls+=K('Q')+' приманка'
    let content=''
    if(withCast){
      content+='<div class="quayBait">'+I(n[1],21)+'<div><b>'+bait+'</b><small>'+n[2]+'</small></div></div>'
    }
    if(prize){
      const j=s.catch
      content+='<div class="trophySize">'+I('scale',26)+formatFish(s.grams)+'</div>'
      if(s.newMax.includes(g.id))content+='<b class="quayRecord">'+I('medal',15)+' Личный рекорд</b>'
    }
    if(s.phase==='result'){
      let best=s.grams>0?fish[s.catch][0]:resultTitles[s.result]
      content+='<h2>'+best+'</h2><p class="quayReason">'+(prize?(s.caught+' порц. рыбы в рюкзаке. '):'')+resultHints[s.result]+'</p>'
    }
    const hunt=s.phase==='net'||s.phase==='fight'
    hud.innerHTML='<section class="outpost">'+head+'<div class="quayBody">'+content+'<h3></h3><p class="fishTip"></p><div class="quayFill"><i></i><b></b></div><div class="shrimp">'+I('users-round',16)+'<span>'+row+'</span></div></div><footer>'+controls+extra+'</footer></section>'+
     '<aside class="fishBattle" '+(hunt?'':'hidden')+'><div class="fishLead"><b></b><span></span></div><div class="fishTrack"><i></i><strong>'+I('fish',27)+'</strong><b></b></div><div class="fishLead fishStrain"><b>Натяжение</b><span></span></div><div class="lineStrain"><span></span></div></aside>'+
     '<div class="quayCue"><span></span></div>'
    const $=sel=>hud.querySelector(sel)
    hud.heading=$('h3');hud.tip=$('.fishTip')
    hud.fill=$('.quayFill');hud.stick=$('.quayFill i');hud.danger=$('.quayFill b')
    hud.cue=$('.quayCue')
    if(hunt){
      hud.chase=$('.fishTrack');hud.aim=$('.fishTrack b');hud.swimmer=$('.fishTrack strong');hud.sweet=$('.fishTrack i')
      hud.label=$('.fishLead b');hud.wait=$('.fishLead span')
      hud.tlabel=$('.fishStrain b');hud.force=$('.fishStrain span')
      hud.risk=$('.lineStrain span');hud.line=$('.lineStrain')
      hud.classList.toggle('hasHoop',s.phase==='net')
    }
 }
 const text=(el,t)=>{if(el.textContent!==t)el.textContent=t}
 function show(now){
    const me=slot===0,staff=s.ids.length>1,key=[s.phase,s.lure,slot,s.ids.join(),s.start].join('/')
    if(frameKey!==key){frameKey=key;template()}
    let title='',advice='',cue='',fill=-1,warn=false,good=false,ratio=0
    let cd=max(0,ceil((s.end-now)/1000))
    if(ready()){
      const charge=steer.power||s.charge
      const aim={...s,aim:steer.angle,charge:charge||now-864}
      const outcome=strike(aim,now)
      good=outcome.shoal>=0
      title=charge?(good?schoolName[outcome.shoal]:'Сила заброса'):me?'Выберите косяк':'Готовимся к забросу'
      advice=me?(charge?'Отпустите E, когда прицел попадёт в круг на воде.':'A и D — повернуть удочку. Удерживайте E для выбора дальности броска.'):'Рыбак целится. Когда рыба клюнет, помогите ему справиться с натяжением лески.'
      if(charge){fill=powerAt(now-charge);cue=good?(me?'Отпускайте!':'В цель!'):''}
      else cue=me?'A  /  D    Направление      ·      E    Замах':'Ждите заброса'
    }else if(s.phase==='cast'){
      title='Полетела!';advice='Дождитесь всплеска.'
    }else if(s.phase==='wait'){
      title='Тише, рыба рядом'
      if(s.lure===1)advice='Ждите, когда поплавок нырнёт. С наживкой у вас больше времени.'
      else advice='Не реагируйте на лёгкие тычки. Поплавок должен полностью уйти под воду.'
      if(now<tip)cue=s.cast.perfect?'Идеальный заброс':s.cast.shoal===-1?'Вне косяка':'Заброс в косяк'
      else cue=me?'Следите за поплавком':'Готовьтесь помогать'
    }else if(s.phase==='strike'){
      title='Клюёт!'
      advice=me?'Сразу нажмите E, чтобы подсечь.':'Сейчас напарник подсечёт рыбу.'
      fill=clamp((s.end-now)/(s.end-s.start),0,1)
      cue=me?'E   Подсечь!':'Клюёт!';warn=true
    }else if(s.phase==='fight'||s.phase==='net'){
      const net=s.phase==='net',side=net?netCenter(s,now):tug(s,now).side
      const stick=net?steer.net:steer.angle
      const ok=net?okNet({...s,hoop:stick},now):abs(stick-side)<.241
      const help=s.help>now,rest=max(0,ceil(((s.guests[g.id]||0)-now)/1000))
      const danger=s.strain>.834||s.strain<.158
      const support=slot>0
      good=ok&&!danger
      fill=s.line
      ratio=s.risk
      text(hud.label,net?'Совместите рыбу и сачок':'Ведите указатель за рыбой')
      text(hud.wait,net?cd+' с':round(s.line*100)+'%')
      text(hud.force,net?'Попытки   '+(3-s.misses)+'/3':s.strain>.834?'Ослабьте!':s.strain<.158?'Подтяните!':s.wind?'Тянем':'Отпускаем')
      text(hud.tlabel,net?(ok?'В сачке!':'Левее или правее'):'Натяжение')
      hud.line.hidden=net;hud.risk.style.left=pct(s.strain)
      hud.swimmer.style.left=pct(.5+side*.446);hud.aim.style.left=pct(.5+stick*.446)
      hud.sweet.style.left=pct(.5+stick*.446);hud.sweet.style.width=net?(help?'47.4%':'27.9%'):'21.55%'
      hud.chase.classList.toggle('onBeat',ok)
      if(net){
       title='Последний рывок'
       good=ok
       advice=hasNet()?'Двигайте сачок клавишами A и D. Нажмите E, когда рыба попадёт внутрь.':'Рыбу забирает '+(g.players.get(s.ids[1])?.name||'напарник')+'.'
       if(s.valid>now){title='Промах!';warn=true}
      }else if(support){
       title=help?'Рыба отвлеклась':rest?'Подкормка через '+rest+' с':'Помогите напарнику'
       advice='Нажмите F во время рывка рыбы. Будет легче вытянуть её и удержать леску.'+(slot===1?' Сачок за вами.':'')
       warn=danger&&!rest
      }else{
       title=help?'Стая помогает':s.strain>.816?'Отпустите E!':s.strain<.184?'Зажмите E!':'Подтягивайте к пирсу'
       advice='A и D — следите за рыбой. E — мотайте леску короткими рывками. Не выходите из зелёной зоны.'
       warn=danger
      }
      if(net&&hasNet()&&ok&&s.valid<=now)cue='E   Подхватить!'
      else if(!net&&support&&!rest&&danger)cue='F   Отвлечь рыбу'
      else if(!net&&!support&&danger)cue=s.strain>.83?'Ослабьте леску':'E   Наматывайте'
    }else if(s.phase==='result'){
      good=s.result==='caught'
      title=me?'E    Ещё один заброс':'Ждите решения рыбака'
      advice='Встанете с пирса через '+cd+' с.'
    }
    hud.classList.toggle('quayAlert',warn)
    hud.classList.toggle('quayOk',good&&!warn)
    text(hud.heading,title);text(hud.tip,advice)
    hud.fill.hidden=fill<0
    if(fill>=0){hud.stick.style.width=pct(fill);hud.danger.style.width=pct(ratio)}
    hud.cue.hidden=!cue;text(hud.cue.firstElementChild,cue)
 }
 function frame(dt){
    if(!scene)return
    const now=g.now()
    scene.frame(g,s,busy()?steer:null,dt)
    if(!busy())return
    if((g.dialog||!document.hasFocus()&&document.hidden)&&holding){pull(false,holding);steer.left=steer.right=false}
    if(now>nextSound&&s.phase==='fight'&&s.wind){nextSound=now+1149;sfx('reel',0,.59)}
    show(now)
 }
 function verb(id){
    if(w&&banks[w.zone].id===id)return s?'Помочь с рыбалкой':'Порыбачить'
 }
 function wheel(e){
   if(!busy())return
   e.preventDefault()
   if(ready()&&!slot)send('lure')
   return true
 }
 return {load,clear,frame,camera,before,receive,key,peck,pointer,verb,wheel,busy,debug:()=>s,destroy(){leave();hud.remove()}}
}
