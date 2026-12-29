import * as T from 'three'
import {PI,TAU,grid,mesh,mat,flat,canvasTex,rng} from './geo'

// A single, tileable noise texture serves both the wake and the airborne
// drops. Layers travel astern at different velocities in the hull frame.
function foamSource(){
 const t=canvasTex(256,256,(c,w,h)=>{
  const random=rng(88179),image=c.createImageData(w,h),data=image.data
  for(let i=0;i<w*h;i++){
   data[4*i]=Math.floor(random()*256)
   data[4*i+1]=Math.floor(random()*256)
   data[4*i+2]=Math.floor(random()*256)
   data[4*i+3]=255
  }
  c.putImageData(image,0,0)
 })
 t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.NoColorSpace
 return t
}
function foamMaterial(uniforms){
 const material=flat(0xffffff,{transparent:true,opacity:.91,depthWrite:false,side:T.DoubleSide})
 material.forceSinglePass=true
 material.onBeforeCompile=s=>{
  Object.assign(s.uniforms,uniforms)
  const common='uniform float shipClock,shipNight;\nvarying vec3 shipWash;\n'
  s.vertexShader=common+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   float flow=4.143-position.x;
   float x=abs(position.z);
   float course=position.z<0.?-1.:1.;
   float ridge=.205+min(flow,3.8)*.173+.348*flow/(1.+.117*flow);
   float bow=max(.0,1.-abs(x-ridge)/(.171+.078*flow));
   float wake=max(0.,1.-abs(x-(.071+flow*.328))/(.137+.056*flow));
   float volume=bow*bow*(1.-smoothstep(.2,7.,flow))+.341*wake*wake*(1.-smoothstep(8.,22.,flow));
   float time=shipClock+modelMatrix[3].z*.131;
   transformed.y+=volume*(.181+.025*sin(8.61*flow-time*9.03+course));
   transformed.z+=.039*sin(2.313*flow-time*4.68)*volume;
   shipWash=vec3(flow,position.z,volume);
  `)
  s.fragmentShader=common+'uniform sampler2D washNoise;\n'+s.fragmentShader.replace('#include <map_fragment>',`
    float r=shipWash.x;
    float y=abs(shipWash.y);
    float t=shipClock;
    vec2 shift=vec2(r-4.41*t,shipWash.y);
    vec3 n=texture2D(washNoise,shift*vec2(.036,.054)).rgb-.5;
    vec3 b=texture2D(washNoise,(shift+vec2(.953*t,.13*t))*vec2(.119,.263)+.014*n.xz).rgb;
    float fine=texture2D(washNoise,shift*.698+n.xy*.17).r;
    float snow=clamp(b.r*.34+(n.x+.5)*.321+.349*fine,0.,1.);
    float keel=abs(y-.097-.328*r+n.y*.29);
    float inner=abs(y-.131-.214*r+b.g*.26);
    float ripple=.7+.3*sin(24.61*inner-4.9*t+n.z*3.1);
    float side=(1.-smoothstep(.01,.132+.083*r,keel))*(.526+.461*b.g);
    float spray=1.-smoothstep(.0,.21+.124*r,inner);
    float screw=smoothstep(7.451,8.107,r)*(1.-smoothstep(.113,.824+.068*r,y+abs(n.z*.572)));
    float foam=shipWash.z*1.126+side*.684+spray*.531*ripple+screw*.96;
    float alpha=foam*(.33+.654*smoothstep(.316,.686,snow))*smoothstep(.04,.72,r)*(1.-smoothstep(7.4,22.,r));
    if(alpha<.017)discard;
    vec3 crest=mix(vec3(.062,.194,.211),vec3(.864,.966,.936),smoothstep(.24,.683,snow+.239*shipWash.z));
    diffuseColor=vec4(crest*(1.-.732*shipNight),min(.901,alpha));
  `)
 }
 material.customProgramCacheKey=()=>'nevaKelvinWake2'
 return material
}
function droplets(uniforms){
 const geom=new T.BufferGeometry(),a=[],random=rng(357)
 for(let i=0;i<78;i++)a.push(random(),random(),random(),random()<.5?-1:1)
 geom.setAttribute('seed',new T.Float32BufferAttribute(a,4))
 geom.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(78*3),3))
 const shader=new T.ShaderMaterial({
  uniforms,depthWrite:false,transparent:true,
  vertexShader:`
   attribute vec4 seed;
   uniform float shipClock;
   varying float opacity;
   void main(){
    float u=fract(shipClock*(1.654+seed.y*1.716)+seed.x+modelMatrix[3].z);
    float duration=.237+.184*seed.z;
    float height=4.902*u*(1.-u)*duration*duration;
    float x=3.976-seed.x*1.467-u*(.669+seed.y);
    vec3 p=vec3(x,.104+height+seed.y*.047,seed.w*(.422+.695*seed.x+u*(.611+seed.z*.335)));
    vec4 mv=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*mv;
    gl_PointSize=clamp((8.67+seed.z*18.72)/max(.3,-mv.z),.74,5.63);
    opacity=(.362+seed.x*.46)*(1.-u*u);
   }
  `,
  fragmentShader:`
   uniform float shipNight;
   varying float opacity;
   void main(){
    vec2 p=gl_PointCoord*2.-1.;
    gl_FragColor=vec4(vec3(.743,.911,.953)*(1.-.758*shipNight),opacity*(1.-smoothstep(.05,.926,dot(p,p))));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }
  `
 })
 return {geom,shader}
}
function pennant(uniforms){
 const map=canvasTex(128,96,(c,w,h)=>{
  for(let [i,color] of ['#faf4e1','#164591','#ab2a21'].entries()){
   c.fillStyle=color;c.fillRect(0,(2-i)*32,w,32)
  }
  c.fillStyle='rgba(77,42,37,.19)'
  for(let x=1;x<128;x+=4)c.fillRect(x,0,1,h)
 })
 const flag=mat(0xffffff,.824,.013,{map,side:T.DoubleSide})
 flag.onBeforeCompile=s=>{
  Object.assign(s.uniforms,uniforms)
  s.vertexShader='uniform float shipClock;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   float a=uv.x*9.87-shipClock*12.083+modelMatrix[3].z;
   float wave=.072*sin(a)+.022*cos(1.71*a+uv.y);
   transformed.z+=uv.x*wave;
   transformed.y+=uv.x*(.021*sin(a*1.076+uv.y*1.447)+.011*cos(shipClock*3.41));
   transformed.x+=.033*uv.x*abs(sin(a));
  `)
 }
 flag.customProgramCacheKey=()=>'nevaPennant'
 return flag
}
export function launchEffects(w){
 const uniforms={shipClock:{value:0},shipNight:{value:0},washNoise:{value:foamSource()}}
 const foam=foamMaterial(uniforms),flag=pennant(uniforms)
 const spray=droplets(uniforms)
 const surface=grid(74,38,(u,v)=>{
  const r=u*22,x=4.143-r,z=(2*v-1)*(.433+r*.414)
  return [x,0,z]
 })
 const canvas=grid(14,5,(u,v)=>[-3.859-u*.557+.038*v,-.014-v*.269-u*.03,0])
 w.tick(t=>{uniforms.shipClock.value=t;uniforms.shipNight.value=w.night||0})
 w.cleanup.push(()=>uniforms.washNoise.value.dispose())
 return (parent,moving)=>{
  const banner=mesh(parent,canvas,flag)
  if(moving?.name==='Белая ночь')banner.position.z=.518
  banner.castShadow=false
  if(!moving)return
  const trail=mesh(w.live,surface,foam)
  trail.rotation.y=moving.speed<0?PI:0;trail.castShadow=trail.receiveShadow=false
  const drops=new T.Points(spray.geom,spray.shader)
  drops.frustumCulled=false;trail.add(drops)
  return (x,z,d)=>{
   trail.visible=d<112
   trail.position.set(x,.303,z)
   drops.visible=d<(w.quality===0?13:32)
  }
 }
}
