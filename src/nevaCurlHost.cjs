const {launchFruit,trajectory,flickFruit,curlGoal}=require('./nevaCurlRules')

// Players ride the same car and share a score. A nudge replaces the shot
// seed at that instant. No client can submit a landing point or points.
module.exports=api=>{
 function game(s){
  return s.curl??={balls:new Map(),crew:new Set(),score:0,finish:0,last:0}
 }
 function status(s){
  const u=s.curl
  if(!u)return
  return {score:u.score,finish:u.finish,balls:[...u.balls].map(([id,b])=>[id,b.path.seed])}
 }
 function event(r,stage,data={}){
  api.all(r,{t:'ride',a:'curl',stage,...data})
 }
 function packet(r,s,p,k,m,now){
  if(k.id!=='tram'||(m.a!=='serve'&&m.a!=='flick')||now-k.since<287)return
  const u=game(s)
  if(u.finish||!Number.isFinite(m.yaw))return
  const yaw=m.yaw%(2*Math.PI)
  if(m.a==='serve'){
   if(!Number.isFinite(m.hold)||m.hold<0||m.hold>20000||u.balls.has(p.id))return
   const seed=launchFruit(k.x,k.z,yaw,m.hold,now)
   api.act(r,p,'peck')
   u.balls.set(p.id,{path:trajectory(seed),help:new Set(),counted:false})
   event(r,'serve',{by:p.id})
  }else{
   // A wing beat reaches a nearby orange once per bird. Give the
   // teammates' shots priority over your own if both are close.
   const queue=[...u.balls].sort(([i],[j])=>Number(i===p.id)-Number(j===p.id))
   let pushed=false
   for(const [id,b] of queue){
    if(b.counted||b.help.has(p.id))continue
    const seed=flickFruit(b.path,k,yaw,now)
    if(!seed)continue
    b.help.add(p.id)
    b.path=trajectory(seed)
    api.act(r,p,'flap')
    event(r,'flick',{by:p.id,owner:id});pushed=true
    break
   }
   if(!pushed){
    if(!(p.tramHint>now))api.send(p.ws,{t:'ride',a:'curl',stage:'far'})
    p.tramHint=now+1250
    return
   }
  }
  u.last=now;s.dirty=true
 }
 function finish(r,s,u,now){
  u.finish=now
  for(const id of u.crew){
   const p=r.list.get(id)
   if(!p||s.pass[id]?.id!=='tram')continue
   api.progress.give(p,123,'Мандариновый кёрлинг',22,'tramCurl')
   api.send(p.ws,{t:'medal',id:'tramCurl'})
  }
  event(r,'finish',{score:u.score})
 }
 function tick(r,s,now){
  let u=s.curl
  if(!u)return
  if(u.finish&&now-u.finish>10600||now-u.last>125000){
   delete s.curl;s.dirty=true;return
  }
  for(const [id,b] of u.balls){
   if(b.path.end>now)continue
   if(!b.counted&&!u.finish){
    const points=b.path.score
    b.counted=true;s.dirty=true
    if(points>0){
     u.crew.add(id)
     for(const i of b.help)u.crew.add(i)
     u.score+=points
    }
    event(r,'settle',{by:id,points})
    if(u.score>=curlGoal)finish(r,s,u,now)
   }
   if(now>b.path.end+946){u.balls.delete(id);s.dirty=true}
  }
 }
 return {packet,status,tick}
}
