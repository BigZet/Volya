import {tiered} from './birdLod'
import * as T from 'three'
import {V} from './geo'
import {clamp} from './shared'
const {abs,sin,cos,sqrt,max,min,asin,PI,floor}=Math
const {lerp,smoothstep}=T.MathUtils
const up=V(0,1,0),xAxis=V(),yAxis=V(),zAxis=V(),frame=new T.Matrix4()
const normal=V(),aim=V()
const orientation=new T.Quaternion()
function orient(out,dir,n){
 zAxis.copy(dir).normalize()
 xAxis.crossVectors(n,zAxis).normalize()
 yAxis.crossVectors(zAxis,xAxis)
 return out.setFromRotationMatrix(frame.makeBasis(xAxis,yAxis,zAxis))
}
// Toe I (hallux) and IV are reversed. The lengths and widths are in
// the same bind units as the macaw scan. The claws are rigid terminal
// phalanges, each with a separate axis at the nail bed.
const rays=[
 // direction, side, spread, width, tip, phalanges before the nail
 [ 1,-1,.49,.0101,.0152,[.0331]],
 [-1,-1,.348,.0092,.0175,[.0232,.021]],
 [-1, 1,.366,.0102,.0207,[.022,.018,.0218]],
 [ 1, 1,.456,.0091,.0187,[.0138,.0119,.011,.0166]]
]
let common
function build(){
 const pos=[],ns=[],colour=[],uv=[],ix=[],skin=[],weights=[]
 const digits=[],anchors=[V()]
 const at=(p,n,c,u,v,first,second=0,w=0)=>{
   pos.push(p.x,p.y,p.z);ns.push(n.x,n.y,n.z)
   colour.push(...c);uv.push(u,v)
   skin.push(first,second,0,0);weights.push(1-w,w,0,0)
 }
 function join(start,cols,rows,reverse=false){
  for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
   const k=start+i*(cols+1)+j,next=k+cols+1
   if(reverse)ix.push(k,k+1,next,k+1,next+1,next)
   else ix.push(k,next,k+1,k+1,next,next+1)
  }
 }
 // The metatarsal pad blends into the four proximal joints.
 for(let i=0;i<=10;i++)for(let j=0;j<=22;j++){
   const t=i/10,u=j/22,a=PI*(2*u-1),co=cos(a),si=sin(a)
   const r=sin(t*PI),h=-cos(t*PI)
   const p=V(.0182*si*r,.0116+.0114*h,.0164*co*r)
   const n=V(si*r,.1+1.29*h,co*r).normalize()
   const tone=.718+.238*t
   at(p,n,[tone,tone*.927,tone*.88],u,.17+t*.825,0)
 }
 join(0,22,10,true)
 for(let id=0;id<rays.length;id++){
   const [direction,lateral,spread,width,tip,lengths]=rays[id]
   const count=lengths.length,base=anchors.length
   const start=V(.00752*lateral,.0114,.0057*direction)
   const centers=[start],joints=[],distance=[0]
   let total=0
   function segment(next){
     const root=centers.at(-1),delta=next.clone().sub(root)
     centers.push(next)
     const inverse=orient(new T.Quaternion(),delta,up).invert()
     joints.push({id:anchors.length,root,delta,lengthSq:delta.lengthSq(),inverse})
     anchors.push(root)
   }
   for(let j=0;j<count;j++){
     const l=lengths[j],a=spread*(1.17-.448*j/count)
     const h=j+1===count?.0116:width*(1.056+.064*sin(j*2.08))
     const p=centers.at(-1)
     segment(V(p.x+lateral*sin(a)*l,h,p.z+direction*cos(a)*l))
     total+=l;distance.push(total)
   }
   const end=centers.at(-1)
   segment(V(end.x+lateral*tip*.106,.00009,end.z+tip*direction))
   const outer=centers.at(-1)
   const nail=outer.clone().sub(end)
   const stop=[2.459,2.788,3.051,2.688][id]
   digits.push({base,start,joints,direction,lateral,centers,tip,radius:.0044,stop,reach:abs(outer.z)})

   // A narrow flexion crease between adjoining pads, broader dorsal
   // scutes and the slightly pebbled pads on the plantar side.
   const cols=16,sub=8,rows=count*sub,neck=pos.length/3
   const center=V(),tangent=V(),to=V(),side=V(),rise=V(),point=V(),n=V()
   for(let i=0;i<=rows;i++){
     const q=i/rows,j=min(count-1,floor(i/sub)),v=i/sub-j
     const e=joints[j],next=joints[min(j+1,count-1)],last=joints[max(j-1,0)]
     center.lerpVectors(centers[j],centers[j+1],v)
     const flex=sin(PI*v)**2
     center.y+=.0006*(1-flex)+.00104*smoothstep(q,.739,.905)
     tangent.copy(e.delta).normalize()
     if(v<.35)tangent.lerp(to.copy(last.delta).normalize(),.5*(1-smoothstep(v,0,.35)))
     if(v>.65)tangent.lerp(to.copy(next.delta).normalize(),.5*smoothstep(v,.65,1))
     tangent.normalize()
     side.crossVectors(up,tangent).normalize()
     rise.crossVectors(tangent,side)
     const joint=.5+.5*cos(PI*v*2)
     const size=width*(.862-.082*q+.178*joint-.131*smoothstep(q,.911,1)+.159*sin(q*PI)**6)
     const bend=v<.5?j>0?e.id-1:0:j+1<count?e.id+1:e.id
     const influence=.5*(1-smoothstep(min(v,1-v),0,.278))
     const dist=distance[j]+lengths[j]*v
     for(let l=0;l<=cols;l++){
       const u=l/cols,a=PI*(2*u-1),si=sin(a),co=cos(a)
       const groove=cos(2*PI*(dist/.00405-.18*cos(2*a)+.137*sin(6.3*q)))
       const out=size*(1+.049*groove)
       const pad=min(center.y-.00008,out*(1.109+.491*flex))
       const h=co>0?out*(.924+.063*groove):pad
       point.copy(center).addScaledVector(side,si*out).addScaledVector(rise,co*h)
       n.copy(side).multiplyScalar(si).addScaledVector(rise,co)
         .addScaledVector(tangent,.112*sin(5.2*PI*v)+.141*smoothstep(q,.81,1)).normalize()
       const shade=(.877+.159*co)*(1-.134*joint)*(.891+.149*flex+.068*groove)
       at(point,n,[shade,shade*(.943+.036*co),shade*(.894+.049*co)],u,.374*id+dist/.052,e.id,bend,influence)
     }
   }
   join(neck,cols,rows)
   // An arched unguis emerging from the terminal pad. The pointed tip
   // is solved against the support independently of the adjacent toe.
   const clawRoot=pos.length/3,clawCols=13,clawRows=16
   for(let i=0;i<=clawRows;i++){
     const t=1.189*i/clawRows-.189,q=max(0,t)
     const move=1-(1-t)**1.477
     const y=lerp(end.y+.00134,outer.y,q**2.381)+.00266*sin(PI*t)
     center.set(end.x+nail.x*move,y,end.z+nail.z*move)
     tangent.copy(nail).multiplyScalar(1.477*max(.0001,1-t)**.477)
     tangent.y=-(end.y+.00134-outer.y)*2.381*q**1.381+.00266*PI*cos(t*PI)
     tangent.normalize();side.crossVectors(up,tangent).normalize();rise.crossVectors(tangent,side)
     const taper=.73+.27*smoothstep(t,-.173,-.027)
     const widthN=.589*width*(.021+(1-q)**.551)*(1-.073*q)*taper
     const heightN=.733*width*(.024+(1-q)**.674)*taper
     for(let l=0;l<=clawCols;l++){
       const u=l/clawCols,a=PI*(2*u-1),si=sin(a),co=cos(a)
       point.copy(center).addScaledVector(side,si*widthN*(1-.18*co))
          .addScaledVector(rise,co*heightN*(co>0?1:.776))
       n.copy(side).multiplyScalar(si).addScaledVector(rise,co*.847)
         .addScaledVector(tangent,.072+.391*t*t).normalize()
       const pale=.282*(1-smoothstep(t,-.077,.368))+.068*(1-t)+.031
       const sheen=.319*max(0.,co)**9*(1-smoothstep(t,.024,.467))+.044*max(0,co)**3
       at(point,n,[pale+sheen,pale*.942+sheen,pale*.986+sheen],u,-2.61+t*.521,base+count)
     }
   }
   join(clawRoot,clawCols,clawRows)
 }
 const geo=new T.BufferGeometry()
 for(const [name,values,n] of [['position',pos,3],['normal',ns,3],['color',colour,3],['uv',uv,2],['skinWeight',weights,4]])
   geo.setAttribute(name,new T.Float32BufferAttribute(values,n))
 geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(skin,4));geo.setIndex(ix)
 tiered(geo,[[22,10],...rays.flatMap(r=>[[16,8*r[5].length],[13,16]])])
 geo.computeBoundingSphere()
 return {geo,digits,anchors}
}

