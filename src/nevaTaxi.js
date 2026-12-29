import {toast,K} from './ui'
import {sfx,azimuth} from './sound'
import {sealPose,sealLane,sealNames,sealIds,buoy,coast,gravity,oneWay,bendEnd,course,
 taxiUnpack,taxiNames,taxiIcons,gateCount,jumpLine,qualify} from './nevaTaxiRules'

const {min,max,sin,cos,abs,atan2,exp}=Math
const clip=(x,l=0,h=1)=>max(l,min(h,x))
const damp=(a,b,k,dt)=>a+(1-exp(-k*dt))*(b-a)
const turn=(x,y)=>atan2(sin(y-x),cos(y-x))
const clock=t=>(t/1000).toFixed(1).replace('.',',')+' с'
const theme=['#75ebad','#ffcc57','#70d4ff']
const chip=(color,t)=>'<b style="color:'+color+'">'+t+'</b>'
const note=(s)=>'<p>'+s+'</p>'
const bar=(color,x,w)=>'<i style="position:absolute;top:0;bottom:0;left:'+x+'%;width:'+w+'%;border-radius:8px;background:'+color+'"></i>'
const strip=(items,ht=7)=>'<div style="background:#effff728;position:relative;margin:10px 0;border-radius:8px;height:'+ht+'px">'+items+'</div>'
const keys=(...args)=>args.join('  ')

