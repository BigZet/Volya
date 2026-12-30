const test=require('node:test')
const assert=require('node:assert/strict')
const build=require('esbuild').buildSync({stdin:{resolveDir:__dirname,contents:`
 export {Group,Vector3,Quaternion,Euler} from 'three'
 export {profiles} from '../src/profiles'
 export {pose} from '../src/posture'
 export {detailLevel} from '../src/birdLod'
 export {contourTail} from '../src/tailPlumage'
 export {rectrices} from '../src/rectrices'
 export {steerTail} from '../src/tailRig'
 export {flexShaft,commandTail} from '../src/tailFlex'
`},platform:'node',bundle:true,write:false})
const m={}
Function('module','exports',build.outputFiles[0].text)(m,{})
const {Group,Vector3,profiles,pose,detailLevel,contourTail,rectrices,steerTail,flexShaft}=m.exports
const V=(...v)=>new Vector3(...v)
const near=(x,y,e=.000001)=>assert.ok(Math.abs(x-y)<e,`${x} differs from ${y}`)
const child=(p,...v)=>{const g=new Group();g.position.set(...v);p.add(g);return g}
function bird(b,red=false){
 const obj=new Group(),root=child(obj,0,0,0)
 const a={b,obj,root,actions:{},glance:[0,0,0],target:[0,0,0],next:1e6,
  clock:0,open:0,phase:.514,air:0}
 if(b){
   const p=profiles[b]
   root.scale.set(p.size*1.09,p.size,p.size*1.06)
   a.body=child(root,0,.47*p.foot,0)
   a.g=child(a.body,0,.53*p.foot,-p.center)
   a.tail=contourTail(a)
 }else{
   root.scale.setScalar(.535)
   a.body=child(root,0,0,0)
   a.tail=child(a.body,0,.18,.112)
   a.steer=rectrices(a.tail,red)
 }
 return a
}
function animate(a,t,dt,fly,lean,flight){
 const drive={span:1,rate:24,pressure:1,incidence:.132,power:0,load:1,phase:1.55,
  landingTime:2,path:0,clearance:2,...flight}
 const p=pose(a,t,dt,fly,false,false,0,lean,+fly,drive.brake||0,drive)
 const {body,b,root}=a,{tilt,bank,m,bob,air}=p
 if(b){
   const {size,foot}=profiles[b]
   const h=size*foot*.235/.614*air
   root.position.set(h*Math.sin(bank),size*foot*bob+h*(1-Math.cos(bank)),0)
   root.rotation.z=bank
   body.rotation.set(tilt,m.pelvis,0,'YXZ')
   body.position.z=foot*(m.translate-.024*(1-air)+.047*p.balance)
 }else{
   body.rotation.set(tilt,m.pelvis,bank,'ZYX')
   body.position.set(0,.235,0).sub(V(0,.235,0).applyQuaternion(body.quaternion))
   body.position.y+=bob*.608-.006*p.balance-(1-air)*(.024+.013*p.grip)
   body.position.z+=.614*m.translate+.017*p.balance+.014*p.grip
 }
 steerTail(a,t,dt,lean)
 a.obj.updateMatrixWorld(true)
 return p
}
const at=(a,index)=>a.steer.getVertexPosition(index,V()).applyMatrix4(a.steer.matrixWorld)
function shaft(a,i,v=1,edge=0){
 const nx=a.b?11:15,ny=a.b?37:39
 return at(a,(i*ny+Math.round(v*(ny-1)))*nx+(edge+1)*(nx-1)/2)
}
function release(a){a.steer.skeleton.dispose();a.steer.material.dispose()}

test('All twelve tail feathers and their coverts share normalized weights at every LOD',()=>{
 for(let b=0;b<5;b++){
   const a=bird(b),geo=a.steer.geometry
   const {position,skinWeight,skinIndex}=geo.attributes
   const n=a.steer.skeleton.bones.length
   assert.equal(geo.userData.rectrix.count,12)
   assert.equal(skinWeight.count,position.count)
   assert.equal(skinIndex.count,position.count)
   let broken=0
   for(let i=0;i<position.count;i++){
     let sum=0
     for(let j=0;j<4;j++){
       const q=skinWeight.array[4*i+j]
       if(!(q>=0&&q<=1&&skinIndex.array[4*i+j]<n))broken++
       sum+=q
     }
     if(Math.abs(sum-1)>.000001)broken++
   }
   assert.equal(broken,0)
   for(const level of [1,2,3,0]){
     detailLevel(a,level)
     const g=a.steer.geometry
     assert.ok(g.index.count>0&&g.index.count<=geo.index.count)
     assert.equal(g.attributes.skinIndex,skinIndex)
     assert.ok(g.index.array.every(v=>v<position.count))
   }
   release(a)
 }
})

