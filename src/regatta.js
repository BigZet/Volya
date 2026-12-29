import {brig,signals,operations,rounds,signalAt,seaDistance} from './regattaRules'
import {I,K,toast} from './ui'
import {sfx} from './sound'

const badge=i=>'<span style="font-size:inherit;color:'+signals[i].fill+'">'+signals[i].mark+' '+signals[i].name+'</span>'
const onBoard=p=>p&&Math.abs(p.x-brig[0])<15.71&&p.y>2.91&&p.y<26.83&&Math.abs(p.z-brig[2])<5.13
const museum=p=>p&&p.x>41&&p.z< -110.73

export function regatta(g){
 const bar=document.createElement('div')
 bar.className='poHud'
 bar.style.cssText='max-width:94vw;white-space:normal;text-align:center;line-height:1.28;padding:10px 16px'
 bar.hidden=true
 g.overlay.root.append(bar)
 let b=null,world=null,memo='',playing=false,heard=false,showing=false
 const station=()=>g.flight?.seat?signalAt(g.flight.p.toArray()):-1
 const idle=()=>!!(g.dialog||g.story||g.mount||g.party?.busy?.()||g.pitch?.busy?.()||g.quay?.busy?.()||g.s.depart||museum(g.flight?.p))
 function load(w){
  if(w.zone!==1)return
  world=w
  if(b)world.regatta=b
 }
 function ready(){if(world)g.send({t:'regatta',sync:true})}
 function clear(){bar.hidden=true;world=null;b=null;playing=heard=showing=false}
 const canWatch=()=>!!(b?.finish&&g.now()<b.finish+41800&&g.flight?.seat&&!idle()&&!g.darkroom?.active?.()&&onBoard(g.flight.p))
 // Never take the camera from someone flying. The distant festival view is
 // opt-in from a berth, and any movement returns to the bird immediately.
 function camera(){
  if(!showing)return
  if(!canWatch()){showing=false;return}
  const u=Math.min(1,(g.now()-b.finish)/41600),cam=g.cam
  const v=u*u*(3-2*u)
  cam.position.set(13+9*v,12.41+8*v,-68.267+10.819*v)
  cam.lookAt(54.7,21.741+2.301*Math.sin(Math.PI*v),-90.322)
  cam.fov=Math.min(96,60.691*Math.max(1,1.48/cam.aspect))
  cam.updateProjectionMatrix();cam.updateMatrixWorld()
  g.flight.subject=true
 }
 function key(e,down){
  if(!world||!b||!down||idle()||e.altKey||e.ctrlKey||e.metaKey)return
  if(showing&&e.code!=='KeyF'){showing=false;return}
  if(e.code!=='KeyF')return
  if(canWatch()){
   if(!e.repeat)showing=!showing
   e.preventDefault();return true
  }
  if(b.finish||station()===-1)return
  if(!e.repeat){g.network();g.act('call');g.send({t:'regatta'})}
  e.preventDefault()
  return true
 }
 function receive(m){
  if(m.t!=='regatta')return
  const prev=b;b=m
  if(!world)return true
  world.regatta=b
  if(!g.flight)return true
  const d=seaDistance(g.flight.p.toArray())
  if(b.finish){
   if(!prev?.finish&&g.now()-b.finish<2200&&d<99&&!museum(g.flight.p)){
    toast('Все реи ответили! Салют над Невой. Смотрите вверх, в сторону реки.','anchor',4100)
    sfx('catch')
   }
   playing=false
  }else if(d<34&&prev&&!museum(g.flight.p)){
   if(b.first>=0&&b.first!==prev.first){
    if(b.caller===g.id)playing=true
    sfx('bell',b.first%3,.64)
   }else if(b.round>prev.round)sfx('catch',0,.67)
   else if(prev.first>=0&&b.first<0)sfx('fail',0,.44)
  }
  return true
 }
 function frame(){
  if(showing){bar.hidden=true;g.overlay.root.classList.add('postcardPose');return}
  if(canWatch()){
   bar.hidden=false
   const html='<strong>'+I('anchor',17)+' Алые паруса · '+K('F')+' Общий план и обратно</strong>'
   if(html!==memo){memo=html;bar.innerHTML=html}
   return
  }
  if(!world||!b||b.finish||idle()||!g.flight){bar.hidden=true;return}
  const p=g.flight.p,d=seaDistance(p.toArray())
  if(d>38)playing=false
  if(d>22||!onBoard(p)&&!(playing||b.duet||g.sense)){
   bar.hidden=true
   if(!heard&&d<18&&p.y<26&&p.z> -106.551){
    heard=true
    g.overlay.label('Алые паруса · Присядьте на цветную рею, чтобы дать сигнал к салюту.',4)
   }
   return
  }
  const i=station()
  bar.hidden=false
  const flags=b.code.map(j=>j===((b.first>=0)?b.first^b.op:-1)?'<span class="poHit">Принят</span>':badge(j)).join(' + ')
  let hint
  if(b.duet&&b.caller===g.id)hint='Ответ должен дать напарник'
  else if(i!==-1)hint=badge(i)+' · '+(b.first===i?'Этот сигнал уже принят':K('F')+' Свистнуть')
  else hint=K('Z')+' Сесть на цветную рею · '+K('F')+' Свистнуть'
  const timer=b.due?' · '+Math.max(0,Math.ceil((b.due-g.now())/1000))+' с':''
  const pair=b.duet?'На два голоса':'Алые паруса'
  let html='<span>'+I('anchor',15)+pair+' · '+(b.round+1)+'/'+rounds+timer+'</span><strong style="flex-wrap:wrap;justify-content:center">'+flags+'</strong><span style="color:#ffdc95">'+operations[b.op]+'</span><span>'+hint+'</span>'
  if(html!==memo){memo=html;bar.innerHTML=html}
 }
 function scan(o,sense){
  if(!world||!b||b.finish||idle()||!sense||!g.flight||seaDistance(g.flight.p.toArray())>38)return
  for(const s of signals)o.pin('brig'+s.name,s.mid,'anchor',s.name+' · '+(s.sign<0?'берег':'река'),'tag')
 }
 return {load,ready,clear,key,receive,camera,frame,scan,destroy(){bar.remove()}}
}
