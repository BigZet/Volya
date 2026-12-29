import * as T from 'three'

// World and river reflection use the same linear colour space. Only the
// completed picture is mapped to the display. The menu and miniature game
// scenes can still render directly to the default framebuffer.
const fragment=`
varying vec2 screenUV;
uniform sampler2D lightMapRGB;
uniform highp sampler2D sceneDepth;
uniform vec4 cameraLens;
uniform vec2 pixel;
uniform float shade, clarity;
uniform vec2 portrait;
uniform sampler2D farField;

float linearZ(vec2 p){
 return cameraLens.x/(cameraLens.y-texture2D(sceneDepth,p).r);
}
vec3 locationAt(vec2 p){
 return vec3((p*2.-1.)*cameraLens.zw,-1.)*linearZ(p);
}
// Take the closer of the two one-sided differences at a silhouette.
// The use of world distances keeps fine contact detail at the bill and
// feather tips, without a black outline against the sky.
float occlusion(vec2 uv,vec3 p){
 vec3 p0=locationAt(uv+vec2(pixel.x,0.))-p;
 vec3 p1=p-locationAt(uv-vec2(pixel.x,0.));
 vec3 q0=locationAt(uv+vec2(0.,pixel.y))-p;
 vec3 q1=p-locationAt(uv-vec2(0.,pixel.y));
 vec3 nr=cross(abs(p0.z)<abs(p1.z)?p0:p1,abs(q0.z)<abs(q1.z)?q0:q1);
 vec3 n=nr*inversesqrt(max(dot(nr,nr),1.e-19));
 float z=-p.z;
 float unit=2.*pixel.y*cameraLens.w*z;
 float reach=min(.068+.27*z,1.82);
 float radius=clamp(reach/unit,4.,35.);
 float weight=0.;
 // Stable, evenly spaced opposing rays. Pairs share the radius.
 vec2 dir=vec2(.94952,.31371);
 for(int i=0;i<7;i++){
   float u=(float(i)+.38)/7.;
   float stepPx=1.17+(radius-1.17)*u*u;
   vec2 delta=dir*pixel*stepPx;
   for(int j=0;j<2;j++){
    vec3 d=locationAt(uv+delta)-p;
    float d2=dot(d,d);
    float cosine=dot(d,n)*inversesqrt(d2+unit*unit*.833);
    float wash=1.-smoothstep(reach*reach*.033,reach*reach,d2);
    weight+=wash*max(0.,cosine-.081);
    delta=-delta;
   }
   dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
 }
 return min(weight/8.,.46)*(1.-smoothstep(20.,55.,z));
}
void main(){
 vec2 uv=screenUV;
 vec3 p=locationAt(uv);
 vec3 source=texture2D(lightMapRGB,uv).rgb;
 vec3 color=source;
 if(-p.z<350.){
   if(shade>.001&&-p.z<55.){
    float ao=shade*occlusion(uv,p);
    color*=1.-ao*vec3(.87,.934,1.);
   }
   // Limit the local contrast filter to fine, low-contrast patterning.
   vec3 avg=(texture2D(lightMapRGB,uv+vec2(pixel.x,0.)).rgb+texture2D(lightMapRGB,uv-vec2(pixel.x,0.)).rgb+texture2D(lightMapRGB,uv+vec2(0.,pixel.y)).rgb+texture2D(lightMapRGB,uv-vec2(0.,pixel.y)).rgb)*.25;
   vec3 bound=.13*min(source,vec3(1.));
   color+=clamp(clarity*(source-avg),-bound,bound);
   if(portrait.y>.001){
     float coc=1.-portrait.x/max(.01,-p.z);
     float blur=smoothstep(.0,.56,coc);
     if(blur>.001){
       vec4 defocus=texture2D(farField,uv);
       float valid=smoothstep(.025,.25,defocus.a);
       color=mix(color,defocus.rgb/max(.001,defocus.a),valid*blur*portrait.y);
     }
   }
   gl_FragColor=vec4(max(vec3(0.),color),1.);
   #include <tonemapping_fragment>
 }else {
   gl_FragColor=vec4(max(vec3(0.),color),1.);
 }
 #include <colorspace_fragment>
}`
const vertex=`
varying vec2 screenUV;
void main(){screenUV=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`
// Normalized convolution, with the subject excluded before filtering.
// A feather tip never lends its colour to the background on either side.
// This works on the existing colour and depth buffers, without another
// view of the world or a second animation/skinning pass.
const portraitBlur=`
 varying vec2 screenUV;
 uniform sampler2D field;
 uniform highp sampler2D sceneDepth;
 uniform vec4 cameraLens;
 uniform vec2 portrait;
 uniform vec2 stepDir;
 uniform bool collect;
 vec4 pick(vec2 uv){
  vec4 raw=texture2D(field,uv);
  if(!collect)return raw;
  float z=cameraLens.x/(cameraLens.y-texture2D(sceneDepth,uv).r);
  float mask=smoothstep(portrait.x,portrait.x+.236,z);
  return vec4(min(vec3(3.35),raw.rgb)*mask,mask);
 }
 void main(){
  vec2 uv=screenUV;
  vec4 sum=pick(uv)*.1814;
  for(int i=1;i<=5;i++){
    float s=float(i);
    vec2 shift=stepDir*s;
    float w=.1814*exp(-.0953*s*s);
    sum+=w*(pick(uv-shift)+pick(uv+shift));
  }
  gl_FragColor=sum;
 }
`
const gaze=new T.Vector3()
export class Optic {
 constructor(r){
  this.r=r
  const gl=r.getContext()
  const available=r.extensions.has('EXT_color_buffer_float')&&gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA16F,gl.SAMPLES)
  this.samples=available&&[4,2].find(n=>available.includes(n))
  this.supported=!!this.samples
  this.size=new T.Vector2()
 }
 create(){
  const rt=this.rt=new T.WebGLRenderTarget(1,1,{
   depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),depthBuffer:true,stencilBuffer:false,
   magFilter:T.LinearFilter,minFilter:T.LinearFilter,type:T.HalfFloatType,samples:this.samples
  })
  rt.texture.name='Scene radiance'
  const u=this.u={lightMapRGB:{value:rt.texture},sceneDepth:{value:rt.depthTexture},cameraLens:{value:new T.Vector4()},pixel:{value:new T.Vector2()},shade:{value:.966},clarity:{value:.248},portrait:{value:new T.Vector2()},farField:{value:null}}
  this.mat=new T.ShaderMaterial({uniforms:u,vertexShader:vertex,fragmentShader:fragment,depthTest:false,depthWrite:false})
  this.geo=new T.BufferGeometry()
  this.geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
  this.tri=new T.Mesh(this.geo,this.mat);this.tri.frustumCulled=false
  this.pic=new T.Scene()
  this.pic.add(this.tri)
  this.lens=new T.OrthographicCamera(-1,1,1,-1,.01,3)
 }
 tune(quality){
  this.quality=quality
  this.enabled=this.supported&&quality>0
  if(!this.enabled){this.dispose();return}
  if(!this.rt)this.create()
  const v=this.r.getDrawingBufferSize(this.size)
  if(v.x<1||v.y<1)return
  this.rt.setSize(v.x,v.y)
  this.u.pixel.value.set(1/v.x,1/v.y)
 }
 aperture(){
  if(this.blur)return
  const fx={depthBuffer:false,stencilBuffer:false,type:T.HalfFloatType}
  this.passA=new T.WebGLRenderTarget(1,1,fx)
  this.passB=new T.WebGLRenderTarget(1,1,fx)
  this.passA.texture.name='Feather mask'
  this.passB.texture.name='Portrait far field'
  this.blur=new T.ShaderMaterial({uniforms:{field:{value:null},sceneDepth:this.u.sceneDepth,cameraLens:this.u.cameraLens,
    portrait:this.u.portrait,stepDir:{value:new T.Vector2()},collect:{value:true}},
    vertexShader:vertex,fragmentShader:portraitBlur,depthTest:false,depthWrite:false,toneMapped:false})
  this.u.farField.value=this.passB.texture
 }
 portrait(cam,bird,power=1){
  const u=this.u,r=this.r
  if(!bird?.obj?.visible||power<.01){u.portrait.value.set(0,0);return}
  this.aperture()
  const profile=this.quality===2?2:2.5
  const w=Math.ceil(this.size.x/profile),h=Math.ceil(this.size.y/profile)
  this.passA.setSize(w,h);this.passB.setSize(w,h)
  const head=bird.head??bird.obj
  head.getWorldPosition(gaze)
  const focus=Math.max(.083,-gaze.applyMatrix4(cam.matrixWorldInverse).z)
  bird.obj.getWorldPosition(gaze)
  const root=Math.max(.083,-gaze.applyMatrix4(cam.matrixWorldInverse).z)
  const plane=Math.max(focus,root)+Math.min(.26,.114+.14*root)
  const lens=Math.min(1.47,Math.max(.66,.895/Math.sqrt(focus)))
  const radius=Math.min(3.4,Math.max(.96,lens*power*this.size.y*.00181))
  u.portrait.value.set(plane,Math.min(.993,.775+power*.198))
  const v=this.blur.uniforms
  this.tri.material=this.blur
  try{
   v.collect.value=true;v.field.value=this.rt.texture
   v.stepDir.value.set(radius/this.size.x,0)
   r.setRenderTarget(this.passA);r.render(this.pic,this.lens)
   v.collect.value=false;v.field.value=this.passA.texture
   v.stepDir.value.set(0,radius/this.size.y)
   r.setRenderTarget(this.passB);r.render(this.pic,this.lens)
  }finally{this.tri.material=this.mat;r.setRenderTarget(null)}
 }
 draw(scene,cam,bird=null,power=1){
  const r=this.r
  if(!this.enabled||!cam.isPerspectiveCamera)return r.render(scene,cam)
  this.u.cameraLens.value.set(cam.near*cam.far/(cam.far-cam.near),cam.far/(cam.far-cam.near),1/cam.projectionMatrix.elements[0],1/cam.projectionMatrix.elements[5])
  // Fog is mixed in scene radiance here, unlike a direct sRGB pass.
  // Compensate for the brighter blend in the middle distance.
  const fog=scene.fog,density=fog?.density
  if(fog?.isFogExp2)fog.density=density*(density<.008?.778:.863)
  r.setRenderTarget(this.rt)
  try{r.render(scene,cam)}
  finally{if(fog?.isFogExp2)fog.density=density;r.setRenderTarget(null)}
  this.portrait(cam,bird,power)
  r.render(this.pic,this.lens)
 }
 dispose(){
  this.passA?.dispose();this.passB?.dispose();this.blur?.dispose()
  this.passA=this.passB=this.blur=null
  this.rt?.dispose()
  this.geo?.dispose()
  this.mat?.dispose()
  this.rt=this.mat=this.geo=this.tri=this.pic=this.lens=this.u=null
 }
}
