import {tiered} from './birdLod'
import * as T from 'three'
import {V,PI,TAU,group,grid,mat,mix,imageTex,tint,dispose} from './geo'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {clamp} from './shared'
import {featherRig,plumeWeights} from './remiges'
import {shoulderTravel} from './breast'

const smooth=(a,b,n)=>{let t=clamp((n-a)/(b-a),0,1);return t*t*(3-2*t)}
// Curved shoulder, elbow and wrist profiles. Co-ordinates in the dorsal plumage atlas.
const chord=[
 [0,91,308],[25,66,327],[51,71,377],[114,76,405],[165,67,410],[223,53,419],
 [268,48,403],[315,47,392],[358,52,384],[398,57,342],[457,68,309],
 [496,76,275],[544,81,237],[607,97,199],[669,119,169],[711,136,156],[789,166,169]]
// Root positions and endpoints of the long flight feathers. Separate curved
// ribbons let light pass between the fingers when the wrist bends.
const primaries=[
 [431,75,763,168,24,7],[407,79,787,242,29,36],[402,86,771,301,28,44],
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
// All birds share the three arm lengths and the vane topology. Chord,
// sweep, the extra breadth behind the wrist, primary shape and camber
// vary by species. Surface points, feather anchors and the skeleton
// are sampled from this same wing before skinning.
const shape=[
 // chord, sweep, breadth, roundness, slot depth, camber
 [ .00,.000,  0,.22,1.00,1.00],
 [-.063,.041,-13,.12,.87,.94],
 [ .088,.022, 29,.68,.71,1.08],
 [ .062,.021, 26,.51,.85,1.09],
 [ .068,.037, 18,.53,.98,1.06]
]
const wings=new Map()
export function airfoil(sign,b=0){
 const key=2*b+Number(sign>0)
 if(wings.has(key))return wings.get(key)
 const [broad,sweep,bow,round,slot,rise]=shape[b]||shape[0]
 const geos=[],vane=[],quills=[]
 quills.coat=[]
 function point(x,y,extra=0,dark=1,atlasX=x,atlasY=y,side=1,d=0,q=0,index=-1){
  vane.push(side,d,q,index)
  const u=x/790,v=y/533
  const leading=edge(Math.min(688,x))[0]
  let arc=smooth(0,105,y-leading)*(1-smooth(163,495,y))
  const camber=.042*Math.sin(u*PI)-.016*u+.052*arc*(1-u*.79)-.067*v*v
  const light=0xffffff
  const middle=smooth(101,369,x)*(1-smooth(577,774,x))
  const span=x+bow*middle*smooth(165,398,y)
  const trailing=(y-144)*.00096*(1+broad*middle)
  return {p:[sign*span*.00116,camber*rise+extra,trailing+(.090+sweep)*u*u],
    uv:[clamp(atlasX/800,.038,.986),clamp(1-Math.max(edge(atlasX)[0]+4,atlasY)/533,.002,.992)],
    c:new T.Color(light).multiplyScalar(dark)}
 }
 for(let side of [1,-1])geos.push(grid(64,33,(u,v)=>{
  const x=567*u,[lead,end]=edge(x)
  const width=(.631+.174*u+.019*Math.cos(x*.124))*(1-smooth(418,586,x))
  const y=mix(lead+2,mix(lead+2,end,width),v)
  const thickness=Math.pow(Math.sin(PI*v),.58)*.042*(1-u**1.08)
  return point(x,y,side*thickness,side>0?1:.973,x,y,side)
 },sign===side))
 for(let [i,[sx,sy,ex,ey,width,arc]] of primaries.entries()){
  const rounded=smooth(1,10,i)
  const primary=1-smooth(1,8,i)
  const geo=grid(12,28,(u,v)=>{
   let d=u*2-1
   const l=Math.hypot(ey-sy,ex-sx)
   const f=Math.sin(v*PI)
   const breadth=width*(1.466-.123*rounded)*Math.min(1,.63+.84*v)*Math.pow(Math.max(.001,1-v**(3.2+round*3+rounded*8)),.574)
   // Outer primaries have a narrow, emarginated leading vane. The
   // remaining broad inner web overlaps its neighbour at midspan.
   const notch=primary*smooth(.42+.062*Math.sin(i),.938,v)
   const gap=1-slot*notch*(.267+.176*smooth(-.23,.57,d))
   const radius=breadth*d*gap*(1+.12*d)*(1-.081*Math.cos(v*8.2+i*5.1))
   let x=mix(sx,ex,v)+radius*(ey-sy)/l+f*arc*.42
   let y=mix(sy,ey,v)-radius*(ex-sx)/l-f*arc*.79
   const ridge=.00176*Math.exp(-32*d*d)*(1-.591*v)
   const zoffset=ridge-.006+.009*v+.0074*f*(1-d*d)+.0042*d-.011*v*v*(i%3)/3+.003*Math.cos(i*3.7)*v
   const tint=1.012-.108*d*d-.056*Math.cos(i*1.25)+.044*smooth(.23,0,Math.abs(d))
   let inner=.282+.26*(1-v)
   return point(x,y,zoffset,tint,x-(1-inner)*radius*(ey-sy)/l,y+(1-inner)*radius*(ex-sx)/l,1,d,v,i)
  },sign>0)
  const sample=row=>V().fromBufferAttribute(geo.attributes.position,6+row*13)
  quills.push({root:sample(0),hinge:sample(i<8?16:17),pin:i<8?sample(23):null,end:sample(28)})
  geos.push(geo)
 }
 // Layers of raised greater and median coverts, graded into the flight fan.
 for(let j=0;j<3;j++)for(let i=0;i<13;i++){
   const x0=20+i*31-j*4,x1=x0+(i-5)*(7-j*1.6)
   const y0=edge(x0)[0]+5+j*15
   const y1=y0+73+j*27+.00096*(406-x0)*(x0+89)+Math.sin(i*3.43+j)*10
   const first=vane.length/4
   const patch=grid(5,8,(u,v)=>{
    let d=2*u-1,x=mix(x0,x1,v)+d*21*Math.max(.001,1-v**5)**.59,y=mix(y0,y1,v)
    let [lead,trail]=edge(x)
    const t=clamp((y-lead)/(trail-lead),0,1)
    let h=Math.max(0,Math.sin(PI*Math.min(1,t/(.631+.174*x/567))))**.58*.042*(1-(Math.max(x,0)/567)**1.08)
    return point(x,y,h+.009*(v-.32-.17*d*d)-j*.0018,1-.059*d*d,x,y,1,d,v*.52,22+j)
   },sign>0)
   geos.push(patch)
   if(j>0){
     const positions=patch.attributes.position
     const at=n=>V().fromBufferAttribute(positions,n+2).lerp(V().fromBufferAttribute(positions,n+3),.5)
     quills.coat.push({root:at(0),end:at(48),first,count:positions.count,row:j,x:i/12})
   }
 }
 // Three short alular feathers ride the thumb. They lift away from
 // the leading edge for slow approaches and close flat during a dive.
 for(let j=0;j<3;j++){
   geos.push(grid(7,15,(u,v)=>{
     const d=2*u-1,f=Math.sin(v*PI)
     const x=345+v*(112-j*13)+13*f+4*d
     const width=19*Math.pow(Math.max(.001,1-v**4),.58)
     const y=mix(71+11*j,92+13*j,v)-width*d-12*f
     const depth=-.001+.009*v-.005*d*d+.006*f-.0017*j
     return point(x,y,depth,.948+.075*f-.061*d*d,x,y,1,d,v,25+j)
   },sign>0))
 }
 const geo=mergeGeometries(geos,false),pos=geo.attributes.position
 geo.setAttribute('pennon',new T.Float32BufferAttribute(vane,4))
 plumeWeights(geo,vane,quills)
 tiered(geo,[[64,33,2],[12,28,22],[5,8,39,2],[7,15,3]])
 const rig={geo,quills}
 wings.set(key,rig)
 return rig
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
// Distal colour belongs to the individual feather, including at a
// folded wrist. Each row gives the shaft base and end on both sides.
// The underlying map contributes small-scale colour and luminosity.
const vanes=[
 [0x36539c,0x163984,0xe29d55,0xad5941],
 [0x2d8363,0x124b60,0x909950,0x424736],
 [0x2d754c,0x115668,0x718650,0x415344],
 [0x555f6e,0x34404c,0x747783,0x434956],
 [0xf8f2e8,0xeae5da,0xf6e6c6,0xe0d5bf],
 [0x197eae,0x0b4484,0xf4af48,0x755544]
].map(colors=>colors.map(t=>new T.Color(t).toArray().map(x=>x.toFixed(5)).join(',')))
function featherGrain(b){
 const [p0,p1,v0,v1]=vanes[b]
 return `
    if(vane.w>=0.){
      float along=vane.z,shaft=abs(vane.y);
      float detail=1.-smoothstep(.003,.018,fwidth(along));
      float rand=sin(vane.w*7.48631+4.352);
      float rachis=1.-smoothstep(.013,.052+fwidth(shaft)*.53,shaft);
      float seam=smoothstep(.609,.991,shaft);
      float primary=1.-smoothstep(4.,12.,vane.w);
      if(vane.w<21.5){
        float edge=pow(shaft,1.449);
        float vaneDepth=smoothstep(.027,.746,along);
        vec3 hue=under?mix(vec3(${v0}),vec3(${v1}),.428*vaneDepth+.314*primary):
                       mix(vec3(${p0}),vec3(${p1}),.521*vaneDepth+.361*primary);
        float light=clamp(.689+.416*t+.016*rand,.461,1.247);
        float gap=smoothstep(.15,.83,primary);
        float vaneStart=mix(.483,.259,gap)+.08*edge+.031*rand;
        float density=smoothstep(vaneStart-.14,vaneStart+.192,along);
        ink=mix(ink,hue*light,density*(under?.894:.644));
        float barbs=along*442.-shaft*(76.-along*22.)-27.*sin(shaft*1.721)+2.6*rand;
        float barbLight=(.071*sin(barbs)+.031*sin(barbs*1.673))*detail;
        float spline=1.-smoothstep(.038,.169,shaft);
        float glazing=under?.186:.118;
        float streak=sin(.617*shaft+along*6.7+rand*5.71);
        ink*=.958+rand*.057+.043*streak+barbLight-.081*spline;
        ink*=mix(1.-seam*(under?.371:.272),.901,smoothstep(.826,.991,along));
        ink*=1.-glazing*abs(vane.y-.129)+.221*rachis;
        if(under)ink+=vec3(.183,.091,.022)*(.341+.359*gap)*rachis;
        else ink+=vec3(.025,.027,.039)*rachis;
      }else{
        float barbs=sin(along*481.-pow(shaft,.764)*40.+rand);
        ink*=mix(1.,1.-.142*seam+.088*rachis+.069*detail*barbs,smoothstep(.014,.344,along));
      }
    }`
}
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
    ${featherGrain(b)}`:``}
    diffuseColor.rgb*=ink;
  `)
  if(detailed)s.fragmentShader=s.fragmentShader
   .replace('#include <roughnessmap_fragment>',`
     #include <roughnessmap_fragment>
     if(vane.w>=0.&&vane.w<21.5){
       roughnessFactor-=.136*smoothstep(.259,.816,vane.z)*(1.-.56*abs(vane.y));
     }
   `)
   .replace('#include <lights_fragment_end>',`
     #include <lights_fragment_end>
     #if NUM_DIR_LIGHTS > 0
     // A thin primary passes a little direct light through its free
     // web. The overlapping shaft stays dark. Drive both sides from
     // the actual skinned normal as the tip reverses in sunlight.
     if(vane.w>=0.&&vane.w<21.5){
       float through=max(0.,-dot(normal,directionalLights[0].direction));
       float web=smoothstep(.27,.876,vane.z)*smoothstep(.006,.156,abs(vane.y));
       float clear=mix(.43,1.,1.-smoothstep(.12,12.,vane.w));
       vec3 scattered=mix(diffuseColor.rgb,sqrt(max(diffuseColor.rgb,vec3(0.))),.344);
       reflectedLight.directDiffuse+=scattered*directionalLights[0].color*through*web*clear*.103;
     }
     #endif
   `)
 }
 m.customProgramCacheKey=()=> 'articulated-plumage-'+b+'-'+detailed
 return m
}
export function sails(parent,b,k,span,skin){
 const pivot=group(parent,0,.235,0)
 const socket=group(pivot,k*.024,.048,-.112)
 const {geo,quills}=airfoil(k,b)
 const wing=new T.SkinnedMesh(geo,outerPlumage(b===0&&skin===0?5:b,true))
 socket.add(wing);wing.frustumCulled=false;wing.castShadow=wing.receiveShadow=true
 wing.scale.setScalar(span)
 const rig=featherRig(wing,k,quills)
 pivot.visible=false
 return {pivot,rig,surface:wing,dispose(){rig.skeleton.dispose();dispose(pivot)},
 update(phase,open,air,pitch,bank,bob,glide=0,anchorY=.287,anchorZ=-.06,flare=0,pose={}){
   pivot.visible=open>.064
   if(!pivot.visible)return
   pivot.rotation.set(pitch,0,bank,'ZXY')
   pivot.position.y=.235+bob
   // Follow the sternum; the socket is stable through banking turns.
   const dy=anchorY-.235
   socket.position.y=dy*Math.cos(pitch)+anchorZ*Math.sin(pitch)
   socket.position.z=-dy*Math.sin(pitch)+anchorZ*Math.cos(pitch)
   const stowed=1-smooth(.058,.383,open)
   socket.position.x=k*(mix(.061,.053,air)-.077*stowed)
   socket.position.z-=(.032+.043*stowed)*stowed
   socket.position.y+=(.034-.014*stowed)*stowed
   pose.stack=[0,.188,.169,.174,.196][b]*(1-smooth(.171,.615,open))
   rig.update(phase,open,air,pitch,bank,glide,flare,pose)
   shoulderTravel(pose,open)
   socket.position.y+=.614*pose.socketY
   socket.position.z+=.614*pose.socketZ
 }}
}
