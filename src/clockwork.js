import {tiered} from './birdLod'
import * as T from 'three'
import {V,PI,TAU,mesh,group,rod,ring,box,mat,mix} from './geo'
import {clamp} from './shared'
import {padAngle,padAt} from './sway'
import {wallPad,wallAngle} from './clingPose'
import {stroke} from './stroke'
import {hinge as springAngle} from './hinges'
const {cos,sin,sqrt,max}=Math
const {smoothstep}=T.MathUtils
const iron=0xb9b8af,grease=0x2d2726,rubber=0x222025,graphite=0x514c4c,brass=0xc0935b
const parts=new Map(),paint=new T.Color()

// A wing is one draw call. Every forged plate has one rigid joint, so
// opening a fan of spanners never stretches a socket into an ellipse.
function assembly(g,key,make){
 let cached=parts.get(key)
 if(!cached){
  const xyz=[],normal=[],rgb=[],uv=[],ids=[],weights=[]
  const temp=V(),rotation=new T.Matrix3()
  let count=0
  make(draw=>{
   const part=group()
   draw(part)
   part.updateMatrixWorld(true)
   part.traverse(o=>{
    if(!o.isMesh)return
    const geo=o.geometry,{position,normal:n,uv:coord}=geo.attributes
    rotation.getNormalMatrix(o.matrixWorld)
    paint.copy(o.material.color)
    for(let i=0;i<(geo.index?.count??position.count);i++){
     const j=geo.index?geo.index.getX(i):i
     temp.fromBufferAttribute(position,j).applyMatrix4(o.matrixWorld)
     xyz.push(temp.x,temp.y,temp.z);uv.push(coord.getX(j),coord.getY(j))
     temp.fromBufferAttribute(n,j).applyNormalMatrix(rotation)
     normal.push(temp.x,temp.y,temp.z)
     const scratch=.966+.034*sin(1001*temp.z+594*temp.y+337*temp.x)
     rgb.push(paint.r*scratch,paint.g*scratch,paint.b*scratch)
     ids.push(count,0,0,0);weights.push(1,0,0,0)
    }
   })
   count++
  })
  const geometry=new T.BufferGeometry()
  for(const [name,data,size] of [['position',xyz,3],['normal',normal,3],['uv',uv,2],['color',rgb,3],['skinWeight',weights,4]]){
   geometry.setAttribute(name,new T.Float32BufferAttribute(data,size))
  }
  geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4))
  tiered(geometry,'steel')
  cached={geometry,count};parts.set(key,cached)
 }
 const surface=mat(0xffffff,.344,.61,{vertexColors:true})
 const obj=new T.SkinnedMesh(cached.geometry,surface)
 obj.castShadow=obj.receiveShadow=true;obj.frustumCulled=false
 g.add(obj)
 const bones=[],offsets=[]
 for(let j=0;j<cached.count;j++){
   const bone=new T.Bone()
   obj.add(bone);bones.push(bone);offsets.push(new T.Matrix4())
 }
 const skeleton=new T.Skeleton(bones,offsets)
 obj.bind(skeleton,new T.Matrix4())
 return {obj,bones,dispose:()=>skeleton.dispose()}
}

