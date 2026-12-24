import * as T from 'three'
import {animal,rook} from './wildActors'
import {streetProps} from './alleyProps'
import {V,TAU} from './geo'
import {sfx,azimuth} from './sound'
import {clamp,dist,sites} from './shared'
import {patios,crumbNow,feeding,district,insideYard,treats,unwrap,modeName} from './alleyRules'
import {I,K,safe,toast} from './ui'

const {hypot,sin,cos,min,max,abs,atan2}=Math
const {damp}=T.MathUtils
const actionName={
 crumbs:'Утащить сухари',fetch:'Сыграть с Пончиком',foilNest:'Осмотреть тайник Клары'
}
const sounds={cat:'meow',dog:'bark',crow:'crow'}
const keys=['crumbs','fetch']
const live=a=>a&&!a.end
const announce={
 caught:['Пончик поймал мяч!','bark'],goal:['Попадание!','power'],
 timeout:['Мяч можно держать 4 секунды.','fail'],outside:['Мяч улетел за ограду.','fail'],
 morsel:['Сухарь у вас!','peck'],panic:['Заметили! Дайте голубям успокоиться.','flurry'],
 dogPass:['Пас! Пончик сбился со следа.','catch'],hurl:['','ball']
}
export function alley(g){
 let w=null,packet,actors=[],props,holding=0,chargeKey=false,panelKey='',entered=0,results='',lastPop=0,notice=0,news='',shown=false,lureAt=0
 const hud=document.createElement('div')
 hud.className='yardHUD';hud.hidden=true
 g.overlay.root.append(hud)
 const active=()=>keys.map(k=>packet?.[k]).find(a=>a?.ids.includes(g.id))
 const busy=()=>!!live(active())
 const delayed=()=>g.party?.busy?.()||g.rides?.busy?.()||g.darkroom?.active?.()||g.quay?.busy?.()||g.case?.busy?.()
 const send=(a,data={})=>g.send({t:'street',a,...data})
 const charge=()=>holding?clamp((g.now()-holding)/1000,.085,.91):.42
 const info=(line,delay=1.8)=>{
    if(line&&line!==news||g.t>notice){notice=g.t+delay;news=line}
 }
 function clear(){
   w=props=packet=null;actors=[];entered=0;panelKey=results='';holding=notice=lureAt=0;hud.hidden=true;shown=false
 }
 function load(world){
   if(world.zone!==1)return
   w=world
   actors=district.map((d,i)=>{
     const bird=d.type==='crow'
     const actor=bird?rook(w,i):animal(w,d.type==='cat'?'tabby':'hound',i)
     const pos=V(d.x,d.y,d.z)
     actor.obj.position.copy(pos)
     actor.obj.rotation.y=d.yaw
     return {d,bird,actor,pos,angle:d.yaw,phase:i*.94,speed:0,state:'idle',focus:'',amp:0,step:0,next:6+i*1.68,lastPing:0}
   })
   props=streetProps(w)
 }
 function receive(m){
   if(m.t==='courtyard'){packet=m;return true}
   if(m.t==='act'&&m.a==='caught'){
    if(!w||!g.active)return true
    const who=g.players.get(m.id)
    const q=who?.actor?.obj.position
    if(!q)return true
    const me=m.id===g.id
    if(me||q.distanceTo(g.flight.p)<10)sfx(sounds[m.data.kind],0,me?.911:.456,azimuth(g,q))
    g.effects.burst(q,'puff',g.b,12,1.89)
    if(me){
     const f=g.flight,t=m.data.yaw
     f.dock=f.seat=f.perched=null
     f.v.set(4.71*sin(t),3.826,4.71*cos(t))
     f.ignoreSeat=.651;f.energy=max(.027,f.energy-.262)
     f.fly=true;f.land=0;f.grace=.23;f.glide=.341;f.queued=false
     f.drive.impact=.67
     g.overlay.flash()
     toast(m.data.name+' догоняет! Потеряны силы и немного еды.',m.data.kind==='cat'?'cat':m.data.kind==='dog'?'dog':'bird',2180)
    }
    return true
   }
   if(m.t!=='street')return
   if(!w||!g.active)return true
   const f=g.flight
   if(m.a==='watch'){
    g.overlay.label(m.name+' следит за вами. '+(m.mode==='crow'?'Уклоняйтесь вбок.':'Уходите вверх!'),2.41)
    sfx(sounds[m.mode],0,.68)
   }else if(m.a==='gone'){toast('Вы покинули площадку.','flag',1660)}
   else if(m.a==='closer'){info('Подлетите к кружку с сухариком.')}
   else if(m.a==='partner'){info('Пока вы отвлекаете, клюёт напарник.')}
   else if(announce[m.a]&&m.point){
     const [msg,sound]=announce[m.a],pt=V(...m.point)
     if(msg&&busy())info(msg,1.28)
     const vol=clamp(2.81/(f.p.distanceTo(pt)+.1),0,1)
     if(vol>.159){
      sfx(sound,g.b,vol*.78,azimuth(g,pt))
      if(m.a!=='hurl')g.effects.burst(pt,['caught','panic'].includes(m.a)?'puff':'sun',m.a==='goal'?2:0,9,2)
      if(m.a==='morsel'||m.a==='hurl')g.players.get(m.id)?.actor?.move('peck',g.t)
     }
   }
   return true
 }
 function throwBall(){
  if(active()?.held===g.id){
   g.network()
   send('hurl',{hold:charge(),yaw:g.flight.yaw,pitch:g.flight.pitch})
   g.lastPeck=g.t
  }
  chargeKey=false;holding=0
 }
 function bite(){
  if(g.t<lastPop+.216)return
  lastPop=g.lastPeck=g.t
  g.network();send('bite')
  g.actor?.move('peck',g.t)
 }
 function peck(){
  if(!w||!busy())return
  if(active().key==='fetch')throwBall()
  else bite()
  return true
 }
 function key(e,down){
   if(!w||!busy()||g.dialog||e.ctrlKey||e.altKey||e.metaKey)return
   let a=active(),k=e.code
   if(!['KeyE','KeyQ','KeyR','KeyO','KeyL','KeyB'].includes(k))return
   e.preventDefault()
   if(e.repeat)return true
   if(k==='KeyR'&&down){send('quit');return true}
   if(k!=='KeyE'){
    if(down)info('Сначала закончите игру или выйдите на R.')
    return true
   }
   if(a.key==='crumbs'){if(down)bite();return true}
   if(!down){if(chargeKey)throwBall();return true}
   if(a.held===g.id){chargeKey=true;holding=g.now()}
   else info('Коснитесь мяча, чтобы его подобрать.',1.316)
   return true
 }
 function actorStep({d,actor,bird,...unused},a,dt,now,where,slot){
   const [x,y,z,yaw,mode,focus,speed,free]=a
   const f=actors[slot],o=actor.obj,v=o.position
   const chasing=focus&&focus===g.id
   const inRange=where.distanceToSquared(v)<(bird?76:61)**2
   o.visible=inRange
   f.focus=focus;f.state=mode;f.free=free
   if(!inRange){v.set(x,y,z);return}
   f.pos.set(x,y,z)
   const abrupt=mode==='dive'||mode==='play'
   if(v.distanceToSquared(f.pos)>8.2)v.copy(f.pos)
   else v.lerp(f.pos,1-Math.exp(-(abrupt?32:17)*dt))
   f.angle+=unwrap(yaw-f.angle)*(1-Math.exp(-dt*(mode==='dive'?22:12)))
   o.rotation.y=f.angle
   let relative=where.clone().sub(v),distance=relative.length()
   const step=clamp(speed/(d.type==='dog'?1.376:.812),0,2)
   f.speed=damp(f.speed,step,15,dt)
   f.phase+=dt*(.083+(d.type==='dog'?10.27:12.485)*f.speed)
   let ready=mode==='charge'
   f.amp=damp(f.amp,ready?1:0,22,dt)
   const jumping=clamp((v.y-d.y)/.807,0,1)
   if(bird){
     const fly=v.y>d.y+.099||speed>1.87||mode==='dive'
     actor.step(dt,fly,mode==='dive',mode==='bait'||!fly&&sin(g.t*1.562)<-.46)
     o.rotation.z=fly?.013*sin(g.t*13):0
   }else{
     let turn=distance<3.43&&f.speed<1.2?unwrap(atan2(relative.x,relative.z)-f.angle):0
     actor.pose(g.t,dt,f.speed,f.phase,jumping,turn,!!focus)
     actor.shade.position.y=(d.y-v.y)/o.scale.x+.0045
     actor.shade.material.opacity=.597-.549*jumping
     actor.body.position.y=-.024*f.amp
     actor.body.rotation.x=-.071*f.amp
   }
   if(ready&&chasing&&now>f.lastPing+1680){
     f.lastPing=now
     g.overlay.label(bird?'В сторону!':'Прыжок! Вверх!',.778)
     sfx(sounds[d.type],1,.654,azimuth(g,v))
   }else if(distance<3.86&&g.t>f.next&&mode==='idle'){
     f.next=g.t+15.69+slot
     sfx(sounds[d.type],slot,.342,azimuth(g,v))
   }
 }
 function scoreHUD(a,now){
  const fetch=a.key==='fetch',q=g.flight.p
  const maxScore=fetch?5:6
  let done=!!a.end,read=(a.restart||a.start)-now,playing=!done&&read<0
  const colors=fetch?'#a2eed8':'#ffd070'
  if(panelKey!==a.key){
   panelKey=a.key
   hud.style.setProperty('--yard',colors)
   hud.innerHTML='<header>'+I(fetch?'dog':'wheat',22)+'<b>'+(fetch?'Дворовый кубок':'Тихий налёт')+'</b><time></time></header><div class="yardPoints"><strong></strong><i></i><em></em></div><div class="yardMeter"><i></i><b></b></div><h3></h3><p></p><footer></footer>'
   const children=hud.children
   hud.head=children[0].lastElementChild;hud.left=children[1].children[0];hud.team=children[1].children[1];hud.bad=children[1].children[2]
   hud.bar=children[2];hud.band=hud.bar.firstElementChild;hud.dot=hud.bar.lastElementChild
   hud.main=children[3];hud.desc=children[4];hud.footer=children[5]
   hud.footer.innerHTML=K('F')+' отвлечь '+K('R')+' выйти'
  }
  const txt=(node,s)=>{if(node.textContent!==s)node.textContent=s}
  txt(hud.head,Math.ceil(max(0,a.until-(a.end||now))/1000)+' с')
  txt(hud.left,(fetch?'Попадания  ':'Сухари  ')+a.score+' / '+maxScore)
  txt(hud.team,a.ids.length>1?(fetch?'Пасы  ':'Вместе  ')+a.team:'')
  txt(hud.bad,'Потери  '+a.mistakes+' / 3')
  let main,desc,meter=false
  let recoil=a.refresh>now?Math.ceil((a.refresh-now)/1000):0
  hud.footer.style.opacity=recoil?.66:1
  let accuracy=false
  if(done){
   main=a.won?(fetch?'Пончик доволен':'Сухари ваши!'):'Реванш?'
   desc=a.won?(fetch?'Латунная пуговица в рюкзаке.':'Получены три сухаря и две наживки.'):'Коснитесь площадки и сыграйте ещё раз.'
   if(results!==a.start){results=a.start;sfx(a.won?'power':'fail')}
  }else if(read>0){
    main='Старт через '+Math.ceil(read/1000)
    desc=fetch?'Доберитесь до мяча. Удерживайте E для броска в жёлтый след.':'Клюйте E, когда все опустят головы. Успейте за шесть ходов!'
  }else if(fetch){
   if(a.held===g.id){
    const t=max(0,4.26-(now-a.grabbed)*.001)
    main='Бросок за '+t.toFixed(1).replace('.',',')+' с'
    desc='Наведите дугу на отпечаток. Зажмите E для разгона и отпустите.'
    meter=true;hud.band.style.width=clamp(charge()/.812*100,4,100)+'%';hud.band.style.left='0%'
    hud.dot.style.left=clamp(charge()/.812,0,1)*100+'%'
   }else if(a.held){
    main='С мячом '+(g.players.get(a.held)?.name||'напарник')
    desc=recoil?'Летите под передачу. Крик через '+recoil+' с.':'Перехватите пас или отвлеките пса криком F.'
   }else{
    main='Подберите мяч'
    desc='Ловите на лету. Попадите броском в круг с лапой раньше Пончика.'
   }
   if(!insideYard(q.toArray(),.3)||q.y>6.211)main='Вернитесь на площадку!'
  }else{
    const d=dist(q.toArray(),crumbNow(a)),f=feeding(a,now),guide=a.guide===g.id
    if(a.panic>now){main='Голуби встревожены';desc='Подождите, пока стая вернётся.'}
    else if(f.distracted&&guide){main='Все смотрят на вас';desc='Напарнику пора клевать!'}
    else{
      accuracy=d<=1.02&&f.ok
      main=d>1.02?'Ближе к сухарю':f.ok?'Сейчас!   E':'Дождитесь паузы'
      desc=f.distracted?'Пока друг отвлекает голубей, клюйте E.':recoil?'Попадите белой чертой в полосу. Крик через '+recoil+' с.':'Клюйте E в зелёной зоне. Друг может отвлечь голубей с края площади.'
      meter=!f.distracted
      hud.band.style.width=2*f.half*100+'%';hud.band.style.left=(f.bait-f.half)*100+'%'
      hud.dot.style.left=f.u*100+'%'
    }
    if(hypot(q.x-2.5,q.z-3)>4.3||q.y>6.865)main='Вернитесь к голубям!'
  }
  if(g.t<notice&&playing)desc=news
  hud.classList.toggle('yardReady',accuracy)
  hud.bar.hidden=!meter
  txt(hud.main,main);txt(hud.desc,desc)
 }
 function frame(dt){
   if(!w||!packet)return
   const now=g.now(),p=g.flight.p,a=active()
   const close=!!a
   if(close!==shown){shown=close;hud.hidden=!shown;if(!shown){holding=0;panelKey=''}}
   for(let i=0;i<actors.length;i++)actorStep(actors[i],packet.foes[i],dt,now,p,i)
   props.frame(packet,now,g,dt,live(a)?a:null,charge())
   if(!a&&hypot(p.x-2.5,p.z-3)<4.549&&p.y<5.922&&g.t>lureAt){
    lureAt=g.t+14.09;sfx('pigeon',0,.632)
   }
   if(!a)return
   if(holding&&a.held!==g.id){holding=0;chargeKey=false}
   if(holding&&now-holding>=1246)throwBall()
   scoreHUD(a,now)
 }
 function scan(o,sense){
   if(!w||!packet||delayed())return
   const now=g.now(),a=active(),p=g.flight.p
   for(let {actor,d,state,focus}of actors){
     const pt=actor.obj.position
     if(p.distanceToSquared(pt)>112)continue
     let danger=focus===g.id
     let alert=state==='dive'||state==='charge'
     if(danger||sense||state==='bait'||state==='scared')o.pin('mob'+d.id,[pt.x,pt.y+(d.type==='dog'?1.086:d.type==='crow'?.496:.69),pt.z],danger?'triangle-alert':d.type==='crow'?'bird':d.type,d.name+(alert?'!':danger||sense?' · '+modeName[state]:''),alert?'alarm':danger?'marked':'tag',danger)
   }
   if(!a||a.end)return
   if(a.key==='crumbs'){
     const q=crumbNow(a),close=dist(p.toArray(),q)<=1.02
     if(!close||sense)o.pin('bun',[q[0],q[1]+.128,q[2]],'wheat','Сухарь','ring',true)
   }else{
     const q=treats[a.goal]
     o.pin('bowl',[q[0],q[1]+.423,q[2]],'goal','Бросок','ring',true)
     if(!a.held)o.pin('rubber',[a.ball.p[0],a.ball.p[1]+.257,a.ball.p[2]],'circle-dot','Мяч','marked',true)
   }
 }
 function verb(id){
   if(!w||!actionName[id])return
   if(id==='crumbs'||id==='fetch')return live(packet?.[id])?'Вступить в игру':actionName[id]
   return actionName[id]
 }
 return {load,clear,frame,scan,receive,key,peck,verb,busy,actors:()=>actors,debug:()=>packet,destroy:()=>hud.remove()}
}
