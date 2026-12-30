import {tiered} from './birdLod'
import {commandTail,flexShaft} from './tailFlex'
import * as T from 'three'
const {cos,sin,abs,max,min}=Math
const {damp,smoothstep:ease,clamp}=T.MathUtils
const v=()=>new T.Vector3(),temp=v(),delta=v(),xAxis=v().set(1,0,0)
const matrix=new T.Matrix4(),twist=new T.Quaternion()
const plans=new WeakMap(),rigs=new WeakMap()
// Row offsets from the tip. Use extra samples towards the root when
// the rim of a shelf crosses a vane close to its insertion.
const tipRows=[1,2,4,7,11,17,24],allRows=[...tipRows,29,34,Infinity]

// Each shaft is supported at the rump, then progressively less towards
// the tip. Use quadratic Bernstein weights along the entire shaft so
// that there is no visible crease at the motion of the middle joint.
function binding(geo,macaw){
 if(plans.has(geo))return plans.get(geo)
 const {position:p}=geo.attributes,indices=[],skin=[]
 const tract=geo.userData.rectrix
 const cols=macaw?15:11,rows=macaw?39:37,n=tract?.count??(macaw?12:13),stride=cols*rows
 const point=(i,r,j=(cols-1)/2)=>v().fromBufferAttribute(p,i*stride+r*cols+j)
 const pins=[],direction=v()
 let longest=0,widthSum=0
 for(let i=0;i<n;i++){
   const sign=macaw?(i%2?1:-1):Math.sign(i-(n-1)/2)
   const pair=macaw?Math.floor(i/2):Math.floor(abs(i-(n-1)/2))
   // The centre shafts overlap through a braking flare. Otherwise
   // the middle of the fan tears open before the outer pairs spread.
   const spread=sign*(macaw?.039+.151*pair+.0072*pair*pair:.011+.163*pair+.0066*pair*pair)
   const root=point(i,0),tip=point(i,rows-1)
   const chord=tip.clone().sub(root),shaft=chord.clone().normalize()
   const span=chord.length()
   longest=max(longest,span)
   direction.add(shaft)
   const outline=[]
   for(const offset of allRows){
     const r=max(0,rows-offset)
     for(const j of [0,cols-1]){
       const u=r/(rows-1)
       const a=point(i,r,j).sub(root),b=a.clone().sub(chord)
       outline.push({a,b,start:(1-u)**2,mid:2*u*(1-u),end:u*u})
     }
   }
   // Estimate the loaded breadth and the offset of the vane from
   // its shaft once in the bind pose. Distal area has more leverage;
   // a narrower outer web also moves the resultant off the shaft.
   let left=0,right=0
   for(let j=1;j<rows;j++){
     const off=i*stride+j*cols
     const middle=temp.fromBufferAttribute(p,off+(cols-1)/2)
     left+=j*middle.distanceTo(delta.fromBufferAttribute(p,off))
     right+=j*middle.distanceTo(delta.fromBufferAttribute(p,off+cols-1))
   }
   const breadth=max(.00001,left+right)
   const moment=(left-right)/breadth
   widthSum+=breadth
   pins.push({root,tip,chord,shaft,spread,rank:abs(spread),span,outline,breadth,moment})
   for(let j=0;j<stride;j++){
    const u=Math.floor(j/cols)/(rows-1)
    indices.push(i,i+n,i+n*2,0);skin.push((1-u)**2,2*u*(1-u),u*u,0)
   }
 }
 const normal=v().set(0,direction.z,-direction.y).normalize()
 for(const q of pins){
   q.span/=longest
   // Width is a proxy for shaft gauge, not a measured diameter.
   // Keep the correction small even if a damaged tip loses its web.
   const gauge=clamp(q.breadth*n/widthSum,.881,1.119)
   q.response=Math.sqrt(gauge)
   q.compliance=1/gauge
   // The calamus is stiff at its insertion. Curvature can increase towards the
   // narrow tip. Match the first two moments of f=(1-k)u+k*u² with
   // three tangent samples to retain length through a loaded bend.
   const k=.443+.327*q.span
   q.mean=.5-k/6
   const variance=1/12+k*k/180
   q.start=variance/q.mean
   q.end=variance/(1-q.mean)
   q.lift=v().crossVectors(normal,q.shaft).normalize()
 }
 if(tract){
   const a=tract.weights,anchor=3*n
   // The scan's primary indices alternate left and right outwards;
   // the other species use a continuous left-to-right sequence.
   const index=j=>macaw?(j<6?2*(5-j):2*(j-6)+1):j
   for(let i=0;i<a.length;i+=3){
     const body=a[i],follow=(1-body)*a[i+1],at=(a[i+2]+1)*(n-1)*.5
     const low=min(n-2,Math.floor(at)),k=at-low
     indices.push(anchor,anchor+1,index(low),index(low+1))
     skin.push(body,1-body-follow,follow*(1-k),follow*k)
   }
 }
 geo.setAttribute('skinWeight',new T.Float32BufferAttribute(skin,4))
 geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4))
 tiered(geo,[[cols-1,rows-1,n],...(tract?.layout||[])])
 const plan={normal,pins,tract,longest}
 plans.set(geo,plan);return plan
}
export function rudder(tail,geo,material,macaw=false){
 const {normal,pins,tract,longest}=binding(geo,macaw)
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
 const vanes=pins.map(pin=>({...pin,base:bone(pin.root),vertical:{},lateral:{}}))
 for(const q of vanes)q.midBone=bone(q.root)
 for(const q of vanes)q.tipBone=bone(q.tip)
 const back=tract?bone(v()):null
 if(tract)bone(v())
 const skeleton=new T.Skeleton(links,rest)
 o.bind(skeleton,new T.Matrix4())
 rigs.set(o,{normal,vanes,back,longest})
 return o
}

