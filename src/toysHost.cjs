const {engine,upright,tilt,getPos}=require('./toysPhysics.cjs')
const {tasks,tiles,cans,ducks,bin,binR,clp,releaseVector,pieces,beak,apart,lineX,toyHeight}=require('./toysPlan')
const {blocked}=require('./partyWalls.cjs')
const {hypot,abs,min,max,round}=Math
const nbits=x=>Number(!!(x&1))+Number(!!(x&2))+Number(!!(x&4))
module.exports=api=>{
 const {all,send,act,say,progress,update,note}=api
 const event=(r,op,data)=>all(r,{t:'toys',op,...data})
 function free(r,p){
  return !r.s.zone&&r.s.open&&!p.grabbed&&!api.town?.busy?.(r,p)&&!api.party?.busy?.(r,p)&&!api.trapeze?.busy?.(r,p)&&!api.pitch?.busy?.(r,p)&&!api.cargo?.busy?.(r,p)
 }
 const jaw=(p,yaw=p.rot[0],pitch=p.rot[1],radius=.039)=>beak(p.p,p.bird,yaw,pitch,radius,p.flags&1)
 const hand=(x,p)=>x.props.find(o=>o.by===p.id)
 const targets=(x,items)=>items.map(i=>x.props[i.i])
 function closer(p,o){
  const pos=getPos(o.b)
  const eye=[p.p[0],p.p[1]+.558*toyHeight[p.bird],p.p[2]]
  return apart(eye,pos)<.746&&!blocked(0,eye,pos,true)
 }
 function init(r){
  const x={clock:Date.now(),remaining:0,active:0,plays:[new Set(),new Set(),new Set(),new Set()],bonus:new Set(),
    reset:[0,0,0,0],hands:new Map(),contacts:[],tins:new Set(),armed:false,running:false}
  function hit(o,u,speed){
   const b=o.air&&o.item.kind==='ball'?o:u?.air&&u.item.kind==='ball'?u:null
   const dest=b===o?u:o
   if(b&&dest?.item.kind==='tin'&&b.air.start[0]>=lineX-.378&&b.air.valid&&speed>.43){
    x.armed=true;x.plays[0].add(b.air.by)
   }
   if(o.air)o.air.touched=true
   if(u?.air)u.air.touched=true
   if(speed>.316&&x.contacts.length<11&&x.clock>(o.hitAt||0)){
    o.hitAt=x.clock+105
    const source=u?.item.kind==='tin'?u:o
    x.contacts.push([source.i,Math.min(130,Math.round(speed*21))])
   }
  }
  Object.assign(x,engine(hit))
  x.cans=targets(x,cans);x.ducks=targets(x,ducks);x.tiles=targets(x,tiles)
  r.loose=x
  return x
 }
 function changed(r,x){
  const list=x.changed()
  const contacts=x.contacts.splice(0,5);x.contacts.length=0
  if(list.length||contacts.length)event(r,'poses',{q:list,at:x.clock,contacts})
 }
 function arms(r,x){
  event(r,'hands',{hands:[...x.hands.entries()].map(([id,h])=>[id,h.until,h.toss])})
 }
 function wake(x,millis=7600){
  if(x.active<Date.now()-120){x.remaining=0;x.clock=Date.now()}
  x.active=x.clock+millis
 }
 function posSync(r,p,x){
  if(!x)return
  send(p.ws,{t:'toys',op:'poses',q:x.changed(true),at:Date.now(),full:true})
  arms(r,x)
 }
 function win(r,x,i){
  const s=r.s.pranks,first=!(s.done&(1<<i))
  s.done|=1<<i
  const mission=tasks[i]
  let ok=false
  for(const p of r.list.values())if(x.plays[i].has(p.id)||apart(p.p,mission.pos)<4.71){
   if(progress.give(p,52,mission.title,9,'toys:'+i)){
    ok=true;send(p.ws,{t:'medal',id:mission.id})
   }
  }
  if(first||ok){
   const word=['Шесть банок! Ни одной целой пирамиды.','Домино добралось до звонка!','Вся семья утят купается в корзине!','Три передачи подряд! Ни одной крошки на полу.']
   note(r,word[i],mission.icon)
   event(r,'solved',{game:i,at:Date.now()})
  }
 }
 function reset(r,x,p,game,now){
  if(!Number.isInteger(game)||!tasks[game]||x.reset[game]>now)return
  const group=x.props.filter(o=>o.item.game===game)
  if(group.some(o=>o.by&&o.by!==p.id)){say(p,'У друга сейчас в клюве часть этой игры.');return}
  x.reset[game]=now+1000
  for(const o of group)x.snap(o)
  const v=r.s.pranks
  if(!game){x.tins.clear();x.armed=false;v.strike=0}
  if(game===1){x.running=false;v.domino=0}
  if(game===2){v.ducks=0}
  x.plays[game].clear()
  if(x.hands.has(p.id)){x.hands.delete(p.id);arms(r,x)}
  update(r);changed(r,x);event(r,'reset',{game,by:p.id})
 }
 function hold(r,x,o,p,catching){
  const a=o.air
  x.suspend(o,p.id)
  x.plays[o.item.game].add(p.id)
  if(o.item.kind==='tin')x.tins.add(o.i)
  x.hands.delete(p.id)
  o.passes=0
  if(catching&&a&&a.by!==p.id&&!a.touched&&apart(a.start,p.p)>.944&&r.list.has(a.by)){
   o.passes=Math.min(999,(a.passes||0)+1)
   const prev=r.s.pranks.passes
   r.s.pranks.passes=max(prev,o.passes)
   x.plays[3].add(p.id);x.plays[3].add(a.by)
   if(o.passes===3)win(r,x,3)
   if(prev!==r.s.pranks.passes||o.passes===3)update(r)
  }
  if(!catching)act(r,p,'peck')
  changed(r,x);arms(r,x)
  event(r,catching?'catch':'take',{by:p.id,i:o.i,passes:o.passes})
 }
 function drop(r,x,o,p,yaw,force=null,now=Date.now(),safeExit=false){
  const isThrow=force!==null,i=o.i,k=o.item.kind
  const dir=yaw??p.rot[0],pitch=p.rot[1]
  const start=jaw(p,dir,pitch,o.item.r)
  if(safeExit){
    x.snap(o);changed(r,x);return
  }
  if(!isThrow&&k==='tile'){
   const holes=tiles.filter(t=>!x.tiles.some(u=>!u.by&&apart(getPos(u.b),t.slot)<.076))
    .sort((a,b)=>apart(start,a.slot)-apart(start,b.slot))
   const slot=holes.find(t=>t.i===o.i&&min(apart(start,t.slot),apart(p.p,t.slot))<.488)
   if(slot){
    x.snap(o,slot.slot,slot.face)
    act(r,p,'peck');event(r,'placed',{by:p.id,i});changed(r,x)
    x.hands.delete(p.id);arms(r,x)
    return
   }
  }
  let v=[0,.062,0],out=start,angle=dir
  if(isThrow){
   let mate,best=Infinity
   for(const [id,h] of x.hands)if(h.until>now&&p.id!==id){
    const q=r.list.get(id)
    if(!q||!free(r,q))continue
    const d=apart(p.p,q.p)
    if(d>5.37||d>=best)continue
    const hit=jaw(q)
    if(!releaseVector(o.item,p.p,p.bird,dir,pitch,force,!!(p.flags&1),hit).aim)continue
    mate=hit;best=d
   }
   const next=releaseVector(o.item,p.p,p.bird,dir,pitch,force,!!(p.flags&1),mate)
   ;({p:out,v,yaw:angle}=next)
  }
  out=x.safe(p.p,out,o.item)
  if(isThrow){
   x.fling(o,out,v,angle,p.id,now,o.passes)
   o.air.valid=p.p[0]>=lineX
   o.air.far=hypot(out[0]-bin[0],out[2]-bin[2])>.925
  }else{
   x.fling(o,out,v,angle,p.id,now)
   o.air=null
   act(r,p,'peck')
  }
  x.hands.delete(p.id)
  event(r,isThrow?'throw':'put',{by:p.id,i})
  changed(r,x);arms(r,x);wake(x)
 }
 function nudge(r,x,p,o,angle){
  const k=o.item.kind,key=o.item.game
  wake(x)
  x.plays[key].add(p.id)
  if(k==='tin')x.tins.add(o.i)
  if(k==='tile'&&o.item.style===0&&upright(o)){
   angle=o.item.face+Math.PI
   x.running=x.clock+6190
  }
  x.nudge(o,angle,k==='tile'?.616:k==='tin'?.922:2.732,k==='tile'?.03:k==='tin'?.381:1.168)
  o.air={by:p.id,start:getPos(o.b),time:Date.now(),touched:true,valid:p.p[0]>=lineX}
  act(r,p,'peck')
  event(r,'nudged',{i:o.i,by:p.id})
  wake(x)
 }
 function packet(r,p,m){
  if(m.t!=='toys')return
  const now=Date.now()
  if(r.s.zone||!r.s.pranks)return true
  if(m.op==='sync'){
   if(now>=(p.toysSync||0)){p.toysSync=now+1200;posSync(r,p,r.loose)}
   return true
  }
  if(!free(r,p)||now<(p.toyAction||0)&&m.op!=='cast'&&m.op!=='put'||!['grab','pull','cast','reset','tap','catch','put'].includes(m.op))return true
  p.toyAction=now+42
  const x=r.loose||init(r)
  const o=hand(x,p),yaw=Number.isFinite(m.dir)?m.dir%(2*Math.PI):p.rot[0]
  if(m.op==='reset'){reset(r,x,p,m.game,now);return true}
  if(m.op==='catch'&&!o){
   const h=x.hands.get(p.id)
   if(!h||h.until<now+1207){
    x.hands.set(p.id,{until:now+1630,toss:0})
    arms(r,x);wake(x)
   }
   return true
  }
  if((m.op==='tap'||m.op==='grab')&&!o&&Number.isInteger(m.i)){
   const a=x.props[m.i]
   if(!a||a.by||!closer(p,a))return true
   if(m.op==='grab')hold(r,x,a,p,a.air&&!a.air.touched&&a.air.by!==p.id)
   else nudge(r,x,p,a,yaw)
   return true
  }
  if(!o)return true
  if(m.op==='pull'){
   const current=x.hands.get(p.id)
   if(!current?.toss){x.hands.set(p.id,{until:0,toss:now});arms(r,x)}
   return true
  }
  if(m.op==='put'||m.op==='cast'){
   const strength=m.op==='cast'?clp(Number.isFinite(m.power)?m.power:.56,.148,1):null
   drop(r,x,o,p,yaw,strength,now)
  }
  return true
 }
 function measure(r,x,now){
  let dirty=false
  const s=r.s.pranks
  if(x.armed){
   const n=x.cans.filter(o=>!x.tins.has(o.i)&&!o.by&&!upright(o,.152)).length
   if(n>s.strike){s.strike=n;dirty=true}
   if(n===6){win(r,x,0);x.armed=false;dirty=true}
  }
  if(x.running){
   let n=x.tiles.filter(o=>!o.by&&tilt(o.b)<.861&&apart(o.item.slot,getPos(o.b))<.51).length
   if(n>s.domino&&(!(n%3)||n>=tiles.length-1)){s.domino=n;dirty=true}
   if(n>=tiles.length&&tilt(x.tiles.at(-1).b)<.84){win(r,x,1);dirty=true;x.running=false}
   if(now>x.running)x.running=false
  }
  for(const o of x.ducks){
   const a=o.air,bit=1<<o.item.style
   if(!a||!a.far||o.by||s.ducks&bit||now>a.time+3900)continue
   const q=o.b.position,dy=q.y-bin[1],dist=hypot(q.x-bin[0],q.z-bin[2])
   if(dy>0)a.above=true
   if(a.above&&dy<-.041&&dist<binR-.032&&o.b.velocity.y<=0){
    a.far=false;s.ducks|=bit;dirty=true
    x.plays[2].add(a.by)
    event(r,'duck',{by:a.by,i:o.i,n:nbits(s.ducks)})
    if(s.ducks===7)win(r,x,2)
   }
  }
  if(dirty)update(r)
 }
 function tick(r,now){
  const x=r.loose
  if(!x||r.s.zone)return
  const open=[]
  for(const [id,h] of x.hands){
   const p=r.list.get(id)
   if(!p||!free(r,p)||(!h.toss&&h.until<=now)||(h.toss&&h.toss+9500<now)){x.hands.delete(id);arms(r,x);continue}
   if(h.until>now)open.push({p,pt:jaw(p)})
  }
  for(const o of x.props)if(o.by){
   const p=r.list.get(o.by)
   if(!p){x.snap(o);changed(r,x)}
   else if(!free(r,p))drop(r,x,o,p,null,null,now,true)
  }
  if(now>x.active)return
  x.remaining+=clp(now-x.clock,0,123);x.clock=now
  while(x.remaining>=10){
   x.remaining-=10;x.step(.01)
   if(open.length)for(const o of x.props){
    if(o.by||!o.air||o.air.touched||o.air.time+2330<now)continue
    for(const q of open){
     if(o.air.by===q.p.id||!x.hands.has(q.p.id)||apart(q.pt,getPos(o.b))>.384)continue
     if(!blocked(0,q.pt,getPos(o.b),true)){hold(r,x,o,q.p,true);break}
    }
   }
  }
  measure(r,x,now)
  changed(r,x)
  if(!x.props.some(o=>o.b.sleepState!==2))x.active=0
  else if(x.active<now+110){
   for(const o of x.props)if(!o.by)o.b.sleep()
   x.active=0
  }
 }
 function leave(r,p){
  const x=r.loose
  if(!x)return
  const o=hand(x,p)
  if(o)drop(r,x,o,p,null,null,Date.now(),true)
  if(x.hands.delete(p.id))arms(r,x)
  if(!r.list.size)zone(r)
 }
 function zone(r){
  r.loose=null
  if(r.s.pranks)Object.assign(r.s.pranks,{domino:0,strike:0,ducks:0})
 }
 return {packet,leave,zone,tick,save(r,state){
  if(state.pranks)state.pranks={...state.pranks,domino:0,strike:0,ducks:0}
 }}
}
