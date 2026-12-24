import * as T from 'three'
import {C,glow,group,mat,mesh,mix,PI,rng,TAU,V} from './geo'
import {particles,tile} from './details'
import {turbulence} from './cascade'

// Each shaft is specified by a point on its axis, its projected radius,
// and how much direct light reaches the understory through the opening.
const openings=[
 [-.097,6.342,-9.524,2.818,1.36],
 [-2.337,3.316,-3.974,2.291,.713],
 [-7.71,3.421,-18.136,3.173,.937],
 [4.627,2.942,4.317,2.734,1.011],
 [-5.091,1.12,6.117,2.18,.794],
 [-7.17,3.861,-23.21,2.118,.793]
]
const columns=`
 uniform sampler2D woodLight;
 uniform vec3 sunFrom;
 uniform vec4 windowT[6];
 uniform int canopyCount;
 uniform float canopyTime;
 varying vec3 pGrove;
 vec2 projection(vec3 p){
  return p.xz-p.y*sunFrom.xz/sunFrom.y;
 }
 // The light passing through a circular opening projects to a straight band
 // in the plane of the sun. Intersect it with the camera-to-surface segment.
 vec2 shaft(vec3 col,vec2 origin,vec2 delta,float len,float d2,float offset){
  float radius=col.z;
  vec2 hit=col.xy-origin;
  float t=clamp(dot(hit,delta)/d2,0.,1.);
  vec2 nearPoint=origin+t*delta;
  vec2 dp=nearPoint-col.xy;
  float dist2=dot(dp,dp)/(radius*radius);
  if(dist2>=1.)return vec2(0.);
  float y=mix(cameraPosition.y,pGrove.y,t);
  float cutoff=smoothstep(-.2,1.2,y)*(1.-smoothstep(9.,21.,y));
  vec2 wander=vec2(.0035*sin(canopyTime*.7+offset),.0018*cos(canopyTime*.6+offset));
  vec3 pattern=textureLod(woodLight,(nearPoint+offset)*.127+wander,.5).rgb;
  float high=smoothstep(.315,.64,pattern.g*.61+pattern.r*.39);
  float veil=pow(1.-dist2,2.)*mix(.27,1.34,high);
  float thickness=radius*inversesqrt(d2);
  float a=clamp(t/thickness,0.,1.),b=clamp((1.-t)/thickness,0.,1.);
  float contribution=min(1.76,(a+b)*len*thickness*.174);
  float distanceFade=smoothstep(.15,3.4,t*len+len*.04);
  float volume=contribution*veil*cutoff*distanceFade;
  vec2 ground=origin+delta-col.xy;
  float mask=1.-smoothstep(.016,1.042,dot(ground,ground)/(radius*radius));
  float surface=mask*mask*(1.-smoothstep(10.,20.,pGrove.y));
  return vec2(volume,surface);
 }
`
const scattering=`
 vec3 rayToGrove=pGrove-cameraPosition;
 float depthGrove=length(rayToGrove);
 vec3 viewGrove=rayToGrove/max(.003,depthGrove);
 vec3 nGrove=normalize(inverseTransformDirection(normal,viewMatrix));
 vec2 entrance=projection(cameraPosition);
 vec2 segment=projection(pGrove)-entrance;
 float d2=max(dot(segment,segment),.00001);
 vec2 beam=vec2(0.);
 if(cameraPosition.y<27.||pGrove.y<19.){
  for(int i=0;i<canopyCount;i++){
   vec4 col=windowT[i];
   beam+=col.w*shaft(col.xyz,entrance,segment,depthGrove,d2,float(i)*1.829);
  }
 }
 vec2 leafPlane=entrance+segment;
 vec2 offset=vec2(.004*sin(canopyTime*.814),.007*cos(canopyTime*.424));
 vec3 sunPatch=textureLod(woodLight,leafPlane*.104+offset,1.).rgb;
 float leafCut=smoothstep(.437,.599,sunPatch.r*.519+sunPatch.g*.481);
 float dapple=beam.y*(.39+leafCut*.749);
 float angular=clamp(dot(viewGrove,sunFrom),0.,1.);
 float upward=max(dot(nGrove,sunFrom),0.);
 vec3 sunColor=vec3(1.,.736,.418);
 vec3 bounce=vec3(.903,.974,1.073)+vec3(.053,.08,.124)*(1.-smoothstep(.2,6.,pGrove.y));
 outgoingLight*=bounce;
 outgoingLight+=diffuseColor.rgb*sunColor*dapple*(.613+1.109*upward);
 float sparkle=.377+.921*angular*angular;
 vec3 volume=sunColor*beam.x*(.141+.143*sparkle);
 outgoingLight+=volume;
`
const transmittance=`
 // Throughlit foliage and rim sheen, distinct from the opaque bark.
 float against=pow(max(0.,dot(viewGrove,sunFrom)),3.);
 float reverse=1.-max(dot(sunFrom,nGrove),0.);
 float gloss=pow(clamp(1.-dot(-viewGrove,nGrove),0.,1.),3.);
 outgoingLight+=diffuseColor.rgb*(.101+reverse*against*.416)*vec3(.999,1.19,.717);
 outgoingLight+=vec3(.027,.039,.017)*gloss*(.32+dapple*.413+leafCut*.27);
`
function clip(minimum,maximum){
 return `
  float leafDistance=length(vViewPosition);
  if(leafDistance<${maximum}){
   float coverage=smoothstep(${minimum},${maximum},leafDistance);
   float hash=fract(52.982687*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
   if(coverage<hash)discard;
  }
 `
}
export function forestLight(w,b,f){
 const forward=w.sun.position.clone().sub(w.sun.target.position).normalize()
 const targets=openings.map(([x,y,z,r,power])=>new T.Vector4(x-y*forward.x/forward.y,z-y*forward.z/forward.y,r,power))
 const clock={value:0}
 const params={woodLight:{value:turbulence()},sunFrom:{value:forward},windowT:{value:targets},canopyCount:{value:targets.length},canopyTime:clock}
 const leaves=[f.leaf,f.frond,f.fern,f.crown,...[0,1,2,3,4].map(k=>b.leaf(k))]
 const pieces=new Map()
 w.scene.traverse(o=>{
  if(!o.isMesh||!o.material?.isMeshStandardMaterial||o.material.transparent||o.material.userData.skipCanopy||o.userData.noCanopy||o.isSkinnedMesh)return
  let orig=o.material
  if(!pieces.has(orig)){
   const p=orig.userData.shared?orig.clone():orig
   const old=orig.onBeforeCompile,source=orig.customProgramCacheKey()
   const index=leaves.indexOf(orig)
   if(index>=0)p.alphaToCoverage=false
   let cutoff=''
   if(orig===f.bark||orig===f.bark2)cutoff=clip('.073','.196')
   p.userData.shared=false
   p.onBeforeCompile=(shader,renderer)=>{
    old.call(p,shader,renderer)
    Object.assign(shader.uniforms,params)
    shader.vertexShader='varying vec3 pGrove;\n'+shader.vertexShader.replace('#include <project_vertex>',`
     #include <project_vertex>
     vec4 pTreeWorld=vec4(transformed,1.);
     #ifdef USE_INSTANCING
       pTreeWorld=instanceMatrix*pTreeWorld;
     #endif
     pGrove=(modelMatrix*pTreeWorld).xyz;
    `)
    shader.fragmentShader=columns+'\n'+shader.fragmentShader
       .replace('#include <alphatest_fragment>','#include <alphatest_fragment>\n'+cutoff)
       .replace('#include <opaque_fragment>',scattering+(index>=0?transmittance:'')+'\n#include <opaque_fragment>')
    if(index>=0)w.pruneLeaves?.(shader,'pGrove')
   }
   p.customProgramCacheKey=()=>source+'forest-light-v2/'+index+cutoff
   pieces.set(orig,p)
  }
  o.material=pieces.get(orig)
 })
 w.tick(t=>clock.value=t)
 // A low density of drifting pollen makes the shafts readable while flying.
 for(let j=0;j<openings.length;j++){
  let [x,y,z,r]=openings[j]
  particles(w,{count:53,origin:[x,y+1.383,z],size:[r*2.366,r*2.476,r*2.176],radius:.043,alpha:.68,color:0xffe28c,
   speed:.089,movement:.577,glimmer:true,seed:j*247+91})
 }
}
