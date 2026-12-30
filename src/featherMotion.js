import {tiered} from './birdLod'
import * as T from 'three'
import {chestPose} from './breast'
import {V,rng} from './geo'
import {plumeState,plumeStep} from './quillFlow'
import {growth,motion,flexion} from './quillBend'
const {abs}=Math
const {clamp,smoothstep}=T.MathUtils

// Each feather carries one pivot, hinge and outward normal. The two
// packed byte attributes store its fixed frame, flex and skin region.
// All instances of a species share the same immutable buffers.
export function follicles(geometry,foot,layout){
 const pos=geometry.attributes.position,ns=geometry.attributes.normal
 const roots=new Float32Array(pos.count*4)
 const axis=new Int16Array(pos.count*4),uv=new Int16Array(pos.count*4)
 const joint=new Int16Array(pos.count*4),range=8/foot
 const pack=v=>Math.round(clamp(v*range,-1,1)*32767)
 const fore=V(),middle=V(),width=V(),front=V(),aft=V()
 const scan=foot===.614&&!!geometry.attributes.uv
 const facing=new Int8Array(pos.count*4),bed=new Uint8Array(pos.count*4)
 const root=V(),tip=V(),normal=V(),cross=V(),p=V()
 const rnd=rng(8814)
 let first=0,blade=0
 while(first<pos.count){
  const count=typeof layout==='number'?layout:layout[blade++]
  const cols=count===6?2:3,rows=count/cols
  root.fromBufferAttribute(pos,first).add(p.fromBufferAttribute(pos,first+cols-1)).multiplyScalar(.5)
  tip.fromBufferAttribute(pos,first+count-1).add(p.fromBufferAttribute(pos,first+count-cols)).multiplyScalar(.5).sub(root)
  normal.fromBufferAttribute(ns,first).add(p.fromBufferAttribute(ns,first+cols-1)).normalize()
  // A few patches at the top of the scan are modelled on the undersides
  // of overlapping vanes. Their normals point into the cranium. Keep the
  // original shaft profile but transport that profile onto the poll.
  if(scan&&root.y>.553&&root.z<-.048){
   const out=front.set(root.x*1.14,root.y-.53,.85*(root.z+.142)).normalize()
   const gain=(1-smoothstep(normal.dot(out),.18,.733))*smoothstep(root.y,.553,.569)
   if(gain>0){
    const shift=aft.copy(normal).lerp(out,gain).normalize().sub(normal)
    normalizeScan(ns,first,count,shift,p)
    normal.add(shift).normalize()
   }
  }
  // The first two segments are enough to integrate the final one.
  // Store offsets from the preceding row, never absolute coordinates.
  fore.fromBufferAttribute(pos,first+cols).add(p.fromBufferAttribute(pos,first+2*cols-1)).multiplyScalar(.5).sub(root)
  if(rows===4)middle.fromBufferAttribute(pos,first+2*cols).add(p.fromBufferAttribute(pos,first+3*cols-1)).multiplyScalar(.5).sub(root).sub(fore)
  else middle.set(0,0,0)
  const span=tip.length(),length=span/foot
  cross.crossVectors(tip,normal).normalize()
  const response=cross.lengthSq()>.8?
    (.46+.516*smoothstep(length,.003,.026))*(.691+rnd()*.309):0
  if(!response)cross.set(1,0,0)
  const jitter=2*rnd()-1
  const room=clamp(tip.dot(normal)*5.18/(span||1),0,1)
  const soft=1-smoothstep(length,.009,.063)
  // Some atlas filaments follow the same direction as their basal edge.
  // Leave very oblique and needle-thin roots flatter to prevent inversion.
  width.fromBufferAttribute(pos,first+cols-1).sub(p.fromBufferAttribute(pos,first))
  const slender=width.length()/(span||1)
  let stable=smoothstep(abs(width.normalize().dot(cross)),.021,.34)*(.235+.765*smoothstep(slender,.016,.049))
  // Very oblique final triangles occur in the broadest breast vanes.
  // Limit their lateral twist where neighbouring rows almost overlap.
  if(scan&&cols===3&&length>.048&&root.y<.402){
   const at=first+8
   p.fromBufferAttribute(pos,at)
   front.fromBufferAttribute(pos,at+2).sub(p)
   aft.fromBufferAttribute(pos,at+3).sub(p)
   const area=width.crossVectors(front,aft).lengthSq()
   stable*=.19+.81*smoothstep(area/(front.lengthSq()*aft.lengthSq()||1),.0022,.0108)
  }
  // barbST.zw + shaftJoint.w hold the second offset, saving a vertex
  // slot for the full atlas material. A negative clearance marks a two-column filament.
  const ux=pack(fore.x),uy=pack(fore.y),uz=pack(fore.z),vx=pack(middle.x),vy=pack(middle.y),vz=pack(middle.z)
  for(let n=0;n<count;n++){
   const ix=first+n
   roots[4*ix]=root.x;roots[4*ix+1]=root.y;roots[4*ix+2]=root.z
   roots[4*ix+3]=response
   axis[4*ix]=Math.round(32767*cross.x)
   axis[4*ix+1]=Math.round(32767*cross.y)
   axis[4*ix+2]=Math.round(32767*cross.z)
   axis[4*ix+3]=Math.round(32767*jitter)
   facing[4*ix]=Math.round(127*normal.x)
   facing[4*ix+1]=Math.round(127*normal.y)
   facing[4*ix+2]=Math.round(127*normal.z)
   facing[4*ix+3]=(cols===2?-1:1)*(1+Math.round(126*room))
   bed[4*ix+2]=Math.round(255*soft)
   bed[4*ix+3]=Math.round(255*stable)
   const row=Math.floor(n/cols)
   if(row>1){joint[4*ix]=ux;joint[4*ix+1]=uy;joint[4*ix+2]=uz}
   if(row>2){uv[4*ix+2]=vx;uv[4*ix+3]=vy;joint[4*ix+3]=vz}
   uv[4*ix]=Math.round(32767*(2*(n%cols)/(cols-1)-1))
   uv[4*ix+1]=Math.round(32767*row/(rows-1))
  }
  first+=count
 }
 tiered(geometry,'vanes')
 geometry.setAttribute('shaftAir',new T.BufferAttribute(facing,4,true))
 geometry.setAttribute('shaftBed',new T.BufferAttribute(bed,4,true))
 geometry.setAttribute('shaftBase',new T.BufferAttribute(roots,4))
 geometry.setAttribute('shaftAxis',new T.BufferAttribute(axis,4,true))
 geometry.setAttribute('shaftJoint',new T.BufferAttribute(joint,4,true))
 geometry.setAttribute('barbST',new T.BufferAttribute(uv,4,true))
}

