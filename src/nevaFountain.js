import * as T from 'three'
import {C,TAU,V,cyl,mat,mesh,oval,pack,plane,rng,textured} from './geo'
import {circ,curved,metal,profile,tile} from './details'
import {loadCharacter} from './worldActors'
import {WALK} from './nevaPlan'
import {centred,scuff} from './nevaSigns'

const cx=9.76,cz=31.81
const water=.433,lip=.533,top=1.339
function froth(w,g){
 const n=314
 const pos=new Float32Array(n*3),aura=new Float32Array(n*4)
 const next=rng(4315)
 for(let i=0;i<n;i++){
  const a=(i%8)*TAU/8
  const speed=.741+next()*1.631
  const u=i*3
  pos[u]=1.171*Math.sin(a)
  pos[u+1]=water
  pos[u+2]=1.171*Math.cos(a)
  aura.set([speed,next(),.041+next()*.161,next()*TAU],i*4)
 }
 const buffer=new T.BufferGeometry()
 buffer.setAttribute('position',new T.BufferAttribute(pos,3))
 buffer.setAttribute('burst',new T.BufferAttribute(aura,4))
 const clock={value:0}
 const m=new T.ShaderMaterial({
  uniforms:{clock},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`
   uniform float clock;
   attribute vec4 burst;
   varying float intensity;
   void main(){
    vec3 p=position;
    float age=fract(burst.y+clock*burst.x);
    p.y+=4.*burst.z*age*(1.-age);
    p.xz+=vec2(sin(burst.w),cos(burst.w))*age*.162;
    vec4 q=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*q;
    gl_PointSize=clamp((.981-.709*age)*(5.+161.*burst.z)/max(.2,-q.z),1.,11.);
    intensity=.521*(1.-age);
   }`,
  fragmentShader:`
   varying float intensity;
   void main(){
    vec2 d=gl_PointCoord*2.-1.;
    float alpha=pow(max(0.,1.-dot(d,d)),2.)*intensity;
    gl_FragColor=vec4(.724,.936,1.,alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 })
 const drops=new T.Points(buffer,m)
 g.add(drops)
 const basin=mat(0x437775,.167,.344,{depthWrite:false,transparent:true,opacity:.801,side:T.DoubleSide})
 basin.onBeforeCompile=s=>{
  s.uniforms.clock=clock
  s.vertexShader='varying vec2 vBath;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vBath=position.xz;
  `)
  s.fragmentShader='varying vec2 vBath; uniform float clock;\n'+s.fragmentShader.replace('#include <normal_fragment_maps>',`
   #include <normal_fragment_maps>
   float radius=length(vBath);
   float a=floor(atan(vBath.x,vBath.y)*1.27324+.5)*.785398;
   vec2 q=vBath-1.171*vec2(sin(a),cos(a));
   float r=length(q);
   float foam=(1.-smoothstep(.021,.172,r))*(.859+.137*sin(clock*37.+a*8.));
   float ripples=sin(r*69.-clock*8.35)*(1.-smoothstep(.031,.55,r));
   vec2 wave=normalize(q+vec2(.0001))*ripples*.139+.039*vec2(sin(24.*vBath.x+11.*vBath.y+clock*1.24),cos(33.*vBath.y-clock*1.521));
   normal=normalize(normal+mat3(viewMatrix)*vec3(wave.x,.0,wave.y));
  `).replace('#include <opaque_fragment>',`
   outgoingLight+=foam*vec3(.92,1.18,1.41)+.081*max(0.,ripples);
   #include <opaque_fragment>
  `)
 }
 basin.customProgramCacheKey=()=>'Fontanka'
 // Use a unit-height cylinder in local metres so that individual impact
 // points line up with the eight outlets in the upper bowl.
 const pool=mesh(g,new T.CylinderGeometry(1.512,1.51,.008,72),basin,0,water,0)
 pool.castShadow=false
 w.tick(t=>clock.value=t)
 const jet=mat(0xc1dacf,.106,.333,{transparent:true,opacity:.683,depthWrite:false,side:T.DoubleSide})
 jet.onBeforeCompile=s=>{
  s.uniforms.clock=clock
  s.vertexShader='varying float vDrop;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vDrop=position.y;
  `)
  s.fragmentShader='varying float vDrop; uniform float clock;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   float t=vDrop*59.+clock*37.;
   diffuseColor.a*=.82+.171*sin(t)+.067*cos(1.77*t);
   outgoingLight+=max(0.,cos(t*1.154))*.283;
   #include <opaque_fragment>
  `)
 }
 jet.customProgramCacheKey=()=>'FontankaJets'
 for(let i=0;i<8;i++){
  let a=i*TAU/8
  const path=[]
  for(let k=0;k<=15;k++){
   const t=k/15,d=.572+.61*t
   path.push([Math.sin(a)*d,1.306+t*.209-t*t*1.131,Math.cos(a)*d])
  }
  curved(g,path,t=>.0186-.0094*t,jet,22,6)
 }
}
function plate(){
 const map=tile('neva/fountain/plaque',(c,W,H)=>{
  c.fillStyle='#294038';c.fillRect(0,0,W,H)
  c.strokeStyle='#cfaa6f';c.lineWidth=4
  c.strokeRect(16,14,W-32,H-28)
  centred(c,'САДОВЫЙ ФОНТАН',W*.5,55,W*.847,43,'#e2c187','Georgia','bold',true)
  centred(c,'«Горлинки»',W*.5,139,W*.842,81,'#f6cf75','Georgia','bold')
  centred(c,'1912',W*.5,209,W*.421,37,'#d3c19b','Georgia','bold',true)
  scuff(c,W,H,883,.314)
 },768,256)
 return mat(0xffffff,.391,.367,{map})
}
export function fountain(w,m){
 const g=w.chunk(cx,WALK,cz)
 g.name='Садовый фонтан «Горлинки»'
 const granite=textured('granite_tile_03',0xcab9a6,.346,.427)
 const dark=textured('granite_tile_03',0x928679,.54,.294)
 const edge=textured('white_sandstone_blocks_02',0xbaa998,.497,.526)
 const bronze=metal(0x618175,.372,.621)
 const olive=metal(0x45554a,.426,.684)
 const worn=metal(0xbaa168,.367,.694)
 const gold=metal(0xe7a549,.31,.792)
 const bottom=textured('cobblestone_square',0x719795,.619,.491)
 // Polished basin and turned bronze stem, in local elevation above pavement.
 profile(g,0,0,0,[[1.772,.005],[1.772,.13],[1.731,.174],[1.659,.174],[1.641,.214],[1.627,.216],[1.629,.439],[1.681,.456],[1.689,.488],[1.654,lip],[1.513,lip],[1.483,.487],[1.483,.13]],granite,84)
 circ(g,0,.219,0,1.635,.023,dark,84)
 circ(g,0,.461,0,1.658,.013,edge,84)
 cyl(g,0,.109,0,1.513,.086,bottom,84)
 profile(g,0,0,0,[[.519,.132],[.497,.475],[.49,.524],[.458,.557],[.418,.574],[.401,.657],[.313,.701],[.276,.731],[.193,.743],[.164,.842],[.157,1.071],[.223,1.119],[.247,1.144],[.344,1.159],[.489,1.241],[.547,1.244],[.584,1.269],[.584,1.31],[.573,top],[.541,top],[.512,1.319],[.483,1.285],[.185,1.272],[.158,1.304],[.158,1.382],[.187,1.403],[.187,1.429],[0,1.429]],bronze,54)
 for(let [r,y,t] of [[.501,.469,.014],[.309,.699,.019],[.193,.772,.016],[.18,1.063,.019],[.363,1.191,.017],[.562,1.262,.013],[.571,1.326,.012],[.187,1.405,.012]]){
  circ(g,0,y,0,r,t,worn,47)
 }
 for(let i=0;i<18;i++){
  const a=i*TAU/18
  const x=Math.sin(a),z=Math.cos(a)
  curved(g,[[.314*x,.653,.314*z],[.231*x,.741,.231*z],[.168*x,.854,.168*z],[.172*x,1.034,.172*z],[.437*x,1.182,.437*z],[.471*x,1.231,.471*z]],u=>.013+.016*Math.sin(u*Math.PI)**2,olive,14,5)
 }
 for(let i=0;i<8;i++){
  let a=i*TAU/8
  const x=Math.sin(a),z=Math.cos(a)
  oval(g,.574*x,1.299,.574*z,.053,.037,.054,worn)
 }
 cyl(g,0,1.307,0,.536,.008,metal(0x5c8c84,.201,.367),56)
 plane(g,0,.199+ .102,1.647,.579,.193,plate())
 for(let s of [-1,1])for(let u of [-1,1])oval(g,.256*s,.302+.074*u,1.652,.008,.008,.007,worn)
 pack(g)
 // The same town pigeon used by the street characters, cast in bronze.
 loadCharacter(w,'pigeon',source=>{
  source.traverse(o=>{
   if(!o.isMesh)return
   let model=mesh(g,o.geometry,metal(0x90804c,.384,.723))
   model.scale.setScalar(.339)
   model.position.set(0,1.419+.339*.877126,-.027)
   model.rotation.y=-.664
  })
 })
 froth(w,g)
 w.darkenStreet(cx,cz,2.827,2.681,.659,1.12,1.12)
 w.hit(cx,WALK+water*.5,cz,2.89,water,2.89)
 w.hit(cx,WALK+.826,cz,.429,1.57,.429)
 function rim(r,y,th,steps,name){
  for(let j=0;j<steps;j++){
   const a=(j+.5)*TAU/steps,d=r*Math.PI/steps
   const x=cx+Math.sin(a)*r,z=cz+Math.cos(a)*r
   const dx=d*Math.cos(a),dz=-d*Math.sin(a)
   const support=y===lip?y:th
   w.hit(x,WALK+y-support*.5,z,2*Math.abs(dx)+th,support,2*Math.abs(dz)+th)
   w.perch([x-dx,WALK+y,z-dz],[x+dx,WALK+y,z+dz],name)
  }
 }
 rim(1.589,lip,.163,24,'Бортик фонтана')
 rim(.546,top,.103,14,'Чаша фонтана')
 w.tick((t,dt,s,p)=>g.visible=(p.x-cx)**2+(p.z-cz)**2+(p.y-WALK)**2<108*108)
}
