import {Vector3,Quaternion,Matrix4,MathUtils} from 'three'
const {cos,sin,abs,sqrt,floor,min,max}=Math
const {lerp:mix,clamp,smoothstep:ease}=MathUtils
const v=()=>new Vector3(),quat=()=>new Quaternion()
const x=v(),y=v(),z=v(),tmp=v(),q=quat(),m=new Matrix4()

// Shoulder coordinates, in the same 0.614-high space as the other
// joints. Along the back is +s, around the flank towards the keel is +d.
//                 axis girth     d0    arc   first  tuck   fan
// Compact the arm at the carpus. Remiges originate further back on
// the ribs and the outermost vane points down the side of the tail.
const sides=[
                 [.633,.129,.037,.106,.024,.002,-.009],
                 [.840,.151,.034,.113,.055,.044, .059],
                 [.930,.160,.039,.106,.047,.061, .041],
                 [.854,.148,.068,.096,.014,.006, .064],
                 [.801,.127,.097,.083,.045,.011, .094]
]
// Depth of the upper tail at 24, 32, 40 and 48 cm along this local
// frame (not world metres). The last few primaries overlap the tail,
// while the innermost secondary is gathered above the rump.
const tailBed=[
 [-.018,-.003,.005,.011],[-.016,.016,.051,.081],
 [-.029,.008,.047,.061],[.019,.063,.078,.091],[.048,.078,.098,.124]
]
function mantleDepth(b,s){
 const row=tailBed[b],u=clamp((s-.24)/.08,0,3),i=min(2,floor(u))
 return mix(row[i],row[i+1],u-i)
}
function flank(b,k,scale){
 const [angle,radius,mid,width,offset,tuck,end]=sides[b]
 const sa=sin(angle),ca=cos(angle)
 const point=(r,s,d)=>new Vector3(k*r,-s*sa-d*ca,s*ca-d*sa).divideScalar(scale)
 function contour(s){
   const f=clamp((.078-s)/.182,0,1.1),tail=ease(s,.123,.527*scale+tuck)
   return radius-.065*f*f-(radius-.022)*tail
 }
 function bed(p){
   // The leading seam rolls around the side, and the back of the
   // forearm narrows towards the secondaries. There is no second
   // resting wing. These are targets of the live patagium's joints.
   const u=abs(p.x)/.646
   const phi=(u-.443)*2.638
   const upper=1-ease(u,0,.261)
   const wrist=ease(u,.49,.92)
   // Roll the long macaw hand behind the shoulder before bringing it
   // against the ribs. It must not pass between the keel and thighs.
   const carpus=b===0?ease(u,.47,.86):0
   const S=(p.z-.066*u*u)*scale+offset+.093*(u-.516)**2+.049*wrist+.014*carpus
   const taper=1-.23*ease(S,.098,.289)
   // Bend the inboard seam into the mantle. A small roll of the
   // leading edge nests the thumb and the patagium under the collar.
   const lip=1-ease(S,offset-.053,offset+.048)
   const d=mid+width*sin(phi)*taper+.037*upper-.021*wrist-.017*(b===0?ease(u,.45,.94):0)
   // Fold the patagium in under the three raised rows of coverts.
   // Their actual shaft camber supplies the outside contour at rest.
   const pad=.0089*(1-ease(abs(phi),.256,.981))*(1-ease(S,.119,.23))
   const r=contour(S)-.116*(1-cos(phi))*taper-.044*upper-(.014+.014*wrist)*lip-pad
   const outer=point(r,S,d)
   const n=point(cos(phi),1.41*(S-.084),sin(phi)).normalize()
   const s=point(0,1,0).normalize()
   x.crossVectors(n,s).normalize()
   z.crossVectors(x,n).normalize()
   const orientation=quat().setFromRotationMatrix(m.makeBasis(x,n,z))
   return {position:outer,quaternion:orientation}
 }
 function lane(item,i,effective){
   // A closed remex still has the same three lengths. Fit the proximal
   // section against the ribs, curve around the abdomen at the hinge,
   // then aim its free third down the flank, above the tail.
   const a=1-i/10.5
   const broad=1-ease(i,3,13)
   const primary=1-ease(i,1,9)
   const rootS=tuck+scale*(.052-.041*broad+.012*a*a)
   const inner=ease(i,8,19)
   const palm=mid-(b===0?.024*primary:0)
   const rootD=palm+width*a*.694+.018*inner
   const rootX=contour(rootS)-.031-.039*a*a
   const p=point(rootX,rootS,rootD)
   let pos=p,last=item.root
   const rotations=[]
   const guide=(joint,t)=>{
     const length=joint.distanceTo(last)
     // The longest primaries on a short hand rest on a common
     // surface. Carry their pitch around the same turn as the first,
     // retaining each shaft's full length below.
     const support=(1-ease(i,1,6))*(1-ease(scale,.646,.876))
     const F=rootS+scale*mix(len,effective??len,support)*t
     const terminal=ease(F,.131,.34+.012*primary)
     const depth=1-.29*t
     // The vanes roll into an ordered pile. Short secondaries finish
     // close to the midline, the longest primary reaches well past it
     // along the side of the tail. A misplaced middle shaft here used
     // to push a bulge out of the side of the folded wing.
     const ruffle=.021+.057*ease(a,-.943,.266)+.005*(b===1||b===2)
     const roll=ease(F,.305,.525*scale+tuck)
     const depthAtTip=mantleDepth(b,F)+mix(.037*a-.001,.023*a-.036,roll)
     const D=mix(palm+a*depth*width*.812,depthAtTip,terminal)+inner*(.017+.017*t)
     const maxR=contour(F)-(b===0?.007:0)-.034*(a*depth)**2+.007*t-.016*(1-ease(F,.078,.273))
     const R=mix(maxR,mix(ruffle,.019+.009*primary,roll),terminal)
     const toD=D-(-pos.y*ca-pos.z*sa)*scale
     const toX=R-abs(pos.x)*scale
     const L=length*scale
     const s=sqrt(max(.12*L*L,L*L-toD*toD-toX*toX))
     const target=point(toX,s,toD).normalize()
     const bank=terminal*(.695+.286*roll-.346*a)
     const n=point(1-.48*bank,(F-.097)*.52,mix(a*.722,-bank,terminal)).normalize()
     const source=orient(tmp.subVectors(joint,last),y.set(0,1,0),quat()).invert()
     const dest=orient(target,n,quat()).multiply(source).normalize()
     pos=target.multiplyScalar(length).add(pos)
     rotations.push(dest)
     last=joint
   }
   const len=item.end.distanceTo(item.root)
   guide(item.hinge,item.hinge.distanceTo(item.root)/len)
   if(item.pin)guide(item.pin,item.pin.distanceTo(item.root)/len)
   guide(item.end,1)
   const R=rotations
   if(R[2])R[2].premultiply(q.copy(R[1]).invert())
   R[1].premultiply(q.copy(R[0]).invert())
   return {p,base:R[0],hinge:R[1],finger:R[2]}
 }
 // On a tucked hand, the thumb runs along the folded primaries,
 // behind the crop. Carrying its extended span orientation across the
 // fold would leave three little fingers hanging under the sternum.
 const source=orient(tmp.set(k,-.153,.344),y.set(0,1,0),quat()).invert()
 const thumb={
  position:point(radius-.047,offset+.001,mid+.462*width-.014),
  quaternion:orient(point(-.052,1,-.055),point(1,0,.574),quat()).multiply(source)
 }
 return {bed,lane,thumb}
}
function orient(d,n,target){
 x.copy(d).normalize()
 z.crossVectors(x,n).normalize()
 y.crossVectors(z,x)
 return target.setFromRotationMatrix(m.makeBasis(x,y,z))
}