function normalizeScan(ns,first,count,shift,v){
 for(let i=first;i<first+count;i++){
   v.fromBufferAttribute(ns,i).add(shift).normalize()
   ns.setXYZ(i,v.x,v.y,v.z)
 }
}

// Attachment in a common bird-local frame. A feather under the eye, in
// the naked macaw cheek, at a joint or tucked into a cuff catches much
// less of the airstream. Keep all four weights fixed for the entire shaft.
const prepared=new WeakSet()
function tracts(b,frame){
 const geo=b.fringe.geometry
 if(prepared.has(geo))return
 const {shaftBase,shaftBed,barbST,skinWeight,skinIndex}=geo.attributes
 const p=b.profile
 const neck=p?1-p.neckY/p.foot:.691,chin=p?1-p.chin/p.foot:.729
 const eyeY=p?1-p.eye[1]/p.foot:.876,eyeZ=p?(p.eye[0]-p.center)/p.foot:-.262
 const eyeR=p?p.eye[2]/p.foot:.0149
 const data=shaftBed.array
 for(let first=0;first<shaftBase.count;){
  const count=barbST.getX(first+1)===0?12:6
  const side=abs(shaftBase.getX(first)*frame.x)
  const y=shaftBase.getY(first)*frame.x+frame.y,z=shaftBase.getZ(first)*frame.x+frame.z
  const collar=chin+(neck-chin)*smoothstep(z,-.167,.057)
  const crown=smoothstep(y,collar-.132,collar+.083)
  const breast=(1-crown)*(1-smoothstep(z+.154*side,-.151,.063))
  const eye=Math.hypot(y-eyeY,z-eyeZ)
  let guard=.069+.931*smoothstep(eye/eyeR,1.44,3.54)
  if(!p){
   const cheek=(1-smoothstep(eye,.048,.095))*smoothstep(side,.038,.071)*(1-smoothstep(z,-.213,-.172))
   guard*=1-.841*cheek
   if(skinWeight&&skinIndex){
    let joint=0
    for(let i=0;i<4;i++){
     const n=skinIndex.getComponent(first,i)
     if((n>=3&&n<=7)||(n>=13&&n<=16))joint+=skinWeight.getComponent(first,i)
    }
    guard*=1-clamp(joint,0,1)
   }
  }else{
   // The jaw and cere shade the adjacent throat from direct wind. Leave
   // the short border in place while the cheek feathers move around it.
   const by=1-y,bill=p.beakPivot[0]/p.foot,bridge=p.upper[3][3]/p.foot
   const nearBill=1-smoothstep(z-frame.z,bill+.004,bill+.039)
   const under=smoothstep(by,p.upper[0][0]/p.foot-.026,p.upper[0][0]/p.foot+.022)*
     (1-smoothstep(by,p.chin/p.foot-.029,p.chin/p.foot+.019))
   guard*=1-.97*under*nearBill*(1-smoothstep(side,.84*bridge,1.48*bridge))
  }
  guard*=1-.697*smoothstep(z,.169,.252)*(1-smoothstep(y,.16,.29))
  for(let i=4*first;i<4*(first+count);i+=4){
   data[i]=Math.round(255*crown)
   data[i+1]=Math.round(255*breast)
   data[i+3]=Math.round(data[i+3]*guard)
  }
  first+=count
 }
 prepared.add(geo)
}

