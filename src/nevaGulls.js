import {V} from './geo'
import {K,I,toast} from './ui'
import {sfx,azimuth} from './sound'
import {cafe,gullNames,glazes,clip,readyPastry,kitchen,orderIndex,guestFor,wind,prepareShot} from './nevaGullRules'

const {min,max,ceil,round}=Math
const center=V(...cafe),ray=V(),tmp=V()
const clocks=sec=>Math.floor(sec/60)+'∶'+String(sec%60).padStart(2,'0')
const tip=(s,key,val)=>{if(s[key]!==val)s[key]=val}
function servicePanel(g){
 const tray=document.createElement('section')
 tray.className='pilot'
 tray.hidden=true
 tray.innerHTML='<div class="rideCard"><header>'+I('utensils',19)+'Пышки налету</header><div class="rideCount"></div><div class="rideMini"></div></div><div class="rideShout"></div><footer></footer>'
 g.overlay.root.appendChild(tray)
 const status=tray.querySelector('.rideCount'),mini=tray.querySelector('.rideMini'),keys=tray.querySelector('footer')
 const tag=tray.querySelector('.rideCard'),shout=tray.querySelector('.rideShout')
 tag.style.minWidth='min(234px,36vw)'
 tag.style.padding='12px 15px'
 let was=false,last='',until=0
 function toggle(on){
  if(was===on)return
  was=on;tray.hidden=!on
  if(!g.rides.busy())g.overlay.root.classList.toggle('onRide',on)
 }
 function say(msg,life=1.77){
  shout.textContent=msg
  until=g.t+life
  shout.classList.add('up')
 }
 function update(s,kind,holding,aiming,aimGood,charge,inShop,whistling,now){
  if(g.t>=until)shout.classList.remove('up')
  const left=ceil(max(0,(s?.until-now)*.001))||0
  const stamp=[left,kind,holding,aiming,aimGood,inShop,whistling,s?.next,s?.score,s?.end,s?.until].join(',')
  if(stamp!==last){
   last=stamp
   const over=s?.end,play=s&&!over,turn=play?s.turn:0
   const title=over?(s.win?'Смена закрыта!':'Время вышло'):(s?.until?(turn+1)+'/3  ·  '+clocks(left):'Девять заказов')
   tip(status,'textContent',title)
   const lines=glazes.map((pair,j)=>{
    const i=guestFor(turn,j),done=play&&s.fed[i],choose=kind===j
    const dye=done?'#89dfc6':pair[1]
    return '<div style="display:flex;align-items:center;gap:7px;line-height:1.75;color:'+dye+';opacity:'+(done?.59:1)+'"><b style="display:inline-grid;place-items:center;width:16px;height:16px;border-radius:50%;font-size:11px;background:'+dye+';color:#112423;box-shadow:'+(choose?'0 0 0 1px #193535,0 0 0 2px #fff':'none')+'">'+(done?'✓':j+1)+'</b>'+pair[0]+'<span style="color:#fff;margin-left:auto">'+gullNames[i]+'</span></div>'
   }).join('')
   const drift=wind(s)
   const weather=turn?(drift[0]>0?'→':'←')+'  '+Math.abs(drift[0]).toFixed(1).replace('.',','):'Штиль'
   let line=over?(s.score+' из 9 заказов  ·  '+(s.bonus?'Пасы и свист +'+s.bonus+' с':'До встречи!')):
    s?.next?(turn===2?'Все сыты!':'Следующая подача…'):
    aiming?(aimGood?'Отпускайте!':'Цельтесь чуть выше и на ход'):
    holding?'В клюве  ·  '+glazes[kind][0]:inShop?'Берите пышку с подноса':'Слетайте за пышкой или ловите пас'
   if(!over&&s?.until)line+='  ·  '+s.score+'/9'
   mini.innerHTML=(over?'':'<div style="font:700 13px Manrope;margin:8px 0">'+lines+'</div>')+
    (play&&!s.next?'<div style="display:flex;gap:10px;justify-content:space-between;font:750 11px Manrope;color:#b5dacf;letter-spacing:.5px;text-transform:uppercase"><span>'+weather+'</span><span>'+(whistling?'Свист через '+whistling+' с':'Свист готов')+'</span></div>':'')+
    '<p style="color:'+(aimGood?'#7bffcd':'#fff')+'">'+line+'</p>'+
    (aiming?'<div style="height:5px;border-radius:4px;background:#102527;margin-top:8px;overflow:hidden"><div class="gullForce" style="height:100%;background:'+(aimGood?'#63ffbf':'#ffce61')+';transform-origin:left"></div></div>':'')
   const hints=[]
   if(inShop)hints.push(K('1 2 3')+' Выбрать вкус')
   if(holding)hints.push(K('E')+' Зажмите, цельтесь и отпустите',K('ЛКМ')+' Сбросить')
   else if(inShop)hints.push(K('E')+' Взять пышку')
   else if(!over)hints.push('Подхватите пышку в полёте для +3 с')
   if(play)hints.push(K('F')+' Подозвать чайку')
   else if(!over)hints.push('·  Каждой чайке по три пышки')
   keys.hidden=!hints.length
   keys.innerHTML=hints.join('  ')
  }
  const bar=mini.querySelector('.gullForce')
  if(bar)bar.style.transform='scaleX('+clip(charge/.928)+')'
 }
 return {toggle,update,say,remove(){toggle(false);tray.remove()}}
}