const ax=V(),ay=V(),az=V(),frame=new T.Matrix4(),up=V(0,1,0),out=V(1,0,0)
const local=V(),end=V(),normal=V(),angle=new T.Euler(),rot=new T.Quaternion()
function joint(bone,a,b,n,rest){
 ax.subVectors(b,a)
 const length=Math.max(.00001,ax.length())
 ax.divideScalar(length)
 az.crossVectors(ax,n)
 if(az.lengthSq()<.0001)az.set(0,0,1)
 az.normalize()
 ay.crossVectors(az,ax)
 bone.quaternion.setFromRotationMatrix(frame.makeBasis(ax,ay,az))
 bone.position.copy(a)
 bone.scale.x=length/rest
}
function bar(g,len,r,color,n=10){
 rod(g,[0,0,0],[len,0,0],r,color,n)
}
function cap(g,x,scale){
 const h=scale*.591
 rod(g,[x,-h,0],[x,h,0],scale,grease,16)
 rod(g,[x,h,0],[x,h+.0021,0],scale*.874,brass,16)
 rod(g,[x,h+.002,0],[x,h+.0033,0],scale*.56,graphite,6)
 rod(g,[x,h+.003,0],[x,h+.0037,0],scale*.29,iron,6)
}
function blank(g,s,thickness,color,bevel=.00072){
 const geo=new T.ExtrudeGeometry(s,{depth:thickness,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelSegments:1,curveSegments:8})
 geo.translate(0,0,-thickness*.5);geo.rotateX(PI/2)
 return mesh(g,geo,color)
}
export function spanner(g,idx,color,trim){
 const s=new T.Shape()
 const length=.254-.078*(idx/7)**2,r=.0164
 s.moveTo(0,-.013)
 s.quadraticCurveTo(.075,-.016,length-.024,-.0092)
 s.absarc(length,0,r,-2.36,2.36)
 s.quadraticCurveTo(.11,.009,0,.013)
 s.closePath()
 const hole=new T.Path()
 for(let n=0;n<12;n++){
  const a=-n*TAU/12
  const k=n%2?.009:.011
  hole[n?'lineTo':'moveTo'](length+k*cos(a),k*sin(a))
 }
 hole.closePath();s.holes.push(hole)
 blank(g,s,.0051,idx%3===0?color:iron)
 // A second plate carries the load across the shoulder. Its tapered
 // overlapping edge remains visible between the steel primaries.
 const p=new T.Shape()
 p.moveTo(0,-.025)
 p.quadraticCurveTo(.074,-.028,.137,-.017)
 p.quadraticCurveTo(.182,-.006,.158,.016)
 p.quadraticCurveTo(.114,.026,.002,.023);p.closePath()
 blank(g,p,.0024,idx%2?color:trim).position.y=-.0038
 for(const sign of [-1,1]){
   const y=.00341*sign
   box(g,length*.524,y,0,length-.074,.0017,.0107,graphite,.00069,1)
   box(g,length*.532,y+.00086*sign,0,length-.086,.00074,.0076,idx%3===0?iron:color)
   ring(g,length,y,0,.0138,.00164,idx%3===0?iron:graphite,14).rotation.x=PI/2
 }
 cap(g,.018,.009)
}
const count=8
export function toolWing(parent,k,skin){
 const pivot=group(parent);pivot.scale.x=k
 const coat=skin?0x2362a6:0xb62417,trim=skin?0xe97224:0x80201a
 const {obj:surface,bones,dispose}=assembly(pivot,'flight'+skin,part=>{
  part(g=>{
    box(g,.052,0,0,.113,.024,.035,coat,.0061,2)
    box(g,.052,.012,0,.082,.0026,.017,trim,.001,1)
    cap(g,.002,.0193);cap(g,.103,.0151)
  })
  part(g=>{
    box(g,.0475,0,0,.104,.017,.024,iron,.0046,1)
    box(g,.045,.009,0,.07,.0024,.01,coat)
    cap(g,.09,.0159)
  })
  part(g=>{bar(g,.151,.0086,graphite,9);cap(g,.011,.011);cap(g,.14,.012)})
  for(let i=0;i<count;i++)part(g=>spanner(g,i,coat,trim))
 })
 const hinge=V(),wrist=V(),root=V(),home=V(),axis=V(),aim=V()
 const q0=new T.Quaternion(),q1=new T.Quaternion(),q2=new T.Quaternion()
 const sample={},plates=Array.from({length:count},()=>({}))
 function update(body,t,pose,clock,wing){
   const {air,bank,flare,wingPitch,slide}=pose
   const c=stroke(sample,clock,wing.open,air,slide,flare,bank,k,wing)
   wing.stroke=c
   clock+=wing.lag||0
   const d=1-c.fold
   pivot.position.set(k*.024,.037,.028).applyQuaternion(body.quaternion).add(body.position)
   rot.setFromEuler(angle.set(wingPitch,0,0))
   pivot.quaternion.copy(body.quaternion).slerp(rot,d)
   // Hinges have fixed steel lengths. Only the hydraulic stay between
   // the shoulder and the wrist can telescope.
   // The rigid tool plates cannot flex around the uphill end of a
   // branch. Raise the linkage instead, keeping the wrist stationary
   // in the socket and leaving the opposite wing free to counterbalance.
   const slope=(wing.highSide||0)*smoothstep(d,.207,.873)
   q0.setFromEuler(angle.set(c.pitch,-c.armYaw,c.upper+.241*slope,'YZX'))
   q1.setFromEuler(angle.set(c.pitch-.061,-c.foreYaw,c.ulna+.279*slope,'YZX'))
   q2.setFromEuler(angle.set(c.pitch-.106,-c.handYaw,c.hand+.367*c.flex+.278*slope,'YZX'))
   hinge.set(.103,0,0).applyQuaternion(q0)
   wrist.set(.094,0,0).applyQuaternion(q1).add(hinge)
   normal.copy(up).applyQuaternion(q0)
   joint(bones[0],root,hinge,normal,.103)
   normal.copy(up).applyQuaternion(q1)
   joint(bones[1],hinge,wrist,normal,.094)
   normal.lerp(out,c.fold).normalize()
   joint(bones[2],root,wrist,normal,.151)
   const spread=.941+c.fan+.096*wing.salute-.146*c.recovery
   for(let i=0;i<count;i++){
    const u=i/(count-1),q=u*u,length=.254-.078*q
    const base=2*(.073+.786*q)
    if(base<1)local.lerpVectors(wrist,hinge,base)
    else local.lerpVectors(hinge,root,base-1)
    home.set(.004+.024*u,-.011+.028*(1-u),.038-.009*u)
    local.lerp(home,c.fold)
    const sweep=-.174+1.52*spread*u+.098*c.recovery
    rot.copy(q2).slerp(q1,.519*q).slerp(q0,.622*q)
    const rest=.019*sin(clock-i*.128)*c.drive
    const stress=.187*c.fingerCurl+.108*c.ballast-.054*c.wristRate
    const echo=springAngle(plates[i],d*(rest+(1-.658*u)*stress),97+32*u,.586,
                           wing.flow?.dt||0,d<.118)
    axis.set(cos(sweep),echo,sin(sweep)).applyQuaternion(rot)
    aim.set(.026+.017*u,-.117-.036*u,.222-.092*u).sub(home).normalize()
    axis.lerp(aim,c.fold).normalize()
    end.copy(local).addScaledVector(axis,length)
    normal.copy(up).applyQuaternion(rot).lerp(out,c.fold).normalize()
    joint(bones[3+i],local,end,normal,length)
   }
 }
 return {pivot,surface,update,dispose}
}

