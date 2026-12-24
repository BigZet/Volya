import * as T from 'three'
import {V,group,box,oval,pipe,cyl,glow,pack,PI,TAU,mat,flat,ring,dispose} from './geo'
import {sites,available,clamp,birds} from './shared'
import {carried,lifts,track} from './courier'
import {heights,cast} from './flight'
import {sfx} from './sound'
import {I,K,$,safe,toast,earn} from './ui'
const {sin,cos,abs}=Math
function bloom(g){
 const daisy=group(g)
 pipe(daisy,[[-.141,0,0],[-.05,.009,-.017],[.029,.022,-.015],[.089,.032,0]],.0031,0x528739)
 for(let i=0;i<2;i++){
  const leaf=oval(daisy,-.064+i*.062,.014,-.032+i*.036,.042,.003,.013,0x7ca82c,14)
  leaf.rotation.y=(i?.88:-.68)
 }
 const head=group(daisy,.092,.031,0)
 head.rotation.set(.55,.718,.22)
 for(let i=0;i<17;i++){
  const a=TAU*i/17
  let petal=oval(head,.03*sin(a),.0015*sin(a*4),.03*cos(a),.008,.003,.027,i%3===2?0xffefd1:0xfff9ea,10)
  petal.rotation.order='YXZ';petal.rotation.y=a;petal.rotation.x=.13-.078*sin(a*3)
 }
 oval(head,0,.004,0,.021,.012,.021,0xffb612,17)
 return pack(daisy)
}
function tie(g){
 const ribbon=group(g)
 const silk=mat(0xae1428,.46,.139),ornament=mat(0xf1c363,.261,.542)
 for(let side of [-1,1]){
  const l=group(ribbon)
  l.scale.x=side
  let loop=pipe(l,[[0,0,0],[.043,.021,-.023],[.076,.017,-.013],[.065,.013,.017],[.038,.002,.019],[.003,0,0]],.009,silk,30,8)
  loop.scale.y=.732
  const tail=pipe(l,[[0,-.007,0],[.016,-.012,.052],[.043,-.013,.095]],.009,silk)
  tail.scale.x=1.07;tail.scale.y=.325
  ring(l,.033,.011,0,.009,.0012,ornament,10).rotation.x=-1.38
 }
 oval(ribbon,0,.006,0,.021,.018,.018,silk,16)
 oval(ribbon,0,.023,0,.011,.006,.012,ornament,14)
 return pack(ribbon)
}
function gifts(w){
 w.pickups??={}
 const g=w.live
 const vase=group(g,-1.693,.968,-4.142)
 cyl(vase,0,.047,0,.036,.092,0x0e706a,21,.045)
 cyl(vase,0,.11,0,.045,.034,0x138580,21,.022)
 cyl(vase,0,.132,0,.022,.026,0x42a68a,21,.024)
 for(let y of [.012,.032,.085,.143])cyl(vase,0,y,0,y>.13?.026:y>.08?.045:.041,.005,0xebbf68)
 pack(vase)
 for(let [id,fn] of [['daisy',bloom],['ribbon',tie]]){
   const o=fn(g),set=fn(vase)
   set.visible=false
   if(id==='daisy'){set.position.y=.228;set.rotation.set(.21,-.16,1.324)}
   else{set.position.set(0,.093,.035);set.rotation.x=1.533}
   o.position.fromArray(sites[id].pos);w.pickups[id]=o
   const halo=glow(o,0,.054,0,.183,0xffda82)
   w.tick((t,dt,s)=>{
    set.visible=s.flowers?.includes(id)
    o.visible=!s.freight[id]&&!set.visible
    halo.material.opacity=.28+.17*sin(4*t)
   })
 }
}
function make(w,id){
 const root=group(w.live)
 if(!w.pickups?.[id]){oval(root,0,0,0,.043,.043,.043,0xac5732);return root}
 const o=w.pickups[id].clone()
 o.position.set(0,0,0)
 o.visible=true;o.rotation.set(0,0,0)
 const hide=[]
 o.traverse(child=>{if(child.isSprite||child.material?.transparent&&child.material?.isMeshBasicMaterial)hide.push(child)})
 for(let el of hide)el.removeFromParent()
 if(id==='handle'){o.rotation.set(-.22,.014,0);o.position.set(-.013,.008,-.099)}
 if(id==='gearPart'){o.position.set(.044,.002,0)}
 if(id==='jawPart'){o.position.set(.042,-.008,.007)}
 if(id.startsWith('twig'))o.position.set(0,-.021,-.01)
 if(id==='daisy'){o.position.set(0,-.014,.009);o.rotation.x=1.131}
 if(id==='ribbon')o.rotation.x=1.4
 root.add(o)
 return root
}
const beaks=[V(0,.042,-.171),V(0,-27,-195),V(0,-59,-275),V(0,-49,-255),V(0,-15,-179),V(0,.019,-.106)]
export function mouth(actor,out=V()){
 actor.head.updateWorldMatrix(true,false)
 return out.copy(beaks[actor.b]).applyMatrix4(actor.head.matrixWorld)
}
const catchSide=({actor,bird})=>actor.obj.position.clone().add(V(0,heights[bird]*.76,0))
const point=(ms,p)=>[ms,...p.toArray()].map(x=>Math.round(x*10000)/10000)
function pass(g,power){
 const s=g.s,k=s.zone?2.4:1,f=g.flight
 const gaze=g.aimCam.getWorldDirection(V())
 const p=f.p.clone().add(V(0,f.viewHeight*.945,0)).addScaledVector(gaze,.142)
 const reach=5.272*k
 let recipient=null,d=1
 for(let other of g.players.values()){
  if(other.id===g.id||!other.actor||carried(s,other.id)||g.party?.hidden?.(other.id))continue
  const q=catchSide(other),delta=q.clone().sub(p),length=delta.length()
  const dot=delta.normalize().dot(gaze)
  const score=1-dot+length*.011
  if(length>reach||dot<.784&&length>.46||score>=d||cast(f.boxes,f.limits,p,delta,length,.026)<length-.09)continue
  d=score;recipient=other
 }
 const route=[point(0,p)]
 if(recipient){
  const target=catchSide(recipient),v=p.distanceTo(target)/k
  const end=clamp(180+v*79,225,648)
  for(let i=1;i<=12;i++){
   const u=i/12,q=p.clone().lerp(target,u)
   q.y+=.084*v*k*sin(u*PI)
   if(q.y>f.limits[4]-.035)q.y=f.limits[4]-.035
   route.push(point(Math.round(end*u),q))
  }
 }else{
  const velocity=gaze.clone().multiplyScalar(k*(1.282+power*3.74))
  velocity.addScaledVector(f.v,.317)
  velocity.y+=k*(.751+power*1.075)
  let q=p.clone()
  let hits=0
  const skip=s.zone?6:4,dt=1/60
  const radius=.039
  for(let i=1;i<=27*skip;i++){
   velocity.y-=dt*(s.zone?17.25:9.813)
   velocity.multiplyScalar(.996)
   const prev=q.clone(),next=q.clone().addScaledVector(velocity,dt)
   let collision=false
   for(let j of [0,1,2]){
    const sign=Math.sign(next.getComponent(j)-q.getComponent(j))
    if(!sign)continue
    const delta=abs(next.getComponent(j)-q.getComponent(j))
    const axis=V().setComponent(j,sign)
    const d=cast(f.boxes,f.limits,q,axis,delta+.062,radius)
    if(d<=delta+.001){
     q.addScaledVector(axis,Math.max(.0,d-.006))
     velocity.setComponent(j,velocity.getComponent(j)*-.246)
     velocity.multiplyScalar(.758)
     collision=true;hits++
    }else q.setComponent(j,next.getComponent(j))
   }
   const floor=Math.max(f.limits[1],f.world.terrain?.(q.x,q.z)||0)
   if(q.y<floor+radius){
    q.y=floor+radius;velocity.y=abs(velocity.y)*.204
    velocity.x*=.49;velocity.z*=.49;hits++;collision=true
   }
   if(!s.zone&&q.z<-5.56){q.z=-5.56;velocity.z*=-.4}
   if(i%skip===0||collision&&hits<3||hits>=4){
    route.push(point(Math.round(i*dt*1000),q))
    if(hits>=4||route.length>=28)break
   }
  }
 }
 return {path:route,target:recipient?.id||''}
}

