const test=require('node:test')
const assert=require('node:assert/strict')
const build=require('esbuild').buildSync({stdin:{resolveDir:__dirname,contents:`
 export {Group,Quaternion,Euler} from 'three'
 export {pose} from '../src/posture'
 export {stabilizeGaze} from '../src/airGaze'
 export {cervicalInfluence,neckPose,neckPath} from '../src/neck'
 export {profiles} from '../src/profiles'
`},platform:'node',bundle:true,write:false})
const m={}
Function('module','exports',build.outputFiles[0].text)(m,{})
const {Group,Quaternion,Euler,pose,stabilizeGaze,cervicalInfluence,neckPose,neckPath,profiles}=m.exports
const {abs,sin,cos,atan2,PI}=Math
const wrap=x=>atan2(sin(x),cos(x))
const world=(a,p)=>a.obj.rotation.y+new Euler().setFromQuaternion(p.frame.clone().multiply(p.q),'YXZ').y
const angular=(e,f)=>assert.ok(abs(wrap(e-f))<.000001)
function bird(b){
 const obj=new Group(),root=new Group()
 obj.add(root)
 return {b,obj,root,actions:{},glance:[0,0,0],target:[0,0,0],next:1e6,
  clock:0,open:0,phase:.514,air:0}
}
function move(a,t,dt,heading,turn,look,options={}){
 const drive={yawSpeed:turn,rate:28.2,phase:t*28.2,look,pressure:.827,load:1,span:1,
   power:.96,path:0,cruise:1,landingTime:2,...options}
 a.obj.rotation.y=wrap(heading)
 const lean=-.708*Math.sign(turn)
 return pose(a,t,dt,true,false,false,0,lean,0,0,drive)
}

test('A banking parrot fixes landmarks between short, late-stroke shifts on both headings',()=>{
 for(let b=0;b<5;b++)for(const sign of [-1,1]){
   const dt=1/120,a=bird(b),turn=sign*1.593
   let prior,q,fixed=0,shift=0,count=0,late=0,starts=0
   for(let i=0;i<240;i++){
     const t=i*dt
     const p=move(a,t,dt,sign*2.087+turn*t,turn,.369*sign)
     const heading=world(a,p)
     if(t>.53){
       const velocity=wrap(heading-prior)/dt
       if(abs(velocity)<.25*abs(turn))fixed++
       if(sign*velocity>2*abs(turn))shift++
       if(p.r.fix===0&&p.r.gaze.live){
         starts++
         const cycle=a.clock/(2*PI)%1
         if(cycle>.41&&cycle<.73)late++
       }
       count++
     }
     if(q)assert.ok(q.angleTo(p.q)<=10.94*dt+.0001,'Cervical limit on heading wrap')
     prior=heading;q=p.q.clone()
   }
   assert.ok(fixed>.34*count&&shift>.04*count,`Bird ${b}: ${fixed} quiet and ${shift} fast frames out of ${count}`)
   assert.ok(starts>=4&&late>=.4*starts,`Bird ${b}: ${late} late shifts of ${starts}`)
 }
})

test('Visual fixation changes yaw alone, even at the cervical limit',()=>{
 const frame=new Quaternion().setFromEuler(new Euler(-.78,0,-.82,'ZYX'))
 const q=new Quaternion()
 const a={b:1,obj:new Group(),inAir:true,clock:0,pose:{q,frame},transfer:{braking:0,twist:0}}
 const drive={look:-.3,rate:32},dt=1/120
 const limit=1.067
 let held=0
 for(let k=0;k<166;k++){
   a.clock=32*k*dt
   a.obj.rotation.y=-1.583*k*dt
   const goal=frame.clone().invert().multiply(new Quaternion().setFromEuler(new Euler(-.411,-.201,-.16,'YXZ')))
   q.copy(goal)
   const baseline=q.angleTo(new Quaternion())
   const from=new Euler().setFromQuaternion(frame.clone().multiply(q),'YXZ')
   stabilizeGaze(a,drive,1,dt,goal,limit)
   const to=new Euler().setFromQuaternion(frame.clone().multiply(q),'YXZ')
   angular(from.x,to.x)
   angular(from.z,to.z)
   if(abs(to.y-from.y)>.054)held++
   assert.ok(q.angleTo(new Quaternion())<=Math.max(limit+.047,baseline)+.0001)
 }
 assert.ok(held>16)
})

