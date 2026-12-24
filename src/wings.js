import * as T from 'three'
import {V,PI,TAU,group,grid,mat,mix,imageTex,tint,dispose} from './geo'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {clamp} from './shared'

const smooth=(a,b,n)=>{let t=clamp((n-a)/(b-a),0,1);return t*t*(3-2*t)}
// Curved shoulder, elbow and wrist profiles. Co-ordinates in the dorsal plumage atlas.
const chord=[
 [0,91,308],[25,66,327],[51,71,377],[114,76,405],[165,67,410],[223,53,419],
 [268,48,403],[315,47,392],[358,52,384],[398,57,342],[457,68,309],
 [496,76,275],[544,81,237],[607,97,199],[669,119,169],[711,136,156],[789,166,169]]
// Root positions and endpoints of the long flight feathers. Separate curved
// ribbons let light pass between the fingers when the wrist bends.
const primaries=[
 [431,75,786,166,21,7],[407,79,782,242,28,36],[402,86,762,301,27,44],
 [397,108,741,361,29,48],[385,113,697,391,29,37],[365,119,641,402,29,31],
 [348,125,588,425,30,25],[341,144,531,438,31,15],[331,152,478,438,30,6],
 [318,153,404,434,31,4],[308,163,348,454,27,-6],[291,168,314,454,27,-4],
 [282,181,272,471,27,0],[268,177,215,486,28,-9],[242,191,174,490,30,-4],
 [210,192,126,485,31,-5],[180,188,104,472,29,-6],[146,187,74,461,27,-4],
 [115,170,47,445,24,-2],[91,149,29,434,23,-1],[68,159,21,407,20,-3],
 [48,141,9,379,15,2]]
