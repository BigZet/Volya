import {tiered} from './birdLod'
import * as T from 'three'
import {chestPose} from './breast'
import {V,rng} from './geo'
const {abs,sin,max,min}=Math
const {damp,clamp,smoothstep}=T.MathUtils

// Each feather carries one pivot and one unit hinge. All points belonging
// to one vane receive the same rotation, even when its neighbours lift at
// different rates. Values are baked once and shared between individuals.
export function follicles(geometry,foot,layout){
 const pos=geometry.attributes.position,ns=geometry.attributes.normal
 const roots=new Float32Array(pos.count*4)
 const axis=new Int16Array(pos.count*4),uv=new Int16Array(pos.count*2)
 const root=V(),tip=V(),normal=V(),cross=V(),p=V()
 const rnd=rng(8814)
 let first=0,blade=0
 while(first<pos.count){
  const count=typeof layout==='number'?layout:layout[blade++]
  const cols=count===6?2:3,rows=count/cols
  root.fromBufferAttribute(pos,first).add(p.fromBufferAttribute(pos,first+cols-1)).multiplyScalar(.5)
  tip.fromBufferAttribute(pos,first+count-1).add(p.fromBufferAttribute(pos,first+count-cols)).multiplyScalar(.5).sub(root)
  normal.fromBufferAttribute(ns,first).add(p.fromBufferAttribute(ns,first+cols-1)).normalize()
  const length=tip.length()/foot
  cross.crossVectors(tip,normal).normalize()
  const response=cross.lengthSq()>.8?
    (.46+.516*smoothstep(length,.003,.026))*(.691+rnd()*.309):0
  if(!response)cross.set(1,0,0)
  const jitter=2*rnd()-1
  for(let n=0;n<count;n++){
   const ix=first+n
   roots[4*ix]=root.x;roots[4*ix+1]=root.y;roots[4*ix+2]=root.z
   roots[4*ix+3]=response
   axis[4*ix]=Math.round(32767*cross.x)
   axis[4*ix+1]=Math.round(32767*cross.y)
   axis[4*ix+2]=Math.round(32767*cross.z)
   axis[4*ix+3]=Math.round(32767*jitter)
   uv[2*ix]=Math.round(32767*(2*(n%cols)/(cols-1)-1))
   uv[2*ix+1]=Math.round(32767*Math.floor(n/cols)/(rows-1))
  }
  first+=count
 }
 tiered(geometry,'vanes')
 geometry.setAttribute('shaftBase',new T.BufferAttribute(roots,4))
 geometry.setAttribute('shaftAxis',new T.BufferAttribute(axis,4,true))
 geometry.setAttribute('barbST',new T.BufferAttribute(uv,2,true))
}

const motion=`
  vec3 fixedPivot=shaftBase.xyz;
  vec3 fp=fixedPivot*featherUnit;
  float rootPhase=fp.y*14.907-fp.z*7.29+abs(fp.x)*7.94;
  float variation=shaftAxis.w;
  float sideOfBird=clamp(fp.x*11.,-1.,1.);
  float load=plumeWind.z;
  float flutter=sin(plumeWind.x*26.71+rootPhase*1.536+variation*1.114);
  float veil=sin(plumeWind.x*5.4-rootPhase+variation*.414);
  float rise=plumeWind.y*(.74+.23*veil);
  float torsion=shedding.z*sideOfBird;
  float wake=load*(.028*flutter-.062+.021*sin(shedding.x-rootPhase*.426));
  float crossAir=eddy.x*sideOfBird;
  float stream=.53+.47*sin(eddy.w-rootPhase*1.889+variation);
  wake+=crossAir*(.063+.112*stream)-eddy.y*(.045+.047*stream);
  wake+=eddy.z*(.027+.112*stream)+abs(crossAir)*.025*flutter;
  float bend=(rise+wake+.044*torsion+.084*shedding.y*sin(rootPhase*1.061+variation)+shedding.w);
  bend*=shaftBase.w*(1.-plumeWind.w*.66);
  bend-=plumeWind.w*(.059+.024*variation);
  vec2 trig=vec2(sin(bend),cos(bend));
  vec3 pivotAxis=shaftAxis.xyz;
  objectNormal=turnVane(objectNormal,pivotAxis,trig);
  bladeUV=vec3(barbST,variation);
`
const growth=`
  attribute vec4 shaftBase;
  attribute vec4 shaftAxis;
  attribute vec2 barbST;
  uniform vec4 plumeWind;
  uniform vec4 eddy;
  uniform vec4 shedding;
  uniform float featherUnit;
  varying vec3 bladeUV;
  vec3 turnVane(vec3 arm, vec3 axis, vec2 sc) {
    return arm*sc.y+cross(axis,arm)*sc.x+axis*dot(axis,arm)*(1.-sc.y);
  }
`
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
function bind(m,state,flex){
 if(!m||m.userData.shared||state.seen.has(m))return
 state.seen.add(m)
 const before=m.onBeforeCompile,key=m.customProgramCacheKey()
 m.onBeforeCompile=function(s){
   before.call(this,s)
   s.uniforms.plumeWind=state.wind
   if(flex){
    s.uniforms.shedding=state.movement;s.uniforms.featherUnit=state.unit;s.uniforms.eddy=state.eddy
    s.vertexShader=growth+s.vertexShader
      .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n'+motion)
      .replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed=fixedPivot+turnVane(position-fixedPivot,pivotAxis,trig);')
    s.fragmentShader='varying vec3 bladeUV;\n'+s.fragmentShader
      .replace('#include <color_fragment>','#include <color_fragment>\n'+blade)
   }
   s.fragmentShader='uniform vec4 plumeWind;\n'+s.fragmentShader
     .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
       float soaked=plumeWind.w;
       diffuseColor.rgb*=1.-soaked*vec3(.243,.224,.182);
       roughnessFactor=mix(roughnessFactor,.452,.73*soaked);
     `)
 }
 m.customProgramCacheKey=()=>key+(flex?'-contour2': '-rain')
}

export function furrow(b){
 const state=b.windFeathers={wind:{value:new T.Vector4()},movement:{value:new T.Vector4()},
  eddy:{value:new T.Vector4()},unit:{value:1/(b.profile?.foot||.614)},seen:new Set()}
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
 const state=b.windFeathers
 const {m,r,call,love,preen,squash,air,spread,weather}=b.pose
 const twist=b.head.quaternion
 const q=state.prev??(state.prev=twist.clone())
 const shear=state.shear=damp(state.shear||0,clamp(q.angleTo(twist)/max(.001,dt)*.231,0,1),16,dt)
 q.copy(twist)
 const time=t+b.phase
 const pulse=sin(time*2.176)+.34*sin(time*4.363)
 const breeze=clamp(air*.712+spread*.295+max(r.push,r.braking)*.218,0,1.3)
 const lift=clamp(.411*weather.ruffle+.24*m.puff+.112*m.nap+.082*m.helloWing+.084*love+.073*call+.087*preen+
  .109*shear+.08*(r.pressure||0),0,.365)
 const relax=state.loft=damp(state.loft||0,lift,lift>state.loft?18:11,dt)
 state.wind.value.set(time,relax,breeze,max(care?.wet||0,weather.wet))
 state.eddy.value.set(weather.across,weather.back,weather.rise,time*11.732)
 state.movement.value.set(b.clock,m.shiver+.52*(care?.shake||0),r.turn||0,
   pulse*.0124+.036*min(1,abs(squash||0)))
}