test('A sudden reversal, skipped update and manual orbit release a stale fixation',()=>{
 for(const b of [0,2])for(const hz of [30,60,120,240]){
   const a=bird(b),dt=1/hz
   let heading=2.851,prior,lead=0,n=0
   for(let i=0;i<3*hz;i++){
     const t=i*dt,rate=t<1?1.937:-2.727
     const freeAim=t>2.42,teleport=i===2*hz
     const step=i===2*hz+2?.125:dt
     const look=freeAim?.48*Math.sin(t*12):Math.sign(rate)*.381
     heading+=rate*step+(teleport?PI:0)
     const p=move(a,t,step,heading,rate,look,{freeAim,remote:true,sampled:true})
     if(prior)assert.ok(prior.angleTo(p.q)<=10.94*step+.0001)
     if(teleport||freeAim||step>.1){
       assert.equal(p.r.gaze.live,false)
       assert.equal(p.r.head,0)
     }
     if(t>1.38&&t<1.93){
       lead+=wrap(world(a,p)-a.obj.rotation.y);n++
     }
     prior=p.q.clone()
   }
   assert.ok(lead/n<-.04,`Bird ${b} kept looking back at ${hz} Hz`)
 }
})

test('The flight solver can hold one visual target through a complete crossing of the heading seam',()=>{
 for(let b=0;b<5;b++)for(const hz of [60,120]){
   const a=bird(b),dt=1/hz
   let min=Infinity,max=-Infinity
   for(let i=0;i<1.6*hz;i++){
     const t=i*dt
     const look=.819-.829*t
     const p=move(a,t,dt,PI-look,.829,look,{phase:0,rate:0,strokeForce:0,recoil:0})
     if(t<.67||t>1.31)continue
     const offset=wrap(world(a,p)-PI)
     max=Math.max(max,offset);min=Math.min(min,offset)
   }
   assert.ok(max-min<.097,`Bird ${b} drifted by ${max-min} rad over a fixed view`)
 }
})

test('The jaw and orbit stay rigid as the feather roots ease into the throat and nape',()=>{
 for(const profile of profiles.slice(1)){
   const h=profile.foot,[z,y,r]=profile.eye
   for(let i=0;i<32;i++){
     const angle=i*PI/16
     const orbit=cervicalInfluence(profile,y+1.79*r*sin(angle),z+1.79*r*cos(angle))
     assert.equal(orbit,1,profile.name+' orbit')
   }
   assert.equal(cervicalInfluence(profile,profile.chin-h*.009,profile.beakPivot[0]+h*.022),1)
   for(let i=-25;i<=33;i+=2){
     const rootZ=profile.neckZ+h*i/100
     let prior=1
     for(let step=-40;step<=53;step++){
       const weight=cervicalInfluence(profile,profile.neckY+h*step/100,rootZ)
       assert.ok(weight>=0&&weight<=prior&&prior-weight<.046,profile.name+' steep collar')
       prior=weight
     }
     assert.equal(prior,0)
   }
 }
})

test('The neck extends smoothly on takeoff and keeps the five intermediate joints ordered',()=>{
 for(const macaw of [false,true]){
   const trunk=new Group(),head=new Group(),ref=new Quaternion()
   head.position.set(0,.27,-.11)
   const bones=neckPath(trunk,head)
   const prev=bones.map(b=>b.position.clone())
   head.rotation.set(.71,.63,-.43,'YXZ')
   for(let i=0;i<=120;i++){
     const air=i/120
     const state={air,streamline:air,attitude:.21,tilt:-.54}
     head.position.set(0,.27-.044*air,-.11-.172*air)
     neckPose(bones,head,.614,.02,state,macaw)
     let angle=0
     for(let k=0;k<bones.length;k++){
       const curr=ref.angleTo(bones[k].quaternion)
       assert.ok(curr>angle&&curr-angle<.31*ref.angleTo(head.quaternion))
       if(i)assert.ok(bones[k].position.distanceTo(prev[k])<.003,'Discontinuous collar location')
       prev[k].copy(bones[k].position)
       angle=curr
     }
     assert.ok(angle<ref.angleTo(head.quaternion))
   }
 }
})

test('An active turn banks the breast while the eye line remains close to horizontal',()=>{
 for(let b=0;b<5;b++)for(const sign of [-1,1]){
   const a=bird(b),dt=1/120
   let bank=0,roll=0
   for(let i=0;i<215;i++){
     const t=i*dt
     const p=move(a,t,dt,sign*1.723*t,sign*1.723,sign*.314)
     if(t<.67)continue
     const head=p.frame.clone().multiply(p.q)
     bank=Math.max(bank,abs(new Euler().setFromQuaternion(p.frame,'ZYX').z))
     roll=Math.max(roll,abs(new Euler().setFromQuaternion(head,'YXZ').z))
   }
   assert.ok(bank>.57&&roll<.115,`Bird ${b}: bank ${bank}, eye roll ${roll}`)
 }
})