export function clawSurface(){return common??(common=build())}
export function articulatedFoot(parent,k,scale,material){
 const {geo,anchors}=clawSurface()
 const foot=new T.SkinnedMesh(geo,material)
 foot.frustumCulled=false;foot.castShadow=foot.receiveShadow=true
 foot.scale.set(k*scale,scale,scale)
 parent.add(foot)
 const bones=anchors.map(p=>{
   const b=new T.Bone()
   b.position.copy(p);foot.add(b)
   return b
 })
 const bind=anchors.map(p=>new T.Matrix4().makeTranslation(-p.x,-p.y,-p.z))
 foot.bind(new T.Skeleton(bones,bind),new T.Matrix4())
 return foot
}

// A straight phalanx touches a cylinder at its belly. Putting the two
// joints on the skin radius sends the soft part of each pad through the
// branch. Offset the chord by the sagitta, averaged at adjoining joints.
// On a thin wire the outer toes open along the wire instead of crossing
// one another underneath it. Lengths, including the claws, remain fixed.
const heights=new Float64Array(5),swell=new Float64Array(4)
const xtravel=new Float64Array(4),advance=new Float64Array(4)
let startAngle=0,clawAngle=0,clawSpread=0
function fit(d,R,spread,splay){
 const {joints,centers,start,lateral}=d,n=joints.length-1
 const floor=R+start.y
 for(let i=0;i<n;i++){
  const j=joints[i],dx=j.delta.x*spread
  const side=xtravel[i]=lerp(dx,lateral*Math.sqrt(j.lengthSq-j.delta.y*j.delta.y),splay)
  const l=.25*max(.0000001,j.lengthSq-side*side-j.delta.y*j.delta.y)
  const center=R+.5*(j.root.y+centers[i+1].y)
  swell[i]=l/(sqrt(center*center+l)+center)
 }
 heights[0]=floor+swell[0]
 startAngle=asin(start.z/heights[0])
 let total=abs(startAngle)
 for(let i=0;i<n;i++){
  const j=joints[i],p=heights[i]
  const delta=i+1===n?swell[i]:.5*(swell[i]+swell[i+1])
  const h=heights[i+1]=R+centers[i+1].y+delta
  const sq=max(.00000001,j.lengthSq-xtravel[i]**2-(h-p)**2)
  total+=advance[i]=2*asin(min(.999999,sqrt(sq/(4*h*p))))
 }
 const last=joints[n],p=heights[n],h=p-R
 const sq=max(0,last.lengthSq-last.delta.x*last.delta.x-h*h)
 const sine=min(.701,sqrt(sq/(4*p*R)))
 clawAngle=2*asin(sine)
 clawSpread=lateral*sqrt(max(0,last.lengthSq-h*h-4*sine*sine*p*R))
 return total+clawAngle
}
function solve(d,R,spread,wrap){
 const sweep=fit(d,R,spread,0)
 if(sweep<=d.stop-wrap)return
 // Feed the last part of the closing arc into sideways travel before
 // the nail hits its angular stop. At rest the exact limit is restored.
 const target=sweep<d.stop+wrap?d.stop-(d.stop+wrap-sweep)**2/(4*wrap):d.stop
 let lo=0,hi=.938
 for(let i=0;i<8;i++){
   const k=(lo+hi)*.5
   if(fit(d,R,spread,k)>target)lo=k
   else hi=k
 }
 fit(d,R,spread,(lo+hi)*.5)
}
// A table lip is two planes meeting at an edge. Preserve the component
// along that edge and rotate only the segments which have crossed it.
// The final hook can point back towards the vertical face. A neighbouring
// digit still on top stays straight, with no change in segment length.
function ledgeGrip(d,bones,leg,lip,spread){
 const x=leg.edgeX,z=leg.edgeZ
 const jp=d.joints,n=jp.length-1,tip=d.centers[n+1]
 if(x*tip.x+z*tip.z<lip-.001)return false
 let p=bones[d.base].position.copy(d.start),curve=0
 for(let i=0;i<n;i++){
   const j=jp[i],b=bones[j.id],q=bones[j.id+1].position
   const dx=j.delta.x*spread,dy=j.delta.y
   const dz=d.direction*sqrt(max(.0000001,j.lengthSq-dx*dx-dy*dy))
   const past=x*p.x+z*p.z-lip
   const along=x*dx+z*dz
   if(along>0&&past>-.016){
    const y=max(.001,p.y),r=min(y,j.root.y)
    const normalAngle=Math.atan2(past,y)
    const limit=normalAngle+Math.acos(min(1,r/Math.hypot(past,y)))
    curve=leg.hook*max(0,min(limit,1.581,curve+1.211))
   }
   // The joint just behind a sharp corner lifts to let the next pad
   // bend around the lip without cutting a chord through the table.
   const next=jp[i+1].delta,reach=x*next.x+z*next.z
   if(i+1<n&&along>.004&&past<-.003&&reach>.005){
     const gap=past+along
     const roll=smoothstep(gap,-.014,-.001)*(1-smoothstep(gap,.002,.013))
     const rise=.00492*leg.hook*roll*smoothstep(reach,.005,.021)
     if(rise>.00001){
       const h=Math.hypot(along,dy),deltaY=jp[i+1].root.y+rise-p.y
       curve=Math.atan2(dy,along)-Math.asin(clamp(deltaY/h,-.48,.46))
     }
   }
   if(curve>0&&along>.002&&p.y+dy*cos(curve)-along*sin(curve)<.006){
    // At the transition from the arris to the wall, the last two pads
    // bear on the vertical face. They must not be pulled into the corner
    // simply because the preceding joint was still facing upwards.
    const exterior=.00993
    const limit=Math.acos(clamp((exterior-past)/Math.hypot(along,dy),-1,1))
    curve=min(curve,max(0,limit+Math.atan2(dy,along)))
   }
   const c=cos(curve),s=sin(curve),delta=along*(c-1)+dy*s
   q.set(p.x+dx+x*delta,p.y+dy*c-along*s,p.z+dz+z*delta)
   normal.set(x*s,c,z*s)
   orient(b.quaternion,aim.subVectors(q,p),normal).multiply(j.inverse)
   p=q
 }
 const j=jp[n],claw=bones[j.id],v=j.delta
 const u=x*p.x+z*p.z-lip,projected=x*v.x+z*v.z
 const tangential=z*v.x-x*v.z
 const unbent=Math.hypot(projected,v.y)
 // For an almost side-on hold a small yaw at the nail bed can still
 // bring its point back to the wall without stretching the joint.
 const point=.000149
 const range=Math.hypot(max(0,u-point),max(.002,p.y+.00062))
 const length=lerp(unbent,min(Math.sqrt(j.lengthSq),max(unbent,range)),leg.hook)
 const along=Math.sign(tangential)*sqrt(max(0,j.lengthSq-length*length))
 const original=Math.atan2(-v.y,projected)
 const corner=projected>.002?clamp(-u/projected,0,1):0
 const clearance=.00135*smoothstep(corner,.351,.617)*(1-smoothstep(corner,.751,1))
 const turn=Math.acos(clamp((point+clearance-u)/length,-.979,.9999))
 const furthest=PI-Math.asin(clamp((p.y+.00073)/length,0,.998))
 const arc=leg.hook*max(0,min(furthest,turn,curve+1.514+original)-original)
 const delta=length*cos(arc+original)-projected
 normal.set(x*sin(arc),cos(arc),z*sin(arc))
 aim.set(v.x+x*delta+z*(along-tangential),-length*sin(arc+original),v.z+z*delta-x*(along-tangential))
 orient(claw.quaternion,aim,normal).multiply(j.inverse)
 return true
}