function orient(t,q,normal,f){
 t.setFromAxisAngle(normal,q.open+f*q.sweep)
   .multiply(twist.setFromAxisAngle(q.lift,q.bend*f))
   .multiply(twist.setFromAxisAngle(q.shaft,q.bias+f*q.twist))
}
function bend(q,normal){
 const base=q.base.quaternion,mid=q.midBone.quaternion,end=q.tipBone.quaternion
 orient(base,q,normal,0);orient(mid,q,normal,q.mean);orient(end,q,normal,1)
 // Integrate three tangents along the shaft. Driving the end from the
 // chord rather than scaling the feather preserves length in a turn.
 const p=q.tipBone.position.copy(q.root)
 p.addScaledVector(temp.copy(q.chord).applyQuaternion(base),q.start)
  .addScaledVector(temp.copy(q.chord).applyQuaternion(mid),1-q.start-q.end)
  .addScaledVector(temp.copy(q.chord).applyQuaternion(end),q.end)
}

// Solve the lowest point of the actual fan, including both vane edges,
// in the local support frame. In YXZ order a change of tail pitch by -a
// moves the point to y = pivot + C*cos(a) + D*sin(a). The exact angle
// matters on a steep flare where the initial tangent is nearly vertical.
function clearance(C,D,gap,soft){
 if(gap<=-soft||D<0&&C>=0)return 0
 const lift=gap>soft?gap:(gap+soft)**2/(4*soft)
 const radius=Math.sqrt(C*C+D*D)
 if(radius<.011)return 0
 let angle=Math.atan2(D,C)
 if(angle<0)angle+=Math.PI*2
 return angle-Math.acos(clamp((C+lift)/radius,-1,1))
}
// Project a direction in body space onto the axes at the tail hinge.
// Use one projection for height above the slope, one for the rim.
const ground={},rim={}
function project(out,e,p,rx,ry,rz,x,y){
 const i=rx*e[0]+ry*e[1]+rz*e[2]
 const j=rx*e[4]+ry*e[5]+rz*e[6]
 const k=rx*e[8]+ry*e[9]+rz*e[10]
 out.base=rx*e[12]+ry*e[13]+rz*e[14]+i*p.x+j*p.y+k*p.z
 out.x=i*cos(y)-k*sin(y)
 const z=i*sin(y)+k*cos(y)
 out.y=j*cos(x)+z*sin(x)
 out.z=z*cos(x)-j*sin(x)
}
// A feather can hang over an edge. At the height where each sample
// would just touch the support, test how far it is past the rim.
// Interpolate along both sides of the vane and across the width, so
// that the contact moves smoothly between samples as the bird turns.
const outside=new Float64Array(allRows.length*2),angles=new Float64Array(allRows.length*2)
function crossing(j,d,t){
 const x=outside[j]
 return x*d<0?max(0,t+(angles[j]-t)*d/(d-x)):0
}

