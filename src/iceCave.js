import * as T from 'three'
import {box,C,cyl,grid,group,imageTex,mat,mesh,mix,oval,pack,PI,rng,TAU,textured,tint,V} from './geo'
import {smooth} from './details'
import {instances} from './canopy'
import {fbm,noise} from './land'
import {Panorama} from './nevaMesh'

export function snowRock(cool=1){
 const m=mat(0xffffff,.671,.073)
 const maps={
  crag:{value:imageTex('textures/lichen_rockD.webp')},
  cragWear:{value:imageTex('textures/lichen_rockN.webp',true)},
  drift:{value:imageTex('textures/snow_02D.webp')},
  spindrift:{value:imageTex('textures/snow_field_aerialD.webp')},
  frost:{value:cool}
 }
 m.side=T.DoubleSide
 m.map=maps.crag.value
 m.userData.skipCanopy=true
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,maps)
  s.vertexShader='varying vec3 cliffP;\n'+s.vertexShader.replace('#include <project_vertex>',`
    #include <project_vertex>
    vec4 cp=vec4(transformed,1.);
    #ifdef USE_INSTANCING
     cp=instanceMatrix*cp;
    #endif
    cliffP=(modelMatrix*cp).xyz;
  `)
  s.fragmentShader=`
   varying vec3 cliffP;
   uniform sampler2D crag,cragWear,drift,spindrift;
   uniform float frost;
  `+s.fragmentShader.replace('#include <map_fragment>',`
    vec3 worldN=normalize(inverseTransformDirection(normalize(vNormal),viewMatrix));
    float mountain=worldN.y;
    vec3 axis=pow(abs(worldN)+vec3(.001),vec3(4.));
    axis/=dot(axis,vec3(1.));
    vec3 q=cliffP*.237;
    q.y+=.27*q.x+.069*q.z;
    vec3 albedo=texture2D(crag,q.zy).rgb*axis.x+texture2D(crag,q.xz).rgb*axis.y+texture2D(crag,q.xy).rgb*axis.z;
    float band=sin(q.y*14.57+2.091*sin(q.z*3.1));
    float colorNoise=texture2D(spindrift,q.xz*.571).g*axis.y+texture2D(spindrift,q.zy*.571).g*axis.x+texture2D(spindrift,q.xy*.571).g*axis.z;
    float grey=dot(albedo,vec3(.36,.52,.12));
    vec3 granite=mix(vec3(.033,.058,.089),vec3(.391,.472,.519),smoothstep(.017,.383,grey))*(.931+.101*band);
    float packHeight=mountain+.218*(colorNoise-.38)+1.296*(.144-grey);
    float thickness=smoothstep(.361,.831,packHeight)*frost;
    vec3 snowTint=texture2D(drift,cliffP.xz*.251).rgb;
    vec3 topSnow=vec3(.719,.831,.922)*(.627+colorNoise*.22+snowTint.g*.326);
    float under=smoothstep(16.7,21.1,cliffP.y);
    float enclosure=(1.-smoothstep(5.8,9.2,length(cliffP.xz-vec2(-21.,-117.))))*(1.-under);
    diffuseColor.rgb*=mix(granite,topSnow,thickness)*mix(vec3(1.),vec3(.61,.513,.422),enclosure);
  `).replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    vec2 e0=texture2D(cragWear,q.xz).rg*2.-1.;
    vec2 e1=texture2D(cragWear,q.xy).rg*2.-1.;
    vec2 e2=texture2D(cragWear,q.zy).rg*2.-1.;
    vec3 grit=vec3(e0.x,0.,e0.y)*axis.y+vec3(e1.x,e1.y,0.)*axis.z+vec3(0.,e2.y,e2.x)*axis.x;
    normal=normalize(normal+mat3(viewMatrix)*grit*mix(.571,.074,thickness));
  `)
 }
 m.customProgramCacheKey=()=>'frosted-crag'
 return m
}
// Break granite into inclined faces. The planes of adjacent blocks run in
// the same general direction, and the chipped lower edge reaches into the
// bank underneath each rock so it reads as bedrock, not a stack of balls.
function fracturedRock(m,seed){
 const next=rng(seed*31+29)
 const p=group(),g=new T.IcosahedronGeometry(1,4)
 const pos=g.attributes.position
 const planes=[]
 for(let axis=0;axis<3;axis++)for(let sign of [-1,1]){
  const normal=V(.314*next()-.157,.57*next()-.285,.354*next()-.177)
  normal.setComponent(axis,sign)
  planes.push([normal.normalize(),.793+.153*next()])
 }
 for(let i=0;i<11;i++){
  const a=TAU*i/11+.19*next(),d=next()*1.491-.61
  planes.push([V(Math.sin(a),d,Math.cos(a)).normalize(),.901+.295*next()])
 }
 const n=V()
 for(let i=0;i<pos.count;i++){
  n.fromBufferAttribute(pos,i)
  let dist=2
  for(let [plane,h] of planes){
   let d=plane.dot(n)
   if(d>0)dist=Math.min(dist,h/d)
  }
  let {x,y,z}=n.multiplyScalar(dist)
  let az=.293*x+.153*z-y
  let lobe=.076*noise(x*4.7+y*1.41,z*3.6+seed)+.091*noise(seed+z*1.637,y*3.317+x)
  lobe+=.034*Math.sin(az*19+.62*noise(x,z))
  const chip=.069*Math.max(0,Math.sin(az*8.71))**5
  const width=1+lobe-chip
  pos.setXYZ(i,x*width+.097*y,y*(.987+lobe*.58)-Math.max(0,-y-.261)*.279-.097*x,z*width-.157*y)
 }
 g.computeVertexNormals()
 const normals=g.attributes.normal
 const groups=new Map(),positionKeys=[]
 for(let i=0;i<normals.count;i++){
  const key=n.fromBufferAttribute(pos,i).multiplyScalar(10000).round().toArray().join('/')
  positionKeys.push(key)
  if(!groups.has(key))groups.set(key,V())
  groups.get(key).add(n.fromBufferAttribute(normals,i))
 }
 for(let normal of groups.values())normal.normalize()
 for(let i=0;i<normals.count;i++){
  const radial=V().fromBufferAttribute(pos,i).normalize()
  n.fromBufferAttribute(normals,i).lerp(groups.get(positionKeys[i]),.907).lerp(radial,.053).normalize()
  normals.setXYZ(i,n.x,n.y,n.z)
 }
 mesh(p,g,m.crag)
 return p
}
export function arcticBoulders(w,m,sites,seed=923){
 const next=rng(seed)
 for(let j=0;j<3;j++){
  const locs=[]
  for(let i=j;i<sites.length;i+=3){
   const [x,y,z,sx,sy=sx,sz=sx,hit=false,angle=null,c=0xffffff]=sites[i]
   locs.push({x,y,z,sx,sy,sz,ry:angle??(next()-.5)*.9,
    rx:(next()-.5)*.34,rz:(next()-.5)*.19,color:C(c).multiplyScalar(.841+next()*.319)})
   if(hit)w.hit(x,y-sy*.052,z,1.421*sx,1.749*sy,1.438*sz)
   if(Math.abs(w.terrain(x,z)-y)<sy*.931)w.darken(x,z,sx*1.441+.344,sz*1.441+.344,.618)
  }
  instances(w,fracturedRock(m,seed+j*9),locs)
 }
}
function top(x,d){
 const nx=x+21.17,span=1-Math.min(1,Math.abs(nx)/9.236)
 return 18.931+2.036*span+.88*d+.779*fbm(x*.977,d*.739)+.913*noise(x*.317,d*.229)
}
function soffit(x,d){
 const offset=Math.abs(x+21.127)/5.502
 const arch=Math.sqrt(Math.max(0,1-offset**3))
 return 11.267+5.864*arch-.091*d+.344*fbm(x*.719,d*.872)
}
function front(x){
 return -122.337+.437*noise(x*.781,1.71)+.439*noise(x*.451,5.29)
}
function cap(w,m){
 const p=w.chunk()
 const skin=(n,k,fn,flip=false)=>{
  let g=grid(n,k,(u,v)=>fn(u,v),flip)
  mesh(p,g,m.crag)
 }
 // Rough upper strata, a recessed cave ceiling, and the front face meet
 // along common samples. The shell has no flat wall across the opening.
 const lo=-27.974,span=13.871
 const xn=u=>lo+span*u
 function point(x,d,up){
  const z=front(x)+d
  const y=up?top(x,d):soffit(x,d)
  return [x,y,z]
 }
 const face=(x,u,v)=>{
  const [a,h,b]=point(x,u,false),[,y]=point(x,u,true)
  const rough=fbm(x,v*3)*Math.sin(v*PI)
  return [x+.319*rough,mix(h,y,v),b-.54*Math.sin(v*PI)+.812*rough]
 }
 skin(41,25,(u,v)=>point(xn(u),v*10.973,true),true)
 skin(41,25,(u,v)=>point(xn(u),v*10.973,false))
 skin(41,14,(u,v)=>face(xn(u),0,v),true)
 skin(41,7,(u,v)=>face(xn(u),10.973,v))
 for(let sign of [-1,1])skin(25,9,(u,v)=>face(xn(sign>0?1:0),u*10.973,v),sign<0)
 // Conservative blocks for a partly overhanging cliff. The terrain below
 // continues under the roof and sampling it never teleports a bird upward.
 for(let i=0;i<12;i++){
  const x=xn((i+.5)/12)
  for(let k=0;k<4;k++){
   const t=(k+.5)*2.761
   const b=soffit(x,t)+.041,y=top(x,t)-.073
   w.hit(x,(y+b)*.5,front(x)+t,span/12+.027,y-b,2.799)
  }
 }
 const next=rng(4876),stones=[]
 for(let i=0;i<12;i++){
  const x=xn((i+.381)/12)
  const z=front(x),y=soffit(x,.23)
  const r=.576+next()*.511
  stones.push([x,y+r*.91,z,r,r*(.736+next()*.591),r*.911])
 }
 for(let k=0;k<2;k++){
  const x=k?-26.716:-15.541
  for(let i=0;i<11;i++){
   const d=.367+next()*8.661
   const z=-123.734+d,y=11.446+next()*6.623
   let r=1.043+next()*.676
   stones.push([x+.67*next()-.335,y,z,r*.887,r*1.389,r*1.364,true])
  }
 }
 for(let i=0;i<12;i++){
  const x=-25.887+next()*9.694
  const z=-113.274+next()*.523
  let y=11.047+next()*4.139
  let r=.737+next()*.923
  stones.push([x,y,z,r*1.048,r*1.89,r*.93,true])
 }
 arcticBoulders(w,m,stones,2947)
 icicles(p,m,next)
 pack(p)
}
function icicles(g,m,next){
 const ice=mat(0xb2d7ea,.153,.291,{envMapIntensity:1.563})
 const cold=mat(0xbcd7e7,.541,.13)
 const nextPos=()=>-.5+next()
 for(let i=0;i<80;i++){
  const x=-26.336+10.351*next(),d=.304+next()*.919
  const z=front(x)+d,y=soffit(x,d)+.167
  const scale=1+.914*Math.sin(x*1.713)
  const l=.37+next()**1.77*(.543+scale*.893)
  const r=.032+l*.049
  const j=nextPos()*.139
  const shard=cyl(g,x,y-l*.371,z,r*.671,l*.743,ice,6,r)
  shard.rotation.z=j
  const end=cyl(g,x+j*l*.459,y-l*.821,z,r*.029,l*.393,ice,6,r*.69)
  end.rotation.z=.77*j
  oval(g,x,y-.127,z,.211,.144,.249,cold,6)
 }
}
function footprint(w,m){
 // Old boards are drawn in metres across all seams. The pilot can land on
 // the apron and walk or fly under the eaves.
 const p=new Panorama(),cx=-21.088
 const width=9.739,z0=-124.791,z1=-114.638
 const next=rng(865)
 const n=43
 for(let j=0;j<n;j++){
  const d=(z1-z0)/n,z=z0+d*(j+.5)
  const col=C(j<7?0xbdb6aa:0xbc9d74).multiplyScalar(.718+.498*next())
  const edge=(j<6?.383:.127)*next()
  p.box(cx,10.942,z,width-edge,.116,d-.006,m.deck,col,47)
  if(j===0||j===n-1)p.box(cx,10.891,z,width-.131,.131,d,m.dark,0x50463e)
  for(let side of [-1,1]){
   const x=cx+4.283*side
   p.box(x,11,z,.029,.006,.029,m.dark,0x252627,8)
  }
 }
 w.hit(cx,10.939,(z1+z0)*.5,width-.116,.122,z1-z0)
 p.flush(w.scene,{name:'Мостки смотрителя'})
 const dusted=textured('snow_02',0xd5e1e5,.787,.251)
 const drift=w.chunk()
 // Wind packs snow along the sides of the boards and leaves the centre bare.
 for(let side of [-1,1]){
  let z0=-124.75
  const mound=grid(14,32,(u,v)=>{
   const b=.243+1.477*(1-v)**3+.152*noise(1+side,v*13)
   const x=cx+side*(4.983-b*u),z=z0+v*9.776
   const a=Math.sin(v*PI)**.263
   const h=(.137+.063*noise(13*u,v*11))*(1-u)**1.154
   const y=10.959+a*h
   return {p:[x,y,z],uv:[x*.296,z*.321]}
  },side<0)
  mesh(drift,mound,dusted)
 }
 const bank=grid(41,16,(u,v)=>{
  const x=cx+(u-.5)*9.721,z=-124.978+v*(.841+noise(x*.919,11)*.377+.977*(2*u-1)**2)
  const y=10.934+Math.sin(v*PI)*(.092+.206*(2*u-1)**2+.137*noise(x*1.119,v))
  return {p:[x,y,z],uv:[x*.313,z*.334]}
 },true)
 mesh(drift,bank,dusted)
 pack(drift)
 // A snowy ledge grows directly from the terrain, with no square platform.
 const stones=[]
 for(let j=0;j<11;j++){
  const u=-23.8+Math.cos(j*TAU/11)*3.639,v=-111+Math.sin(j*TAU/11)*3.572
  const h=w.terrain(u,v)
  if(h>34.5||h<28.57)continue
  stones.push([u,h-.094,v,.717+next()*.361,.669+next()*.581,.83,true])
 }
 arcticBoulders(w,m,stones,364)
}
export function iceCave(w,m){
 m.crag=snowRock()
 const mark=(a,meters)=>{a.userData.metres=meters;a.vertexColors=true;return a}
 m.stone=mark(textured('lichen_rock',0x888da1,.673,.713),2.14)
 m.frost=mark(textured('snow_02',0xf4f9ff,.781,.31),3.491)
 m.deck=mark(textured('wood_table_001',0x9b8b81,.673,.588),2.681)
 m.dark=mark(mat(0xffffff,.397,.271),1.6)
 cap(w,m)
 footprint(w,m)
}
