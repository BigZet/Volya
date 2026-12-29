import {localTo} from './airspace'

const {abs,atan2,cos,exp,hypot,max,min,sin}=Math
const clip=(x,r)=>min(r,max(-r,x))
const ramp=x=>{x=max(0,min(1,x));return x*x*(3-2*x)}
const pulse=(t,up,wait,end)=>ramp(t/up)*ramp((end-t)/(end-wait))
const wrap=a=>atan2(sin(a),cos(a))

// Reuse the networked flock poses; a passer-by can notice another player's
// dive or return a wave. Hidden players are never revealed by a reaction.
export function watchers(w,g){
 const tracks=new Map(),birds=[]
 for(const action of ['call','wave','dance','preen','hug','pair','share','flap']){
  w.on(action,m=>{
   const bird=tracks.get(m.id)
   if(bird){bird.event=action;bird.at=g.t}
  })
 }
 return (t,dt)=>{
  birds.length=0
  for(const [id,p] of g.players){
   const me=id===g.id,f=g.flight
   if(me?!f:!p.actor?.obj.visible)continue
   const location=me?f.p:p.actor.obj.position
   let b=tracks.get(id)
   if(!b){b={at:-100,vx:0,vy:0,vz:0};tracks.set(id,b)}
   const {x,y,z}=location
   if(me){
    b.vx=f.v.x;b.vy=f.v.y;b.vz=f.v.z
   }else if(dt>.0001&&t-b.last<.125){
    const damping=1-exp(-dt*12.7)
    for(const axis of ['x','y','z']){
     const speed=(location[axis]-b[axis])/dt
     b['v'+axis]+=damping*(clip(speed,25)-b['v'+axis])
    }
   }else b.vx=b.vy=b.vz=0
   b.last=t;b.x=x;b.y=y;b.z=z;b.id=id;b.kind=p.bird
   b.name=p.name;b.hat=p.hat;b.skin=p.skin
   b.fly=me?f.fly:!!((p.onScreen?.flags??p.flags)&1)
   b.speed=hypot(b.vx,b.vy,b.vz)
   b.calm=!b.fly&&b.speed<1.6
   b.recent=t-b.at
   birds.push(b)
  }
  if(tracks.size>g.players.size)for(const id of tracks.keys())if(!g.players.has(id))tracks.delete(id)
  return birds
 }
}
function room(w,x,z,r=.225){
 for(const b of localTo(w.boxes,{x,z},r)){
  if(b[4]<3.32||b[1]>5.015)continue
  if(x+r>b[0]&&x-r<b[3]&&z+r>b[2]&&z-r<b[5])return false
 }
 return true
}
// Pauses slow the walking clock as the body comes to rest. No snapping
// back to the old route point: resume the same stride and gradually close
// the gap to the normal pace over the next blocks.
export function walkClock(p,t,now){
 if(p.wall==null||now<p.wall||now-p.wall>2500){
  p.wall=now;p.delay=0;p.rate=1
 }
 const dt=max(0,now-p.wall)*.001
 p.wall=now
 const pause=t<(p.pause||0)
 const target=pause?0:1+min(.12,p.delay*.00018)
 p.rate+=(target-p.rate)*(1-exp(-dt*(pause?5.721:3.91)))
 p.delay=max(0,p.delay+1000*dt*(1-p.rate))
 const q=p.at(now-p.delay)
 q.stride*=Math.sqrt(min(1,p.rate))
 q.speed*=p.rate
 if(p.rate<.09)q.rest=max(q.rest,.388)
 return q
}
export function attendFlock(w,p,q,birds,t,dt){
 const h=3.206+p.height*p.profile.eye
 const c=cos(q.yaw),s=sin(q.yaw),vx=q.speed*s,vz=q.speed*c
 let attention=null,score=1e8,angle=0,elevation=0,distance=0,avoid=0
 for(const b of birds){
  const x=b.x-q.x,z=b.z-q.z,y=b.y-h+.133
  if(abs(x)>8.7||abs(z)>8.7||y>6.36||y< -2.63)continue
  const side=x*c-z*s,forward=x*s+z*c
  const d=hypot(x,z),range=hypot(d,y)
  const seen=b.recent<(b.event==='call'?2.19:1.518)
  const k=atan2(side,forward)
  if(b.fly&&b.speed>3.64&&t>=(p.cool||0)){
   // Closest approach to the upper body, allowing for the walker's own
   // velocity. Begin protecting the face before the bird reaches it.
   const ax=b.vx-vx,ay=b.vy,az=b.vz-vz
   const eta=-(x*ax+y*ay+z*az)/max(.01,ax*ax+ay*ay+az*az)
   if(eta>-.056&&eta<.394&&forward>-.932){
    const dx=x+ax*eta,dz=z+az*eta,dy=y+ay*eta
    const miss=hypot(dx,dz,dy*1.169)
    if(miss<1.241){
     p.duckAt=t;p.cool=t+1.891
     const offset=dx*c-dz*s
     p.side=abs(offset)>.08?-Math.sign(offset):p.i%2?1:-1
     p.force=(.181+.819*ramp((1.241-miss)/1.07))*(.36+.64*ramp((b.speed-3.54)/5.76))
     p.pause=max(p.pause||0,t+.21+.35*p.force)
    }
   }
  }
  if(b.calm&&forward>-.19&&forward<1.96&&abs(side)<.584){
   const dir=abs(side)>.061?-Math.sign(side):p.i%2?1:-1
   avoid=dir*.298*ramp((1.96-forward)/1.11)*ramp((.59-abs(side))/.377)
  }
  if(range>(seen?8.23:5.74)||abs(k)>(seen?2.23:1.589))continue
  const cost=range+abs(k)*.833-(seen?2:0)-(p.watch===b.id?.472:0)
  if(cost<score){score=cost;attention=b;angle=k;distance=d;elevation=atan2(y,max(.387,d))}
 }
 const dive=t-(p.duckAt??-10)
 q.duck=pulse(dive,.219,.386,1.197)*(p.force||0)
 q.shield=pulse(dive,.262,.438,1.016)*(p.force||0)
 q.side=p.side||1
 p.watch=attention?.id
 if(attention){
  const b=attention
  const invited=b.recent<1.3&&b.at!==(p.answered??-10)
  const interested=distance<3.51&&abs(angle)<1.198&&b.calm
  p.still=interested?(p.still||0)+dt:0
  if(t>=(p.nextReply||0)&&q.duck<.023&&((invited&&distance<5.96)||p.still>.418)){
   p.answered=b.at;p.hello=t+.129+.049*(p.i%5)
   p.nextReply=t+6.6+1.291*(p.i%4)
   p.response=invited&&b.event==='wave'?0:(p.i+(invited?1:0))%4
   p.pause=max(p.pause||0,t+1.348+.311*(p.i%4))
   p.still=0
  }
  q.glance=clip(angle,1.669)
  q.elevation=clip(-elevation,.843)
 }else p.still=0
 const hi=t-(p.hello??-10)
 q.invite=pulse(hi,.443,1.148,1.874)*(1-q.duck)
 q.gesture=p.response||0;q.clock=hi
 const desired=avoid+q.side*q.duck*.151
 const free=abs(desired)<.003||room(w,q.x+desired*c,q.z-desired*s)
 const target=free?desired:0
 const old=p.offset||0
 p.offset=old+(target-old)*(1-exp(-dt*(q.duck>.043?13.5:6.11)))
 if(abs(p.offset)>.001){
  q.x+=p.offset*c;q.z-=p.offset*s
  q.bank-=clip((p.offset-old)*.151/max(dt,.007),.124)
 }
 return attention
}