test('Independent feathers lag the downstroke, preserve shape on silent glide and release on a seek',()=>{
 const make=span=>({span,rank:1-span,spread:1-span,vertical:{},lateral:{}})
 function run(hz){
   const long=make(1),short=make(.54)
   const c={angle:.23,yaw:0,flex:0,wash:0,fan:0,bias:0,bank:0,turn:0,
    counter:0,carry:0,twist:0,omega:60,loss:.78,rest:0,reset:true}
   const states=[]
   for(let n=0;n<=hz;n++){
     c.time=n/hz
     // A pressure pulse with a linear attack, followed by a fixed load.
     c.flex=Math.min(1,c.time/.05)*.119
     for(const q of [long,short])flexShaft(q,c,0,1,1/hz)
     c.reset=false
     if(n===hz*.05||n===hz*.1||n===hz*.8||n===hz)states.push([long.bend,short.bend])
   }
   c.reset=true;c.flex=0
   flexShaft(long,c,0,1,1/hz)
   near(long.bend,0)
   near(long.vertical.velocity,0)
   return states
 }
 const a=run(60)
 assert.ok(a[0][0]/a[3][0]<a[0][1]/a[3][1])
 assert.ok(a[1][0]>a[1][1]*1.6)
 for(let j=0;j<2;j++)near(a[2][j],a[3][j])
 for(const hz of [120,240]){
   const b=run(hz)
   a.forEach((s,i)=>s.forEach((q,j)=>near(q,b[i][j])))
 }
})

test('The skinned vanes clear flat ground through both sides of a braking bank',()=>{
 for(let b=0;b<5;b++)for(const turn of [-1,1]){
   const a=bird(b),dt=1/60
   let low=Infinity,largestStep=0,last
   for(let i=-48;i<=32;i++){
     const eta=Math.max(0,-i*dt),gap=1.43*eta
     const brace=Math.max(0,1-eta/.43)
     const lean=turn*.64*Math.min(1,eta/.22)
     animate(a,(i+48)*dt,dt,i<0,lean,{landingTime:eta,clearance:gap,brake:brace,
      reach:brace,vy:-1.43,impact:i===0?.67:0,phase:.31*i,strokeForce:i<0?.46:0})
     const angle=a.tail.rotation.x
     if(last!=null)largestStep=Math.max(largestStep,Math.abs(angle-last))
     last=angle
     if(i<-26)continue
     for(let k=0;k<12;k++)for(const v of [.62,.86,.95,1])for(const x of [-1,0,1]){
       const y=shaft(a,k,v,x).y+gap
       low=Math.min(low,y)
     }
   }
   assert.ok(low>=.001,`Bird ${b}, bank ${turn} grounded ${low}`)
   assert.ok(largestStep<.31,`Bird ${b}, bank ${turn} snapped ${largestStep}`)
   release(a)
 }
})

test('A perch allows a macaw tail to hang, but the same feet on a shelf call for clearance',()=>{
 const a=bird(0),d=1/60
 for(let i=0;i<80;i++)animate(a,i*d,d,false,0,{perch:true,supportRadius:.022,clearance:0})
 assert.equal(a.pose.r.floorGap,null)
 assert.ok(shaft(a,0).y<-.045)
 for(let i=80;i<160;i++)animate(a,i*d,d,false,0,{clearance:0})
 assert.equal(a.pose.r.floorGap,0)
 assert.ok(shaft(a,0).y>.002)
 release(a)
})

test('The long central pair stays overlapped as the outer feathers fan for landing',()=>{
 for(let b=0;b<5;b++){
   const a=bird(b),dt=1/60
   const outer=()=>shaft(a,b?0:10).distanceTo(shaft(a,11))
   const centre=()=>shaft(a,b?5:0,.94).distanceTo(shaft(a,b?6:1,.94))
   for(let i=0;i<64;i++)animate(a,i*dt,dt,true,0,{pressure:1.12})
   const cruise=outer()
   // Both shafts remain distinct, with enough shared web to cover
   // the midline as the vane narrows towards the rear.
   const left=b?5:0,right=left+1
   const x=V(1,0,0).transformDirection(a.steer.matrixWorld)
   const distance=shaft(a,right,.63).sub(shaft(a,left,.63)).dot(x)
   assert.ok(distance>.066*cruise&&distance<.47*cruise)
   assert.ok(shaft(a,left,.79,1).sub(shaft(a,right,.79,-1)).dot(x)>.003)
   for(let i=64;i<93;i++)animate(a,i*dt,dt,true,0,{pressure:.24,landingTime:.16,brake:1,reach:1})
   const braking=outer()
   assert.ok(braking>cruise*1.14,`Bird ${b} only opened from ${cruise} to ${braking}`)
   assert.ok(centre()<.092*braking,`Bird ${b} split in two by ${centre()}`)
   release(a)
 }
})

