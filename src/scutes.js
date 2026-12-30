import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {tiered} from './birdLod'
import * as T from 'three'
import {V,C,mat,mesh,tex,rng,grid,stitch} from './geo'
const {abs,sin,cos,sqrt,max,min,PI,floor}=Math
const {smoothstep,lerp}=T.MathUtils

// Scutes on the dorsal surface are broad, while the sides and plantar
// pads have a mosaic of smaller scales. The three channels describe
// pigment, relief and the striations in the horn of the claw.
function scutes(){
 return tex('feet/reticula',()=>{
  const size=384,nx=21,ny=13
  const pixels=new Uint8Array(size*size*4),r=rng(75481)
  const field=Array.from({length:ny*nx},()=>[.196+.608*r(),.178+.644*r(),.366+.631*r()])
  for(let row=0;row<size;row++)for(let col=0;col<size;col++){
   const u=col/size,v=row/size
   const x=u*nx+.126*sin(v*PI*6+u*PI*2)+.066*cos(v*PI*6-u*PI*13)
   const y=v*ny+.121*cos(PI*6*u-v*PI*2)+.073*sin(PI*27*u+v*PI*12)
   let a=4,b=4,tone=.7
   for(let j=floor(y)-1;j<=floor(y)+1;j++)for(let i=floor(x)-1;i<=floor(x)+1;i++){
     const [fx,fy,c]=field[((j+ny)%ny)*nx+(i+nx)%nx]
     const d=(i+fx-x)**2+(j+fy-y)**2
     if(d<a){b=a;a=d;tone=c}else if(d<b)b=d
   }
   const edge=sqrt(b)-sqrt(a)
   const ridge=smoothstep(edge,.021,.27)
   const scale=(.07+.99*ridge)*(.583+.453*tone)
   const side=abs(u-.5)*2
   const q=ny*v-.197*cos(u*PI*6)+.079*cos(u*PI*19-v*PI*4)+.44*side*side+.149*sin(PI*v*6+u*22.2)
   const h=q-floor(q)
   const plate=smoothstep(h,.038,.171)*(1-smoothstep(h,.879,.991))
   const center=1-smoothstep(side,.224,.438)
   const c=lerp(scale,plate*(.864+.119*sin(1.63+u*PI*3)+.066*cos(v*PI*8)),center)
   const grain=r()-.5
   const light=.092+.892*c+.242*grain+.079*sin(PI*8*v+u*6.28)+.044*cos(PI*4*u)
   const relief=.093+.692*lerp(.516*ridge+.46*(1-a),.619*plate+.36*sin(h*PI),center)+.121*grain
   const horn=.65+.174*cos(129*u+1.79*sin(v*PI*2))+.079*cos(317.*u+v*PI*4)+.052*grain
   const at=(row*size+col)*4
   pixels[at]=255*min(.994,max(.004,light))
   pixels[at+1]=255*min(.994,max(.004,relief))
   pixels[at+2]=255*min(.994,max(.004,horn))
   pixels[at+3]=255
  }
  const q=new T.DataTexture(pixels,size,size,T.RGBAFormat)
  q.wrapS=q.wrapT=T.RepeatWrapping
  q.magFilter=T.LinearFilter;q.minFilter=T.LinearMipmapLinearFilter
  q.anisotropy=4;q.generateMipmaps=true;q.needsUpdate=true
  return q
 })
}