function predict(q,k,dt,age){
 const t=clip(age,0,.136)
 const d=clip(q.d+t*q.v,0,course)
 const h=max(0,q.h+t*q.dy-.5*gravity*t*t)
 const side=clip(q.side+q.drift*t,-1.791,1.791)
 const raw={...q,d,h,side}
 if(!k||abs(k.d-d)>3.448||q.done&&q.park>2.986)return raw
 // Integrate the arc of a jump, including its apex, between server ticks.
 // Keeping distance monotone avoids a short backward step when ping changes.
 const step=min(.116,dt)
 const delta=max(0,min(1,(d-k.d)/(.0001+q.v*step)))
 raw.d=clip(damp(k.d+step*q.v*delta,d,17.332,step),min(k.d,d+.08),course)
 raw.side=damp(k.side+step*q.drift,side,22.943,step)
 raw.h=max(0,damp(k.h+step*(q.dy-t*gravity),h,38.573,step))
 raw.heading=k.heading+turn(k.heading,q.heading)*(1-exp(-27.533*step))
 for(let a of ['wet','tilt','drift','splash'])raw[a]=damp(k[a],q[a],27.796,step)
 return raw
}
function checkpoint(q,seed,lag){
 const b=buoy(q.i,q.next,seed)
 if(!b)return
 const d=max(0,b.d-q.d)
 const side=(b.offset-q.side)*b.direction
 const launch=jumpLine(q)+q.v*lag
 const prompt=b.kind===1?d>launch+.786?'Зажмите пробел':q.h>.051?'Прыжок':d<launch-2.21?'Кольцо':'Отпускайте!'
 :b.kind===2?d>7.23?'Нырок впереди':'Держите пробел':'Между флагами'
 return {b,d,side,launch,prompt}
}
export function sealRun(g,send,popup){
 let data=null,tick=0,held=false,count=-1
 let bath=[],samples=[],out=[],noise=[0,0],hintAt=0
 const owned=()=>sealLane(g.mount?.id)
 const racing=now=>data&&!data.end&&now>=data.b
 const ping=()=>clip((g.ping||0)*.0005+.128,.133,.28)
 const point=q=>q&&checkpoint(q,data.n,ping())
 function clear(){
  data=null;held=false;tick=hintAt=0;count=-1
  bath=[];samples=[];out=[];noise=[0,0]
 }
 function traffic(raw,at){
  if(!raw){if(data)clear();return}
  if(!data||data.b!==raw.b){bath=[];count=0}
  data=raw;tick=at
  samples=raw.r.map((q,i)=>taxiUnpack(i,q))
 }
 function where(i,now,dt){
  const q=samples[i]
  bath[i]=q?predict(q,bath[i],dt,(now-tick)*.001):null
  out[i]=sealPose(i,now,bath[i])
  const pose=out[i],d=pose.ride?.d
  if(d&&d<course){
   const section=clip(max(oneWay-d,d-bendEnd)/6.43)
   const track=(d<oneWay?-1:1)*Math.PI*.5
   pose.viewYaw=pose.yaw+turn(pose.yaw,track)*section*.837
  }
  return out[i]
 }
 function frame(dt,now,pass){
  if(!out[0]||!out[1])return
  const p=g.flight.p,site=g.world.taxi
  site?.update(dt,p,now,out,data?.n||0)
  const me=owned()
  for(let i=0;i<2;i++){
   const k=out[i],s=k.ride
   if(!s||p.distanceTo(k)>16)continue
   if(now>noise[i]&&(s.splash>.433||k.speed>3.32&&s.h<.035)){
    const impact=s.splash>.216
    const v=(impact?.485:.086)*min(1,2.77/(1+p.distanceTo(k)))
    sfx('water',i,v,azimuth(g,k))
    noise[i]=now+(impact?551:344)
   }
  }
  if(me<0||!data)return
  const left=Math.ceil((data.b-now)*.001)
  if(left>=0&&count!==left){
   count=left
   sfx(left?'tick':'bell',left,.761)
   popup(left>0?'До старта  ·  '+left:'Держитесь крепче!')
  }
  const q=bath[me]
  if(!q||!racing(now)||q.done)return
  const next=point(q)
  if(next&&now>hintAt&&next.b.kind===1&&next.d<=next.launch+.684&&next.d>next.launch-.891){
   sfx('peck',1,.653);hintAt=now+755
  }
 }
 function key(e,down){
  const i=owned()
  if(i<0||e.ctrlKey||e.altKey||e.metaKey||down&&(g.dialog||g.story))return
  if(e.code==='Space'){
   if(!e.repeat&&held!==down){held=down;send('press',{down})}
   e.preventDefault();return true
  }
  if(e.code==='KeyE'||e.code==='KeyP'){
   if(down&&!e.repeat)send('start')
   e.preventDefault();return true
  }
 }
 function receive(m){
  const me=owned(),i=m.i
  if(m.op==='full'||m.op==='running'){
   toast(m.op==='full'?'На нерпе уже двое. Рядом ждёт вторая!':'Нерпы в заплыве. Дождитесь финиша.','waves',2584);return
  }
  if(m.op==='call'){
   const k=out[i]
   g.world?.taxi?.bark(i,m.at)
   if(k&&g.flight.p.distanceTo(k)<27)sfx('seal',i,min(1,3.8/(1+g.flight.p.distanceTo(k))),azimuth(g,k))
  }
  if(me<0)return
  if(m.op==='end'){
   popup('Лучшее время с учётом штрафов · '+sealNames[m.win]+' · '+clock(m.time))
   sfx(me===m.win?'power':'catch',me,.76)
   if(me===m.win)g.effects?.burst(g.flight.p,'sun',g.b,25,2.731)
  }
  if(m.op==='short'){popup('Для шапки нужно '+qualify+' ворот. Осталось '+(qualify-m.n)+'.');return}
  if(i!==me)return
  if(m.op==='together'){
   popup('Хором! Турборежим на три секунды')
   sfx('power',g.b,.714)
  }
  if(m.op==='gate'){
   const note=m.mark?m.clean?'Идеально! Ускорение':'Ворота взяты!':
    m.why==='wide'?'Мимо флажков':m.why==='high'?'Подпрыгните выше':'Ныряйте пораньше'
   if(!m.mark)popup(note)
   sfx(m.mark?m.clean?'catch':'bell':'fail',m.j%3,.541)
  }
  if(m.op==='finish')sfx('seal',me,.581)
 }
 function scan(o,q){
  const race=q.ride
  if(!data||!race||race.done||!racing(g.now()))return
  const detail=point(race)
  if(!detail||coast(race))return
  const {b,d,prompt}=detail
  if(d<1.38)return
  const y=b.kind===1?3.13:b.kind===2?1.932:2.303
  o.pin('seal-target',[b.x,y,b.z],taxiIcons[b.kind],prompt+'  ·  '+Math.ceil(d)+' м','primary',true)
 }
 function ui(now,k,pass){
  const i=k.seal,q=k.ride,other=bath[1-i]
  const duo=Object.values(pass).filter(k=>k.id===sealIds[i]).length>1
  const start=keys(K('E')+' Старт',K('F')+' Позвать',K('V')+' Камера',K('Z')+' Взлететь')
  const controls=keys(K('A D')+' Руль',K('W S')+' Темп',K('Пробел')+' Нырок и прыжок',K('F')+(duo?' Вдвоём':' Голос'),K('Z')+' Взлёт')
  const name=sealNames[i],top='Балтийское такси  ·  '+name
  if(!data||!q||!racing(now)&&!data.end){
   const sub=data?'На старт через '+Math.ceil((data.b-now)*.001)+' с':duo?'Два рулевых!':'Место для друга'
   const detail=note(chip(theme[0],'Флаги')+' пройдите по центру.'+
    '<br>'+chip(theme[1],'Кольца')+' берите в прыжке. Зажмите пробел и отпустите по сигналу.'+
    '<br>'+chip(theme[2],'Синие ленты')+' пронырните, удерживая пробел.')+
    note('Вдвоём одновременно нажмите F для рывка. За '+qualify+' ворот из '+gateCount+' получите шапку нерпы.')
   return {top,sub,detail,h:data?controls:start}
  }
  if(q.done){
   const result=a=>a.done+2870*(gateCount-a.points)
   const leader=other?.done?result(q)<=result(other)?name:sealNames[1-i]:null
   const sub=leader?'Победа · '+leader:'В ожидании соперника'
   const summary=a=>note(chip(theme[0],sealNames[a.i])+' · '+a.points+'/'+gateCount+' · '+clock(a.done)+' + '+clock(result(a)-a.done)+' = '+clock(result(a)))
   const detail=summary(q)+(other?.done?summary(other):'')+
     note('Каждый пропуск добавляет 2,87 с.'+(q.points<qualify?' Ещё '+(qualify-q.points)+' ворот до шапки!':' Шапка нерпы ваша!'))
   return {top,sub,detail,h:data.end&&now-data.end>2311?start:K('Z')+' Взлететь'}
  }
  const ahead=q.d-other.d
  const rank=abs(ahead)<.5?'Ноздря в ноздрю':(ahead>=0?'Впереди на ':'Позади на ')+Math.round(abs(ahead))+' м'
  const race=strip(bar(theme[0],0,100*q.d/course)+bar('#ffa574',clip(100*other.d/course-.5,0,99),1.2))
  const next=point(q)
  let sub=q.points+'/'+gateCount+'  ·  '+Math.round(k.speed*3.6)+' км/ч'
  let tip=''
  if(next&&!coast(q)){
   const {b,d,side,launch,prompt}=next
   const cue=abs(side)<.263?'По центру':side>0?'Правее →':'← Левее'
   const tone=theme[b.kind]
   tip=note(chip(tone,taxiNames[b.kind]+'  ·  '+Math.ceil(d)+' м')+'   ·   '+cue)
   // Seconds to the leap are easier to judge than a moving target ring.
   const band=strip(bar(tone+'99',clip(50+side*13.9-10.29,0,79.42),20.58)+bar('#fdf4d7',49.2,1.6),9)
   const timing=b.kind===1?strip(bar(theme[1],36,12)+bar('#fff',clip(42+(d-launch)*10.41,0,98),2.021),5):''
   tip+=band+note(prompt+(q.charge>.27?'  ·  '+chip(theme[2],'Глубина ✓'):''))+timing
  }else tip=note(q.d>course-13?'Последний рывок!':'Разворот у шлюза')
  const detail=race+note(rank+(q.boost>.186?'   ·   '+chip(theme[1],'Рывок!'):'   ·   '+clock(now-data.b)))+tip
  return {top,sub,detail,h:controls}
 }
 return {clear,traffic,where,frame,key,receive,ui,scan,
  canBoard:(id,now)=>sealLane(id)<0||!racing(now),
  release(){held=false},
  held(){return held||g.keys.has('Space')}
 }
}