function edge(x){
 let i=0
 while(i<chord.length-2&&chord[i+1][0]<x)i++
 let a=chord[i],b=chord[i+1],v=(x-a[0])/(b[0]-a[0])
 return [mix(a[1],b[1],v),mix(a[2],b[2],v)]
}
const wings=new Map()
function build(sign){
 if(wings.has(sign))return wings.get(sign)
 const geos=[],vane=[]
 function point(x,y,extra=0,dark=1,atlasX=x,atlasY=y,side=1,d=0,q=0,index=-1){
  vane.push(side,d,q,index)
  const u=x/790,v=y/533
  const leading=edge(Math.min(688,x))[0]
  let arc=smooth(0,105,y-leading)*(1-smooth(163,495,y))
  const camber=.042*Math.sin(u*PI)-.016*u+.052*arc*(1-u*.79)-.067*v*v
  const light=0xffffff
  return {p:[sign*x*.00116,camber+extra,(y-144)*.00096+.090*u*u],
    uv:[clamp(atlasX/800,.038,.986),clamp(1-Math.max(edge(atlasX)[0]+4,atlasY)/533,.002,.992)],
    c:new T.Color(light).multiplyScalar(dark)}
 }
 for(let side of [1,-1])geos.push(grid(64,33,(u,v)=>{
  const x=697*u,[lead,end]=edge(x),y=mix(lead+2,mix(lead+2,end,.738+.148*u+.021*Math.cos(x*.124)),v)
  const thickness=Math.pow(Math.sin(PI*v),.58)*.042*(1-u**1.08)
  return point(x,y,side*thickness,side>0?1:.973,x,y,side)
 },sign===side))
 for(let [i,[sx,sy,ex,ey,width,arc]] of primaries.entries()){
  const rounded=smooth(1,10,i)
  const geo=grid(12,28,(u,v)=>{
   let d=u*2-1
   const l=Math.hypot(ey-sy,ex-sx)
   const f=Math.sin(v*PI)
   const breadth=width*(1.416-.247*rounded)*Math.min(1,.63+.84*v)*Math.pow(Math.max(.001,1-v**(3.2+rounded*8)),.574)
   const radius=breadth*d*(1+.12*d)*(1-.081*Math.cos(v*8.2+i*5.1))
   let x=mix(sx,ex,v)+radius*(ey-sy)/l+f*arc*.42
   let y=mix(sy,ey,v)-radius*(ex-sx)/l-f*arc*.79
   const zoffset=-.006+.009*v+.0074*f*(1-d*d)+.0042*d-.011*v*v*(i%3)/3+.003*Math.cos(i*3.7)*v
   const tint=1.012-.108*d*d-.056*Math.cos(i*1.25)+.044*smooth(.23,0,Math.abs(d))
   let inner=.282+.26*(1-v)
   return point(x,y,zoffset,tint,x-(1-inner)*radius*(ey-sy)/l,y+(1-inner)*radius*(ex-sx)/l,1,d,v,i)
  },sign>0)
  geos.push(geo)
 }
 // Layers of raised greater and median coverts, graded into the flight fan.
 for(let j=0;j<3;j++)for(let i=0;i<13;i++){
   const x0=20+i*31-j*4,x1=x0+(i-5)*(7-j*1.6)
   const y0=edge(x0)[0]+5+j*15
   const y1=y0+73+j*27+.00096*(406-x0)*(x0+89)+Math.sin(i*3.43+j)*10
   geos.push(grid(5,8,(u,v)=>{
    let d=2*u-1,x=mix(x0,x1,v)+d*21*Math.max(.001,1-v**5)**.59,y=mix(y0,y1,v)
    let [lead,trail]=edge(x)
    const t=clamp((y-lead)/(trail-lead),0,1)
    let h=Math.max(0,Math.sin(PI*Math.min(1,t/(.738+.148*x/697))))**.58*.042*(1-(Math.max(x,0)/697)**1.08)
    return point(x,y,h+.009*(v-.32-.17*d*d)-j*.0018,1-.059*d*d,x,y,1,d,v*.52,22+j)
   },sign>0))
 }
 const geo=mergeGeometries(geos,false),pos=geo.attributes.position
 geo.setAttribute('pennon',new T.Float32BufferAttribute(vane,4))
 const weights=[],index=[]
 for(let i=0;i<pos.count;i++){
   let x=Math.abs(pos.getX(i)),j=smooth(.12,.397,x),w=smooth(.34,.631,x),f=smooth(.556,.93,x)
   const digit=vane[i*4+3]
   index.push(0,1,2,digit>=0&&digit<7?4+digit:3)
   weights.push(1-j,j-w,w-f,f)
 }
 geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
 geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(index,4))
 geo.userData.shared=true
 wings.set(sign,geo)
 return geo
}
const dorsal=[
 // Bright dorsal scarlet, golden median coverts and blue flight feathers.
 `float sea=smoothstep(.055,.192,feather.g-.271*feather.b);
 float red=smoothstep(.512,.63,yy+.077*sea-.247*xx+.137*base);
 red*=1.-smoothstep(.45,.665,xx);
 float ratio=clamp(.212+1.27*sqrt(max(feather.b,.01))-.39*feather.g,.414,1.31);
 ink=vec3(.009,.031,.249)*ratio*ratio;
 ink+=vec3(.001,.055,.168)*min(.98,pale)*inner;
 float gold=smoothstep(.343,.46,yy+.089*sea-.127*xx-.014*base)*inner;
 float layer=clamp(.142+1.53*sqrt(max(.012,.34*feather.b+.66*feather.g)),.38,1.073);
 ink=mix(ink,vec3(.947,.429,.004)*layer,gold);
 ink=mix(ink,vec3(.746,.008,.007)*t,red);`,
 `ink=mix(vec3(.005,.082,.102),vec3(.072,.221,.005),.27+.68*inner)*t;
 ink=mix(ink,t*vec3(1.276,.702,.008),smoothstep(.036,.17,feather.g)*inner+scapula*(1.-inner));`,
 `ink=mix(t*vec3(.004,.077,.097),t*vec3(.062,.23,.008),.154+.83*inner);ink+=.34*pale*vec3(.041,.146,.004);`,
 `ink=vec3(.347,.374,.417)*(.112+t*.271+silver*.36+.107*inner);`,
 `ink=vec3(.966,.953,.914)*(.304+t*.406+silver*.318);`,
 `ink=mix(vec3(.002,.048,.204),vec3(.004,.276,.503),clamp(.143+.316*inner+.521*scapula,.03,1.))*t;`
]
const ventral=[
 `vec3 warm=mix(vec3(.713,.226,.064),vec3(.99,.327,.031),smoothstep(.37,.81,xx));
 warm=mix(warm,vec3(.845,.058,.016),smoothstep(.56,.87,xx+.14*yy));
 ink=mix(warm,vec3(.881,.012,.008),scapula)*t;
 ink=mix(ink,t*vec3(.205,.226,.358),smoothstep(.918,.996,xx));`,
 `ink=mix(vec3(.233,.211,.054),vec3(1.137,.722,.013),.126+.87*scapula)*t;`,
 `ink=mix(vec3(.075,.13,.113),vec3(.156,.32,.021),.159+.791*scapula)*t;`,
 `ink*=vec3(1.178,1.174,1.139);`,
 `ink=mix(ink,vec3(.997,.862,.459)*t,(1.-scapula)*.31);`,
 `ink=mix(vec3(.201,.129,.068),vec3(.835,.371,.011),.214+.627*scapula+.159*inner)*t;`
]
export function outerPlumage(b,detailed=false){
 let m=mat(0xffffff,.817,.003,{map:imageTex('plumage/wing.webp'),vertexColors:true,side:T.DoubleSide})
 m.onBeforeCompile=s=>{
  if(detailed)s.vertexShader='attribute vec4 pennon; varying vec4 vane;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vane=pennon;')
  s.fragmentShader=(detailed?'varying vec4 vane;\n':'')+s.fragmentShader.replace('#include <map_fragment>',`
    vec3 feather=texture2D(map,vMapUv).rgb;
    float xx=vMapUv.x, yy=vMapUv.y;
    float pale=smoothstep(.023,.312,feather.g);
    float silver=dot(feather,vec3(.34,.44,.22));
    float inner=1.-smoothstep(.439,.705,xx);
    float base=1.-smoothstep(.19,.467,xx);
    float t=clamp(.233+pow(max(.001,feather.b),.553)*1.13,.311,1.209);
    float scapula=smoothstep(.558,.749,yy+.046*base+.093*pale-.142*xx);
    t=mix(t,.868,(1.-smoothstep(.009,.063,feather.b))*scapula);
    vec3 ink;
    ${dorsal[b]}
    ${detailed?`
    // The undersurface has its own colour, independent of mesh winding.
    // Overlapping primaries attenuate transmitted light along each seam.
    bool under=gl_FrontFacing==(vane.x<0.);
    if(under){${ventral[b]}}
    if(vane.w>=0.){
      float along=vane.z,shaft=abs(vane.y);
      float line=sin(along*587.-pow(shaft,.76)*54.);
      float detail=1.-smoothstep(.002,.012,fwidth(along));
      float seam=smoothstep(.671,.993,shaft);
      float rachis=1.-smoothstep(.006,.043,shaft);
      float pattern=1.-seam*(under?.223:.091)+.073*rachis+detail*.051*line;
      ink*=mix(1.,pattern,smoothstep(.107,.486,along));
    }`:``}
    diffuseColor.rgb*=ink;
  `)
 }
 m.customProgramCacheKey=()=> 'flight-plumage-'+b+'-'+detailed
 return m
}
export function sails(parent,b,k,span,skin){
 const pivot=group(parent,0,.235,0)
 const socket=group(pivot,k*.024,.048,-.112)
 const wing=new T.SkinnedMesh(build(k),outerPlumage(b===0&&skin===0?5:b,true))
 socket.add(wing);wing.frustumCulled=false;wing.castShadow=wing.receiveShadow=true
 const bones=[],offset=[]
 const loc=[0,.245,.445,.674]
 for(let i=0;i<4;i++){
   let joint=new T.Bone()
   joint.position.x=k*(loc[i]-(loc[i-1]??0))
   ;(bones[i-1]||wing).add(joint)
   offset.push(new T.Matrix4().makeTranslation(-k*loc[i],0,0));bones.push(joint)
 }
 for(let j=0;j<7;j++){
  const primary=new T.Bone()
  primary.position.x=k*(loc[3]-loc[2])
  bones[2].add(primary);bones.push(primary)
  offset.push(new T.Matrix4().makeTranslation(-k*loc[3],0,0))
 }
 const sk=new T.Skeleton(bones,offset)
 wing.bind(sk,new T.Matrix4())
 pivot.visible=false
 return {pivot,dispose(){sk.dispose();dispose(pivot)},
 update(phase,open,air,pitch,bank,bob,glide=0,anchorY=.287,anchorZ=-.06,flare=0){
   pivot.visible=open>.055
   if(!pivot.visible)return
   // The elbow leads, the carpus flexes on recovery and the primary tips follow.
   const drive=1-glide
   const theta=phase-.184*Math.cos(phase)
   const wave=Math.sin(theta)*drive,rec=.5*(1+Math.cos(theta))*drive
   pivot.rotation.set(pitch,0,bank,'ZXY')
   pivot.position.y=.235+bob
   // Offset in the pivot frame, before dihedral. The roots follow the
   // actual shoulders regardless of body pitch or the angle of the camera.
   let dy=anchorY-.235
   socket.position.y=dy*Math.cos(pitch)+anchorZ*Math.sin(pitch)
   socket.position.z=-dy*Math.sin(pitch)+anchorZ*Math.cos(pitch)
   socket.position.x=k*mix(.027,.052,air)
   let fold=1-open
   const sweep=.013+1.234*fold+.222*rec-.082*flare+.056*k*bank
   const stroke=.129+.874*wave-.18*fold+.128*flare-.081*k*bank
   socket.rotation.set(-.124*wave+.192*rec+.131*flare,-k*sweep,k*stroke,'YZX')
   wing.scale.set(span*(.17+.83*open),span,span*(.25+.75*open))
   bones[1].rotation.set(-.23*drive*Math.cos(phase-.4),k*.144*open,k*(.09*rec-.097*Math.cos(phase-.32)*drive))
   bones[2].rotation.set(.07*drive*Math.cos(phase),-k*(.074+.38*rec+.87*fold),k*(-.153-.38*drive*Math.cos(phase-.22)-.16*rec),'YZX')
   bones[3].rotation.set(.12*wave,k*.22*rec,k*(-.092-.24*drive*Math.cos(phase-.51)))
   for(let j=0;j<7;j++){
    const u=(j-3)*.33333,d=phase-.64+j*.094
    bones[4+j].rotation.set(.097*wave+.039*u,k*(.179*rec-u*.054*(flare+.284)),k*(-.091-.282*drive*Math.cos(d)+u*.041+.018*Math.sin(3*phase+j*1.24)))
   }
 }}
}
