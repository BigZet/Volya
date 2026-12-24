import * as T from 'three'
import {V} from './geo'
import {I,K,btn,toast,safe,title,sub} from './ui'
import {clamp,sites,dist} from './shared'
import {sfx} from './sound'
import {sightings,sightLine,sightBird,opticFov,wrapAngle,judge} from './reserveRules'
import {wildLookout} from './fieldArt'

const {abs,max,min,atan2,PI}=Math
const fmt=n=>n.toFixed(1).replace('.',',')
const icons=['sun','waves','flower-2']
const frames=['На жёрдочке','После перелёта','Во время зова']
const tips=['Держите птицу в круге','Найдите новую жёрдочку','Позовите птицу и поймайте взмах']
const action={air:'Следите за полётом',frame:'Птица за рамкой',near:'Приблизьте птицу',far:'Отдалите камеру',focus:'Наведите резкость',call:'Подайте голос',snap:'Снимайте!'}
const readout=(i,k)=>'<div class="birdPrintCard"><i>'+I(icons[i],46)+'</i><span>'+sub('camera','Полевые записи 0'+(i+1))+'<h2>'+sightings[i].nick+'</h2><b>'+sightings[i].nameBird+'</b></span></div><p>'+sightings[i].motif+'</p>'
export function field(g){
 const root=document.createElement('div')
 root.className='fieldLens'
 root.hidden=true
 g.overlay.root.appendChild(root)
 let handles=[],u=null,hidden=[],keys=new Set(),packet='',saveShot=false,blur='',lastPrint=-5,stored=null,restore=-1
 const active=()=>u!==null
 const reserve=()=>g.s.reserve
 function load(w){
   if(w.zone!==2)return
   handles=sightings.map((x,i)=>wildLookout(w,i))
 }
 function hud(){
   const {i}=u,q=sightings[i]
   root.innerHTML='<div class="fieldCrop"></div>'+
    '<div class="fieldNotes"><b>'+I(q.icon,19)+' '+q.name+'</b><strong>'+q.nick+'</strong><div>'+q.nameBird+'</div><span class="fieldFilm"></span></div>'+
    '<div class="fieldSettings"><b>Масштаб</b><strong class="fieldZoom"></strong><p>'+K('W')+' '+K('S')+' или колесо</p>'+
    '<b>Фокус</b><strong class="fieldRing"></strong><p>'+K('A')+' Ближе '+K('D')+' Дальше</p></div>'+
    '<div class="fieldCircle"><div class="fieldLine"></div><div class="fieldNeedle">'+I('chevron-up',22)+'</div><span></span></div>'+
    '<div class="fieldHint"><i></i><strong></strong><span></span></div>'+
    '<div class="fieldKeys"><span>'+K('Мышь')+' Наведение</span><span>'+K('E')+' Снять</span><span>'+K('F')+' Позвать</span><span>'+K('R')+' Отойти</span></div>'
   const n=selector=>root.querySelector(selector)
   u.dom={zoom:n('.fieldZoom'),focus:n('.fieldRing'),film:n('.fieldFilm'),line:n('.fieldLine'),arrow:n('.fieldNeedle'),circle:n('.fieldCircle'),cm:n('.fieldCircle span'),text:n('.fieldHint strong'),guide:n('.fieldHint span'),progress:n('.fieldHint i')}
   root.hidden=false
   g.overlay.root.classList.add('fieldActive')
 }
 function begin(i){
   if(g.dialog||!g.active||g.darkroom.active()||g.party.busy()||g.s.zone!==2){g.send({t:'observe',a:'bye'});return}
   const q=sightings[i],k=reserve().observed[i],s=sightLine(i,k)
   const d=[.175,-.284,.363][i]
   u={i,k,yaw:s.yaw+d,pitch:s.pitch-.066,focus:8,zoom:1.12,from:g.t,dwell:0,last:0}
   hud();clearBlur()
   g.keys.clear();g.rail=null;g.sense=false
   keys.clear();packet=''
   sfx('page',0,.71)
 }
 function clearBlur(){
   if(blur){g.canvas.style.filter='';blur=''}
 }
 function release(tell=true){
   if(!u)return
   g.overlay.root.classList.remove('fieldActive')
   root.hidden=true;keys.clear()
   clearBlur()
   if(g.flight){
     g.flight.yaw=u.yaw;g.flight.pitch=clamp(u.pitch,-.776,.776)
     g.flight.heading=g.flight.yaw
   }
   if(tell)g.send({t:'observe',a:'bye'})
   u=null;g.keys.clear()
   for(let [x,v] of hidden)x.visible=v
   hidden=[]
 }
 function clear(){
   release(false);restore=-1
   handles.forEach(h=>h.dispose());handles=[]
   saveShot=false;stored=null
 }
 function click(id){
   if(!u)return
   if(id==='pause'||id==='close'){release();return true}
 }
 function zoom(v){if(u)u.zoom=clamp(v,.89,23.5)}
 function fire(){
   if(!u)return
   const {i,k,yaw,pitch,focus,zoom}=u
   const report=judge(i,k,u,reserve(),g.now())
   if(report.step!=='snap'){
     u.remind=g.t+1.12
     u.dom.text.classList.remove('jig')
     void u.dom.text.offsetWidth
     u.dom.text.classList.add('jig')
     sfx('fail',0,.39)
     return
   }
   if(g.t-lastPrint<.22)return
   lastPrint=g.t
   g.send({t:'observe',a:'take',i,k,yaw,pitch,focus,zoom})
   if(k===2)saveShot={nick:sightings[i].nick}
 }
 function call(){
   if(!u)return
   if(reserve().observed[u.i]<2){g.overlay.label('Сначала сделайте два снимка.');return}
   g.send({t:'observe',a:'call',i:u.i})
   if(g.t-u.last>.95){sfx('call',g.b,.66);u.last=g.t}
 }
 function key(e,down){
   if(!u||g.dialog||e.ctrlKey||e.metaKey||e.altKey||/^F\d+$/.test(e.code))return
   let k=e.code
   if(down)keys.add(k);else keys.delete(k)
   e.preventDefault()
   if(down&&!e.repeat){
      if(k==='KeyE'||k==='Space'||k==='KeyP')fire()
      if(k==='KeyF')call()
      if(k==='KeyR'||k==='Escape'||k==='KeyZ')release()
   }
   return true
 }
 function wheel(e){
   if(!u)return
   e.preventDefault();zoom(u.zoom*Math.exp(-e.deltaY*.00152));return true
 }
 function moveLook(dx,dy){
    if(!u)return
    const gain=.00155/u.zoom
    u.yaw-=dx*gain;u.pitch=clamp(u.pitch-dy*gain,-1.481,1.481)
    u.yaw=wrapAngle(u.yaw)
    return true
 }
 function pointer(e,down){
   if(!u||e.button!==0)return
   if(down){
     if(g.locked||g.lockDenied)fire();else g.lock()
   }
   return true
 }
 function camera(dt){
   if(!u)return
   const {i}=u
   const pressed=id=>Number(keys.has(id))
   const aimRate=1.223/(.68+u.zoom)
   u.yaw=wrapAngle(u.yaw+dt*(pressed('ArrowLeft')-pressed('ArrowRight'))*aimRate*1.62)
   u.pitch=clamp(u.pitch+dt*(pressed('ArrowUp')-pressed('ArrowDown'))*aimRate*1.62,-1.48,1.48)
   zoom(u.zoom*Math.exp(dt*(pressed('KeyW')-pressed('KeyS'))*1.819))
   const inc=(pressed('KeyD')-pressed('KeyA'))*dt
   if(inc){const v=judge(i,u.k,u,reserve(),g.now());u.focus=clamp(u.focus+inc*(abs(u.focus-v.r)<1.45?2.253:6.811),1,21)}
   const c=g.cam
   c.position.fromArray(sightings[i].cam)
   c.fov=opticFov(u.zoom)
   c.rotation.set(u.pitch,u.yaw,0,'YXZ')
   c.updateProjectionMatrix();c.updateMatrixWorld(true)
   g.flight.subject=false
   return true
 }
 function render(r,now){
   const {i,dom}=u,k=r.observed[i],s=sightLine(i,k)
   if(k>=3)return
   const q=judge(i,k,u,r,now)
   let val=fmt(u.zoom)+'×',focus=fmt(u.focus)+' м'
   if(val!==dom.zoom.textContent)dom.zoom.textContent=val
   if(focus!==dom.focus.textContent)dom.focus.textContent=focus
   const error=s.r-u.focus
   const step=q.step,next=[step,k,q.centered,q.sharp,error>0,g.t<(u.remind||0)].join('/')
   if(next!==packet){
      packet=next
      dom.film.innerHTML=frames.map((f,j)=>'<b class="'+(k>j?'done':k===j?'on':'')+'">'+I(k>j?'check':'camera',17)+' '+f+'</b>').join('')
      root.dataset.mode=step
      dom.text.innerHTML=(step==='call'?K('F')+' ':step==='snap'?K('E')+' ':step==='near'?K('W')+' ':step==='far'?K('S')+' ':step==='focus'?K(error>0?'D':'A')+' ':'')+action[step]
      dom.guide.innerText=step==='call'?'Крикните сами или попросите друга рядом':step==='focus'?'Поверните кольцо до отметки '+fmt(s.r)+' м':step==='frame'&&k===0?sightings[i].guide:tips[k]
      dom.focus.classList.toggle('ok',q.sharp)
      dom.arrow.hidden=q.centered||q.flying
      dom.cm.textContent=!q.centered||q.flying?'':fmt(s.r)+' м'
   }
   const bearing=atan2(q.x,-q.y)
   dom.arrow.style.transform='rotate('+bearing+'rad)'
   dom.line.style.setProperty('--mismatch',clamp(error*1.716,-15,15)+'px')
   const amount=(step==='focus'?min(3.4,abs(error)*1.07):0)
   const target=amount>.43?'blur('+amount.toFixed(1)+'px)':''
   if(blur!==target){blur=target;g.canvas.style.filter=target}
   const charge=step==='snap'?k===2?Math.max(0,1-(now-r.call[i]-220)/1180):1:step==='focus'?max(.09,1-abs(error)*.134):0
   dom.progress.style.transform='scaleX('+charge+')'
 }
 function frame(dt){
   if(!handles.length)return
   const r=reserve(),now=g.now()
   handles.forEach((h,i)=>h.tick(g,r,g.t,dt,now,u?.i===i))
   if(!u)return
   if(g.dialog||g.story||dist(g.flight.p.toArray(),sites['field'+u.i].pos)>2.56){release();return}
   render(r,now)
   for(let p of g.players.values()){
     const x=p.actor?.obj
     if(x&&x.position.distanceToSquared(g.cam.position)<6.25){hidden.push([x,x.visible]);x.visible=false}
   }
   g.bill.visible=false
   return true
 }
 function after(){
   if(saveShot){
     const label=saveShot.nick
     saveShot=false
     g.canvas.toBlob(b=>{if(b)g.darkroom.saveParty(b,'Старый сад · '+label)},'image/jpeg',.94)
   }
   if(hidden.length){for(let [x,v]of hidden)x.visible=v;hidden=[]}
 }
 function state(prev){
   if(!u)return
   const i=u.i,r=reserve(),p=prev.reserve
   if(!p||r.observed[i]===p.observed[i])return
   u.k=r.observed[i];u.last=0
   sfx('page',0,.91)
   root.animate([{opacity:.28},{opacity:1}],{duration:318})
   if(u.k===3){
      release(false)
      g.show('flightPrint'+i)
   }else zoom(max(.991,u.zoom*.393))
 }
 function receive(m){
   if(m.t==='observe'){begin(m.i);return true}
   if(m.t==='noPrint'&&u){sfx('fail',0,.4);u.remind=g.t+1;return true}
 }
 function panel(id){
   if(/^flightPrint[012]$/.test(id)){
     const i=+id.at(-1),o=sightings[i]
     return [readout(i,3)+'<p>Полевых наблюдений · '+reserve().observed.filter(k=>k===3).length+' из 3</p><div class="row">'+btn('journal','book-open','В дневник')+btn('close','check','Продолжить','gold')+'</div>','medium']
   }
 }
 return {load,clear,state,frame,camera,key,wheel,pointer,moveLook,panel,receive,after,click,
   settings(){return u},active,peck(){if(u){fire();return true}},
   before(){if(!u)return;g.flight.v.set(0,0,0);return true},
   verb(id){if(/^field[012]$/.test(id))return reserve().observed[+id.at(-1)]===3?'Посмотреть подвеску':'Смотреть в объектив'}}
}