const colours=[0x978f8f,0x897f7c,0xaf9587,0x837f83,0x8c8a93]
export function footSkin(b){
 const m=mat(colours[b],.752,.018,{map:scutes(),vertexColors:true,side:T.DoubleSide})
 m.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
   vec3 plates=texture2D(map,vMapUv).rgb;
   float talon=1.-step(-1.,vMapUv.y);
   float ink=mix(plates.r,.623+.436*plates.b,talon);
   float relief=mix(.000563*(plates.g-.5),.000123*(plates.b-.5),talon);
   diffuseColor.rgb*=ink;
  `)
  .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    roughnessFactor=mix(.761-.052*ink,.364+.211*plates.b,talon);
  `)
  .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   vec3 dp0=dFdx(-vViewPosition),dp1=dFdy(-vViewPosition);
   vec3 du=cross(dp1,normal),dv=cross(normal,dp0);
   float area=dot(du,dp0);
   vec3 grad=(du*dFdx(relief)+dv*dFdy(relief))*sign(area)/max(abs(area),1.e-11);
   normal=normalize(normal-grad*min(1.,.51/max(.001,length(grad))));
  `)
 }
 m.customProgramCacheKey=()=>'toe-scutes-1'
 return m
}

const stalks=new Map()
export function tarsometatarsus(parent,skin,thickness,length){
 const key=thickness+'-'+length
 let geo=stalks.get(key)
 if(!geo){
   geo=grid(26,25,(u,v)=>{
    // The tarsus is visible almost end-on under a tail in flight.
    // Close the two joint caps within the pad and the thigh feathering.
    const tip=max(0,(abs(2*v-1)-.68)/.32),cap=.5*PI*tip
    const a=PI*(2*u-1),q=v+(v>.5?.16:-.16)*(sin(cap)-tip)
    const t=1.322*q-.159
    const front=.5+.5*cos(a)
    const plate=.061*sin(11*PI*2*v-1.14*cos(3*a)+.618*sin(4*PI*v+a))*(.4+.6*front)
    const r=thickness*(.877+.307*abs(2*v-1)**1.883+plate)*cos(cap)
    const y=length*t,z=length*.042*sin(PI*t)
    const tone=.729+.287*sin(PI*v)+.079*front
    return {p:[sin(a)*r,y,z-cos(a)*r*1.124],uv:[u,.056+v*.872],c:C(0xffffff).multiplyScalar(tone)}
   },true)
   stitch(geo,26,25);tiered(geo,[[26,25]]);stalks.set(key,geo)
 }
 return mesh(parent,geo,skin)
}

// The scanned lower leg joins the breast in a closed skin. When the bird
// raises a foot to its cheek, a second cuff can swing clear of that fold.
export function pantleg(parent,red){
 const key=red?'cuff-red':'cuff-gold'
 let geo=stalks.get(key)
 if(!geo){
   const shadow=red?0x7d1216:0xaa5211,light=red?0xee2720:0xffcb37
   const random=rng(78161)
   const form=(x,v,lift=0,streak=.79)=>{
      const y=PI*v,edge=sin(9*x+2.641*sin(y*.76))*.5
      const fuzz=.023*sin(14*x+12.733*v)+.012*sin(8*x-33*v)+.02*edge
      const curve=.68+.437*sin(y)**.521
      const r=(.0147+.027*v)*(curve+fuzz)*min(1,sin(y)**.73*2.381)+lift
      const w=streak*(.729+.333*sin(y)+.141*edge+.064*random())
      const color=C(shadow).lerp(C(light),w)
      return {p:[sin(x)*r,-.0046+.14*v,-cos(x)*r*1.117],c:color}
   }
   const shell=grid(42,38,(u,v)=>form(2*PI*u,v),true)
   stitch(shell,42,38)
   const feathers=[]
   for(let j=0;j<7;j++){
     const n=19+j
     for(let i=0;i<n;i++)feathers.push({
       phi:(i+.5*(j%2)+.362*random())/n*2*PI,
       base:.237+.096*j+.064*random(),span:.143+.085*random(),
       width:(2.71+2.03*random())/n,depth:.00136+.00257*random(),tint:.83+.168*random()
     })
   }
   const count=feathers.length*5-1
   const fins=grid(4,count,(u,v,i,row)=>{
      const feather=feathers[Math.floor(row/5)]
      const q=(row%5)*.25,s=u*2-1
      const angle=feather.phi+feather.width*(s*(1-q**4*.968)+.22*q)
      const height=max(.039,feather.base-feather.span*q)
      const lift=feather.depth*(1.12*q-.184-.122*s*s)
      const shade=feather.tint*(.751+.283*q+.142*(1-abs(s))-.092*q*q*s*s)
      return form(angle,height,lift,shade)
   })
   const indices=[]
   for(let y=0;y<count;y++)if(y%5!==4)for(let x=0;x<4;x++){
     const n=y*5+x
     indices.push(n,n+1,n+5,n+5,n+1,n+6)
   }
   fins.setIndex(indices);fins.computeVertexNormals()
   geo=mergeGeometries([shell,fins]);tiered(geo,[[42,38]]);stalks.set(key,geo)
 }
 const cuff=mesh(parent,geo,mat(0xffffff,.886,0,{vertexColors:true,side:T.DoubleSide}))
 cuff.visible=false
 return cuff
}