test('Coordinated crosswind response is reversible and isolated between two birds of one species',()=>{
 const a=bird(0,true),b=bird(0,false),dt=1/120
 assert.equal(a.steer.geometry,b.steer.geometry)
 assert.notEqual(a.steer.skeleton,b.steer.skeleton)
 for(let k=0;k<207;k++){
   for(const agent of [a,b]){
     const sign=k>=110?0:agent===a?1:-1
     animate(agent,k*dt,dt,true,0,{windCross:5.7*sign,slip:.63*sign,
       leftLoad:1+.64*sign,rightLoad:1-.64*sign,leftDrag:-.42*sign,rightDrag:.42*sign})
   }
   if(k===109){
     assert.ok(shaft(a,0).x-shaft(b,0).x>.013)
     assert.ok(a.rudder.roll-b.rudder.roll>.14)
   }
 }
 assert.ok(shaft(a,0).distanceTo(shaft(b,0))<.0005)
 release(a);release(b)
})

test('The measured working impulse reaches a long feather after its root, without stretching it',()=>{
 const a=bird(0),b=bird(0),dt=1/120
 const tipBone=agent=>agent.steer.skeleton.bones[24]
 const deflection=agent=>tipBone(agent).quaternion.clone().premultiply(agent.steer.skeleton.bones[0].quaternion.clone().invert())
 function length(q){
   let last=shaft(q,0,0),l=0
   for(let j=1;j<=38;j++){
     const next=shaft(q,0,j/38)
     l+=next.distanceTo(last)
     last=next
   }
   return l
 }
 let onset,peak=0,after=0,step=0,rest
 for(let i=0;i<196;i++){
   for(const q of [a,b])animate(q,i*dt,dt,true,0,{phase:1.55,strokeForce:q===a&&i>=93&&i<101?1.26:0,recoil:0})
   const arc=length(a)
   if(i===92)rest=arc
   if(i===93)onset=deflection(a).angleTo(deflection(b))
   if(i>=93){
     const flex=deflection(a).angleTo(deflection(b))
     if(flex>peak){peak=flex;step=i}
     if(i>166)after=Math.max(after,flex)
     assert.ok(Math.abs(arc/rest-1)<.01)
   }
 }
 assert.ok(peak>.085&&onset<peak*.5&&step>94)
 assert.ok(after<.0002)
 release(a);release(b)
})

test('The elongated body of a small parrot cannot stretch the rectrices during a take-off and bank',()=>{
 for(let b=1;b<=4;b++){
   const a=bird(b),dt=1/60
   const smallest=new Float64Array(12).fill(Infinity),largest=new Float64Array(12)
   for(let i=0;i<172;i++){
     const flight=i>=28&&i<119
     const bank=flight?.87*Math.sin((i-28)*.069):0
     const brake=flight?Math.max(0,1-(119-i)/19):0
     animate(a,i*dt,dt,flight,bank,{perch:!flight,phase:.42*i,windCross:5*bank,
       brake,reach:brake,strokeForce:flight?1.13*Math.max(0,Math.sin(.414*i)):0})
     if(i%3)continue
     for(let k=0;k<12;k++){
       let last=shaft(a,k,0),length=0
       for(let j=1;j<=9;j++){
         const p=shaft(a,k,j/9)
         length+=p.distanceTo(last)
         last=p
       }
       smallest[k]=Math.min(smallest[k],length)
       largest[k]=Math.max(largest[k],length)
     }
   }
   for(let k=0;k<12;k++){
     const ratio=largest[k]/smallest[k]
     assert.ok(ratio<1.008,`Bird ${b}, shaft ${k} stretched by ${ratio-1}`)
   }
   release(a)
 }
})

