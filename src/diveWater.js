import * as T from 'three'
import {V,C,PI,TAU,grid,mesh,mat,flat,tex,textured,group,box,block,ring,rod,pipe,plane,cyl,oval,pack,glow,rng,ao} from './geo'
import {glass,clamp,curve,blend,wrap} from './diveRules'
import {aerators,pump,jetAt} from './diveSound'
import {backdropMap} from './diveMaterials'
const {cos,sin,abs,pow,hypot}=Math

function skin(g,time){
 const m=new T.ShaderMaterial({
  uniforms:{wave:{value:backdropMap()},t:time},side:T.DoubleSide,
  vertexShader:`
   varying vec3 vPos;
   void main(){
    vPos=(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   varying vec3 vPos;
   uniform sampler2D wave;uniform float t;
   void main(){
    vec2 a=vPos.xz;
    float u=.066*sin(a.x*1.14+t*.851)+.134*sin(a.y*1.05+t*.61);
    vec3 caustic=texture2D(wave,a*.042+vec2(.0134,-.014)*t+u*.021).rgb;
    vec3 glints=texture2D(wave,a.yx*.049+vec2(-.024,.0271)*t+caustic.g*.022).rgb;
    vec3 eye=normalize(cameraPosition-vPos);
    vec3 normal=normalize(vec3(u,-1.,(glints.b-.38)*.43));
    float face=clamp(dot(eye,normal),0.,1.);
    float edge=.283+.726*pow(1.-face,1.711);
    float highlight=pow(max(0.,dot(eye,normalize(vec3(.421,-.876,-.521)))),21.);
    vec3 blue=mix(vec3(.146,.659,.698),vec3(.024,.218,.268),edge);
    float flash=caustic.r+.473*glints.r+.345*glints.g;
    vec3 color=blue+flash*vec3(.142,.314,.298)+(.214+flash+.913*glints.b)*highlight;
    float mist=1.-exp(-.00167*dot(cameraPosition-vPos,cameraPosition-vPos));
    gl_FragColor=vec4(mix(color,vec3(.017,.143,.161),mist),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 })
 const o=plane(g,0,glass.y,0,55.8,17.92,m)
 o.rotation.x=PI*.5;o.castShadow=o.receiveShadow=false
}
function shafts(g,time){
 const r=rng(34651),geo=new T.BufferGeometry(),pos=[],uv=[],phase=[]
 for(let i=0;i<36;i++){
  const x=r()*53-26.5,z=r()*13.61-6.843
  const w=.41+r()**3*3.272,off=r()*TAU
  for(const [u,v]of [[0,0],[1,0],[0,1],[1,0],[1,1],[0,1]]){
   const f=(u-.5)*w*(1.84-v)
   pos.push(x+f+(1-v)*(3.124+.244*cos(z)),v*15.96+.593,z+f*.251+(1-v)*1.639)
   uv.push(u,v);phase.push(off)
  }
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setAttribute('phase',new T.Float32BufferAttribute(phase,1))
 const m=new T.ShaderMaterial({
  uniforms:{t:time},transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`
   attribute float phase;uniform float t;
   varying vec2 vUv;varying float vPhase;varying float range;
   void main(){
    vec3 p=position;
    p.x+=sin(t*.583+phase*1.537)*(.18+.292*(1.-uv.y));
    vUv=uv;vPhase=phase;
    vec4 mv=modelViewMatrix*vec4(p,1.);
    range=-mv.z;gl_Position=projectionMatrix*mv;
   }`,
  fragmentShader:`
   varying vec2 vUv;varying float vPhase;varying float range;uniform float t;
   void main(){
    float x=vUv.x;
    float widen=4.*x*(1.-x);
    float veil=widen*widen*smoothstep(.03,.873,vUv.y);
    float ripple=.72+.236*sin(t*.891+vPhase)+.08*cos(4.1*x+vPhase+t*.73);
    float fade=smoothstep(.35,2.1,range)*(1.-smoothstep(8.,29.,range));
    gl_FragColor=vec4(vec3(.364,.728,.712),.057*veil*ripple*fade);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 })
 m.forceSinglePass=true
 const o=mesh(g,geo,m);o.castShadow=false
}
function motes(parent,time,size,count,type,seed){
 const random=rng(seed),p=[],bits=[],geo=new T.BufferGeometry()
 for(let i=0;i<count;i++){
  if(type===0)p.push((random()-.5)*54.33,.291+random()*15.961,(random()-.5)*16.993)
  if(type===1){
   const [x,z,r]=aerators[i%aerators.length]
   p.push(x+r*.719*(random()-.5),.847,z+r*.689*(random()-.5))
  }
  if(type===2)p.push((i%2?1:-1)*.565,-.038,.763)
  if(type===3)p.push(20.64,8.489+(random()-.5)*1.23,-4.01+(random()-.5)*1.192)
  bits.push(random(),random(),random(),random())
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
 geo.setAttribute('params',new T.Float32BufferAttribute(bits,4))
 const rate={value:1}
 const m=new T.ShaderMaterial({
  uniforms:{t:time,pixels:size,rate},defines:{MODE:type},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`
   attribute vec4 params;
   uniform float t;uniform float pixels;uniform float rate;
   varying float opacity;
   void main(){
    vec3 p=position;float g=0.;float point=1.;
    #if MODE == 0
     p.x+=.277*sin(p.y+t*.276+params.y);
     p.y+=.243*sin(p.z+t*.454+params.w);
     p.z+=.124*sin(p.x*2.+t*.617+params.z);
     point=.006+.026*params.x*params.x;
     opacity=.138+.276*pow(.5+.5*cos(params.z*54.+t*1.943),3.);
    #elif MODE == 1
     g=fract(params.x+t*(.118+.136*params.y));
     p.y+=g*15.84;
     p.x+=(.069+.332*g)*sin(g*19.4+params.w*34.);
     p.z+=(.079+.379*g)*cos(g*16.1+params.z*27.);
     point=.03+(.096+.067*g)*params.y*params.y;
     opacity=.763*smoothstep(.0,.063,g)*(1.-smoothstep(.897,1.,g));
    #elif MODE == 2
     g=fract(params.x+t*(.871+.738*params.y));
     p.z+=g*(.728+rate*1.521);
     p.x+=(params.y-.5)*(.24+.54*g);
     p.y+=(params.w-.5)*(.24+.71*g)+g*g*.538;
     point=.018+.06*params.z;
     opacity=.579*rate*smoothstep(.0,.13,g)*(1.-smoothstep(.5,.91,g));
    #else
     g=fract(params.w+t*(.232+.231*params.y));
     p.x-=g*13.408;
     p.y+=.36*sin(t*.821-g*6.112)+g*(params.z-.36)*3.411;
     p.z+=.632*sin(t*.747+g*3.692)+g*(params.y-.5)*3.13;
     point=.032+.092*params.x;
     opacity=.531*smoothstep(.0,.12,g)*(1.-smoothstep(.434,1.,g))*(.548+.417*rate);
    #endif
    vec4 mv=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*mv;
    gl_PointSize=clamp(point*pixels*projectionMatrix[1][1]/max(.316,-mv.z),1.2,46.);
    opacity*=smoothstep(.16,1.236,-mv.z)*(1.-smoothstep(6.39,23.41,-mv.z));
   }`,
  fragmentShader:`
   varying float opacity;
   void main(){
    vec2 p=gl_PointCoord*2.-1.;
    float r=length(p);
    if(r>1.)discard;
    #if MODE==0
     float a=1.-smoothstep(.08,1.,r);
    #else
     float a=.052+.737*(1.-smoothstep(.023,.223,abs(r-.816)))+1.-smoothstep(.09,.41,length(p+vec2(.274,.368)));
    #endif
    gl_FragColor=vec4(.646,.928,1.,a*opacity);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 })
 const o=new T.Points(geo,m);o.frustumCulled=false;parent.add(o)
 return rate
}
export function hullWake(root,time,pixels){
 const rate=motes(root,time,pixels,176,2,321)
 return u=>{rate.value=clamp(abs(u.rpm)/3.879,.021,1.338)}
}
export function lightWater(g,world,canvas,low){
 const time={value:0},pixels={value:canvas.height*.536}
 g.background=C(0x256e76)
 g.fog=new T.FogExp2(0x246976,.0417)
 g.environment=world.scene.environment
 g.environmentIntensity=.427
 const hemi=new T.HemisphereLight(0xc3ebee,0x457775,1.137)
 const sun=new T.DirectionalLight(0xfff3d9,2.336)
 sun.position.set(-11.343,28.17,6.163)
 sun.castShadow=!low
 sun.shadow.mapSize.set(1536,1024)
 Object.assign(sun.shadow.camera,{left:-29,right:29,top:16,bottom:-17,near:.71,far:69})
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.021;sun.shadow.bias=-.000143
 const rim=new T.DirectionalLight(0x68d9f9,.913)
 rim.position.set(6.718,3.719,-11.717)
 const beam=new T.SpotLight(0xffe6aa,33.271,9.914,.526,.736,1.642)
 const flood=new T.PointLight(0xffc48a,4.619,6.811,1.841)
 flood.position.set(3.21,3.428,.041)
 g.add(hemi,sun,rim,beam,beam.target,flood)
 skin(g,time);shafts(g,time)
 motes(g,time,pixels,low?1654:3172,0,732183)
 motes(g,time,pixels,low?321:642,1,411671)
 const spray=motes(g,time,pixels,low?153:293,3,11831)
 return {time,pixels,
  update(d,u,t,now){
   time.value=t
   pixels.value=canvas.height*.527
   const [x,y,z]=u.q,dx=-sin(u.yaw),dz=-cos(u.yaw)
   beam.position.set(x+.622*dx,y-.067,z+.622*dz)
   beam.target.position.set(x+6.781*dx,y-.861+4*u.tilt,z+6.781*dz)
   beam.intensity=31.637+1.441*sin(t*7.71)
   spray.value=clamp(jetAt([17.1,8.47,-3.992],t,d.hard)*.223)
  },
  dispose(){sun.shadow.dispose()}
 }
}
