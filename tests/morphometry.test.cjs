const assert=require('node:assert/strict')
const test=require('node:test')
const {buildSync}=require('esbuild')
const js=buildSync({stdin:{resolveDir:__dirname,contents:`
 export {Flight} from '../src/flight'
 export {initial} from '../src/shared'
 export * from '../src/airSense'
`},bundle:true,platform:'node',write:false}).outputFiles[0].text
const box={}
Function('module','exports',js)(box,{})
const {initial,Flight,planforms,airframes}=box.exports
const near=(x,y,tol=1e-6)=>assert.ok(Math.abs(x-y)<tol,'expected '+x+' ~ '+y)
function free(b,speed=12,hz=120,load=0,altitude=62){
 const s=initial()
 s.zone=1;s.open=true
 const world={terrain:()=>0,limits:[-500,0,-500,500,200,500],boxes:[],perches:[]}
 const f=new Flight(world,s,[0,altitude,0],b,[0,0],()=>{})
 f.thermals=[]
 f.cargo=load
 f.v.z=-speed
 const run=(time,keys={},sample=()=>{})=>{
   for(let i=0;i<Math.round(time*hz);i++){
     f.stepPhysics(1/hz,{forward:1,assist:2,...keys},s)
     sample(f,i/hz)
   }
   return f
 }
 return {f,run,world}
}
test('A measured-scale frame is distinct from the inflated on-screen wingspan',()=>{
 assert.equal(airframes.length,6)
 for(let b=0;b<6;b++){
   const a=airframes[b]
   assert.ok(a.mass>0&&a.length>0&&a.span>0&&a.area>0)
   near(a.loading,a.mass*9.81/a.area)
   near(a.aspect,a.span**2/a.area)
   assert.ok(a.aspect>4&&a.aspect<9)
   assert.ok(a.rollInertia>a.wingInertia+a.addedInertia&&a.addedInertia>0)
   assert.ok(a.nominalHz>4&&a.nominalHz<18)
   assert.equal(a.period,planforms[b][0])
   assert.ok(a.period>.175&&a.period<.335)
   assert.equal(free(b).f.airframe,a)
 }
 const [macaw,sun,love,grey,cockatoo]=airframes
 assert.ok(macaw.mass>16*love.mass&&macaw.span>3.9*love.span)
 assert.ok(sun.loading<macaw.loading&&sun.loading>love.loading)
 assert.ok(grey.loading>cockatoo.loading)
 assert.ok(macaw.period>sun.period*1.35&&sun.period>love.period*1.1)
 assert.ok(macaw.rollInertia>100*love.rollInertia)
})
test('Equal airspeed, same brake input. A lower wing loading stops in less space',()=>{
 for(const hz of [96,120,240]){
   const stop=(b,c=0)=>-free(b,12,hz,c).run(.64,{forward:-1,brake:true}).p.z
   const macaw=stop(0),sun=stop(1),love=stop(2)
   assert.ok(love<macaw*.89&&sun<macaw*.932,`macaw ${macaw}, conure ${sun}, lovebird ${love}`)
   assert.ok(stop(2,1)>love*1.06)
   assert.ok(love>1.3&&macaw<3.6)
 }
})
test('A carried mass affects wing loading, acceleration, kinetic cost and recovery without a velocity jump',()=>{
 const tryLaunch=(b,c)=>{
   const {f,run}=free(b,0,144,c,0)
   let impulse=0,cost=0
   f.flap()
   run(.495,{up:true},x=>{impulse+=x.flapRise;cost=Math.max(cost,x.strokeCost||0)})
   return {impulse,cost,v:f.v.z}
 }
 const fractions=[]
 for(let b=0;b<6;b++){
   const light=tryLaunch(b,0),heavy=tryLaunch(b,1)
   const {f,run}=free(b,12,120,1)
   run(.1)
   assert.ok(f.massProperties.loading>f.airframe.loading)
   assert.ok(f.massProperties.mass>f.airframe.mass)
   const before=f.v.clone()
   f.cargo=0
   run(1/120)
   near(f.massProperties.mass,f.airframe.mass)
   assert.ok(before.distanceTo(f.v)<.28)
   assert.ok(heavy.cost>light.cost&&heavy.impulse<light.impulse&&heavy.v>light.v)
   fractions.push(heavy.impulse/light.impulse)
 }
 assert.ok(fractions[2]<fractions[0]-.063,JSON.stringify(fractions))
})
test('Opening the wings into the same short lateral gust rolls a lovebird sooner than a macaw',()=>{
 const response=b=>{
   const {f,world,run}=free(b)
   f.airTime=0
   world.airAt=()=>({x:0,y:0,z:0})
   run(.4)
   world.airAt=()=>({x:2.4,y:0,z:0})
   run(.1)
   return [Math.abs(f.lean),f.wind.x]
 }
 const [macaw,wind]=response(0),[love,sameWind]=response(2)
 near(wind,sameWind)
 assert.ok(macaw>.008&&love>1.61*macaw&&love<.42,`lean ${macaw} / ${love}`)
})
test('Stall margin and drag depend on the open lifting surface and the actual dynamic pressure',()=>{
 for(let b=0;b<6;b++){
   const {f,run}=free(b,8,144)
   run(.13)
   const q=f.massProperties.pressure
   assert.ok(q>20&&q<80)
   const wing=f.massProperties
   assert.ok(wing.effectiveArea>f.airframe.area*.8&&wing.effectiveArea<=f.airframe.area)
   const margin=wing.liftCapacity
   f.v.z=-12
   run(.02)
   assert.ok(wing.pressure>1.72*q&&wing.liftCapacity>margin*1.26)
 }
})
