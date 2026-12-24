import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {grid,mesh,mat} from './geo'

const {sin,cos,abs,PI}=Math
const {lerp,smoothstep}=T.MathUtils
let vanes
// Twelve rectrices. The middle pair overlaps the lateral ones, and the
// two sides rotate independently about their roots rather than scaling.
function surface(open){
 const strips=[]
 for(let rank=0;rank<6;rank++)for(let sign of [-1,1]){
  const span=[.658,.584,.498,.432,.373,.317][rank]+sin(rank*71+sign*12)*.005
  const rootYaw=(.001+.024*rank)*sign
  const yaw=rootYaw+open*sign*(.007+.074*rank)
  const width=[.039,.035,.035,.037,.038,.036][rank]
  const seed=rank*2+(sign<0?1:0)
  let curve=grid(14,38,(u,v)=>{
   const side=u*2-1,d=abs(side)
   const edge=(1-.217*smoothstep(.51,.933,v))*Math.max(.004,1-v**(6.74+rank*.62))**.636
   const spread=.314+.726*smoothstep(.006,.284,v)
   const margin=.987-.168*sign*side+.014*cos(93*v+44*rank)
   const f=width*edge*spread*margin*side
   const s=span*v+.012*side*sign*v
   const x=.011*(1-v)+sign*(.0026+.0067*rank)+sin(yaw)*s+cos(yaw)*f+sign*sin(3.98*v)*(.0019+.0012*rank)
   // Camber contributes both a cast shadow and an actual overlap at the seam.
   const arch=.009*cos(v*3.14)-.0097*v*v-.0068*d*d-.0051*rank+.00164*sign
   const elev=arch+sin(v*4.18+.81*rank)*v*.0031-.0062*sign*side-.016*open*v*v*(rank*.25)+.012*rank*.2*v*v
   const reach=cos(yaw)*s-sin(yaw)*f
   const y=.177+elev-reach*.6103
   const z=.183+.7921*reach
   return {p:[x,y-.18,z-.112],uv:[u,v]}
  },true)
  const attr=new T.Float32BufferAttribute(new Float32Array(curve.attributes.position.count).fill(seed),1)
  curve.setAttribute('plumeId',attr)
  strips.push(curve)
 }
 return mergeGeometries(strips)
}
function fan(){
 if(vanes)return vanes
 vanes=surface(0)
 const spread=surface(1)
 for(const key of ['normal','position'])vanes.morphAttributes[key]=[spread.attributes[key]]
 vanes.userData.shared=true
 return vanes
}
export function rectrices(tail,red){
 const coat=mat(0xffffff,.766,.003,{side:T.DoubleSide})
 coat.customProgramCacheKey=()=>red?'scarlet-tail':'indigo-tail'
 coat.onBeforeCompile=s=>{
   s.vertexShader='attribute float plumeId;varying vec3 pennant;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n pennant=vec3(uv,plumeId);')
   s.fragmentShader='varying vec3 pennant;\n'+s.fragmentShader.replace('#include <map_fragment>',`
     float x=pennant.x*2.-1.,v=pennant.y,seed=pennant.z;
     float d=abs(x),rank=floor(seed*.5);
     float dist=v*493.-pow(d,.853)*28.+9.5*sin(v*6.28+seed)+sin(44.*v);
     float ridge=1.-smoothstep(.009,.07,d);
     float trace=1.-smoothstep(.0011,.0081,fwidth(v));
     float line=trace*(.054*sin(dist*1.23)+.046*cos(dist*4.18)+.038*sin(dist*2.45));
     float shadow=mix(.62,1.,smoothstep(.108,.502,v));
     float variance=.976+.087*cos(seed*16.823)+.043*sin(16.*v+seed)+.087*ridge-.216*d*d+line;
     float wear=.030*sin(97.*v+33.*seed)+.019*sin(dist*8.91);
     float col=clamp(.126+.853*(1.-v)+.048*rank+.082*x+line*.83,.0,1.);
     vec3 night=mix(vec3(.003,.013,.068),vec3(.004,.076,.245),col);
     vec3 ocean=mix(vec3(.003,.012,.075),vec3(.002,.077,.277),col);
     vec3 deep=mix(night,ocean,.337+.17*cos(seed*1.41));
     vec3 gold=mix(vec3(.09,.046,.021),vec3(.619,.291,.041),col+.012*rank);
     vec3 red=mix(vec3(.317,.006,.019),vec3(.735,.014,.002),col);
     ${red?`
     float mask=smoothstep(.866,.987,v+.054*rank+.021*x+.063*d*d+wear);
     mask=max(mask,smoothstep(2.7,4.8,rank));
     vec3 c=mix(red,deep,mask);
     if(!gl_FrontFacing)c=mix(red*.70,vec3(.414,.035,.013),.54+.36*v);
     `:`
     vec3 c=gl_FrontFacing?deep:gold;
     `}
     c+=vec3(.012,.013,.014)*ridge;
     diffuseColor.rgb*=c*variance*shadow;
   `)
 }
 const o=mesh(tail,fan(),coat)
 o.castShadow=true;o.receiveShadow=true
 return o
}