test('The load pulse curves the distal shaft more than its anchored base',()=>{
 const a=bird(0),b=bird(0),dt=1/120
 const dir=(q,u,v)=>shaft(q,1,v).sub(shaft(q,1,u)).normalize()
 const bend=(q,u)=>dir(q,u,u+.25).cross(dir(q,u+.25,u+.5)).x
 const diff=u=>Math.abs(bend(a,u)-bend(b,u))
 for(let i=0;i<165;i++){
   for(const q of [a,b])animate(q,i*dt,dt,true,0,{strokeForce:q===a&&i>=93&&i<101?1.26:0,recoil:0})
   if(i===101){
     const root=diff(0),tip=diff(.5)
     assert.ok(root>.008&&tip>1.5*root&&tip<.12)
   }
 }
 assert.ok(diff(0)<.0002&&diff(.5)<.0002)
 release(a);release(b)
})

test('A lovebird starts braking with the tail before moving its toes on a directed approach',()=>{
 // Use the onset of a 3 degree pitch compared with the same flight
 // without a target. The visual toe extension threshold is 3 percent.
 const ease=(x,u,v)=>{x=Math.max(0,Math.min(1,(x-u)/(v-u)));return x*x*(3-2*x)}
 for(const hz of [60,120,240])for(const duration of [.417,.72]){
   const a=bird(2),b=bird(2)
   let tail,toe
   for(let i=0;i<hz*2&&!toe;i++){
     const t=i/hz,x=t-.74
     const eta=x<0?2:Math.max(0,duration-x)
     const brake=ease(x/duration,.29,.93)
     const reach=ease(x,duration-.263,duration-.027)
     const f={brake,reach,supportRadius:.014,strokeForce:0,recoil:0}
     animate(a,t,1/hz,true,0,{...f,landingTime:eta})
     animate(b,t,1/hz,true,0,f)
     if(!tail&&a.rudder.pitch-b.rudder.pitch>Math.PI/60)tail=t
     if(a.pose.r.reach>.03)toe=t
   }
   assert.ok(toe-tail>.045&&toe-tail<.109,'Tail lead at '+hz+' Hz was '+(toe-tail))
   release(a);release(b)
 }
})

test('Asymmetric steering reverses on rollout and settles during a steady bank',()=>{
 const a=bird(1),b=bird(1),dt=1/120
 for(let i=0;i<278;i++){
   const lean=.79*Math.max(0,Math.min(1,(i-74)/28,(204-i)/28))
   for(const q of [a,b])animate(q,i*dt,dt,true,q===a?lean:-lean,{pressure:.94,strokeForce:0,recoil:0})
   if(i===103){
     assert.ok(a.rudder.steer>.034&&b.rudder.steer<-.034)
     assert.ok(shaft(a,6).x-shaft(b,6).x>.018)
   }
   if(i===170){
     assert.ok(Math.abs(a.rudder.steer)<.004)
     assert.ok(a.rudder.yaw>.04&&b.rudder.yaw<-.04)
   }
   if(i===203)assert.ok(a.rudder.steer<-.034&&b.rudder.steer>.034)
 }
 assert.ok(shaft(a,6).distanceTo(shaft(b,6))<.0006)
 release(a);release(b)
})

test('Neighbouring vanes still overlap past four fifths of the shorter feather at full flare',()=>{
 for(let b=0;b<=4;b++){
   const a=bird(b),dt=1/60
   for(let i=0;i<115;i++){
     const load=Math.max(0,Math.min(1,(i-60)*dt*6))
     animate(a,i*dt,dt,true,-.48*load,{strokeForce:.61*load,brake:load,reach:load,
      pressure:1.12-.91*load,landingTime:.17+(1-load)*1.83,windCross:4.7*load})
   }
   const index=b?[0,1,2,3,4,5,6,7,8,9,10,11]:[10,8,6,4,2,0,1,3,5,7,9,11]
   const root=shaft(a,index[6],0),z=shaft(a,index[6]).sub(root).normalize()
   const x=V(1,0,0).transformDirection(a.steer.matrixWorld)
   x.addScaledVector(z,-x.dot(z)).normalize()
   const rows=b?36:38
   function edge(k,side,at){
     let prev=shaft(a,k,0,side).sub(root)
     for(let j=1;j<=rows;j++){
       const next=shaft(a,k,j/rows,side).sub(root)
       const u=prev.dot(z),v=next.dot(z)
       if(v>=at)return prev.lerp(next,(at-u)/(v-u)).dot(x)
       prev=next
     }
     assert.fail('Missing overlap at shaft '+k)
   }
   const tip=k=>shaft(a,k).sub(root).dot(z)
   for(let j=1;j<12;j++){
     const l=index[j-1],r=index[j],d=.82*Math.min(tip(l),tip(r))
     assert.ok(edge(l,1,d)>edge(r,-1,d),'Slot between '+l+' and '+r+' on '+b)
   }
   release(a)
 }
})