const hip=V(),knee=V(),pad=V(),claw=V(),tip=V(),rootPoint=V()

// In the cross-section of a pipe, constrain every corner of the shoe
// and the rubber end of the jaw. For a hinge at polar angle phi each
// vertex gives a limit on sin(angle - phi + atan2(inset, length)).
// The first contact stops a rigid link: steel cannot stretch to fit.
const toeBolt=V(),seatTangent=V()
const forging=[[.003,.00475],[.005,.0055],[.008,.0055],[.011,.0055],
 [.014,.0055],[.017,.0055],[.02,.0055],[.023,.0055],[.0268,.0056]]
const ferrule=[[.0001,.0051],[.003,.0051],[.006,.0051],[.009,.0051],
 [.012,.0051],[.015,.0051],[.017,.0051],[.019,.0051],[.0227,.0049],[.02368,.006645]]
function closeLink(profile,x,y,radius){
 const polar=Math.atan2(x,y)
 const h=Math.hypot(x,y)
 const gap=(h-radius)*(h+radius)/(2*h)
 let angle=PI*.97
 for(const [length,inset] of profile){
   const d=length*length+inset*inset
   const c=(gap+d/(2*h))/sqrt(d)
   if(c<1)angle=Math.min(angle,polar+Math.asin(max(-1,c))-Math.atan2(inset,length))
 }
 return angle
}

