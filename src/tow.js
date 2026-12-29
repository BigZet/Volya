import {V} from './geo'
import {cast} from './flight'
import {I,K,safe,face,toast} from './ui'
import {sfx} from './sound'
import {refresh} from './dialogs'
import {cable,clipRange,kites,fullNet,catchCount,clamp01,kiteAt} from './towRules'
import {flyingFish,towLine} from './towArt'

export function tow(g){
 const badge=document.createElement('div')
 badge.className='tow-hud';badge.hidden=true
 g.overlay.root.append(badge)
 let lines=[],mine=null,offer=null,fish=[],strings=[],token='',hold=false,sendAt=0,pull=1,blind=0,stale=0,expect=0,explained=false
 const last=V(),drift=V(),target=V(),dir=V(),sight=V(),eye=V()
 const me=()=>mine?.[0]===g.id?0:1
 const mate=()=>mine?g.players.get(mine[1-me()]):null
 const inUse=id=>lines.find(l=>l[0]===id||l[1]===id)
 const active=()=>offer&&offer.until>g.now()&&g.players.has(offer.from||offer.to)
 const others=()=>[...g.players.values()].filter(p=>p.id!==g.id&&p.actor&&!inUse(p.id)&&!g.party?.hidden?.(p.id))
 const unavailable=()=>!g.flight||(!g.s.zone&&!g.s.open)||g.mount||g.story||g.s.depart||g.party?.busy?.()||g.pitch?.busy?.()||g.town?.busy?.()
 function canSee(p){
  const f=g.flight
  eye.copy(f.p);eye.y+=.138;dir.subVectors(p.goal,f.p)
  const d=dir.length()
  return d<.16||cast(f.boxes,f.limits,eye,dir.normalize(),d,.018)>d-.09
 }
 function pick(){
  let best=Infinity,choice
  const p=g.flight.p
  g.aimCam.getWorldDirection(sight)
  for(const other of others()){
   const d=p.distanceTo(other.goal)
   if(d>clipRange[g.s.zone]||!canSee(other))continue
   const aim=dir.subVectors(other.goal,p).normalize().dot(sight)
   const score=1-aim+.74*d/clipRange[g.s.zone]
   if(score<best){best=score;choice=other}
  }
  return choice
 }
 function release(wall=false){
  g.send({t:'tow',act:'off',wall})
  hold=false;offer=null
 }
 function ask(id){
  if(g.dialog==='emote')g.dismiss()
  if(mine||active()&&offer.to&&!id){release();return}
  if(unavailable()){g.overlay.label('Страховку можно взять в свободном полёте после побега из клетки.');return}
  const p=active()&&offer.from?g.players.get(offer.from):id?g.players.get(id):pick()
  if(!p||g.flight.p.distanceTo(p.goal)>clipRange[g.s.zone]||!canSee(p)){
   g.overlay.label('Подлетите ближе к другу, чтобы между вами не было преград.');return
  }
  g.network();g.send({t:'tow',act:'ask',id:p.id})
 }
 function crank(down){
  hold=down
  if(!mine||!g.flight)return
  sendAt=g.t+.26
  g.send({t:'tow',act:'hold',hold,energy:g.flight.energy})
 }
 function key(e,down){
  if(e.code!=='KeyK')return
  if(!down&&hold){crank(false);return true}
  if(!down||g.dialog||g.story||e.altKey||e.metaKey||e.ctrlKey)return
  if(e.shiftKey||mine||active()&&offer.from){
   e.preventDefault()
   if(!e.repeat){
    if(e.shiftKey||!mine)ask()
    else crank(true)
   }
   return true
  }
 }
 function click(id){
  if(id.startsWith('tow-')&&g.dialog==='emote'){
   if(id==='tow-no'){release();g.dismiss()}
   else ask(id.slice(4))
   return true
  }
 }
 function panel(){
  if(!g.s.zone&&!g.s.open)return ''
  const close=others().sort((a,b)=>a.goal.distanceTo(g.flight.p)-b.goal.distanceTo(g.flight.p))
  const show=p=>face(p.bird,'',p.skin)+safe(p.name)
  const info='Зажмите K, чтобы выбрать слабину. Сидя на опоре, можно вытянуть друга и поделиться силами.'
  let ctrl='',caption=info
  if(mine&&mate()){
   ctrl='<button data-do="tow-no">'+show(mate())+I('x',15)+' Отстегнуть</button>'
  }else if(active()){
   const p=g.players.get(offer.from||offer.to)
   if(offer.from)ctrl='<button data-do="tow-'+safe(p.id)+'">'+show(p)+' · Принять</button>'
   ctrl+='<button data-do="tow-no">'+(offer.from?'Отказаться':'Отозвать приглашение')+'</button>'
  }else{
   if(!close.length)caption='Позовите в комнату друга, чтобы полетать в связке. '+info
   for(const p of close){
    const d=p.goal.distanceTo(g.flight.p)
    ctrl+='<button data-do="tow-'+safe(p.id)+'" '+(d>clipRange[g.s.zone]||!canSee(p)?'disabled':'')+'>'+show(p)+'<small>'+d.toFixed(1)+' м</small></button>'
   }
   if(close.length&&close[0].goal.distanceTo(g.flight.p)>clipRange[g.s.zone])caption='Подлетите к другу ближе чем на '+clipRange[g.s.zone]+' м. '+caption
  }
  return '<section class="tow-list"><div>'+I('link-2',19)+' <b>Страховка</b>'+K('Shift + K')+'</div><p>'+caption+'</p>'+(ctrl?'<footer>'+ctrl+'</footer>':'')+(g.s.zone===1?'<p>'+I('fish',16)+' <b>Небесный невод</b> · Над западной Невой ловите рыб шнуром между птицами. На карте ищите рыбку.</p>':'')+'</section>'
 }
 function clear(){
  fish=[];strings=[];mine=offer=null;lines=[];badge.hidden=true;hold=false;explained=false
  blind=stale=expect=sendAt=0;token=''
 }
 function receive(m){
  if(m.t==='toss'){
   offer=m.until?m:null
   if(m.from)sfx('ring',g.b,.55)
  }else if(m.t==='ropes'&&m.zone===g.s?.zone){
   const old=mate()?.id
   lines=m.lines;mine=inUse(g.id)
   if(mine){
    offer=null
    if(old!==mate()?.id){
     hold=false;pull=mine[2]*.01;last.set(0,0,0);drift.set(0,0,0)
     expect=blind=stale=0
     sfx('catch',0,.6)
     toast('На страховке. Держите K, чтобы подтянуть друг друга. Shift + K отстёгивает шнур.','link-2',5100)
    }
   }else hold=false
   if(!!old===!!mine)return
  }else if(m.t==='towCatch'&&g.s?.zone===1){
   const q=V(...kiteAt(m.n,m.at))
   if(g.active&&g.flight.p.distanceTo(q)<70){
    g.effects.burst(q,'sun',g.b,22)
    if(m.crew.includes(g.id)){
     toast('Поймали «'+kites[m.n][5]+'» · '+m.total+' из '+kites.length,'fish')
     sfx('catch',g.b,.87)
    }
   }
  }else return
  if(g.dialog==='emote')refresh(g)
 }
 function before(dt,input){
  const other=mate(),f=g.flight
  f.towDolly=0
  if(!other||!mine||unavailable())return
  if(g.t>=sendAt)crank(hold)
  // Pull the boom back in third person to frame both ends of a transverse cord.
  // Keep the pilot's orientation, collision checks and wheel zoom intact.
  if(f.fly&&!f.dock){
   const delta=dir.subVectors(other.goal,f.p)
   const cross=Math.abs(delta.x*Math.cos(f.yaw)-delta.z*Math.sin(f.yaw))
   const ahead=-delta.x*Math.sin(f.yaw)-delta.z*Math.cos(f.yaw)
   const size=Math.max(cross/Math.max(1.09,.93*g.cam.aspect),Math.abs(delta.y)*1.57)
   f.towDolly=Math.min([1.62,3.98,3.26][f.zone],.85+size-.51*ahead)
  }
  blind=canSee(other)?0:blind+dt
  if(blind>.52){release(true);blind=0;return}
  const p=other.goal
  if(!expect||!p.equals(last)){
   const sec=g.t-expect
   if(expect&&sec>.006&&sec<.29&&p.distanceTo(last)<4.8){
    target.subVectors(p,last).divideScalar(sec).clampLength(0,[4.1,22,12][g.s.zone])
    drift.lerp(target,.42)
   }else drift.set(0,0,0)
   last.copy(p);expect=g.t
  }
  stale=g.t-expect
  if(stale>.12)drift.multiplyScalar(Math.exp(-dt*20))
  const rest=mine[2]*.01
  pull+=(rest-pull)*(1-Math.exp(-dt*12.7))
  const transfer=mine[6]?(mine[6]===1+me()?-.086:.12):0
  target.copy(p).addScaledVector(drift,Math.min(.086,stale+.041))
  input.tow={target,drift,rest:pull,transfer}
 }
 function hud(){
  const p=mate(),f=g.flight
  if(!g.active||g.story||g.dialog||!p&&!active()){badge.hidden=true;return}
  const zone=g.s.zone
  let id='',html=''
  if(!p){
   const other=g.players.get(offer.from||offer.to)
   const sec=Math.ceil((offer.until-g.now())/1000)
   id='offer'+other.id+sec+offer.from
   if(token!==id)html='<div>'+I('link-2',18)+'<b>'+safe(other.name)+'</b><small>'+sec+' с</small></div><p>'+(offer.from?'Предлагает страховку. '+K('K')+' Принять':'Ждём ответа. '+K('Shift + K')+' Отозвать')+'</p>'
  }else{
   const d=f.p.distanceTo(p.goal),ratio=d/cable[zone]/pull,tension=Math.floor(clamp01((ratio-.64)*.7)*25)*4
   const pairEnergy=mine[5-me()],tired=pairEnergy<37&&f.energy>.49
   const near=zone===1&&f.p.x< -21&&f.p.z< -56&&mine[7]!==fullNet
   const met=d.toFixed(1),draw=mine[6]||0
   id=[p.id,met,tension,pairEnergy,draw,hold,near,!!g.flight.fly,mine[7],tired].join('|')
   if(token!==id){
    const msg=draw?(draw===me()+1?'Делитесь силами':'Друг делится силами'):tired?K('K')+' Передать силы':hold?'Подтягиваем':near?d<3.38?'Разлетитесь шире 3,4 м':'Пролетите по бокам рыбы':K('K')+' Подтянуть'
    html='<div>'+I('link-2',17)+'<b>'+safe(p.name)+'</b><small>'+I('wheat',13)+pairEnergy+'%</small><strong>'+met+' м</strong></div>'+
     '<i><i style="width:'+tension+'%;background:'+(tension>=79?'#fc875c':'#76ecd3')+'"></i></i>'+
     '<footer><span>'+msg+'</span>'+(near?'<span class="tow-fish">'+I('fish',16)+catchCount(mine[7])+' из 5</span>':K('⇧ K'))+'</footer>'
   }
  }
  badge.hidden=false
  if(id!==token){token=id;badge.innerHTML=html}
 }
 function frame(){
  if(!g.active)return
  if(hold&&(g.dialog||g.story||document.hidden))crank(false)
  const f=g.flight
  if(fish.length){
   const now=g.now(),mask=mine?.[7]??g.s.kiteBits??0
   for(const q of fish)q.show(now,mask,f.p)
   if(!explained&&!mine&&f.p.x< -41&&f.p.z< -69&&!unavailable()&&mask!==fullNet&&!g.dialog){
    explained=true
    toast('Шёлковые рыбы сбежали с рынка! Возьмите друга на страховку через G и ловите рыб шнуром.','fish',6100)
   }
  }
  for(let i=0;i<Math.max(lines.length,strings.length);i++){
   const l=lines[i],a=l&&g.players.get(l[0]),b=l&&g.players.get(l[1])
   if(!strings[i]&&l)strings[i]=towLine(g.world,i)
   if(!a?.actor||!b?.actor||g.party?.hidden?.(a.id)||g.party?.hidden?.(b.id))strings[i].root.visible=false
   else strings[i].draw(g,l,a,b)
  }
  hud()
 }
 function scan(overlay,sense){
  if(!fish.length||!mine||mine[7]===fullNet||unavailable())return
  const f=g.flight
  if(f.p.x> -15||f.p.z> -52)return
  let first=-1,short=Infinity
  fish.forEach((q,i)=>{
   if(!q.root.visible)return
   const dist=f.p.distanceTo(q.root.position)
   if(dist<short){short=dist;first=i}
  })
  if(first<0)return
  const [x,y,z]=fish[first].at
  if(short>6||sense)overlay.pin('skyNet',[x,y+1.6,z],'fish',kites[first][5]+' · '+Math.round(short)+' м','marked',true)
 }
 return {receive,frame,scan,panelInfo:panel,before,key,click,clear,busy:(id=g.id)=>!!inUse(id),
  load(w){if(w.zone===1)fish=kites.map((_,n)=>flyingFish(w,n))}}
}
