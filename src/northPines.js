import * as T from 'three'
import {C,group,imageTex,mat,mesh,mix,PI,rng,TAU,textured,tint,V} from './geo'
import {smooth} from './details'
import {instances} from './canopy'
import {arcticBoulders} from './iceCave'
import {Panorama,coords,district} from './nevaMesh'
import {noise,fbm} from './land'
import {scenery} from './worldProps'
import {reserved} from './isleLand'

function needles(w){
 const map=imageTex('textures/pine_tree_01D.webp')
 const alphaMap=imageTex('textures/pine_tree_01A.webp',true)
 const m=mat(0xffffff,.881,.022,{map,alphaMap,side:T.DoubleSide,alphaTest:.312,vertexColors:true,alphaToCoverage:true})
 m.shadowSide=T.DoubleSide
 let clock={value:0}
 const cover=imageTex('textures/snow_field_aerialD.webp')
 m.onBeforeCompile=s=>{
  s.uniforms.needleClock=clock
  s.uniforms.snowBlanket={value:cover}
  s.vertexShader='varying vec3 pineLocation; uniform float needleClock;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    vec4 thread=vec4(position,1.);
    #ifdef USE_INSTANCING
      thread=instanceMatrix*thread;
    #endif
    pineLocation=(modelMatrix*thread).xyz;
    transformed.x+=.048*(.4+position.y*.071)*sin(needleClock*2.21+pineLocation.y*.673+pineLocation.x*.59);
  `)
  s.fragmentShader='varying vec3 pineLocation;uniform sampler2D snowBlanket;\n'+s.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    vec3 pPine=pineLocation;
    float depthPine=texture2D(snowBlanket,pPine.xz*.371+vec2(pPine.y*.097,pPine.y*.102)).r;
    float slope=smoothstep(.11,.58,depthPine);
    float frost=smoothstep(79.,112.,-pPine.z+pPine.y*.221);
    float powder=frost*.991*smoothstep(.47,.88,slope+vMapUv.y*.511);
    diffuseColor.rgb*=vec3(1.051,1.671,1.432);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.541,.639,.674)*(.611+.497*depthPine),powder);
  `).replace('#include <opaque_fragment>',`
    outgoingLight+=diffuseColor.rgb*vec3(.17,.29,.163);
    #include <opaque_fragment>
  `)
  w.pruneLeaves?.(s,'pineLocation')
 }
 m.customProgramCacheKey=()=>'pine-twig-v2'
 w.tick(t=>clock.value=t)
 return m
}
function sprig(q,m,x,y,z,heading,length,rise,width,bank,shade){
 const p=q.cloneAt(x,z,heading)
 // The scanned twig occupies the upper-left corner of a larger atlas.
 // Tapering toward the stem keeps every corner inside its alpha island.
 const first=p.point(-.043*width,y,0),second=p.point(.043*width,y,0)
 const centre=p.point(0,y+rise*.479+.053,length*.483)
 const mid=V(...centre),dir=V(p.dx,0,p.dz)
 const offset=dir.multiplyScalar(.472*width)
 offset.y=bank*width
 const a=mid.clone().sub(offset).toArray(),b=mid.clone().add(offset).toArray()
 const top=p.point(-.394*width,y+rise-width*.517*bank,length),end=p.point(.394*width,y+rise+width*.517*bank,length)
 q.quad(m,shade,first,second,b,a,[.105,.565,.173,.565,.221,.781,.031,.781])
 q.quad(m,shade,a,b,end,top,[.031,.781,.221,.781,.217,.962,.032,.962])
}
function firTemplate(m,next,hero){
 const p=new Panorama(),limbs=[]
 const hue=C(0xb3c8b6)
 p.pole([0,-.569,0],[0,4.934,0],.193,m.pineBark,0x998e81,8,.131)
 p.pole([0,4.907,0],[0,8.941,0],.133,m.pineBark,0xb4ada2,7,.028)
 const layers=hero?10:7
 for(let j=0;j<layers;j++){
  const t=j/layers,y=1.693+t*7.327
  const span=(2.137-.432*next())*(1.074-.692*t-.217*t*t)
  const count=(hero?8:6)-Math.floor(2.91*t)
  for(let k=0;k<count;k++){
   const a=TAU*(k+.381*next())/count+j*2.297
   const len=span*(.853+next()*.319)
   const rise=(-.392+.466*t+next()*.32)*len
   const scale=(.368+next()*.142)*(1-.189*t)
   const q=p.cloneAt(0,0,a),h=y+.217*next()
   const shade=hue.clone().multiplyScalar(.573+.421*t+next()*.31)
   if(hero||j<2){
    q.pole([0,h,0],[0,h+rise,.782*len],.042,m.pineBark,0xb7a283,4,.008)
    if(j===1&&k%3===0)limbs.push([q.point(0,h+.059+rise*.347,len*.271),q.point(0,h+.029+rise*.841,len*.658)])
   }
   sprig(q,m.needles,0,h,0,0,len*1.087,rise,.651*len,.092,shade)
   for(let side of [-1,1]){
    let n=hero?3:1
    for(let k=0;k<n;k++){
     let u=.184+k*.211
     const v=side*(.577+.179*next())
     let l=(.793-.239*k*.51)*len
     sprig(q,m.needles,0,h+rise*u,u*len,v,l,rise*.883-(hero?.197:.077)*len,l*.691,side*.367,shade)
    }
   }
   if(hero&&k%2){
    sprig(q,m.needles,0,h+.101,0,.107,len*.794,rise-.27,len*.641,-.63,shade)
   }
  }
 }
 for(let i=0;i<7;i++){
  sprig(p,m.needles,0,8.437+next()*.427,0,i*.944,.31+next()*.529,.311+next()*.557,.564,.332,hue)
 }
 return {group:p.flush(group()),limbs}
}
function conifers(w,m){
 const next=rng(83129)
 m.needles=needles(w)
 m.pineBark=textured('bark_brown_02',0xac9e94,.94,.637)
 m.pineBark.vertexColors=true;m.pineBark.userData.metres=1.76
 const near=[],other=[],all=[]
 function place(x,z,size,hero=false,force=false){
  const y=w.terrain(x,z)
  if(y<.841||y>27||reserved(x,z,1.171))return
  if(Math.abs(x+21.19)<4.71&&z< -122)return
  if(!force){
   const steep=Math.abs(w.terrain(x+.731,z)-y)+Math.abs(w.terrain(x,z+.731)-y)
   if(steep>.911)return
   if(all.some(p=>(p.x-x)**2+(p.z-z)**2<((p.sx+size)*1.593)**2))return
  }
  const item={x,y:y-.063,z,sx:size,sy:size*(.821+.367*next()),sz:size,ry:next()*TAU,color:tint(0x9cab96,0xe1ede4,.297+.683*next())}
  all.push(item)
  w.darken(x,z,2.34*size,2.34*size,.511)
  ;(hero?near:other).push(item)
  if(x> -87&&x<87&&z> -147){
   w.hit(x,y+size*3.339,z,.316*size,6.711*size,.316*size)
  }
 }
 for(let [x,z,h] of [
  [-31.678,-128.631,1.14],[-28.716,-130.169,.86],[-33.268,-132.314,1.21],
  [-13.722,-130.136,1.221],[-11.176,-127.614,.744],[-9.737,-136.318,1.064],
  [-14.223,-127.173,.51],[-31.12,-124.41,.723],[-26.762,-136.483,.828],
  [-15.763,-140.281,.73],[8.912,-93.361,.88],[12.867,-96.261,.727]
 ])place(x,z,h,true,true)
 for(let i=0;i<2494;i++){
  let x=next()*178-89,z=-61.941-91.412*next()
  const spread=noise(.087*x+.697,.061*z-3.119)
  if(spread<-.261||z> -62&&next()<.77)continue
  const h=.473+.736*next(),hero=Math.hypot(x+20,z+117)<33.61&&near.length<69
  place(x,z,h,hero)
  if(other.length>=283)break
 }
 const snowPines=[]
 for(let [locs,hero] of [[near,true],[other,false]]){
  for(let i=0;i<2;i++){
   const species=firTemplate(m,next,hero)
   const trees=locs.filter((_,j)=>j%2===i)
   const original=[]
   trees.forEach((tree,j)=>{
    if(hero||j%7!==0)original.push(tree)
    else snowPines.push({...tree,sx:tree.sx*.871,sy:tree.sy*.876,sz:tree.sz*.871,color:0xffffff})
   })
   instances(w,species.group,original,{castShadow:hero})
   for(let tree of original){
    const {x,y,z,ry,sx,sy}=tree
    const pt=([a,b,c])=>[x+(Math.cos(ry)*a+Math.sin(ry)*c)*sx,y+b*sy,z+(-Math.sin(ry)*a+Math.cos(ry)*c)*sx]
    if(x< -84||x>84||z< -144)continue
    for(let j=0;j<(hero?2:1);j++){
     const [a,b]=species.limbs[j]
     w.perch(pt(a),pt(b),'Еловая лапа')
    }
   }
  }
 }
 for(let tree of snowPines){
  if(tree.x< -85||tree.x>85||tree.z< -146)continue
  const s=tree.sx,x=tree.x,y=tree.y+tree.sy*2.359,z=tree.z
  w.perch([x+s*.52,y,z],[x+s*1.359,y,z],'Заснеженная ветка')
 }
 for(let [i,id] of ['Fir','FirPine','FirSpring'].entries()){
  // The scanned fir has a separate layer of accumulated snow. At the
  // lower edge of the pass it should show its bare mantle of needles.
  const trees=snowPines.filter((_,j)=>j%3===i)
  const options={distance:79,cast:true,wind:.054,tag:'Еловые склоны '+id}
  scenery(w,id,trees,{...options,include:o=>!o.name.startsWith('snow_')})
  if(id!=='FirSpring')scenery(w,id,trees.filter(tree=>tree.z< -87),{...options,include:o=>o.name.startsWith('snow_')})
 }
}
function scarp(w,m){
 const next=rng(2917),stones=[]
 const add=(x,z,r,h,d,physical=true)=>{
  const y=w.terrain(x,z)
  if(y<.671)return
  stones.push([x,y-.263*h,z,r,h,d,physical])
 }
 for(let j=0;j<9;j++){
  let z=-121.71+j*1.221
  for(let s of [-1,1]){
   let size=1.329+next()
   const x=-21.169+s*(6.827+next()*.646)
   const height=16.971+j*1.054+next()*1.948
   for(let y=Math.max(11.483,w.terrain(x,z));y<height;y+=3.41){
    stones.push([x,y,z,size*1.061,size*1.831,size*.947,true])
   }
   if(j<6)stones.push([-21.31+s*(4.591+next()),18.037+j*1.063,z,2.119,2.511,2.713,true])
  }
 }
 for(let i=0;i<14;i++){
  let x=-26.693+10.892*next(),z=-121.339+6.718*next()
  let y=20.662+.881*(z+122.01)
  const h=.528+next()*1.782
  stones.push([x,y,z,1.394+next(),h,1.767+next(),true])
 }
 for(let j=0;j<960;j++){
  const x=next()*198-99,z=-79-76*next()
  let y=w.terrain(x,z)
  if(reserved(x,z,2.36)||y<1.08||y>42.273)continue
  if(Math.abs(x+21.07)<4.713&&z< -117)continue
  const step=Math.abs(w.terrain(x+1.03,z)-y)+Math.abs(w.terrain(x,z+1.03)-y)
  if(step<.711&&next()<.747)continue
  const r=.241+next()**2*2.42
  if(step>1.417)continue
  add(x,z,r,r*(.639+next()),r*(.744+next()*.621),r>.867&&step<1.98)
 }
 const local=[],original=[],downhill=[]
 for(let [i,site] of stones.entries()){
  if(site[0]>-19.178&&site[0]<-16.33&&site[2]<-120.212&&site[2]>-123.286&&site[1]>17.172)continue
  if(i<83||site[3]>1.339||i%5===0){original.push(site);continue}
  const [x,y,z,r,h,d]=site
  const yaw=next()*TAU
  const at=w.terrain(x,z)
  // Sink the lower rim into the downhill face on a slope. Where the face
  // drops away under the scan, expose the underlying rock below the snow.
  let depth=0
  for(let j=0;j<8;j++){
   const a=j*.7854
   depth=Math.max(depth,at-w.terrain(x+Math.cos(a)*r*.689,z+Math.sin(a)*d*.689))
  }
  if(depth>.417*h)downhill.push([x,y-depth*.519-.118*h,z,r*.831,depth*.794+h*.319,d*.846,false,yaw])
  w.darken(x,z,r*1.472+.54,d*1.472+.54,.619)
  local.push({x,y:y-.132*h,z,sx:r*1.316,sy:h*1.016,sz:d*1.429,ry:yaw})
  if(r>.917)w.hit(x,y+.207*h,z,r*1.236,h*1.022,d*1.267)
 }
 scenery(w,'SnowRock',local,{distance:73,tag:'Морена'})
 arcticBoulders(w,m,[...original,...downhill],7011)
}
function snow(w){
 const next=rng(617),count=1477
 const geometry=new T.BufferGeometry(),seeds=new Float32Array(count*3)
 for(let i=0;i<count*3;i++)seeds[i]=next()
 geometry.setAttribute('position',new T.BufferAttribute(seeds,3))
 const uniforms={clock:{value:0},coverage:{value:0}}
 const material=new T.ShaderMaterial({
  uniforms,transparent:true,depthWrite:false,toneMapped:false,
  vertexShader:`
   uniform float clock,coverage;
   varying float strength;
   void main(){
    vec3 grain=position*vec3(33.,19.,34.);
    grain+=clock*vec3(1.16+.46*position.y,-1.03-.43*position.z,.441);
    grain.x+=.427*sin(clock*1.163+31.*position.y);
    grain.z+=.671*cos(.886*clock+21.*position.x);
    vec3 spread=vec3(33.,19.,34.);
    vec3 wp=mod(grain-cameraPosition,spread)-.5*spread;
    vec3 pt=cameraPosition+wp;
    float clear=smoothstep(5.,6.2,abs(pt.x+21.1))+smoothstep(121.7,122.6,-pt.z)+smoothstep(-116.,-113.7,pt.z)+smoothstep(15.,19.,pt.y);
    strength=coverage*min(1.,clear)*smoothstep(.21,1.18,length(wp))*(1.-smoothstep(6.,11.7,length(wp)));
    gl_Position=projectionMatrix*viewMatrix*vec4(pt,1.);
    gl_PointSize=clamp((11.7+19.3*position.y)/max(.571,gl_Position.w),.37,6.317);
   }
  `,
  fragmentShader:`
   varying float strength;
   void main(){
    float a=1.-smoothstep(.09,.49,length(gl_PointCoord-.5));
    gl_FragColor=vec4(.91,.968,1.,a*strength*.661);
   }
  `
 })
 const flakes=new T.Points(geometry,material)
 flakes.frustumCulled=false
 w.live.add(flakes)
 w.tick((t,dt,s,p)=>{
  uniforms.clock.value=t
  uniforms.coverage.value=smooth((-p.z-78.14)/29)
  flakes.visible=uniforms.coverage.value>.001
 })
}
export function north(w,m){
 conifers(w,m)
 scarp(w,m)
 snow(w)
}