test('A sloping shelf supports the whole fan but lets the tip hang over a rear edge',()=>{
 const d=1/60
 for(let b=0;b<=4;b++){
   const a=bird(b)
   for(let i=0;i<118;i++){
     const eta=Math.max(0,(67-i)*d),gap=1.43*eta
     const brace=Math.max(0,1-eta/.43)
     animate(a,i*d,d,i<67,.49*Math.min(1,eta/.22),{landingTime:eta,clearance:gap,brake:brace,
      reach:brace,impact:i===67?.67:0,phase:.31*i,strokeForce:i<67?.46:0,
      groundPitch:-.392,groundRoll:.24})
     if(i<58||i%2===0)continue
     const {gradeX,gradeZ}=a.sway
     for(let k=0;k<12;k++)for(let v=0;v<=1;v+=.125)for(const edge of [-1,0,1]){
       const p=shaft(a,k,v,edge)
       assert.ok(p.y+gap-gradeX*p.x-gradeZ*p.z>.0005,'Shelf clip on bird '+b)
     }
   }
   release(a)
 }
 const a=bird(0)
 for(let i=0;i<68;i++)animate(a,i*d,d,false,0,{clearance:0,lip:.084,lipYaw:Math.PI})
 assert.ok(shaft(a,0).y<-.032)
 let prev=a.tail.rotation.x,step=0
 for(let i=68;i<134;i++){
   const t=(i-68)*d
   a.obj.position.z=-1.13*t
   animate(a,i*d,d,true,0,{clearance:2*t,push:Math.max(0,1-t/.225),verticalSpeed:2})
   step=Math.max(step,Math.abs(a.tail.rotation.x-prev))
   prev=a.tail.rotation.x
 }
 assert.ok(step<.139,'Trailing feather snapped on release by '+step)
 release(a)
})

test('A gust and a downstroke bend the long central pair in opposite directions and die away',()=>{
 // Measure relative to the moving fan. A rotation of the whole bird
 // or the tail hinge cannot by itself pass for a bent shaft.
 const rise=(a,index)=>{
   const inv=a.steer.matrixWorld.clone().invert()
   return shaft(a,index).applyMatrix4(inv)
    .sub(shaft(a,index,0).applyMatrix4(inv)).dot(V(0,.7921,.6103))*.535
 }
 const a=bird(0,true),b=bird(0,true),d=1/120
 for(const gust of [true,false]){
   let high=0,late=0,offset=0,onset=0,peak=0
   for(let i=0;i<176;i++){
     const w=Math.max(0,Math.min(1,(i-92)*.5,(106-i)*.5))
     for(const q of [a,b]){
       const u=q===a?w:0
       animate(q,i*d,d,true,0,{recoil:0,strokeForce:gust?0:1.26*u,
        gustBend:gust?.94*u:0,gustPitch:gust?.44*u:0})
     }
     if(i<93)continue
     const left=rise(a,0)-rise(b,0),right=rise(a,1)-rise(b,1)
     const deflection=(left+right)*(gust?.5:-.5)
     if(deflection>high){high=deflection;peak=i}
     if(i===93)onset=Math.abs(deflection)
     if(i>155)late=Math.max(late,Math.abs(left),Math.abs(right))
     offset=Math.max(offset,Math.abs(left-right))
   }
   assert.ok(peak>=98&&peak<=111&&onset<.15*high)
   assert.ok(high>(gust?.007:.014)&&high<.037,'Unexpected tail deflection '+high)
   assert.ok(offset>(gust?.00064:.00172)&&offset<.005,'Uncoupled rachis response '+offset)
   assert.ok(late<.00002)
 }
 release(a);release(b)
})

test('The sun conure can compress its legs for launch without clipping its lower coverts into the old perch',()=>{
 for(const hz of [60,120]){
   const a=bird(1),dt=1/hz,radius=.022,point=V()
   let clear=Infinity
   for(let i=0;i*dt<=.146;i++){
     const t=i*dt
     animate(a,t+4.5,dt,false,0,{supportRadius:radius,landingTime:0,perch:true,
       launch:t/.146,rate:0,phase:0})
     const {count}=a.steer.geometry.attributes.position
     for(let k=0;k<count;k++){
       a.steer.getVertexPosition(k,point).applyMatrix4(a.steer.matrixWorld)
       clear=Math.min(clear,Math.hypot(point.y+radius,point.z)-radius)
     }
   }
   assert.ok(clear>.001&&clear<.02,`Perch gap was ${clear} m at ${hz} Hz`)
   release(a)
 }
})
