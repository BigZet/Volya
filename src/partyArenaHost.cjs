const {arenas,botCircle,chest,pointAt,tau}=require('./partyArena.js')
const {inside}=require('./partyHideSpots.js')
const {dist,delta,unit,lerp,sum,len,clamp,look}=require('./partyTracks.js')
const {blocked}=require('./partyWalls.cjs')

function arenaHost(s){
 const {a}=s
 const arena=arenas[a.zone]
 function nearest(u,slots=s.active){
  let distMin=Infinity,target
  for(let v of slots){
   if(v===u||v.m.out||v.m.down>s.now||v.m.awayAt)continue
   const gap=dist(u.p,v.p)
   if(gap<distMin){distMin=gap;target=v}
  }
  return target
 }
 function farthestSeat(u){
  const players=s.active.filter(v=>v!==u&&!v.m.out)
  let best=0,seat=arena.seats[0]
  for(let q of arena.seats){
   let gap=Math.min(...players.map(v=>dist(v.p,q)))
   if(gap>best){best=gap;seat=q}
  }
  return seat
 }
 function respawn(u,initial=false){
  let p=initial?arena.seats[u.m.place%arena.seats.length]:farthestSeat(u)
  let rot=pointAt(arena,chest({...u,p}))
  u.m.awayAt=0
  u.prev=p.slice()
  if(u.bot){
   u.p=p.slice();u.rot=rot;u.v=[0,0,0];u.flags=1
   u.angle=Math.atan2((p[2]-arena.center[2])/arena.radii[2],(p[0]-arena.center[0])/arena.radii[0])
  }else s.teleport(u,p,rot)
  s.mark()
 }
 function populate(total){
  const species=[1,3,2,4,0]
  while(s.active.length<total)s.bot(species[(s.active.length-1)%species.length])
 }
 function limit(u){
  if(u.m.out||u.m.down>s.now)return
  if(!inside(u.p,arena.bounds,.047*arena.scale)){
   if(!u.m.awayAt){u.m.awayAt=s.now+2650;s.mark()}
   if(s.now>=u.m.awayAt){
    respawn(u);s.event('boundary',{id:u.id},u)
   }
  }else if(u.m.awayAt){u.m.awayAt=0;s.mark()}
 }
 function steer(u,target,dt,speed,fly=true){
  if(!dt)return
  const t=clamp(dt*arena.scale*speed/Math.max(.001,dist(u.p,target)))
  const pos=lerp(u.p,target,t)
  if(blocked(a.zone,chest(u),chest({...u,p:pos})))return
  u.v=delta(pos,u.p).map((n,i)=>.58*n/dt+.42*u.v[i])
  if(len(u.v)>.023)u.rot=look(u.v)
  u.rot[1]=clamp(u.rot[1],-.62,.59)
  u.p=pos;u.flags=fly?1:0
 }
 function circle(u,dt,pace=1,scale=1){
  u.angle+=dt*pace*(u.m.place%2===0?1:-1)
  steer(u,botCircle(arena,u.angle,u.m.place*2.122,scale),dt,Math.abs(pace)*2.41)
 }
 function validDirection(dir){
  return Array.isArray(dir)&&dir.length===3&&dir.every(Number.isFinite)&&Math.abs(len(dir)-1)<.12
 }
 return {arena,nearest,farthestSeat,respawn,populate,limit,steer,circle,validDirection}
}
module.exports=arenaHost