// In flight there is no cylinder in the grip. The four rays close
// along the shank in two staggered pairs. Their nails pass on opposite
// sides of one another. Each bone retains its full phalanx length.
const folded=[
 [1.234,2.397],
 [1.147,1.633,2.325],
 [1.188,1.415,1.79,2.247],
 [1.312,1.406,1.677,1.947,2.371]
]
function clasp(d,bones,q,amount,release){
 const k=d.direction,w=(k>0?.073:.161)+.141*release
 const p=bones[d.base].position
 p.y=lerp(p.y,d.start.y,amount)
 for(let i=0;i<d.joints.length;i++){
   const j=d.joints[i],bone=bones[j.id]
   const f=q[i]*(1-(.412+.833*i/(q.length-1))*release)
   const length=sqrt(j.lengthSq),side=length*w*d.lateral
   const span=sqrt(max(0,j.lengthSq-side*side))
   aim.set(side,-span*sin(f),k*span*cos(f))
   normal.set(0,cos(f),k*sin(f))
   orient(orientation,aim,normal).multiply(j.inverse)
   bone.quaternion.slerp(orientation,amount)
   if(i+1<d.joints.length){
     bones[j.id+1].position.copy(j.delta).applyQuaternion(bone.quaternion).add(bone.position)
   }
 }
}