// The flight trace switches back to the ground as the toes release.
// Keep the last tabletop rim in world space while the tail still
// trails behind the departing feet. Release it during the first stroke.
function edgeDistance(a,c,dt){
 const s=a.sway,p=a.obj.position,yaw=a.obj.rotation.y
 if(s?.lip<.35){
   c.edgeTime=0;c.lip=s.lip;c.azimuth=yaw+s.lipYaw
   c.edgeX=p.x;c.edgeZ=p.z
   return c.lip
 }
 if(!c.reset&&a.inAir&&c.edgeTime<.17){
   c.edgeTime+=dt
   const x=p.x-c.edgeX,z=p.z-c.edgeZ
   return c.lip+x*sin(c.azimuth)+z*cos(c.azimuth)+.35*ease(c.edgeTime,.056,.17)
 }
 c.edgeTime=1
 return .35
}
function clearFloor(a,vanes,gap,ahead,soft,anticip,lip,yaw){
 const tail=a.tail
 tail.parent.updateWorldMatrix(true,false)
 matrix.copy(a.obj.matrixWorld).invert().multiply(tail.parent.matrixWorld)
 const e=matrix.elements,p=tail.position
 const {x,y,z}=tail.rotation,s=a.sway
 project(ground,e,p,-(s?.gradeX||0),1,-(s?.gradeZ||0),x,y)
 const {base:py,x:ax,y:ay,z:bz}=ground
 const edge=lip<.35
 if(edge){
   project(rim,e,p,-sin(yaw),0,-cos(yaw),x,y)
   // Gradually return to full support at the edge detector’s range.
   rim.base-=lip+.008+.158*ease(lip,.268,.35)
 }
 const cz=cos(z),sz=sin(z)
 let correction=0
 for(const q of vanes){
   for(let i=0,n=edge?q.outline.length:tipRows.length*2;i<n;i++){
     const hit=q.outline[i]
     temp.copy(hit.a).applyQuaternion(q.base.quaternion).add(q.root).multiplyScalar(hit.start)
       .addScaledVector(delta.copy(hit.a).applyQuaternion(q.midBone.quaternion).add(q.root),hit.mid)
       .addScaledVector(delta.copy(hit.b).applyQuaternion(q.tipBone.quaternion).add(q.tipBone.position),hit.end)
     const X=temp.x*cz-temp.y*sz,Y=temp.x*sz+temp.y*cz,Z=temp.z
     const C=ay*Y+bz*Z
     const below=.0057-(py+ax*X+C)
     const D=ay*Z-bz*Y
     const room=soft+anticip*max(0,D)
     if(!edge&&below<=-room)continue
     let angle=clearance(C,D,below-gap,room)
     if(ahead>0)angle=max(angle,ahead*clearance(C,D,below,room))
     if(edge){
       const u=rim.y*Y+rim.z*Z,v=rim.y*Z-rim.z*Y
       const d=rim.base+rim.x*X+u*cos(angle)+v*sin(angle)
       outside[i]=d;angles[i]=angle
       if(i>=2)correction=max(correction,crossing(i-2,d,angle))
       if(i&1)correction=max(correction,crossing(i-1,d,angle))
       if(d>0)continue
     }
     correction=max(correction,angle)
   }
 }
 return min(1.167+Math.hypot(s?.gradeX||0,s?.gradeZ||0),correction)
}
function floorLimit(a,c,vanes,dt){
 const {m,r,air,grip}=a.pose
 const known=Number.isFinite(r.floorGap)
 const flat=(1-ease(air,.138,.72))*max(1-ease(grip,.061,.551),a.tricks?.ceiling||0)
 const lip=edgeDistance(a,c,dt)
 const amount=known?1:flat
 const gap=known?r.floorGap:0
 const weight=amount*(1-m.cling.weight)
 let limit=c.pitch
 if(weight>.01&&gap<.94){
   // A resting perch must let the tail hang. On a shelf or a slope
   // start recovering before the feet are planted. Soften the contact
   // in proportion to the moment arm during the rapid pitch change.
   const descent=clamp(-r.vy+.316*r.arrival,0,1)*air
   const ahead=gap>0?(1-ease(gap,.263,.93))*(1-max(0,1-r.arrival)**1.35):0
   const easing=air*4*r.arrival*(1-r.arrival)*(1-ease(gap,.085,.337))
   const soft=.009+.028*descent
   limit-=weight*clearFloor(a,vanes,gap,ahead,soft,.516*easing,lip,(c.azimuth||0)-a.obj.rotation.y)
 }
 if(c.limit!=null&&!c.reset&&limit>c.limit){
   limit=min(c.limit+dt*7.9,damp(c.limit,limit,31,dt))
 }
 c.limit=c.pitch-limit>.00042?limit:null
 a.tail.rotation.x=limit
}