export function gullCounter(g){
 let site=null,panel=null,s=null,visible=false,armed=0,fromTray=false,whistle=0,aimed,cry=0
 const send=(a,q={})=>g.send({t:'gulls',a,...q})
 const carrying=()=>s?.trays?.[g.id]
 const distance=()=>g.flight?.p?.distanceTo(center)??Infinity
 const inShop=()=>site&&!g.flight.fly&&kitchen(g.flight.p.toArray())
 const facing=()=>g.aimCam.getWorldDirection(ray).toArray()
 const ready=()=>s?.end&&g.now()<s.end+3248||s?.next
 const canAim=()=>!!site&&!ready()&&!g.dialog&&!g.story&&distance()<23.231
 const sound=(i,v=1)=>{
  const p=site?.poses[i]?.p
  if(!p||!g.flight)return
  const d=tmp.fromArray(p).distanceTo(g.flight.p)
  if(d<34)sfx('gull',i,v*min(.916,5.6/(1.3+d)),azimuth(g,tmp))
 }
 function begin(w){
  site=w.gulls
  if(!site)return
  panel=servicePanel(g)
  site.set(s)
  cry=g.t+2.3
 }
 function clear(){
  panel?.remove()
  panel=site=s=null;visible=fromTray=false;armed=whistle=0;aimed=undefined
 }
 function take(kind){
  if(!inShop()||kind<0||ready())return
  g.network();send('take',{kind})
 }
 function call(){
  if(!s||s.end||ready())return
  const now=g.now()
  if(now<whistle)return
  const kind=carrying()?.kind
  let i=kind!=null?guestFor(s.turn,kind):null
  if(i==null||s.fed[i]){
   let best=-2
   g.aimCam.getWorldDirection(ray)
   for(let j=0;j<3;j++){
    const p=site.poses[j]?.p
    if(!p||s.fed[j])continue
    const v=tmp.fromArray(p).sub(g.flight.p).normalize().dot(ray)
    if(v>best){i=j;best=v}
   }
  }
  if(i==null||s.fed[i])return
  if(now-(s.calls[i]?.t||0)<6066){panel.say(gullNames[i]+' уже слышит свист',.931);return}
  g.network();send('call',{i})
 }
 function peck(){
  if(!canAim())return
  if(carrying()){
   armed=0;send('leave')
   return true
  }
  if(!inShop())return
  take(readyPastry(g.flight.p.toArray()))
  return true
 }
 function key(e,down){
  const k=e.code
  if(k==='KeyE'&&!down&&armed){
   const charge=clip((g.now()-armed)*.001)
   armed=0
   if(canAim()&&carrying()&&(!fromTray||charge>.216)){
    g.network();send('serve',{charge,aim:facing()})
   }
   return true
  }
  if(!down||!site||g.dialog||g.story||e.altKey||e.ctrlKey||e.metaKey||!canAim())return
  if(k==='KeyE'&&(carrying()||inShop())){
   if(!e.repeat&&!armed){
    fromTray=!carrying()
    if(fromTray)take(readyPastry(g.flight.p.toArray()))
    armed=g.now()
   }
  }else if(/^Digit[123]$/.test(k)&&inShop()){
   if(!e.repeat)take(+k.at(-1)-1)
  }else if(k==='KeyF'&&s&&!s.end&&(carrying()||inShop()||s.until&&distance()<15.381)){
   if(!e.repeat)call()
  }else return
  e.preventDefault();return true
 }
 function receive(m){
  if(m.a==='hall'){
   s=m.s
   site?.set(s)
   return true
  }
  if(!s)return true
  const near=distance()<23.481
  if(m.a==='whistle'){
   s.calls[m.i]=m.call
   if(m.call.id===g.id)whistle=m.call.t+4533
   sound(m.i,.734)
  }
  if(m.a==='toss'){
   s.toss.push(m.shot)
   delete s.trays[m.shot.from]
   s.until=m.until
   if(near)sfx('line',0,.192)
  }
  if(m.id)s.toss=s.toss.filter(q=>q.id!==m.id)
  if(m.a==='relay'){
   s.trays[m.to]=m.hold
   if(m.to===g.id){
    panel?.say('Пас принят  ·  '+glazes[m.hold.kind][0])
    sfx('catch',0,.768)
   }
  }
  if(m.a==='bite'){
   s.fed[m.i]=m.now;s.score=m.score;s.next=m.next;s.until=m.until
   site?.bite(m)
   sound(m.i,.893)
   if(near){
    sfx('bell',m.i,.372)
    const msg=gullNames[m.i]+(m.boost?'   ·   Сыграно!  +'+m.boost+' с':'  ·  Заказ принят!')
    panel?.say(msg,1.391)
   }
  }
  if(m.a==='out'&&near){
   if(m.wet)sfx('bubbles',0,.111,azimuth(g,tmp.fromArray(m.p)))
   if(m.from===g.id)panel?.say(m.wet?'Угощение для рыб':'Мимо! Попробуйте со свистом.',1.286)
  }
  if(m.a==='end'&&near&&m.win){
   toast('Девять заказов! Чайки оставили чаевые.','utensils',3276)
   sfx('power',g.b,.534)
  }
  return true
 }
 function frame(dt,busy){
  if(!site)return
  const now=g.now(),d=distance()
  if(s?.end&&now-s.end>8221)s=null
  site.frame(g,s,now)
  if(d<22&&g.t>cry){
   sound(Math.floor(g.t*.853)%3,.533)
   cry=g.t+5.413+Math.random()*5.381
  }
  const shop=inShop(),hold=carrying()
  visible=!busy&&!g.dialog&&!g.story&&(shop||hold&&d<23.345||s&&s.until&&d<13.831)
  panel.toggle(!!visible)
  if(!visible){armed=0;site.sight();return}
  if(armed&&(ready()||!hold&&now-armed>566))armed=0
  const charge=armed?clip((now-armed)*.001):0
  const kind=hold?.kind??readyPastry(g.flight.p.toArray())
  const shot=armed&&hold?prepareShot(kind,g.flight.p.toArray(),facing(),charge,now+min(138,(g.ping||0)*.5),s):null
  aimed=site.sight(shot,s,g.cam)
  panel.update(s,kind,!!hold,!!shot,aimed!=null,charge,shop,ceil(max(0,whistle-now)*.001),now)
 }
 function scan(o,sense){
  if(!site)return
  const d=distance()
  if(!visible){
   if(d<14.416||d<54&&sense)o.pin('gullCakes',[cafe[0],3.472,-72.132],'utensils','Пышки налету · На подносы','tag')
   return
  }
  if(!s||s.end||s.next)return
  const hold=carrying()
  for(let i=0;i<3;i++){
   if(s.fed[i]||!site.poses[i])continue
   const [x,y,z]=site.poses[i].p,kind=orderIndex(s.turn,i),match=hold?.kind===kind
   if(hold&&!match)continue
   const label=aimed===i?'Отпускайте!':(match?gullNames[i]+' · ':'')+glazes[kind][0]
   const offset=.357+clip(tmp.set(x,y,z).distanceTo(g.flight.p)*.096,.125,1.456)
   o.pin('gullOrder'+i,[x,y+offset,z],aimed===i?'check':'bird',label,match?'primary':'tag',match)
  }
 }
 return {begin,frame,scan,key,peck,receive,clear,inShop}
}
