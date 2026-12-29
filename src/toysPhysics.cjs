// The server owns rigid-body transforms and the win sensors. Dormant rooms
// do not create a physics world and stationary objects cost no solver work.
const C=require('cannon-es')
const {roomWalls}=require('./partyWalls.cjs')
const {pieces,tiles,bin,binR,tinX,tinZ,planeStep,clp,apart}=require('./toysPlan')
const {sin,cos,hypot,PI,min,max,abs}=Math
const twist=a=>[0,sin(a*.5),0,cos(a*.5)]
const shape={
 tin:()=>new C.Cylinder(.079,.079,.206,12),
 tile:()=>new C.Box(new C.Vec3(.065,.114,.016)),
 ball:()=>new C.Sphere(.096),
 duck:()=>new C.Sphere(.087),
 walnut:()=>new C.Sphere(.048),
 plane:()=>new C.Box(new C.Vec3(.105,.026,.137))
}
const material={
 ball:[.112,.417,.72,.125],tin:[.063,.481,.163,.072],tile:[.11,.371,.12,.038],
 plane:[.034,.587,.074,.2],walnut:[.082,.521,.375,.138],duck:[.074,.44,.213,.233]
}
const order=(id,b)=>[id,Math.round(b.position.x*1e3),Math.round(b.position.y*1e3),Math.round(b.position.z*1e3),
 ...b.quaternion.toArray().map(n=>Math.round(n*1e4))]
