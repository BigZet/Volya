// Curved sheets follow constant horizontal velocity and gravitational drop.
// Spray and aeration are drawn separately from the reflective pool below.
import * as T from 'three'
import {ao,block,box,C,canvasTex,cyl,flat,glow,grid,group,imageTex,label,lathe,mat,mesh,mix,oval,pack,PI,pipe,plane,ring,rng,rod,stitch,TAU,tex,textured,tint,V} from './geo'
import {circ,cloth,curved,disk,ease,grain,metal,nest,particles,profile,saturate,smooth,tile} from './details'
import {fbm,noise} from './land'
import {epiphyte,hangingVine} from './jungleWood'
import {spray} from './canopy'
import {stones} from './basin'

// Seamless three-scale noise field. The material samples different portions
// for froth, vapour, wet rock and small water ribbons.
export function turbulence(){
 return tile('swirl',(c,w,h)=>{
  const next=rng(153719)
  const pixels=c.createImageData(w,h)
  function octave(freqX,freqY){
   let a=Float32Array.from({length:freqX*freqY},next)
   return (u,v)=>{
    let x=u*freqX,y=v*freqY,i=Math.floor(x),j=Math.floor(y)
    let p=smooth(x-i),q=smooth(y-j)
    let i1=(i+1)%freqX,j1=(j+1)%freqY
    return mix(mix(a[j*freqX+i],a[j*freqX+i1],p),mix(a[j1*freqX+i],a[j1*freqX+i1],p),q)
   }
  }
  let oc=Array.from({length:6},(_,i)=>octave(4<<i,4<<i))
  let line=Array.from({length:5},(_,i)=>octave(21<<i,3<<i))
  for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++){
   let u=i/w,v=j/h
   let n0=oc[0](u,v),n1=oc[1](u,v),n2=oc[2](u,v),n3=oc[3](u,v)
   let n4=oc[4](u,v),n5=oc[5](u,v)
   let a=n0*.397+n1*.26+n2*.169+n3*.087+n4*.057+n5*.03
   let b=n1*.181+n2*.271+n3*.261+n4*.174+n5*.113
   let d=.431*line[0](u,v)+.277*line[1](u,v)+.167*line[2](u,v)+.089*line[3](u,v)+.036*line[4](u,v)
   pixels.data[k++]=a*255;pixels.data[k++]=b*255
   pixels.data[k++]=d*255;pixels.data[k++]=255
  }
  c.putImageData(pixels,0,0)
 },512)
}
const depthFog=`
 vec3 fogged(vec3 ink,vec3 worldPoint){
   float q=length(cameraPosition-worldPoint)*density;
   return mix(ink,haze,1.-exp(-q*q));
 }
`
function frame(w){
 const clock={value:0}
 w.tick(t=>clock.value=t)
 return {waterTex:{value:turbulence()},clock,haze:{value:w.scene.fog.color},density:{value:w.scene.fog.density}}
}
function veil(w,q,{x,y,z,width,forward,phi=0,seed=43,opacity=.84,offset=.11,phase=0}){
 const next=rng(seed)
 const g=group(w.live,x,y,z)
 g.rotation.y=phi
 const fall=y-w.waterLevel+.148
 let coords=grid(39,41,(u,v)=>{
  let t=u-.5
  let bend=next()*.012
  let side=t*width+v*v*(.21*Math.sin(u*10.873+phase)+.717*t)
  let spread=width*.083*noise(12.37*u+phase,v*1.26)
  let depth=v*forward+spread*(.37+.888*v)+.061*Math.sin(u*23+phase)
  let h=-v*v*fall-.021*v+.126*noise(5*u,phase)
  return {p:[side,h,depth+offset+bend],uv:[u,v]}
 })
 let m=new T.ShaderMaterial({
  side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,
  uniforms:{...q,phase:{value:phase},mist:{value:opacity},width:{value:width},height:{value:y}},
  vertexShader:`
  varying vec2 puv;
  varying vec3 point;
  uniform float phase,clock;
  uniform sampler2D waterTex;
  void main(){
   puv=uv;
   float u=uv.x,v=uv.y;
   vec3 shift=position;
   float current=texture2D(waterTex,vec2(.761*u+phase,1.72*v-clock*.614)).g;
   shift.z+=(current-.5)*(.12+.437*v);
   shift.x+=.024*sin(clock*2.+phase+19.*u)*v;
   vec4 world=modelMatrix*vec4(shift,1.);
   point=world.xyz;
   gl_Position=projectionMatrix*viewMatrix*world;
  }`,
  fragmentShader:`
  varying vec2 puv;
  varying vec3 point;
  uniform vec3 haze;
  uniform float density,clock,phase,mist,width,height;
  uniform sampler2D waterTex;
  ${depthFog}
  void main(){
   float u=puv.x,v=puv.y;
   float epoch=clock*sqrt(4.905/height);
   vec2 stretch=vec2(u*width*.338+phase,v-epoch);
   vec3 thread=texture2D(waterTex,stretch*vec2(1.,2.57)).rgb;
   float current=thread.b;
   vec3 fine=texture2D(waterTex,stretch*vec2(2.557,4.31)+.01*thread.rg).rgb;
   float drift=.031*(fine.r-.5)+.014*sin(v*27.+clock);
   float edge=smoothstep(.0,.092,u+drift)*smoothstep(1.,.922,u+drift);
   float strand=texture2D(waterTex,vec2(stretch.x*.773+drift,.178*v-.057*clock)).b;
   float strandWeight=smoothstep(.113,.531,strand);
   float foam=smoothstep(.21,.856,.43*current+.41*thread.g+.16*fine.b+.221*v-.089);
   float broken=smoothstep(.231,.672,.46*current+.41*strand+.13*fine.r);
   float thickness=mist*edge*mix(.25,1.,.46*strandWeight+.54*broken);
   thickness*=smoothstep(-.031,.027,v);
   if(thickness<.027)discard;
   vec3 clear=vec3(.108,.401,.389);
   vec3 spray=vec3(1.124,1.284,1.242);
   vec3 water=mix(clear,spray,foam*.864+.131*thread.r);
   water*=.79+.28*strand+.191*thread.b;
   gl_FragColor=vec4(fogged(water,point),thickness);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`
 })
 let object=mesh(g,coords,m)
 object.castShadow=object.receiveShadow=false
 object.renderOrder=2
 return g
}
function tailwater(w,q,x,z,width,d,phi=0){
 const surface=grid(31,17,(u,v)=>[(u-.5)*width,0,(v-.5)*d],true)
 const m=new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
  uniforms:{...q,phase:{value:x}},
  vertexShader:`
    varying vec2 puv;
    varying vec3 point;
    void main(){
     puv=uv;
     vec4 p=modelMatrix*vec4(position,1.);
     point=p.xyz;
     gl_Position=projectionMatrix*viewMatrix*p;
    }`,
  fragmentShader:`
    varying vec2 puv;
    varying vec3 point;
    uniform sampler2D waterTex;
    uniform float clock,phase,density;
    uniform vec3 haze;
    ${depthFog}
    void main(){
     vec2 delta=puv-.5;
     vec2 p=delta*vec2(2.31,2.638)+.036;
     float r=length(p);
     float a=atan(p.y,p.x);
     vec3 noise=texture2D(waterTex,p*.413+.171*clock+phase).rgb;
     vec2 flow=delta+vec2(.159*noise.x,-.121*clock+.107*noise.y);
     vec3 froth=texture2D(waterTex,flow*2.471).rgb;
     float water=texture2D(waterTex,vec2(r*.863-.221*clock,a*.318)+.107*froth.rg).g;
     float layer=smoothstep(.144,.651,.34*froth.g+.47*water+.19*noise.r);
     float curb=smoothstep(.41,.673,froth.g*.719+.281*noise.g);
     float core=1.-smoothstep(.0,.933,r);
     float falloff=1.-smoothstep(.589,1.127,r+.214*noise.g);
     float alpha=(.693*layer+.114)*falloff*(.556+.424*curb)+core*.442;
     gl_FragColor=vec4(fogged(mix(vec3(.319,.727,.691),vec3(1.097,1.251,1.219),layer),point),alpha);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }
  `
 })
 const o=mesh(w.live,surface,m,x,w.waterLevel+.009,z)
 o.rotation.y=phi;o.renderOrder=2
 o.castShadow=o.receiveShadow=false
}
function vapour(w,q,{x,y,z,width,spread=1,h=2.6,count=179,seed=6,opacity=.18,drop=false}){
 const next=rng(seed)
 const ps=[],attrs=[]
 for(let j=0;j<count;j++){
  ps.push(x+(next()-.5)*width,y+next()*.157,z+(next()-.5)*spread)
  attrs.push(next(),next(),next(),next())
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(ps,3))
 geometry.setAttribute('rhythm',new T.Float32BufferAttribute(attrs,4))
 geometry.computeBoundingSphere();geometry.boundingSphere.radius+=6
 const material=new T.ShaderMaterial({
   transparent:true,depthWrite:false,blending:T.NormalBlending,
   uniforms:{...q,opacity:{value:opacity},amplitude:{value:h},drops:{value:drop?1:0}},
   vertexShader:`
    attribute vec4 rhythm;
    uniform float clock,amplitude,drops;
    varying float intensity;
    varying vec3 point;
    varying vec2 tileUv;
    void main(){
     float q=fract(clock*(.328+.491*rhythm.y)*mix(1.,2.744,drops)+rhythm.x);
     float r=amplitude*(.47+.527*rhythm.w);
     float rise=mix(q*r,r*q*(1.-q)*4.,drops);
     vec3 loc=position+vec3((rhythm.z-.5)*q*r,rise,(.18+.69*rhythm.w)*r*q);
     vec4 mv=modelViewMatrix*vec4(loc,1.);
     point=(modelMatrix*vec4(loc,1.)).xyz;
     tileUv=rhythm.zw+.133*q;
     intensity=pow(max(0.,sin(q*3.14159)),.811);
     float size=mix(r*(.35+.61*q),.054+.037*rhythm.y,drops);
     gl_PointSize=clamp(size*457./max(.31,-mv.z),1.,153.);
     gl_Position=projectionMatrix*mv;
    }`,
   fragmentShader:`
    varying float intensity;
    varying vec3 point;
    varying vec2 tileUv;
    uniform float opacity,drops,density;
    uniform vec3 haze;
    uniform sampler2D waterTex;
    ${depthFog}
    void main(){
     vec2 uv=gl_PointCoord-.5;
     float r=length(uv)*2.;
     if(r>1.)discard;
     float noise=texture2D(waterTex,gl_PointCoord*.513+tileUv).g;
     float radial=mix(pow(max(0.,1.-r*r),2.64),1.-smoothstep(.3,1.,r),drops);
     float alpha=intensity*opacity*radial*(.39+noise);
     gl_FragColor=vec4(fogged(vec3(.991,1.137,1.088),point),alpha);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }`
 })
 const cloud=new T.Points(geometry,material)
 cloud.renderOrder=3
 w.live.add(cloud)
}
function headstream(w,q,x0,z0,width,d){
 const geo=grid(24,45,(u,v)=>{
  let x=x0+(u-.5)*width*(1-.378*v)+.576*Math.sin(v*5.819),z=z0-v*d
  let y=w.rawTerrain(x,z)+.093
  return [x,y,z]
 })
 const m=new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
  uniforms:q,
  vertexShader:`
   varying vec2 puv;
   varying vec3 point;
   void main(){
    puv=uv;
    vec4 p=modelMatrix*vec4(position,1.);
    point=p.xyz;
    gl_Position=projectionMatrix*viewMatrix*p;
   }`,
  fragmentShader:`
   varying vec2 puv;
   varying vec3 point;
   uniform float clock,density;
   uniform vec3 haze;
   uniform sampler2D waterTex;
   ${depthFog}
   void main(){
    vec2 v=puv;
    vec3 water=texture2D(waterTex,vec2(v.x,v.y+clock*.279)).rgb;
    float edge=smoothstep(.0,.191,min(v.x,1.-v.x)+.161*(water.r-.5));
    edge*=smoothstep(1.,.73,v.y);
    vec3 ink=mix(vec3(.032,.244,.264),vec3(1.027,1.213,1.162),smoothstep(.28,.76,.693*water.b+.307*water.g));
    gl_FragColor=vec4(fogged(ink,point),edge*.779);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 })
 let stream=mesh(w.live,geo,m)
 stream.castShadow=stream.receiveShadow=false
}
function escarpment(w,b,f){
 const n=rng(58429)
 const cliff=w.chunk(),rocks=[]
 for(let [x,y,z,r,h,d] of [
  [-12.731,3.371,-20.841,2.577,4.614,2.139],[-10.868,7.32,-22.195,1.716,2.756,1.413],
  [-11.397,10.663,-23.187,1.41,2.815,1.678],[-12.012,13.384,-24.147,1.837,2.791,2.198],
  [-10.697,13.796,-25.078,1.776,1.633,1.817],[-9.031,12.487,-25.191,1.8,2.169,1.94],
  [-7.331,12.717,-25.638,1.691,1.651,1.461],[-5.672,12.398,-25.491,1.576,1.886,1.28],
  [-4.278,12.186,-25.249,1.891,2.821,2.212],[-4.153,8.527,-23.838,1.568,2.936,2.081],
  [-2.589,4.47,-22.316,1.943,4.413,2.141],[-2.731,1.211,-21.182,2.14,2.164,2.129],
  [-6.039,.928,-22.904,1.183,1.626,1.517],[-4.521,.619,-21.219,1.616,1.551,1.586],
  [-8.763,.241,-20.671,.813,1.019,.647],[-10.162,.112,-18.964,1.364,1.283,1.149],
  [-13.164,.181,-15.964,1.134,.926,1.863],
  [-15.817,3.512,5.178,1.188,1.584,1.849],[-15.617,3.757,7.381,1.821,1.653,1.035],
  [-14.914,2.027,7.931,1.726,2.741,1.113],[-14.516,1.654,4.746,1.396,2.061,1.121],
  [-14.138,.871,6.314,.867,.737,.717],[-13.776,.243,7.185,.678,.486,.62]
 ]){
  rocks.push([x,y,z,r,h,d,false])
  if(h>1.951)w.hit(x,y,z,r*1.211,h*1.59,d*1.318)
  if(h>1.3){
   let y0=y+.713*h,x0=x+.316*r,z0=z+.685*d
   hangingVine(cliff,f,[x0,y0,z0],h*.9+n()*2.417,(n()*1131)|0,.891)
   epiphyte(cliff,b,[x0,y0,z0],.597+n()*1.5,n,0x7ba149,12,0)
  }
 }
 for(let i=0;i<42;i++){
  let x=-6.841+(n()-.5)*11.736,z=-22+n()*4.511,h=w.rawTerrain(x,z)
  if(Math.abs(x+7)<2.883&&z< -20.771)continue
  if(h>2.511||x> -9.277&&x< -6.184)continue
  let r=.294+n()*.976
  rocks.push([x,h,z,r,r*(.61+n()*.514),r*1.14,false])
 }
 stones(w,f,rocks,{seed:384})
 pack(cliff)
}
export function cascade(w,b,f){
 let q=frame(w),next=rng(191)
 // A single broad fall breaks into several neighbouring sheets as it passes
 // the rock ledge. The smaller forest spring flows on a perpendicular axis.
 veil(w,q,{x:-7.604,y:14.638,z:-26.019,width:4.751,forward:6.379,opacity:.944,phase:.31})
 veil(w,q,{x:-7.447,y:14.579,z:-25.951,width:4.317,forward:6.688,opacity:.664,phase:4.176})
 veil(w,q,{x:-10.294,y:13.678,z:-25.319,width:1.446,forward:6.811,opacity:.748,phase:1.216})
 veil(w,q,{x:-5.093,y:14.641,z:-25.839,width:1.367,forward:4.952,opacity:.741,phase:8.19})
 veil(w,q,{x:-4.546,y:14.691,z:-25.584,width:.833,forward:5.714,opacity:.324,phase:2.243})
 for(let k=0;k<7;k++){
  let x=-9.524+next()*3.765
  veil(w,q,{x,y:14.643,z:-25.683,width:.147+next()*.617,forward:6.814+next()*.726,opacity:.65,phase:next()*8.937,seed:k*117})
 }
 tailwater(w,q,-7.942,-19.419,9.493,6.226)
 tailwater(w,q,-6.832,-17.124,6.494,5.113)
 vapour(w,q,{x:-7.537,y:.194,z:-19.627,width:5.928,spread:2.963,h:3.621,count:317,opacity:.131})
 vapour(w,q,{x:-7.341,y:.214,z:-19.771,width:5.618,spread:1.531,h:1.839,count:617,opacity:.619,drop:true})
 headstream(w,q,-7.562,-25.557,5.639,13.492)
 for(let j=0;j<4;j++){
  veil(w,q,{x:-17.04,y:5.169,z:5.824+j*.281,width:.764,forward:3.166+next()*.723,phi:PI/2,opacity:.774,phase:j*7.218,seed:83+j})
 }
 tailwater(w,q,-13.703,6.368,3.166,4.667,PI/2)
 vapour(w,q,{x:-13.721,y:.174,z:6.311,width:1.779,spread:1.621,h:1.826,count:181,opacity:.149})
 vapour(w,q,{x:-13.533,y:.191,z:6.342,width:1.307,spread:1.843,h:1.083,count:173,opacity:.594,drop:true})
 escarpment(w,b,f)
}
