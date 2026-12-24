const path=require('path'),e=require('esbuild')
let code=e.buildSync({stdin:{contents:"export {Flight} from '../src/flight';export * from '../src/shared'",resolveDir:__dirname},platform:'node',bundle:true,nodePaths:[path.dirname(path.dirname(path.dirname(require.resolve('three'))))],write:false})
const box={};Function('module','exports',code.outputFiles[0].text)(box,{})
const {Flight,initial}=box.exports
function simulate(zone,b,duration,actions,start,dt=.01,report=.25,open=true){
 let s=initial();s.zone=zone;s.open=open
 let events={}
 let world={boxes:zone?[]:[[-1,.754,2.25,1,.94,4.05],[-.95,1.452,3.294,.95,1.52,3.465],[-.95,2.619,2.32,.95,2.68,3.95]],limits:[[-5.5,0,-4.5,5.5,3.45,4.5],[-118,.3,-164,132,88,155],[-86,.23,-91,86,46,106]][zone]}
 let f=new Flight(world,s,start||[0,world.limits[1],0],b,null,k=>events[k]=(events[k]||0)+1)
 let data=[],peak=-Infinity,last=-1,lo=1e9
 for(let i=0;i<duration/dt;i++){
   let t=i*dt
   let controls=actions(t,f,s)
   f.stepPhysics(dt,controls,s)
   peak=Math.max(peak,f.p.y)
   lo=Math.min(lo,f.p.y)
   if(Math.floor(t/report)>last){
    let nums=[t,f.p.x,f.p.y,f.p.z,f.v.y,f.speed,f.glide,f.lean,f.drive.path]
    data.push(nums.map(x=>x.toFixed(2)).join('\t'))
    last=Math.floor(t/report)
   }
 }
 return {data,events,peak,lo,f}
}

const test=require('node:test'),assert=require('node:assert/strict')
test('One stroke per press in manual mode at different frame rates, even after landing',()=>{
 for(let b=0;b<6;b++)for(let dt of [.01,1/120,1/180]){
  let t=simulate(0,b,4,t=>({up:true,assist:2}),null,dt)
  assert.equal(t.events.beat,1)
  assert.equal(t.events.land,1)
  assert.equal(t.f.fly,false)
  assert.ok(t.peak>.31&&t.peak<1)
  t=simulate(1,b,3,t=>({forward:-1,assist:2}),[0,38,12],dt)
  assert.equal(t.events.beat,undefined)
  t=simulate(1,b,5,t=>({up:t%.58<.14,forward:1,assist:2}),[0,22,12],dt)
  assert.equal(t.events.beat,9)
  assert.ok(t.f.p.y>22)
 }
})
test('Acceleration, glide, dive and pull up trade energy for altitude',()=>{
 for(let b=0;b<6;b++){
  let glide=simulate(1,b,1.6,t=>({forward:1}),[0,40,12])
  let dive=simulate(1,b,1.6,t=>({forward:1,down:t>.36,run:1}),[0,40,12])
  assert.ok(dive.f.speed>glide.f.speed)
  assert.ok(dive.f.energy<glide.f.energy)
  assert.ok(dive.f.p.y<glide.f.p.y-6)
  assert.ok(glide.f.v.y> -1.67)
  assert.ok(dive.f.drive.path<-.18)
  let pulled=simulate(1,b,2.5,(t,f)=>{f.pitch=t<1.4?-.5:.952;return {forward:1,run:true}},[0,40,12])
  assert.ok(pulled.f.v.y>0)
 }
})
test('Flight formation requires alignment, line of sight and a flying leader',()=>{
 const {f}=simulate(1,2,2,t=>({forward:1}),[0,40,13])
 const mate={id:'a',bird:0,name:'Lead',turn:0,goal:f.p.clone(),flags:1,motion:{cruise:1.21}}
 mate.goal.z-=6;mate.goal.x+=1.3
 const team=new Map([['a',mate]])
 const calc=()=>{f.draft=0;f.formation(.01,team,'b');return f.draft>0}
 assert.equal(calc(),true)
 mate.flags=0;assert.equal(calc(),false);mate.flags=1
 mate.turn=Math.PI;assert.equal(calc(),false);mate.turn=0
 mate.goal.x+=6;assert.equal(calc(),false);mate.goal.x-=6
 f.boxes.push([-3,0,f.p.z-3,3,100,f.p.z-2.8]);assert.equal(calc(),false)
})
test('Closed cage contains all birds, opening allows a physical exit',()=>{
 for(let b=0;b<6;b++){
  let t=simulate(0,b,3,t=>({forward:1}),[0,1.52,3.38],.01,.25,false)
  assert.ok(t.f.p.z>2.35)
  t=simulate(0,b,3,t=>({forward:1,up:t>=.152&&t<.216}),[0,1.52,3.38])
  assert.ok(t.f.p.z<1)
 }
})


test('Open cage, a measured or sustained stroke clears the lintel on all six birds',()=>{
 for(let b=0;b<6;b++)for(let hz of [100,120,144])for(let start of [[0,1.52,3.38],[-.32,1.52,3.38],[.32,1.52,3.38],[0,1.321,2.675]])for(let hold of [0,1,2]){
   let len=0
   const {f}=simulate(0,b,2.1,(t,f)=>{
    if(t<.001)f.yaw=(start[0]?Math.sign(start[0]):1)*.083
    if(Math.abs(f.p.z-2.35)<.075){
     len++
     assert.ok(f.p.y>1.115&&f.p.y+f.height*.86<2.27,'head must clear door '+b+' '+f.p.toArray())
    }
    return {forward:1,up:hold===2||hold===1&&t>=.27&&t<.32||hold===0&&t<.04,assist:hold===0?2:0}
   },start,1/hz)
   assert.ok(f.p.z<1.4&&len>0,JSON.stringify({b,hz,start,hold,pos:f.p.toArray()}))
 }
})