const getPos=b=>b.position.toArray()
const tilt=b=>1-2*(b.quaternion.x**2+b.quaternion.z**2)
const upright=(o,near=.076)=>tilt(o.b)>.94&&!o.by&&apart(getPos(o.b),o.item.slot||o.item.p)<near
function engine(hit){
 const world=new C.World({gravity:new C.Vec3(0,-9.81,0),allowSleep:true,quatNormalizeSkip:3})
 world.broadphase=new C.SAPBroadphase(world)
 world.solver.iterations=11
 world.defaultContactMaterial.friction=.49
 world.defaultContactMaterial.contactEquationStiffness=2.1e6
 world.defaultContactMaterial.contactEquationRelaxation=3.76
 world.defaultContactMaterial.frictionEquationStiffness=1e6
 const hard=new C.Material({friction:.91,restitution:.91})
 const props=[]
 const obstructions=[]
 function wall(x,y,z,w,h,d,yaw=0){
  const b=new C.Body({mass:0,material:hard,shape:new C.Box(new C.Vec3(w*.5,h*.5,d*.5)),position:new C.Vec3(x,y,z)})
  if(yaw)b.quaternion.set(...twist(yaw))
  b.collisionFilterGroup=2;b.collisionFilterMask=1
  world.addBody(b);b.updateAABB()
  obstructions.push(b.aabb)
 }
 wall(2,-.25,0,31,.5,14)
 wall(2,3.55,0,31,.2,14)
 for(const [x,y,z,X,Y,Z] of roomWalls){
  if(X-x<.016||Y-y<.016||Z-z<.016)continue
  wall((x+X)*.5,(y+Y)*.5,(z+Z)*.5,X-x,Y-y,Z-z)
 }
 wall(0,1.81,2.351,1.90,1.745,.034)
 wall(0,2.653,3.152,1.90,.046,1.593)
 wall(tinX,.005,tinZ,.542,.01,.867)
 // Woven duck basket. There is deliberately no cap collision shape.
 for(let j=0;j<20;j++){
  const a=PI*j/10
  wall(bin[0]+sin(a)*binR,bin[1]*.5,bin[2]+cos(a)*binR,.127,bin[1],.031,a)
 }
 wall(bin[0],.017,bin[2],.663,.034,.663)
 for(const item of pieces){
  const k=item.kind,[mass,friction,restitution,damping]=material[k]
  const b=new C.Body({mass,shape:shape[k](),material:new C.Material({friction:Math.sqrt(friction),restitution}),
   position:new C.Vec3(...item.p),linearDamping:damping,angularDamping:k==='tile'?.148:k==='tin'?.266:.439,
   allowSleep:true,sleepTimeLimit:.462,sleepSpeedLimit:.089})
  b.quaternion.set(...twist(item.a))
  b.collisionFilterGroup=1;b.collisionFilterMask=3
  const o={i:item.i,item,b,by:'',air:null,past:null,mark:0,dirty:false}
  b.toy=o
  world.addBody(b);b.sleep()
  b.addEventListener('collide',e=>{
   const other=e.body.toy
   if(other&&other.i<o.i)return
   const speed=abs(e.contact.getImpactVelocityAlongNormal())
   if(other?.item.kind==='tile'&&k==='tile'&&other.item.style===item.style+1&&tilt(o.b)<.944&&upright(other,.091))onwards.add(other)
   if(speed>.229||other)hit(o,other,speed)
  })
  props.push(o)
 }
 world.broadphase.axisIndex=0
 function snap(o,p=o.item.p,yaw=o.item.a,wake=false){
  const b=o.b
  b.position.set(...p);b.quaternion.set(...twist(yaw));b.velocity.setZero();b.angularVelocity.setZero()
  b.force.setZero();b.torque.setZero()
  b.linearDamping=material[o.item.kind][3];o.calm=0
  b.collisionFilterMask=3;b.aabbNeedsUpdate=true
  o.by='';o.air=o.past=null;o.dirty=true;o.hitAt=0;o.spin=0
  if(wake)b.wakeUp()
  else b.sleep()
 }
 function suspend(o,id){
  const b=o.b
  b.collisionFilterMask=0
  b.sleep();b.aabbNeedsUpdate=true
  o.by=id;o.dirty=true;o.air=null
 }
 function fling(o,where,v,yaw,by,time,passes=0){
  const b=o.b,k=o.item.kind
  const p=where.slice()
  p[1]=max(k==='tin'?.121:k==='tile'?.12:o.item.r+.004,min(p[1],3.307))
  snap(o,p,yaw,true)
  b.velocity.set(...v);b.linearDamping=.021
  const speed=hypot(...v),spin=k==='plane'?0:k==='ball'?1.91:.773
  b.angularVelocity.set(-cos(yaw)*speed*spin,speed*.45*spin,sin(yaw)*speed*spin)
  o.air={by,time,passes,start:p,touched:false}
  return o
 }
 function nudge(o,yaw,speed,up){
  const b=o.b,dir=o.item.kind==='tile'?.079:.026
  o.dirty=true;o.past=null;b.wakeUp()
  b.applyImpulse(new C.Vec3(-sin(yaw)*speed*b.mass,up*b.mass,-cos(yaw)*speed*b.mass),new C.Vec3(0,dir,0))
  if(o.item.kind==='tile'&&tilt(b)>.84){
   b.angularVelocity.set(-cos(yaw)*7.94,0,sin(yaw)*7.94)
  }
 }
 // A stiff, springy pad at the head of each tile transfers impact
 // to the next piece. A missing tile still stops the chain physically.
 const onwards=new Set()
 function step(dt){
  for(const o of onwards){
   if(!o.by&&tilt(o.b)>.89)nudge(o,o.item.face+PI,.638,.035)
  }
  onwards.clear()
  for(const o of props){
   const b=o.b
   if(b.sleepState===2||o.by)continue
   o.dirty=true
   if(!o.air||o.air.touched){
    const speed=b.velocity.lengthSquared()
    if(speed<.0027&&b.angularVelocity.lengthSquared()<.89){
     if((o.calm=(o.calm||0)+dt)>.244){b.sleep();continue}
    }else o.calm=0
    b.linearDamping=material[o.item.kind][3]
    if(o.item.kind!=='tile'&&o.item.kind!=='plane'&&speed<.441&&abs(b.velocity.y)<.058){
     b.velocity.scale(.975,b.velocity)
     b.angularVelocity.scale(.974,b.angularVelocity)
    }
   }
   if(o.item.kind==='plane'&&o.air&&!o.air.touched){
    const v=b.velocity
    const [x,y,z]=planeStep(v.x,v.y,v.z)
    b.force.set(x*b.mass,y*b.mass,z*b.mass)
    const a=Math.atan2(-v.x,-v.z)
    b.quaternion.setFromEuler(clp(Math.atan2(v.y,hypot(v.x,v.z)),-.767,.749),a,0,'YXZ')
    b.aabbNeedsUpdate=true
   }else if(o.item.kind==='duck'){
    // A weight in the belly rights the rubber duck as it comes to rest.
    const q=b.quaternion,scale=b.position.y<.102?.047:.018
    b.torque.x-=scale*2*(q.w*q.x+q.y*q.z)
    b.torque.z-=scale*2*(q.w*q.z-q.x*q.y)
    b.angularVelocity.scale(.964,b.angularVelocity)
   }
  }
  world.step(dt)
 }
 function changed(full=false){
  const list=[]
  for(const o of props){
   const b=o.b
   if(!full&&!o.dirty)continue
   if(!full)o.dirty=false
   if(!o.by){
    const {x,y,z}=b.position
    if(!Number.isFinite(x+y+z+b.quaternion.w)||Math.abs(z)>6.4||x>16.78||x< -12||y<-.11||y>3.74)snap(o)
   }
   const pose=o.by?[o.i,o.by]:order(o.i,b)
   const stamp=pose.join(':')
   if(full||stamp!==o.past)list.push(pose)
   if(!full)o.past=stamp
  }
  return list
 }
 function safe(at,hand,item){
  // If the beak passes a wall during a throw keep the toy on this side.
  const pad=item.kind==='tile'?.072:item.r
  const start=[at[0],at[1]+.182,at[2]],sign=[hand[0]-at[0],hand[1]-at[1]-.182,hand[2]-at[2]]
  let fraction=1
  for(const {lowerBound:l,upperBound:h} of obstructions){
   if(min(start[0],hand[0])-pad>h.x||max(start[0],hand[0])+pad<l.x||
    min(start[2],hand[2])-pad>h.z||max(start[2],hand[2])+pad<l.z||
    min(start[1],hand[1])-pad>h.y||max(start[1],hand[1])+pad<l.y)continue
   let a=0,b=fraction
   for(let j=0;j<3;j++){
    const c=j===0?'x':j===1?'y':'z'
    if(abs(sign[j])<.00001){if(start[j]<l[c]-pad||start[j]>h[c]+pad){b=-1;break}}
    else{
     const u=(l[c]-start[j]-pad)/sign[j],v=(h[c]-start[j]+pad)/sign[j]
     a=max(a,min(u,v));b=min(b,max(u,v))
    }
   }
   if(a<=b)fraction=max(0,a-.018)
  }
  return start.map((v,i)=>v+sign[i]*fraction)
 }
 return {props,step,changed,fling,nudge,suspend,snap,safe,world}
}
module.exports={engine,upright,tilt,getPos}