// The root stretches the chest across X and Z. A shaft angled up
// through that transform must still keep its resting arc length.
// Place the end and midpoint along the new chord, leaving the calamus
// seated and the full width of the vane unchanged.
function settleLength(a,vanes){
 const {x,y,z}=a.root.scale
 const sx=x*x/(y*y)-1,sz=z*z/(y*y)-1
 twist.copy(a.body.quaternion).multiply(a.tail.quaternion)
 for(const q of vanes){
   const end=q.tipBone.position
   delta.subVectors(end,q.root)
   temp.copy(delta).applyQuaternion(twist)
   const metric=1+(sx*temp.x*temp.x+sz*temp.z*temp.z)/delta.lengthSq()
   const rest=1+sx*q.shaft.x*q.shaft.x+sz*q.shaft.z*q.shaft.z
   const change=Math.sqrt(rest/metric)-1
   end.addScaledVector(delta,change)
   q.midBone.position.copy(q.root).addScaledVector(delta,.5*change)
 }
}

export function steerTail(a,t,dt,lean){
 const {normal,vanes,back,longest}=rigs.get(a.steer)
 const c=commandTail(a,t,dt,lean,longest*a.root.scale.y)
 a.tail.rotation.set(c.pitch,c.yaw-.84*a.pose.m.pelvis,c.roll,'YXZ')
 for(let i=0;i<vanes.length;i++){
   const q=vanes[i]
   flexShaft(q,c,i,a.pose.air,dt)
   bend(q,normal)
 }
 floorLimit(a,c,vanes,dt)
 if(a.b)settleLength(a,vanes)
 if(back){
   back.quaternion.copy(a.tail.quaternion).invert()
   // The fan can be lifted far above its resting angle to clear a
   // table. Lift the overlying rows with it or the vanes spear them.
   const raised=max(0,-a.tail.rotation.x)
   if(raised&&a.b)back.quaternion.multiply(twist.setFromAxisAngle(xAxis,-.83*raised))
 }
}