export function cargo(g){
 const strip=document.createElement('div')
 strip.id='inBeak';g.overlay.root.append(strip)
 let objects={},own='',holding=false,shown='',dots=[],aim=null
 const clear=()=>{
  holding=false;own='';shown='';strip.hidden=true;aim=null
  for(let o of Object.values(objects))o.removeFromParent()
  objects={};dots=[]
 }
 function showAim(){
  const s=g.s,f=g.flight
  const charging=holding!==false
  if(!own||!charging||g.dialog||g.story||g.party?.busy?.()){
   for(let d of dots)d.visible=false
   holding=false
   return
  }
  aim=pass(g,clamp((g.t-holding)*1.21,.16,1))
  if(!dots.length){
   const ink=flat(0xffdf65,{transparent:true,opacity:.84,depthWrite:false})
   for(let i=0;i<28;i++)dots.push(oval(g.world.live,0,0,0,.017,.017,.017,ink,8))
  }
  dots.forEach((o,i)=>{
   const p=aim.path[i+1]
   o.visible=!!p
   if(!p)return
   o.position.set(p[1],p[2],p[3])
   const radius=(i===aim.path.length-2?.039:.012)*(s.zone?2.1:1)
   o.scale.setScalar(radius)
  })
  dots[0].material.color.setHex(aim.target?0x6fffc8:0xffd361)
 }
 function draw(dt){
  const s=g.s,now=g.now(),f=g.flight
  const busy=!!g.party?.busy?.()
  own=busy?'':carried(s,g.id)
  f.cargo=lifts[own]?.weight||0
  const items=s.freight
  for(let id in objects)if(!items[id]){objects[id].removeFromParent();delete objects[id]}
  for(let [id,q] of Object.entries(items)){
   const o=objects[id]??=make(g.world,id)
   const p=g.players.get(q.who),a=p?.actor
   o.visible=!q.who||!!a
   if(q.who&&a){
    const first=p.id===g.id&&!a.obj.visible
    if(first){
     const h=Math.tan(g.cam.fov*PI/360)
     o.position.set(0,-h*.23+sin(g.t*3)*.002,-.291).applyQuaternion(g.cam.quaternion).add(g.cam.position)
     o.quaternion.copy(g.cam.quaternion);o.rotateZ(.04*sin(g.t*4));o.scale.setScalar(.697)
    }else{
     mouth(a,o.position);a.head.getWorldQuaternion(o.quaternion)
     o.rotateX(.276*sin(g.t*3.07)+(a.air||0)*-.225)
     o.rotateZ(.086*sin(g.t*4.19));o.scale.setScalar(p.bird===2?.799:.907)
    }
   }else if(!q.who&&q.pos){
    o.position.fromArray(track(q,now))
    const t=clamp((now-q.sent)/(q.end-q.sent),0,1)
    o.rotation.set(.165-t*PI*2.5,.441*t,t*PI*2)
    o.scale.setScalar(.947)
   }
  }
  if(!own||g.story)strip.hidden=true
  showAim()
  if(!own||g.story)return
  const label=holding!==false?(aim?.target?'Передать · '+safe(g.players.get(aim.target)?.name||'другу'):'Отпустите, чтобы бросить'):'Зажать · бросок'
  const key=own+label
  if(shown!==key){
   shown=key
   strip.innerHTML='<span>'+I(sites[own].icon,18)+sites[own].title+'</span><b>'+K('T')+label+'</b><b>'+K('Y')+'Вернуть</b>'
  }
  strip.hidden=false
 }
 function state(prev){
  const key=carried(g.s,g.id)
  if(key&&!own&&key!==carried(prev,g.id))g.track=null
  if(!key){holding=false;aim=null}
  own=key
 }
 function key(e,down){
  if(g.dialog||g.story||g.party?.busy?.())return
  const hand=carried(g.s,g.id)
  if(!hand)return
  if(e.code==='KeyY'){
   if(down&&!e.repeat)g.send({t:'toss',back:true})
   return true
  }
  if(e.code!=='KeyT')return
  e.preventDefault()
  if(down){
   if(!e.repeat){holding=g.t;showAim()}
  }else if(holding!==false){
   showAim();g.network()
   if(aim)g.send({t:'toss',...aim})
   holding=false
  }
  return true
 }
 function receive(m){
  if(!g.active||m.t!=='act')return
  if(!['carry','throw','delivered','bounce'].includes(m.a))return
  const p=g.players.get(m.id),a=p?.actor
  if(!a)return
  let pnt=g.s.freight?.[m.target]?.pos
  const vol=clamp(1.85/(a.obj.position.distanceTo(g.flight.p)+.3),.048,.98)
  if(m.a==='bounce'){sfx('step',p.bird,vol);return}
  if(m.a==='throw'){a.move('peck',g.t);sfx('jump',p.bird,vol*.433)}
  else{
   a.move('peck',g.t)
   const point=V(...(pnt||sites[m.target].pos))
   g.effects?.burst(point,m.a==='carry'?'puff':'sun',p.bird,m.a==='carry'?3:8,1.03)
   sfx(m.a==='carry'?'tick':'catch',p.bird,vol)
  }
 }
 return {key,clear,frame:draw,receive,state,
  load(w){if(!w.zone)gifts(w)},
  hide(id){const q=g.s.freight?.[id];return !!(q?.path||q?.who)},
  verb(id){
   if(own&&lifts[own]?.to===id)return lifts[own].verb
   if(Object.hasOwn(lifts,id))return 'Взять в клюв · '+sites[id].title.toLocaleLowerCase('ru')
  },
  hint(){
   if(!own||!lifts[own])return
   const id=lifts[own].to
   return [lifts[own].verb,sites[id].title+'. Можно передать груз другу на T.',[id]]
  },
  dismiss(){holding=false}}
}
