// Shared sea, jungle river, cliffs and continuous height fields. The CPU sampler
// uses the very same triangle diagonals as the GPU surface, including on slopes.
import * as T from 'three'
import {reflectedView,shoreDepth} from './waterReflection'
import {ao,block,box,C,canvasTex,cyl,flat,glow,grid,group,imageTex,label,lathe,mat,mesh,mix,oval,pack,PI,pipe,plane,ring,rng,rod,stitch,TAU,tex,textured,tint,V} from './geo'
import {circ,ease,grain,metal,particles,profile,saturate,smooth,tile} from './details'

const nseed=rng(621)
const randomField=Float32Array.from({length:65536},()=>nseed()*2-1)
export function noise(x,z){
 const ix=Math.floor(x),iz=Math.floor(z),u=smooth(x-ix),v=smooth(z-iz)
 const i=ix&255,j=(ix+1)&255,a=(iz&255)*256,b=((iz+1)&255)*256
 return mix(mix(randomField[a+i],randomField[a+j],u),mix(randomField[b+i],randomField[b+j],u),v)
}
export function fbm(x,z,n=4){
 let f=0,w=.54
 for(let i=0;i<n;i++){
  f+=w*noise(x,z)
  const q=x
  x=x*1.672+z*1.176+31.317
  z=z*1.672-q*1.176-8.31
  w*=.513
 }
 return f
}
export function ridges(list){
 return (x,z)=>{
  let h=-3
  for(let [cx,cz,w,d,y,seed=0,sharp=.58] of list){
   let u=(x-cx)/w,v=(z-cz)/d,r=u*u+v*v
   if(r>1.6)continue
   let warp=.218*fbm(2.311*u+seed,2.426*v+seed)+.025*noise(10*u,11*v)
   let q=Math.max(0,1-r*(1.11+warp))
   const edge=1-smooth((r-.921)*2.73)
   let m=Math.pow(q,sharp)*(.888+.153*fbm(u*2.831+seed,v*2.454,3))+.005*noise(x*.813,z*.793)
   const raw=m*y
   h=Math.max(h,edge*(raw+1.27)-1.219)
  }
  return h
 }
}
export function landscapeMaterial(forest=false){
 const m=mat(0xffffff,.853,.018,{vertexColors:true})
 const bed=imageTex('textures/leafy_grassD.webp')
 const cliff=imageTex('textures/'+(forest?'mossy_rock':'cliff_side')+'D.webp')
 const cliffN=imageTex('textures/'+(forest?'mossy_rock':'cliff_side')+'N.webp',true)
 const grit=imageTex('textures/'+(forest?'mossy_rock':'coast_sand_01')+'D.webp')
 const pebble=imageTex('textures/aerial_grass_rockD.webp')
 m.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{uGrass:{value:bed},uStone:{value:cliff},uSand:{value:grit},uCanopy:{value:pebble},uRockN:{value:cliffN},uForest:{value:forest?1:0}})
  shader.vertexShader='varying vec3 landPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlandPoint=position;')
  shader.fragmentShader=`
    varying vec3 landPoint;
    uniform sampler2D uGrass,uStone,uSand,uCanopy,uRockN;
    uniform float uForest;
  `+shader.fragmentShader.replace('#include <map_fragment>',`
    vec3 terrainNormal=normalize(inverseTransformDirection(normalize(vNormal),viewMatrix));
    vec3 weights=pow(max(abs(terrainNormal),vec3(.0001)),vec3(4.));
    weights/=max(.001,dot(weights,vec3(1.)));
    vec3 lp=landPoint;
    vec2 p0=lp.xz*.18;
    vec2 p1=lp.xy*.174;
    vec2 p2=lp.zy*.18;
    vec3 meadow=texture2D(uGrass,p0).rgb*vec3(.81,1.008,.531);
    vec3 stone=texture2D(uStone,p1).rgb*weights.z+texture2D(uStone,p2).rgb*weights.x+texture2D(uStone,p0).rgb*weights.y;
    vec3 treetop=texture2D(uCanopy,lp.xz*.046).rgb;
    vec3 sand=texture2D(uSand,p0).rgb;
    float steep=smoothstep(.31,.793,terrainNormal.y+.65*(treetop.g-.108));
    float dry=smoothstep(.79,1.57,lp.y+.44*treetop.g-.14*uForest);
    float jungle=mix(.51,.83,uForest);
    vec3 ground=mix(stone*vec3(.698,.889,.867),meadow,steep);
    vec3 green=treetop*vec3(.255,.891,.543);
    ground=mix(ground,green,steep*dry*jungle);
    ground=mix(sand*mix(vec3(1.336,1.215,.89),vec3(.71,.89,.667),uForest),ground,dry);
    ground*=mix(vec3(.55,.65,.741),vec3(1.),smoothstep(.242,.981,lp.y));
    diffuseColor.rgb*=ground;
  `).replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    vec3 n0=texture2D(uRockN,p0).rgb*2.-1.;
    vec3 n1=texture2D(uRockN,p1).rgb*2.-1.;
    vec3 n2=texture2D(uRockN,p2).rgb*2.-1.;
    vec3 ng=weights.x*vec3(0.,n2.y,n2.x)+weights.y*vec3(n0.x,0.,n0.y)+weights.z*vec3(n1.x,n1.y,0.);
    normal=normalize(normal+mat3(viewMatrix)*ng*mix(.479,.282,steep));
  `)
 }
 return m
}
export function terrain(w,fn,{x0=-53,x1=53,z0=-136,z1=52,nx=158,nz=278,color,material=landscapeMaterial(w.zone===2),active=true,underwater=-2.1}={}){
 const width=nx+1,heights=new Float32Array(width*(nz+1))
 const dx=(x1-x0)/nx,dz=(z1-z0)/nz
 const geom=grid(nx,nz,(u,v,i,j)=>{
  const x=mix(x0,x1,u),z=mix(z0,z1,v),h=Math.max(underwater,fn(x,z))
  heights[j*width+i]=h
  const shade=.85+.1*noise(x*.591,z*.58)+.14*noise(x*.161,z*.145)
  return {p:[x,h,z],c:color?color(x,h,z):C(0xffffff).multiplyScalar(shade)}
 },true)
 const ground=mesh(w.scene,geom,material)
 const at=(x,z)=>{
  let u=(x-x0)/dx,v=(z-z0)/dz
  if(u<0||v<0||u>=nx||v>=nz)return underwater
  const i=u|0,j=v|0,a=j*width+i
  let p=u-i,q=v-j
  return (p+q<=1)?(1-p-q)*heights[a]+p*heights[a+1]+q*heights[a+width]
    :(p+q-1)*heights[a+width+1]+(1-p)*heights[a+width]+(1-q)*heights[a+1]
 }
 if(active){
  w.waterLevel=w.limits[1]
  w.waterAt=(x,z)=>at(x,z)<w.waterLevel+.027
  w.terrain=(x,z)=>Math.max(w.waterLevel,at(x,z))
  w.rawTerrain=at
 }
 return {ground,at}
}
function oceanNoise(){
 return tile('waveNormal',(c,w,h)=>{
  const p=c.createImageData(w,h)
  const next=rng(834)
  const waves=Array.from({length:21},(_,i)=>{
   const x=Math.round((next()-.5)*(13+i*1.51)),z=3+Math.round(next()*(9+i*1.74))
   return [x,z,.46+next()*.51,next()*TAU]
  })
  for(let y=0,n=0;y<h;y++)for(let x=0;x<w;x++){
   let a=0,b=0,f=0
   for(let [fx,fz,scale,phase] of waves){
    let q=TAU*(x*fx/w+y*fz/h)+phase
    let d=Math.cos(q)*scale
    a+=d*fx;b+=d*fz;f+=Math.sin(q)*scale
   }
   p.data[n++]=128+a*2.078;p.data[n++]=128+b*1.36;p.data[n++]=128+f*22;p.data[n++]=255
  }
  c.putImageData(p,0,0)
 },256)
}
export function water(w,{pool=false,forest=w.zone===2,x=0,z=-20,y=w.limits[1]-.044,width=588,depth=586}={}){
 const material=mat(forest?0x1e766e:pool?0x1e9eba:0x315254,forest||pool?.136:.188,.208,{envMapIntensity:forest?.633:pool?.793:.649})
 const wave=oceanNoise()
 wave.colorSpace=T.NoColorSpace
 let uniforms
 let clock={value:0}
 let s=forest?.487:pool?.223:.793
 let sun=w.sun.position.clone().sub(w.sun.target.position).normalize()
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{oceanNoise:{value:wave},tWater:clock,uStrength:{value:s},uSun:{value:sun},uSky:{value:w.scene.environment},uRotation:{value:w.scene.backgroundRotation.y}})
  Object.assign(shader.uniforms,uniforms,{uRiver:{value:forest?1:0},uPool:{value:pool?1:0}})
  shader.vertexShader='varying vec3 wpWater; varying vec4 reflectedUV; uniform mat4 uReflectionUV; uniform float tWater; uniform float uStrength;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vec2 loc=position.xy;
   transformed.z+=uStrength*(.016*sin(loc.x*.473+loc.y*.382+tWater*1.22)+.024*cos(loc.y*.471+tWater*.853));
   wpWater=(modelMatrix*vec4(transformed,1.)).xyz;
   reflectedUV=uReflectionUV*vec4(transformed,1.);
  `)
  shader.fragmentShader=`
   varying vec3 wpWater;
   varying vec4 reflectedUV;
   uniform sampler2D oceanNoise,uSky,uReflection,uDepthMap;
   uniform vec4 uDepthFrame;
   uniform float uRiver,uPool,uShow;
   uniform float tWater,uStrength,uRotation;
   uniform vec3 uSun;
  `+shader.fragmentShader.replace('#include <map_fragment>',`
   vec2 q=wpWater.xz;
   q+=vec2(.72*sin(q.y*.36+q.x*.07),.63*sin(q.x*.53+q.y*.092));
   vec3 seaA=texture2D(oceanNoise,q*.024+vec2(.0073,.017)*tWater).rgb;
   vec3 seaB=texture2D(oceanNoise,q*.067+vec2(.013,-.027)*tWater).rgb;
   vec3 seaC=texture2D(oceanNoise,q.yx*.144+vec2(-.025,.018)*tWater).rgb;
   vec2 nWater=(seaA.xy-.5)*.287+(seaB.xy-.5)*.171+(seaC.xy-.5)*.106;
   float waves=seaA.b*.401+seaB.b*.34+seaC.b*.259;
   vec2 streamCoords=(wpWater.xz-uDepthFrame.xy)/uDepthFrame.zw;
   float inBounds=step(0.,min(streamCoords.x,streamCoords.y))*step(max(streamCoords.x,streamCoords.y),1.);
   float depth=mix(1.,texture2D(uDepthMap,streamCoords).r,(1.-uPool)*inBounds);
   float shallows=1.-smoothstep(.021,.694,depth);
   float canal=(1.-uPool)*(1.-uRiver);
   vec3 shore=mix(vec3(.146,.548,.451),vec3(.072,.323,.219),uRiver);
   shore=mix(shore,vec3(.107,.145,.121),canal);
   diffuseColor.rgb=mix(diffuseColor.rgb,shore,shallows*.83);
   float foam=smoothstep(.52,.831,waves)*(1.-smoothstep(.015,.124,depth));
   diffuseColor.rgb+=foam*vec3(.569,.693,.687);
   diffuseColor.rgb*=vec3(.794,.947,1.057)*(.781+.569*waves);
  `).replace('#include <normal_fragment_maps>',`
   #include <normal_fragment_maps>
   vec3 Nwater=normalize(vec3(nWater.x*uStrength,1.,nWater.y*uStrength));
   normal=normalize(mat3(viewMatrix)*Nwater);
  `).replace('#include <opaque_fragment>',`
   vec3 eyeDir=normalize(cameraPosition-wpWater);
   vec3 reflectedRay=reflect(-eyeDir,Nwater);
   vec2 sampleUv=vec2(fract((atan(reflectedRay.z,reflectedRay.x)+uRotation)/6.2831853+.5),asin(clamp(reflectedRay.y,-1.,1.))/3.1415926+.5);
   vec3 reflectedColor=textureLod(uSky,sampleUv,1.).rgb;
   reflectedColor=mix(reflectedColor,vec3(.039,.132,.093)*(.638+.723*seaB.x),uRiver);
   vec2 refcoord=reflectedUV.xy/max(.0001,reflectedUV.w);
   refcoord+=uStrength*nWater*(.147+.191/(1.+abs(reflectedUV.w)));
   vec2 edge=smoothstep(.0,.083,min(refcoord,vec2(1.)-refcoord));
   float visible=edge.x*edge.y*uShow;
   vec3 detail=texture2D(uReflection,refcoord).rgb;
   reflectedColor=mix(reflectedColor,detail*vec3(.813,.896,.982),visible);
   float glint=pow(max(.0,dot(normalize(uSun),reflectedRay)),212.);
   float fresnel=mix(.166,.27,uRiver)+.066*canal+.616*pow(clamp(1.-dot(eyeDir,Nwater),0.,1.),2.671);
   vec3 waterBody=mix(outgoingLight,outgoingLight*vec3(.43,.547,.592)+vec3(.007,.048,.049),uRiver);
   waterBody=mix(waterBody,waterBody*vec3(.77,.756,.682)+vec3(.008,.009,.008),canal);
   outgoingLight=mix(waterBody,reflectedColor*vec3(.82,.931,.993),fresnel);
   outgoingLight+=glint*vec3(2.34,1.782,1.112)*uStrength*(1.-.789*uRiver);
   #include <opaque_fragment>
  `)
 }
 const surface=mesh(w.live,new T.PlaneGeometry(width,depth,pool?10:forest?74:145,pool?8:forest?91:125),material,x,y,z)
 surface.rotation.x=-PI/2;surface.castShadow=false
 uniforms=pool?{uShow:{value:0},uReflection:{value:wave},uReflectionUV:{value:new T.Matrix4()},uDepthMap:{value:wave},uDepthFrame:{value:new T.Vector4(0,0,1,1)}}:
  {...reflectedView(w,surface,forest),...shoreDepth(w,forest)}
 w.tick((t,dt)=>clock.value=t)
 return surface
}
export function surf(w,x,z,length,angle,thickness=1.3,phase=0){
 const surface=grid(54,4,(u,v)=>{
  const a=(u-.5)*length,k=(v-.5)*thickness+noise(u*11,phase)*thickness*.21
  let p=[x+a*Math.cos(angle)-k*Math.sin(angle),w.waterLevel+.021,z+k*Math.cos(angle)+a*Math.sin(angle)]
  return {p,uv:[u*length/4.711+phase,v]}
 },true)
 const foam=tile('foam',(c,w,h)=>{
  const pixels=c.createImageData(w,h)
  for(let j=0,i=0;j<h;j++)for(let k=0;k<w;k++){
   let a=fbm(k*.083,j*.147)
   let t=j/h
   const alpha=saturate(Math.sin(PI*t)*(.41+a*.74-.111)+.48*smooth((t-.2)*11)*smooth((.29-t)*24))
   pixels.data[i++]=222;pixels.data[i++]=253;pixels.data[i++]=248;pixels.data[i++]=alpha*245
  }
  c.putImageData(pixels,0,0)
 },256,96)
 let m=flat(0xf0faf6,{map:foam,transparent:true,opacity:.55,depthWrite:false})
 const o=mesh(w.live,surface,m)
 w.tick((t)=>{
  let f=.185*Math.sin(t*1.15+phase)
  o.position.x=-f*Math.sin(angle);o.position.z=f*Math.cos(angle)
  m.opacity=.48+.178*Math.cos(t*1.38+phase)
 })
}

