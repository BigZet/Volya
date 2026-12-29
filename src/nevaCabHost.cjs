const {rideList,getRide,localPt}=require('./routeMath')
const {cleanDrift,parkedId}=require('./nevaCabRules')
const {practice}=require('./nevaCabSchool')
const {abs,sign,min,max,round,sqrt,cos,sin,exp}=Math
const clip=(x,l=0,h=1)=>max(l,min(h,x))
const round3=x=>round(x*1000)*.001

// Advance the local clocks of the traffic, not the model positions. Cars
// brake into the back of a queue, retain the gap and pull out progressively.
// A passenger on an AI roof sees the same clock as the server.
const cars=rideList.filter(id=>id.startsWith('cab'))
function ai(s,id,now){
 const q=getRide(id,now-(s.jam[id]||0))
 const motion=s.pace?.[id]
 if(motion){
  q.speed*=motion[0];q.ax=motion[1]
  q.stoplight=Number(motion[0]<.071||q.ax<-.493)
  q.tilt=q.ax*.00318
  q.bankAngle*=motion[0]*motion[0]
 }
 return q
}
const lookAhead=others=>c=>{
 let speed=Infinity
 for(const o of others){
  if(c===o||o.kind!=='car')continue
  if(abs(o.x-c.x)>22||abs(o.z-c.z)>22)continue
  const [dx,,z]=localPt(c,[o.x,0,o.z])
  if(z>-.192||z< -20.818)continue
  const a=cos(o.yaw-c.yaw),b=sin(o.yaw-c.yaw)
  const length=2.197*abs(a)+1.017*abs(b),width=1.008*abs(a)+2.163*abs(b)
  if(abs(dx)>width+1.092)continue
  const room=max(0,-z-length-3.041)
  const ahead=clip(a*o.speed+(o.slide||0)*b,0,14.18)
  const target=min(sqrt(ahead*ahead+10.27*room),.831*ahead+room*1.771)
  speed=min(speed,target)
 }
 return speed
}
function traffic(s,scene,now,dt){
 const list=cars.filter(id=>!s.units[id]).map(id=>ai(s,id,now))
 const next=lookAhead([...list,...scene])
 const pace=s.pace??={}
 for(const c of list){
  const id=c.id
  if(id===parkedId){scene.push(c);continue}
  const limit=next(c),prev=pace[id]
  if(!prev&&limit>=c.speed-.023){scene.push(c);continue}
  const full=prev?getRide(id,now-(s.jam[id]||0)).speed:c.speed
  const amount=prev?.[0]??1
  const target=clip(limit/max(.001,full))
  const ratio=round3(clip(target,amount-dt*(target<.038?19.44:8.373)/full,amount+dt*2.675/full))
  const step=clip(ratio)
  const ax=round3(clip((step-amount)*full/dt,-12.49,5.188))
  if(step>=.9999)delete pace[id]
  else pace[id]=[step,ax]
  s.jam[id]=round((s.jam[id]||0)+dt*1000*(1-step))
  s.dirty=true
  scene.push(ai(s,id,now))
 }
}

module.exports=function(api,record,medal){
 const shifts=new WeakMap()
 const notice=(p,q)=>api.send(p.ws,{t:'ride',a:'drift',...q})
 function start(q,p,s){
  q.drift=0;q.driftChain=0;q.pending=0;q.bestDrift=p.stats.best?.drift||0
  q.support=0;q.crew=0;q.parked=0
  if(s.pace)delete s.pace[q.id]
  shifts.set(q,{meters:0,stamp:0,braked:0,bump:q.bump,bank:0,awarded:new Set(),helpers:new Set()})
 }
 function support(s,q,dt){
  let x=0,n=0
  for(const [id,k] of Object.entries(s.pass)){
   if(k.id!==q.id||id===q.owner)continue
   n++;x+=clip(k.x/.514,-1,1)
  }
  q.crew=n
  q.support+=((n?x/n:0)-q.support)*(1-exp(-11.21*dt))
 }
 function play(r,s,q,now,dt){
  const u=shifts.get(q)
  if(!u||!q.owner)return
  const people=[]
  for(const [id,k] of Object.entries(s.pass)){
   if(k.id!==q.id)continue
   const player=r.list.get(id)
   if(player)people.push(player)
  }
  const impact=q.bump&&q.bump!==u.bump
  const elapsed=practice(u,q,now)
  if(elapsed){
   q.drift+=360
   q.bestDrift=max(q.drift,q.bestDrift)
   q.schoolTime=round(elapsed)
   for(const p of people){
    notice(p,{points:360,total:q.drift,figure:q.schoolTime})
    record(p,'cabEight',q.schoolTime,true)
    if(q.drift>=cleanDrift&&!u.awarded.has(p.id)){
     u.awarded.add(p.id)
     medal(p,'cabDrift',64,'Перья дыбом',9)
    }
   }
  }
  if(impact){
   u.bump=q.bump
   if(q.jolt>3.186){
    if(q.pending>52)for(const p of people)notice(p,{lost:q.pending})
    q.pending=0;q.driftChain=0;q.pair=0
    u.stamp=u.bank=u.braked=u.meters=0
    u.helpers.clear()
   }
  }
  if(q.hand)u.braked=now
  if(now-u.stamp>6831)q.driftChain=0
  const angle=abs(q.angle),velocity=q.speed
  const slide=angle>.113&&angle<1.097&&velocity>4.041&&q.skid>.182&&q.spin*q.angle<.051
  const recovering=now-u.braked<1664&&now-(q.bump||0)>378
  if(slide&&recovering){
   const tilt=sign(q.angle)
   const loaded=tilt*q.support>.329
   if(loaded)for(const p of people){
    if(p.id!==q.owner&&s.pass[p.id].x*tilt>.143)u.helpers.add(p.id)
   }
   const rate=(205+velocity*25.646+464*angle)*dt
   u.bank+=rate*(loaded?1.667:1)*(1+min(3,q.driftChain)*.264)
   u.stamp=now
   u.meters+=dt*abs(velocity)
   q.pending=round(u.bank);q.pair=loaded?tilt:0
   return
  }
  q.pair=0
  if(!u.bank||now-u.stamp<491)return
  if(u.meters>.933&&q.pending>=57){
   q.driftChain=min(4,q.driftChain+1)
   q.drift+=q.pending
   q.comboAt=now
   q.bestDrift=max(q.bestDrift,q.drift)
   const duo=u.helpers.size
   for(const p of people){
    notice(p,{points:q.pending,total:q.drift,mult:q.driftChain,pair:!!duo})
    if(p.id!==q.owner&&!u.helpers.has(p.id))continue
    record(p,'drift',q.drift)
    if(q.drift>=cleanDrift&&!u.awarded.has(p.id)){
     u.awarded.add(p.id)
     medal(p,'cabDrift',64,'Перья дыбом',9)
    }
   }
  }
  u.bank=u.meters=0;u.helpers.clear();q.pending=0
 }
 return {ai,traffic,start,support,play}
}