const blade=`
  // The supple barbs lie at an angle to the rachis. Lose this detail
  // smoothly when the vane becomes smaller than a couple of pixels.
  float across=abs(bladeUV.x);
  float detail=1.-smoothstep(.085,.67,fwidth(bladeUV.x));
  float groove=31.41*bladeUV.y-5.623*across+2.7*bladeUV.z;
  float shaft=1.-smoothstep(.034,.12+fwidth(across)*.4,across);
  float fringeShade=.952+.072*bladeUV.y+.046*bladeUV.z;
  fringeShade+=detail*(.052*shaft-.073*smoothstep(.72,1.,across));
  fringeShade+=.059*(1.-smoothstep(.61,2.489,fwidth(groove)))*sin(groove);
  diffuseColor.rgb*=fringeShade;
`
const underSide=`#include <normal_fragment_begin>
      // A filament is two-sided, but its normals come from the parent
      // skin. A change of triangle winding must never flip that normal.
      #ifdef DOUBLE_SIDED
       normal*=faceDirection;
      #endif
      vec3 overcoatView=normalize(vViewPosition);
      vec3 overcoatN=normalize(normal-1.42*min(0.,dot(normal,overcoatView))*overcoatView);
      normal=overcoatN;`
const filterDetail=`normal=normalize(mix(overcoatN,normal,.27+.73*detail));
      #include <lights_physical_fragment>`
function bind(m,state,flex){
 if(!m||m.userData.shared||state.seen.has(m))return
 state.seen.add(m)
 const before=m.onBeforeCompile,key=m.customProgramCacheKey()
 m.onBeforeCompile=function(s){
   before.call(this,s)
   s.uniforms.plumeWind=state.wind
   if(flex){
    s.uniforms.shedding=state.movement;s.uniforms.featherFrame=state.frame;s.uniforms.eddy=state.eddy
    s.uniforms.plumeCrest=state.crest;s.uniforms.plumeBreast=state.breast;s.uniforms.plumeMantle=state.mantle
    s.vertexShader=growth+s.vertexShader
      .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n'+motion)
      .replace('#include <begin_vertex>','#include <begin_vertex>\n'+flexion)
    s.fragmentShader='varying vec3 bladeUV;\n'+s.fragmentShader
      .replace('#include <color_fragment>','#include <color_fragment>\n'+blade)
      .replace('#include <normal_fragment_begin>',underSide)
      .replace('#include <lights_physical_fragment>',filterDetail)
   }
   s.fragmentShader='uniform vec4 plumeWind;\n'+s.fragmentShader
     .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
       float soaked=plumeWind.w;
       diffuseColor.rgb*=1.-soaked*vec3(.243,.224,.182);
       roughnessFactor=mix(roughnessFactor,.452,.73*soaked);
     `)
 }
 m.customProgramCacheKey=()=>key+(flex?'-contour6': '-rain')
}

export function furrow(b){
 const state=b.windFeathers=plumeState(b)
 tracts(b,state.frame.value)
 state.seen=new Set()
 bind(b.fringe.material,state,true)
 bind((b.model||b.core)?.material,state)
 bind(b.steer?.material,state)
 if(b.profile)bind(b.skin,state)
 for(const w of b.wings)bind(w.surface?.material,state)
 // The dense but extremely small tips should not cast a noisy second
 // shadow. The underlying body still casts the full occluding silhouette.
 b.fringe.castShadow=false
 state.seen=null
}

export function flutter(b,t,dt,care){
 chestPose(b,t,dt)
 plumeStep(b,t,dt,care)
}