// Wrap the photographed environment in a sky that fades the two longitudes
// together at the join. The rendering distance never clips a corner of the ocean.
export function sky(w){
 const inner=w.scene.background
 const lagoon=w.zone===1
 const m=new T.ShaderMaterial({
  side:T.BackSide,depthTest:true,depthWrite:false,toneMapped:false,fog:false,
  uniforms:{day:{value:inner},angle:{value:w.scene.backgroundRotation.y},amount:{value:w.scene.backgroundIntensity},shore:{value:lagoon?1:0},haze:{value:w.scene.fog.color}},
  vertexShader:`
  varying vec3 way;
  void main(){
   way=position;
   vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
   gl_Position=p.xyww;
  }`,
  fragmentShader:`
  varying vec3 way;
  uniform sampler2D day;
  uniform float angle,amount,shore;
  uniform vec3 haze;
  void main(){
   vec3 ray=normalize(way);
   float u=fract((atan(ray.z,ray.x)+angle)/6.2831853+.5);
   float v=asin(clamp(ray.y,-1.,1.))/3.1415926+.5;
   vec3 color=textureLod(day,vec2(u,v),0.).rgb;
   float d=min(u,1.-u);
   if(d<.058){
    vec3 pair=textureLod(day,vec2(1.-u,v),0.).rgb;
    color=mix(color,pair,.5*(1.-smoothstep(0.,.058,d)));
   }
   color*=amount;
   float horizon=1.-smoothstep(-.123,-.017,ray.y);
   color=mix(color,haze,shore*horizon);
   gl_FragColor=vec4(color,1.);
   #include <colorspace_fragment>
  }`
 })
 const dome=new T.Mesh(new T.SphereGeometry(1,42,25),m)
 dome.frustumCulled=false;dome.renderOrder=-9999
 w.live.add(dome)
 w.scene.background=null
}