export function clutch(mesh,leg,radius,unit){
 const {bones}=mesh.skeleton
 const {digits}=clawSurface()
 const carry=max(leg.tuck||0,leg.hold||0,leg.rest||0)
 const local=max(.0021,(leg.barRadius||radius)/max(.0001,unit))
 const hand=leg.loadRadius?leg.loadRadius/max(.0001,unit):.012
 const r=lerp(local,hand,clamp(carry,0,1))
 const peel=leg.peel||0
 const fold=leg.airClasp||0,release=leg.relax||0
 const grip=clamp(leg.curl*(1-release),0,1)
 const wrap=leg.barRadius?2.617*grip*(1-grip):leg.wrapping||0
 const lift=clamp(leg.lift||0,0,1)
 const extend=(leg.point||0)+.34*lift
 const spread=1+.286*extend-.18*carry-.086*grip+.137*peel
 const low=leg.plane&&leg.clearance<.109&&grip>.0003
 const rise=low?max(0,leg.clearance):.19
 const pitch=low?sin(leg.anklePitch||0):0
 const edge=leg.hook>.001&&leg.lip<.1*unit&&carry<.003&&grip<.09
 const gap=edge?leg.lip/unit:.36
 if(abs(mesh.lastWrap-wrap)<.0017&&abs(mesh.lastFold-fold)<.00065&&abs(mesh.lastRelease-release)<.00065&&
    abs(mesh.lastPeel-peel)<.00068&&abs(mesh.lastGrip-grip)<.0008&&abs(mesh.lastSplay-spread)<.0008&&abs(mesh.lastRad-r)<.00012&&
    abs(mesh.lastRise-rise)<.000043&&abs(mesh.lastPitch-pitch)<.00036&&
    abs(mesh.lastEdge-gap)<.000032&&(!edge||abs(mesh.lastHook-leg.hook)<.001&&
    abs(mesh.edgeX-leg.edgeX)+abs(mesh.edgeZ-leg.edgeZ)<.0007))return
 mesh.lastWrap=wrap;mesh.lastFold=fold;mesh.lastRelease=release
 mesh.lastEdge=gap;mesh.lastHook=leg.hook;mesh.edgeX=leg.edgeX;mesh.edgeZ=leg.edgeZ
 mesh.lastRise=rise;mesh.lastPitch=pitch
 mesh.lastGrip=grip;mesh.lastSplay=spread;mesh.lastRad=r;mesh.lastPeel=peel
 for(let nRay=0;nRay<digits.length;nRay++){
  const d=digits[nRay]
  if(fold===1){
    bones[d.base].position.copy(d.start)
    clasp(d,bones,folded[nRay],1,release)
    continue
  }
  if(edge&&ledgeGrip(d,bones,leg,gap,spread))continue
  const k=d.direction
  const curl=(grip*(1-.921*(k>0?peel:peel*peel)))**(k>0?1.18:.927)
  let R=max(r,d.radius)/max(.00002,curl)
  if(low){
   // Through toe-off one digit may already be clear while the opposite
   // hook still points down. Bound the bend by the clearance left below
   // that particular tip, preserving the angle of the tarsus.
   const reach=d.reach*1.014
   const room=max(.00001,rise*.976-k*reach*pitch)
   if(room<reach)R=max(R,(reach*reach+room*room)/(.998*2*room))
  }
  solve(d,R,spread,wrap)
  let theta=startAngle
  let p=bones[d.base].position
  p.set(d.start.x,heights[0]*cos(theta)-R,d.start.z)
  const n=d.joints.length-1
  for(let i=0;i<n;i++){
   const j=d.joints[i],bone=bones[j.id],q=bones[j.id+1].position
   const arc=k*advance[i],mid=theta+.5*arc
   theta+=arc
   const h=heights[i+1]
   q.set(p.x+xtravel[i],h*cos(theta)-R,h*sin(theta))
   normal.set(0,cos(mid),sin(mid))
   orient(bone.quaternion,aim.subVectors(q,p),normal).multiply(j.inverse)
   p=q
  }
  const last=d.joints[n],claw=bones[last.id]
  normal.set(0,cos(theta),sin(theta))
  const tip=theta+k*clawAngle
  aim.set(clawSpread,R*cos(tip)-R-p.y,R*sin(tip)-p.z)
  orient(orientation,aim,normal)
  claw.quaternion.copy(orientation).multiply(last.inverse)
  if(fold>0){
    // The short hallux closes first. The longer outside toes fan out
    // first on the reverse movement, without changing either endpoint.
    const offset=.089*(3.5-d.joints.length)-.1*d.lateral
    clasp(d,bones,folded[nRay],fold+fold*(1-fold)*offset,release)
  }
 }
}
