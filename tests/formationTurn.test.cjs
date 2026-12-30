const assert=require('node:assert/strict')
const test=require('node:test')
const {buildSync}=require('esbuild')
const js=buildSync({stdin:{resolveDir:__dirname,contents:`
 export {Flight} from '../src/flight'
 export {initial,birds} from '../src/shared'
 export {readLeader,aimWing} from '../src/wingLine'
 export {sourceFrame} from '../src/formationClock'
 export {remember,samplePath} from '../src/remote'
 export {acceptMotion,unpackMotion} from '../src/motionWire'
`},platform:'node',bundle:true,write:false}).outputFiles[0].text
const box={}
Function('module','exports',js)(box,{})
const {Flight,initial,birds,readLeader,aimWing,sourceFrame,remember,samplePath,acceptMotion,unpackMotion}=box.exports
const {round,abs,min,sin,cos}=Math

// W for the pilot, K for the follower. Only the pilot's look input
// changes during a bend. Neither flight is steered along a scripted arc.
function paired(leader,b,slot,rate,lag,yawRate,wind=0){
 const s=initial();s.open=true;s.zone=1
 const world={terrain:()=>0,limits:[-160,0,-200,160,110,180],boxes:[],perches:[],
   airAt(p,t,s,out){out.x=wind;out.y=out.z=0;return out}}
 const a=new Flight(world,s,[0,48,68],leader,[0,0],()=>{})
 const f=new Flight(world,s,[slot*.76,48,71.28],b,[0,0],()=>{})
 for(const g of [a,f]){
   g.v.z=-12.15*birds[leader].speed
   g.speed=g.airSpeed=-g.v.z;g.cruise=12.15*birds[g.b].speed;g.glide=1;g.thermals=[]
   g.drive.span=g.drive.gliding=1;g.drive.cruise=g.speed/g.cruise
 }
 const mate={goal:a.p.clone(),id:'a',bird:leader,name:'Pilot'}
 const players=new Map([['a',mate]])
 const dt=1/rate,sub=Math.ceil(120/rate),visual=a.p.clone()
 const incoming=[],outgoing=[],server={}
 let trail,latest,next=50,last=-1000
 let bank=0,turn=0,lift=0,up=0,hand=0,n=0,nearest=10,side=10
 for(let i=0;i<rate*4.75;i++){
   const t=i*dt,now=t+dt,ms=t*1000
   // The server forwards the latest move every 50 ms. Model latency
   // both ways and keep identical source timestamps on repeated frames.
   if(ms-last>=29.999){
     incoming.push({at:ms+lag,phase:round(ms),packet:a.packet()})
     last=ms
   }
   while(next<=ms+.0001){
     while(incoming[0]?.at<=next+.0001){
       latest=incoming.shift()
       latest.stamp=sourceFrame(server,latest.phase,10000+round(latest.at),1)
     }
     if(latest)outgoing.push({...latest,sent:10000+next,receive:next+lag})
     next+=50
   }
   while(outgoing[0]?.receive<=ms+.0001){
     const {packet,sent,stamp}=outgoing.shift()
     const [x,y,z,angle,tilt,flags]=packet.a
     mate.goal.set(x,y,z);mate.turn=angle;mate.tilt=tilt;mate.flags=flags
     mate.motion=unpackMotion(mate.motion,acceptMotion(packet.motion))
     remember(mate,sent,stamp,10000+ms,1)
     if(t>=.32)trail=readLeader(trail,x,y,z,angle,stamp,t-(sent-stamp)*.001)
   }
   if(t>=1.69)a.look(-yawRate*dt,0)
   const keys={assist:0,forward:trail?0:1,up:0}
   if(trail)aimWing(trail,f,slot,now,dt,keys,leader,mate)
   f.formation(dt,players,'f',10000+1000*now)
   a.airTime=f.airTime=10000+ms
   for(let j=0;j<sub;j++){
     a.stepPhysics(dt/sub,{forward:1,assist:0},s)
     f.stepPhysics(dt/sub,keys,s)
   }
   a.shoulders(dt);f.shoulders(dt)
   if(samplePath(visual,mate,10000+ms)&&t>1.3){
     nearest=min(nearest,f.p.distanceTo(visual))
     const x=f.p.x-mate.goal.x,z=f.p.z-mate.goal.z
     side=min(side,slot*(x*cos(mate.turn)-z*sin(mate.turn)))
   }
   if(t<2.99)continue
   n++
   const inside=slot>0?f.wings.port:f.wings.starboard
   bank+=f.lean;turn+=a.lean;lift+=f.wake.dip
   up+=Number(f.wake.dip>.015)
   hand+=Number(inside.strips[1].up>.015)
 }
 return {leader,b,slot,rate,lag,bank:bank/n,turn:turn/n,lift:lift/n,up:up/n,hand:hand/n,nearest,side}
}

test('Two moving birds keep the assigned side, bank and find the rising edge at a 20 Hz server rate',()=>{
 for(const leader of [0,2])for(const b of [0,2])for(const slot of [1,-1]){
   const yawRate=leader===b?-.58:.58
   const r=paired(leader,b,slot,slot>0?60:30,slot>0?15:48,yawRate)
   const info=JSON.stringify(r)
   assert.ok(r.side>.07&&r.nearest>.4,info)
   assert.ok(abs(r.turn)>.31&&r.turn*r.bank>0&&abs(r.bank)>.59*abs(r.turn),info)
   assert.ok(r.lift>.025&&r.up>.75&&r.hand>.7,info)
 }
})

test('Formation keeps a crosswind as translation while turning the air velocity',()=>{
 for(const slot of [-1,1]){
   const r=paired(0,2,slot,60,35,.58,2.4)
   const info=JSON.stringify(r)
   assert.ok(r.bank<-.25&&r.side>.06&&r.nearest>.39,info)
   assert.ok(r.lift>.035&&r.up>.65&&r.hand>.53,info)
 }
})

test('Linking beside a moving pilot does not start with a command to reverse',()=>{
 const mate={id:'a',motion:{groundSpeed:11.2,verticalSpeed:-.45}}
 const f={b:2,zone:1,p:{x:.69,y:38,z:.31},v:{x:0,y:-.45,z:-11},speed:11,cruise:10,yaw:0,pitch:0}
 const q=readLeader(null,0,38,0,0,11200,1.2)
 const keys={assist:2,up:0}
 aimWing(q,f,1,1.23,1/30,keys,0,mate)
 assert.ok(keys.line.vz<-6&&abs(f.yaw)<.06)
 assert.equal(keys.up,0)
})

test('Changing sides in a bank does not reverse the height command in one frame',()=>{
 const mate={id:'a',motion:{groundSpeed:11.2,verticalSpeed:-.45,yawSpeed:.67}}
 const f={b:0,zone:1,p:{x:.83,y:38.26,z:1.9},v:{x:1,y:-.45,z:-11},speed:11,cruise:12,yaw:0,pitch:0,lean:-.55}
 const q=readLeader(null,0,38,0,0,11200,1.2)
 const keys={assist:0,up:0}
 aimWing(q,f,1,1.21,1/60,keys,0,mate)
 const before=keys.line.vy
 aimWing(q,f,-1,1.21+1/60,1/60,keys,0,mate)
 assert.ok(q.side>0)
 assert.ok(abs(keys.line.vy-before)<.4)
})
