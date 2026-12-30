const assert=require('node:assert/strict')
const test=require('node:test')
const {buildSync}=require('esbuild')
const js=buildSync({stdin:{resolveDir:__dirname,contents:`
 export {Pilot} from '../src/flightLabMotion'
 export {gustAt} from '../src/airshed'
 export {readFlow} from '../src/upstroke'
 export {Flight} from '../src/flight'
 export {initial} from '../src/shared'
 export {halfSpan} from '../src/wingClearance'
 export {stroke} from '../src/stroke'
 export {wingInput} from '../src/hinges'
 export {acceptMotion,unpackMotion} from '../src/motionWire'
`},bundle:true,platform:'node',write:false}).outputFiles[0].text
const box={}
Function('module','exports',js)(box,{})
const {initial,Flight,halfSpan,stroke,wingInput,acceptMotion,unpackMotion}=box.exports
function flight(b=0,hz=144){
 const s=initial();s.open=true;s.zone=1
 const f=new Flight({terrain:()=>0,limits:[-500,0,-500,500,200,500],boxes:[],perches:[]},
    s,[0,58,0],b,[0,0],()=>{})
 f.v.z=-12;f.thermals=[]
 const step=(up=0)=>f.stepPhysics(1/hz,{forward:1,up,assist:2},s)
 for(let i=0;i<hz*.6;i++)step()
 return {f,step}
}
function crossed(side,tip,b=0,hz=144){
 const {f,step}=flight(b,hz)
 f.world.airAt=(p,t,s,out)=>{
   const x=(p.x-f.p.x)*side/halfSpan[b]
   out.x=out.z=0;out.y=(tip?x>.766:x>.091&&x<.377)?2.4:0
   return out
 }
 for(let i=0;i<Math.round(hz*.076);i++)step()
 return f
}
test('A stream narrower than the outer quarter of the wing still loads the hand and produces roll',()=>{
 for(let b=0;b<6;b++){
   const outer=crossed(1,true,b),inner=crossed(1,false,b),opposite=crossed(-1,true,b)
   assert.ok(outer.drive.rightTwist>.114&&outer.drive.leftTwist<.042)
   assert.ok(inner.drive.rightTwist<-.112)
   assert.ok(outer.lean<-.002&&outer.lean<1.53*inner.lean)
   assert.ok(Math.abs(outer.lean+opposite.lean)<1e-6)
   assert.ok(Math.abs(outer.drive.rightTwist-opposite.drive.leftTwist)<1e-6)
   assert.equal(outer.yaw,0)
 }
})
test('Station locations follow the same rising, retracting hand as the model',()=>{
 for(const b of [0,1,2]){
   const {f,step}=flight(b,240)
   f.world.airAt=(p,t,s,out)=>{out.x=out.y=out.z=0;return out}
   step()
   const far=()=>f.wings.starboard.strips.at(-1).position
   const x=()=>far().x-f.p.x
   const span=x()
   assert.ok(span>halfSpan[b]*.78)
   let up=-Infinity,down=Infinity,reach=span,active=0
   for(let i=0;i<144;i++){
     step(i<62)
     const h=far().y-f.p.y
     up=Math.max(up,h);down=Math.min(down,h);reach=Math.min(x(),reach)
     active=Math.max(active,f.drive.rightTwist)
   }
   assert.ok(up-down>span*.93&&reach<span*.77)
   assert.ok(active>.072)
 }
})
test('Uniform glide carries no spurious tip gradient. Rapidly moving air cannot generate an unbounded load',()=>{
 for(const b of [0,1,2,4,5]){
   const {f,step}=flight(b)
   f.world.airAt=(p,t,s,out)=>{out.x=0;out.y=0;out.z=2;return out}
   for(let i=0;i<30;i++)step()
   assert.ok(Math.abs(f.drive.rightTwist)<.002&&Math.abs(f.lean)<1e-6)
   f.world.airAt=(p,t,s,out)=>{out.x=0;out.z=0;out.y=p.x>f.p.x+.16?33:-22;return out}
   for(let i=0;i<47;i++)step()
   assert.ok(Math.abs(f.drive.rightTwist)<=1&&Math.abs(f.lean)<1)
 }
})
test('A spectator receives each side’s twist and old packets reset both values to neutral',()=>{
 const f=crossed(1,true)
 const packet=acceptMotion(f.packet().motion)
 const d=unpackMotion(null,packet)
 assert.ok(Math.abs(d.rightTwist-f.drive.rightTwist)<.001)
 assert.ok(Math.abs(d.leftTwist-f.drive.leftTwist)<.001)
 const response=gradient=>{
    const w={flow:{dt:1/120,active:1,pressure:1,g:1,omega:60,speed:1,angle:0,power:0,hold:0}}
    let c
    for(let i=0;i<33;i++){
      wingInput(w,{rightTwist:gradient},0,1)
      c=stroke({},0,1,1,1,0,0,1,w)
    }
    return c
 }
 const a=response(0),b=response(d.rightTwist)
 assert.ok(b.hand>a.hand+.016&&b.wash>a.wash+.01)
 assert.ok(Math.abs(b.upper-a.upper)<(b.hand-a.hand)*.3)
 unpackMotion(d,packet.slice(0,59))
 assert.equal(d.leftTwist,0)
 assert.equal(d.rightTwist,0)
})
test('A step updraft first lifts the wing, then unloads the arm by rolling the feather plane',()=>{
 for(let b=0;b<6;b++){
   const {f,step}=flight(b,240)
   f.world.airAt=(p,t,s,out)=>{out.x=out.z=0;out.y=3.5;return out}
   const seq=[],onset=f.p.y
   for(let i=0;i<200;i++){
     step()
     const d=f.drive
     seq.push({bend:d.gustBend,roll:d.gustPitch,r:d.recoil,t:i/240,y:f.p.y})
     assert.ok(Math.abs(f.lean)<.00001)
   }
   const peak=k=>seq.reduce((a,b)=>a[k]>b[k]?a:b)
   const start=peak('bend'),late=peak('roll')
   assert.ok(start.bend>.323&&start.t>.013&&start.t<.106&&start.r<-.02)
   assert.ok(late.roll>.159&&late.t>start.t+.013&&late.t<.244)
   assert.ok(Math.abs(seq.at(-1).bend)<.028&&Math.abs(seq.at(-1).roll)<.056)
   assert.ok(f.p.y>onset+.32&&f.v.y>0)
 }
})
test('An elevated hand responds to a common gust before feather pitch relaxes',()=>{
 const {readFlow}=box.exports
 const arm=(bend,pitch)=>{
   const w={species:0}
   const r={}
   const d={pressure:1,incidence:.132,load:1,slip:0,power:0,gustBend:bend,gustPitch:pitch}
   let c
   for(let i=0;i<36;i++){
     w.flow=readFlow({b:0,glide:1},r,d,true,1/144)
     wingInput(w,d,0,1)
     c=stroke({},0,1,1,1,0,0,1,w)
   }
   return c
 }
 const neutral=arm(0,0),bent=arm(.8,.04),twisted=arm(.34,.58)
 assert.ok(bent.upper>neutral.upper+.116)
 assert.ok(bent.ulna>neutral.ulna+.13)
 assert.ok(twisted.pitch<neutral.pitch-.078&&twisted.wash>neutral.wash+.025)
})
test('Atmospheric variation spans a feather fan at flight speed, while remaining spatially continuous',()=>{
 const {gustAt}=box.exports
 const s={start:911000},p={x:22,z:0,y:24}
 const contrasts=[]
 for(let i=0;i<400;i++){
   p.z=-.109*i
   const a=gustAt(1,p,s.start+10*i,s),b=gustAt(1,{...p,x:p.x+.316},s.start+10*i,s)
   const near=gustAt(1,{...p,x:p.x+.0002},s.start+10*i,s)
   assert.ok(Math.abs(near.y-a.y)<.0008)
   contrasts.push(Math.abs(a.y-b.y))
 }
 assert.ok(contrasts.some(v=>v>.084))
 assert.ok(Math.max(...contrasts)<.365)
})
test('The wind tunnel can reproduce a moving narrow jet and a short common gust with no steering',()=>{
 const {Pilot}=box.exports
 for(let b=0;b<6;b++){
   const narrow=new Pilot(b,8,100,3),wide=new Pilot(b,9,100,3)
   const left=[],right=[],bend=[],pitch=[]
   for(let i=0;i<111;i++){
     const n=narrow.step(),w=wide.step()
     left.push(n.drive.leftTwist);right.push(n.drive.rightTwist)
     pitch.push(w.drive.gustPitch);bend.push(w.drive.gustBend)
     assert.equal(w.lean,0)
   }
   const peak=series=>series.indexOf(Math.max(...series))
   assert.ok(Math.max(...left)>.092&&Math.max(...right)>.077)
   assert.ok(peak(left)<peak(right))
   assert.ok(peak(bend)>12&&peak(pitch)>peak(bend)&&Math.max(...bend)>.31)
 }
})
