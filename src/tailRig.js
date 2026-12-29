import {tiered} from './birdLod'
import * as T from 'three'
const {cos,sin,abs,max,min}=Math
const {damp,lerp:mix,smoothstep:ease,clamp}=T.MathUtils
const v=()=>new T.Vector3(),axis=v().set(1,0,0),temp=v(),delta=v()
const matrix=new T.Matrix4(),twist=new T.Quaternion()
const plans=new WeakMap(),rigs=new WeakMap()

// Each shaft has a root under the rump and a free distal section.
// The fan rotates about the normal to the *resting tail*, which is
// oblique in each source mesh. Its lateral tips do not get shorter.
function binding(geo,macaw){
 if(plans.has(geo))return plans.get(geo)
 const {position:p}=geo.attributes,indices=[],skin=[]
 const cols=macaw?15:11,rows=macaw?39:37,n=macaw?12:13,stride=cols*rows
 const point=(i,r)=>v().fromBufferAttribute(p,i*stride+r*cols+(cols-1)/2)
 const pins=[]
 const direction=v()
 for(let i=0;i<n;i++){
   const sign=i%2?1:-1
   const spread=macaw?sign*(.017+.194*Math.floor(i/2)):i/6-1
   const root=point(i,0),tip=point(i,rows-1),hinge=point(i,Math.floor(rows*.561))
   const shaft=tip.clone().sub(root).normalize()
   direction.add(shaft)
   pins.push({root,tip,hinge,shaft,spread,rank:abs(spread)})
   for(let j=0;j<stride;j++){
    const u=Math.floor(j/cols)/(rows-1),x=ease(u,.359,.769)
    indices.push(i,i+n,0,0);skin.push(1-x,x,0,0)
   }
 }
 const normal=v().set(0,direction.z,-direction.y).normalize()
 geo.setAttribute('skinWeight',new T.Float32BufferAttribute(skin,4))
 geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4))
 tiered(geo,[[cols-1,rows-1,n]])
 const plan={normal,pins}
 plans.set(geo,plan);return plan
}
export function rudder(tail,geo,material,macaw=false){
 const {normal,pins}=binding(geo,macaw)
 const o=new T.SkinnedMesh(geo,material)
 tail.add(o)
 o.castShadow=o.receiveShadow=true
 o.frustumCulled=false
 const links=[],rest=[]
 const bone=point=>{
   const b=new T.Bone()
   b.position.copy(point);o.add(b)
   rest.push(new T.Matrix4().makeTranslation(-point.x,-point.y,-point.z));links.push(b)
   return b
 }
 const vanes=pins.map(pin=>({...pin,base:bone(pin.root)}))
 for(const q of vanes)q.tipBone=bone(q.hinge)
 const skeleton=new T.Skeleton(links,rest)
 o.bind(skeleton,new T.Matrix4())
 rigs.set(o,{normal,vanes})
 return o
}

// The longest feather is a hard lower bound, even mid-bow or landing
// on a flat table. A perch, on the other hand, lets it hang freely.
function clearFloor(a,vanes,strength){
 const tail=a.tail
 tail.updateWorldMatrix(true,false)
 matrix.copy(a.obj.matrixWorld).invert().multiply(tail.matrixWorld)
 let correct=0
 for(const q of vanes){
   temp.subVectors(q.tip,q.hinge).applyQuaternion(q.tipBone.quaternion)
      .add(q.tipBone.position)
   delta.set(0,-temp.z,temp.y)
   const m=matrix.elements
   const slope=m[5]*delta.y+m[9]*delta.z
   temp.applyMatrix4(matrix)
   if(slope<-.021&&temp.y<.006)correct=max(correct,(.006-temp.y)/-slope)
 }
 if(correct>0)tail.rotation.x-=min(.866,correct)*strength
}

