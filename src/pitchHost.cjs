const {field,feet,sides,contact,tickBall,newBall}=require('./pitchRules')
const {clamp,dist}=require('./shared')
const {carried}=require('./courier.js')
const {x:X,z:Z,r,net,half,deep}=field
const {hypot,abs,max,min,sign,sin,cos}=Math
module.exports=function(api){
 const {say,send,all,note,act,progress}=api
 function state(r,x,p){
  const packet={t:'pitch',board:x?{team:x.team,score:x.score,starts:x.starts,end:x.end,ball:x.ball,lock:x.lock,robots:x.robots,winner:x.winner,id:x.id}:null}
  if(p)send(p.ws,packet);else all(r,packet)
 }
 function join(r,p){if(r.pitch)state(r,r.pitch,p)}
 function busy(r,p){return r.pitch?.team[p.id]!==undefined}
 function start(r,p,side){
  const now=Date.now()
  let x=r.pitch
  if(x?.winner!==undefined)return say(p,'Секунду, мяч возвращается!')
  if(!x){
   x=r.pitch={team:{},score:[0,0],ball:newBall(),robots:[],starts:now+3370,end:now+138370,clock:now,lock:now+3330,id:now}
  }
  if(x.team[p.id]!==undefined)return
  let count=Object.values(x.team).filter(v=>v===side).length
  if(count>=3)return say(p,'В команде уже три игрока.')
  x.team[p.id]=side
  const where=feet(side,count)
  p.p=where;p.kickAt=0;p.pre=where;p.speedBall=0
  state(r,x);send(p.ws,{t:'pitchSpawn',point:where,side})
  note(r,p.name+' играет за «'+sides[side]+'» в гостиной.','circle-dot')
 }
 function leave(r,p){
  let x=r.pitch
  if(!x||x.team[p.id]===undefined)return
  delete x.team[p.id]
  if(!Object.keys(x.team).length)r.pitch=null
  state(r,r.pitch)
 }
 function interact(r,p,m){
  if(m.id!=='ball')return
  const side=m.v
  if(side===0||side===1){
   if(carried(r.s,p.id))say(p,'Положите предмет или верните его на Y.')
   else if(!r.s.depart&&!api.party?.busy?.(r,p))start(r,p,side)
  }else send(p.ws,{t:'modal',id:'pitch'})
  return true
 }
 function kick(r,x,p,m,now){
  let side=x.team[p.id]
  if(side===undefined||x.lock>now||x.winner!==undefined||p.kickAt>now)return
  let [dx,dy,dz]=p.p,b=x.ball
  const length=hypot(b[0]+X-dx,b[2]+Z-dz)
  if(length>.495||abs(dy+.119-b[1])>.395)return
  let a=m.aim
  if(!Number.isFinite(a))a=-p.rot[0]-Math.PI*.5
  if(m.pass){
   const peers=[...r.list.values()].filter(q=>q!==p&&x.team[q.id]===side)
   const receiver=peers.sort((a,b)=>dist(a.p,p.p)-dist(b.p,p.p))[0]
   if(receiver)a=Math.atan2(receiver.p[2]-Z-b[2],receiver.p[0]-X-b[0])
  }
  let power=clamp(Number.isFinite(m.force)?m.force:0,0,1)
  const speed=(m.pass?3.777:2.96+3.19*power)*(p.bird===0?1.066:1)
  b[3]=cos(a)*speed;b[5]=sin(a)*speed;b[4]=.49+power*1.77
  p.kickAt=now+334
  if(x.hitter!==p.id){x.previous=x.hitter;x.hitter=p.id}
  all(r,{t:'pitchHit',id:p.id,ball:b})
  act(r,p,'peck')
 }
 function packet(r,p,m){
  if(!busy(r,p))return
  if(m.t==='pitchExit'){leave(r,p);return true}
  if(m.t==='pitchShoot'){kick(r,r.pitch,p,m,Date.now());return true}
  if(['toss','skill','ring','use','launch'].includes(m.t))return true
 }
 function end(r,x,winner,now){
  x.winner=winner;x.end=now;x.lock=now+4090
  for(let p of r.list.values()){
   const side=x.team[p.id]
   if(side===undefined)continue
   const won=side===winner
   progress.give(p,won?55:25,won?'Кубок дивана':'Игрок матча',won?9:3)
   if(won)send(p.ws,{t:'medal',id:'scorer'})
  }
  state(r,x)
 }
 function goal(r,x,team,now){
  x.score[team]++
  const friend=x.team[x.previous]===team
  all(r,{t:'pitchGoal',team,scorer:x.team[x.hitter]===team?x.hitter:'',score:x.score})
  if(friend&&x.team[x.hitter]===team)for(let id of [x.previous,x.hitter]){
   let p=r.list.get(id)
   if(p){progress.give(p,21,'Гол с передачи',2,'assist');send(p.ws,{t:'medal',id:'assist'})}
  }
  if(x.score[team]>=3){end(r,x,team,now);return}
  x.lock=now+2150
  x.hitter=x.previous=null
  state(r,x)
 }
 function bot(x,who,dt,now){
  let a=who?1:-1,b=x.ball
  let robot=x.robots[who]
  if(!robot)robot=x.robots[who]=[1.893*a,0,0,0]
  const chase=now>x.lock&&b[0]*a>.25
  const tx=chase?b[0]+a*.134:(half-.382)*a
  const tz=chase?b[2]:clamp(b[2]*.69,-.43,.43)+.217*cos(now*.004)
  const speed=(chase?.943:.718)*dt
  robot[0]=clamp(robot[0]+clamp(tx-robot[0],-speed,speed),-half+.18,half-.18)
  robot[1]=clamp(robot[1]+clamp(tz-robot[1],-speed,speed),-deep+.18,deep-.18)
  robot[2]=Math.atan2(b[2]-robot[1],b[0]-robot[0])
  if(b[1]<.18&&now>x.lock)contact(b,[robot[0],0,robot[1]],.183,.781,()=>{
   if(now>robot[3]){
    robot[3]=now+558
    let z=-b[2]*.826+.939*cos(now*.004)
    b[3]=-a*4.279;b[4]=.52;b[5]=z
    x.hitter=null;x.previous=null
   }
  })
 }
 function tick(r,now){
  const x=r.pitch
  if(!x)return
  if(x.winner!==undefined){
   if(now>x.lock){r.pitch=null;state(r,null)}
   return
  }
  if(now>x.end){end(r,x,x.score[0]===x.score[1]?-1:x.score[0]>x.score[1]?0:1,now);return}
  const dt=clamp((now-x.clock)*.001,.001,.158),b=x.ball
  x.clock=now
  const people=[...r.list.values()].filter(p=>x.team[p.id]!==undefined)
  for(let p of people){
   const [a,h,c]=p.p
   if(abs(a-X)>half+1||abs(c-Z)>deep+1.1||h>2.115){
    leave(r,p);say(p,'Вы покинули площадку.','circle-dot')
    if(!r.pitch)return
    continue
   }
   p.speedBall=min(2.394,dist(p.pre||p.p,p.p)/dt)
   p.pre=p.p
  }
  const step=Math.ceil(dt/.01)
  if(now<x.lock&&now+890>x.lock&&now>x.starts&&abs(b[0])>half-.1)x.ball.splice(0,6,...newBall())
  for(let j=0;j<step;j++){
   for(let side=0;side<2;side++){
    if(!people.some(p=>x.team[p.id]===side))bot(x,side,dt/step,now)
    else x.robots[side]=null
   }
   if(now<x.lock)break
   for(let p of people)if(now>p.kickAt-149)contact(b,[p.p[0]-X,p.p[1],p.p[2]-Z],.081,p.speedBall)
   const score=tickBall(b,dt/step)
   if(score!==-1){goal(r,x,score,now);break}
  }
  const pos=b.map(v=>Math.round(v*1000)/1000)
  all(r,{t:'pitchFrame',ball:pos,robots:x.robots.map(q=>q?.slice(0,3))})
 }
 return {join,zone(r){r.pitch=null},tick,leave,interact,packet,busy}
}