function gripJaw(bones,i,axis,radius){
 const sign=i<2?-1:1,side=i%2?1:-1
 const mount=side*(i<2?.0155:.00523)
 const fold=closeLink(forging,.002,radius+.00861,radius)
 const a=fold-(.045*smoothstep(radius,.083,.241))
 const x=.002+.027*cos(a),y=.00861-.027*sin(a)
 const b=closeLink(ferrule,x,radius+y,radius)
 rootPoint.set(mount,0,.002*sign).applyQuaternion(axis).add(pad)
 claw.set(mount,y-.00861,x*sign).applyQuaternion(axis).add(pad)
 tip.set(mount,y-.00861-.02*sin(b),(x+.02*cos(b))*sign).applyQuaternion(axis).add(pad)
 const first=3+i*2
 joint(bones[first],rootPoint,claw,seatTangent,.027)
 joint(bones[first+1],claw,tip,seatTangent,.02)
 if(sign>0){bones[first].rotateX(PI);bones[first+1].rotateX(PI)}
}
export function toolLeg(parent,k,skin){
 const leg=group(parent)
 const color=skin?0xd6641b:0xae261a
 const {bones,dispose}=assembly(leg,'leg'+skin,part=>{
  part(g=>{
    box(g,.031,0,0,.068,.025,.023,color,.0056,1)
    box(g,.031,.0116,0,.051,.003,.014,graphite)
    cap(g,0,.015);cap(g,.061,.0132)
  })
  part(g=>{
    bar(g,.064,.0074,iron)
    rod(g,[.0001,0,0],[.029,0,0],.011,graphite)
    for(let i=0;i<4;i++){
      const x=.015+.0049*i
      rod(g,[x,0,0],[x+.0024,0,0],.0112,iron,10)
    }
    cap(g,.064,.0114)
  })
  part(g=>{
    box(g,0,0,0,.038,.015,.022,graphite,.004,1)
    rod(g,[-.021,0,0],[.021,0,0],.0082,iron,12)
    for(let sign of [-1,1]){
     rod(g,[.017*sign,0,0],[.019*sign,0,0],.0086,brass,12)
    }
  })
  for(let i=0;i<4;i++){
    part(g=>{
     box(g,.013,0,0,.031,.012,.0095,iron,.0025,1)
     box(g,.014,0,.004,.018,.006,.003,graphite)
     cap(g,.027,.0056)
    })
    part(g=>{
     bar(g,.019,.0051,graphite,8)
     rod(g,[.015,0,0],[.023,0,.0036],.0042,iron,8,.0011)
     rod(g,[.022,0,.0036],[.0241,0,.0063],.00177,rubber,7,.00053)
    })
  }
 })
 function update(body,pivot,pose,index,actor){
   const f=pose.m.legs[index]
   const {tuck,rest,lift,point:reach,toeKick:kick,extend,airReach,crosswind,airPitch}=f
   hip.set(k*.024,-.017,.064).applyQuaternion(body.quaternion).add(body.position)
   hip.applyQuaternion(pivot.quaternion).add(pivot.position)
   const rise=.325*pose.m.hop+.036*lift+.052*rest+.017*reach+.014*kick+.027*extend
   const anklePitch=-.174*f.toe+.232*reach-.374*kick-.329*extend+(-.936+airPitch)*tuck
   const axis=bones[2].quaternion
   bones[2].rotation.set(anklePitch,f.yaw,0)
   padAngle(actor,axis)
   wallAngle(actor,index,axis)
   pad.set(k*(.042-.019*rest)+.037*f.x,rise,.362*f.z-.058*reach+.046*kick+.064*extend)
   local.set(.011*crosswind,-.029-.021*airReach,.056-.011*airReach).applyQuaternion(pivot.quaternion).add(hip)
   padAt(actor,pad)
   pad.add(toeBolt.set(0,.00861,0).applyQuaternion(axis))
   pad.lerp(local,tuck)
   wallPad(actor,index,pad)
   knee.lerpVectors(hip,pad,.476)
   knee.x+=k*.005
   knee.z+=max(.014,sqrt(max(.0,.062**2-.229*hip.distanceToSquared(pad))))
   joint(bones[0],hip,knee,out,.061)
   // Centre the axle in the top of the shoe so the lower roller never
   // protrudes under the sole while the piston tilts on an incline.
   seatTangent.set(1,0,0).applyQuaternion(axis)
   const stop=.00981+clamp(.17*(hip.distanceTo(pad)-.12),0,.0078)
   tip.copy(pad).add(toeBolt.set(0,stop,0).applyQuaternion(axis))
   joint(bones[1],knee,tip,seatTangent,.064)
   bones[2].position.copy(pad)
   const radius=clamp(mix(pose.support,.013,pose.m.cling.weight)/.762,.0061,.141)
   for(let i=0;i<4;i++){
    const front=i<2,sign=front?-1:1
    const curvature=f.curl*(1-f.relax)*(1-.89*(front?f.peel*f.peel:f.peel))
    let r=radius/max(.00001,curvature)
    if(f.plane&&rise<.062){
     const room=max(.00001,rise*.873-sign*.053*sin(anklePitch))
     if(room<.054)r=max(r,(.054*.054+room*room)/(2*room))
    }
    gripJaw(bones,i,axis,Math.min(96,r))
   }
 }
 return {leg,update,dispose}
}