export function steerTail(a,t,dt,lean){
 const {m,r,air,spread,flare,settling,beat,bank,dance,peck,grip,balance,step}=a.pose
 const {normal,vanes}=rigs.get(a.steer)
 const macaw=a.b===0
 const c=a.rudder??(a.rudder={})
 const phase=a.clock,tick=t*2.824+a.phase
 const drive=(1-a.glide)*air
 const brake=max(flare*air,r.braking,r.pressure*.728)
 const tail=a.tail.rotation
 // One shoulder catching more air briefly loads the opposite edge
 // of the tail. The long primaries finish recovering before the tips
 // of these steering feathers have caught up.
 const flow=r.flow
 const counter=air*(.77*flow.asymmetry-.43*flow.yawLoad)
 const slip=air*flow.rudder
 const trim=air*flow.inertia
 const turn=air*(.596*lean-.417*r.turn)+.146*slip-.123*counter
 const brakeYaw=turn*.201+.065*r.twist
 const flick=.088*m.flick+.045*m.shiver
 const pitchAir=[.249,.217,.254,.234,.202][a.b]
 const pitchRest=[-.065,-.246,-.043,-.021,-.074][a.b]
 const bound=a.tricks?.hop?a.tricks:null
 const wind=a.pose.weather
 const angle=bound?-.047*bound.loaded+.064*bound.kick+.155*bound.rise-.036*bound.land:0
 const pitch=angle-.066*wind.rise*air+.018*wind.ripple-.069*a.pose.load.weight+.14*a.pose.load.push-.088*a.pose.load.press+air*pitchAir+(.304+.05*settling)*brake+.014*cos(tick)+peck*(macaw?.162:.138)
   +pitchRest*balance+.067*drive*sin(phase-.671)-.083*abs(m.flick)-.068*r.light
   -.208*r.pressure+.151*r.candle-.092*r.surf+.019*step*step+.046*trim-.064*air*flow.recoil
 const yaw=.023*sin(tick)+.092*wind.across+.073*wind.shake+brakeYaw+.092*beat+flick-.039*step+.071*r.turn+.096*slip-.119*air*flow.yawLoad
 const roll=-.218*bank+.073*m.unfold-.114*r.twist-.061*step+.145*counter
 const fan=clamp((bound?.rise||0)*.083+.014+.056*wind.speed+.087*wind.level+.119*a.pose.load.kick+spread*(.118+.143*abs(turn))+.262*brake+.173*r.candle+.084*r.light
   +.048*abs(counter)+air*(.051*flow.stall-.058*flow.dive)+.048*a.walking+.151*dance+.169*a.pose.mood.flare+.186*(a.care?.water||0)+.189*m.puff+.154*abs(m.unfold)-.07*abs(r.twist),0,.543)
 c.pitch=damp(c.pitch??pitch,pitch,19,dt)
 c.yaw=damp(c.yaw??yaw,yaw,14.4,dt)
 c.roll=damp(c.roll??roll,roll,13.3,dt)
 c.spread=damp(c.spread??fan,fan,fan>(c.spread||0)?23:12.3,dt)
 tail.set(c.pitch,c.yaw-.84*m.pelvis,c.roll,'YXZ')
 for(let i=0;i<vanes.length;i++){
   const q=vanes[i],u=q.rank,side=q.spread
   const pull=cos(phase-.419-.533*u)*drive
   const bend=.046*pull-.101*brake+.034*r.turn*side+.072*r.pressure-.03*m.puff
      +.014*cos(tick-.823*u)+.0074*sin(t*4.613-i*.754)-.033*trim-.087*counter*side
   const open=side*c.spread*(macaw?.806:1)*(1-.132*turn*side+.091*counter*side)+.013*pull*side
   const bias=.071*c.roll+.042*side*brake+.043*turn+.033*m.shiver*side+.054*slip+.047*counter*side
   q.bend=damp(q.bend??bend,bend,20.7-u*5,dt)
   q.open=damp(q.open??open,open,33-u*10.4,dt)
   q.base.quaternion.setFromAxisAngle(normal,q.open)
     .multiply(twist.setFromAxisAngle(q.shaft,bias))
   q.tipBone.position.subVectors(q.hinge,q.root).applyQuaternion(q.base.quaternion).add(q.root)
   q.tipBone.quaternion.copy(q.base.quaternion).multiply(twist.setFromAxisAngle(axis,q.bend))
 }
 const grounded=(1-ease(air,.138,.72))*max(1-ease(grip,.061,.551),a.tricks?.ceiling||0)*(1-m.cling.weight)
 if(grounded>.01)clearFloor(a,vanes,grounded)
}