// A lattice across and along the arm. It carries the same skin, alula
// and feather roots through the opposing rotations of ulna and hand.
// Each vertex only interpolates its four immediate neighbours.
const nx=7,nz=5,dx=.112,dz=.091,z0=-.115
function cell(p){
 const u=clamp(abs(p.x)/dx,0,nx-1),t=clamp((p.z-z0)/dz,0,nz-1)
 const i=min(nx-2,floor(u)),j=min(nz-2,floor(t))
 const a=u-i,b=t-j,o=i+nx*j
 return {index:[o,o+1,o+nx,o+nx+1],weight:[(1-a)*(1-b),a*(1-b),(1-a)*b,a*b]}
}
export function attachSheet(indices,weights,pos,first){
 const hit=cell(pos)
 for(let j=0;j<4;j++){
   indices.push(first+hit.index[j])
   weights.push(hit.weight[j])
 }
}

export function sheetJoints(k,b,span,joint,weights,height){
 const surface=flank(b,k,span)
 const bed=[]
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
   const x=i*dx,z=z0+dz*j
   const at=new Vector3(k*x,height(x,z),z)
   const goal=surface.bed(at)
   bed.push({at,mass:weights(at),bone:joint(at),goal})
 }
 return {bed,lane:surface.lane,thumb:surface.thumb}
}
export function marker(p){return {point:p,...cell(p)}}
export function follow(bone,sensor,bed){
 let total=0
 bone.position.setScalar(0)
 for(let i=0;i<4;i++){
   const f=sensor.weight[i]
   if(!f)continue
   const j=bed[sensor.index[i]],frame=j.bone
   tmp.subVectors(sensor.point,j.at).multiply(frame.scale).applyQuaternion(frame.quaternion)
   bone.position.addScaledVector(tmp.add(frame.position),f)
   if(!total)bone.quaternion.copy(frame.quaternion)
   else bone.quaternion.slerp(frame.quaternion,f/(total+f))
   total+=f
 }
}
export function drape(bed,guides,k,amount,attached){
 for(const {at,mass,bone,goal} of bed){
   attached(bone,at,mass,guides,k)
   bone.position.lerp(goal.position,amount)
   bone.quaternion.slerp(goal.quaternion,amount)
   bone.scale.x=1-.497*amount
 }
}
