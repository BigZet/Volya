import * as T from 'three'
import {rings} from './shared'
import {C,V,mesh} from './geo'
import {afternoon,skylight} from './afternoon'

function tint(dst,colors,day,honey,night){
 const [a,b,c]=colors
 dst.r=a.r*day+b.r*honey+c.r*night
 dst.g=a.g*day+b.g*honey+c.g*night
 dst.b=a.b*day+b.b*honey+c.b*night
}
const season=(a,b,c)=>[a.clone(),C(b),C(c)]
// The dome is based on the same cloud photograph at all hours. At low
// elevations add a warm aerosol layer; individual cloud shapes remain stable.
function paintSky(sky,u){
 if(!sky)return
 Object.assign(sky.uniforms,u)
 sky.fragmentShader=`
 uniform float summerDusk,whiteNight;
 uniform vec3 summerSun;
 `+sky.fragmentShader.replace('#include <tonemapping_fragment>',`
   vec3 baseSky=gl_FragColor.rgb;
   float blueTime=summerDusk+whiteNight;
   float cloud=dot(rgb,vec3(.239,.652,.109))/max(brightness,.1);
   float cover=smoothstep(.265,.821,cloud);
   float eye=max(dot(summerSun,d),0.);
   float sunHeight=max(0.,d.y);
   float altitude=1.-exp(-3.4*sunHeight);
   float coal=exp(-8.*sunHeight);
   float crown=pow(eye,21.);
   float glow=pow(eye,3.65);
   float disc=1.-smoothstep(.014,.017,length(d-summerSun));
   vec3 sunset=mix(vec3(1.466,.662,.285),vec3(.139,.279,.442),altitude);
   sunset*=mix(vec3(.63,.75,.94),vec3(1.22,1.032,.777),glow);
   sunset+=vec3(.517,.155,.061)*exp(-5.6*abs(d.y-.049));
   sunset=mix(sunset,vec3(.986,.78,.707)*(.627+cloud*.517)+glow*vec3(.83,.128,.022),cover*.73);
   sunset+=vec3(1.,.51,.215)*(glow*.247+crown*.673+2.742*pow(eye,311.));
   sunset+=disc*vec3(6.,3.1,1.191);
   sunset+=.157*rgb;
   sunset=mix(haze,sunset,smoothstep(-.12,.048,d.y));
   vec3 dusk=mix(vec3(.145,.219,.341),vec3(.0057,.017,.066),altitude);
   dusk+=vec3(.081,.038,.041)*coal+vec3(.311,.153,.056)*glow*exp(-6.54*sunHeight);
   dusk*=vec3(.877,.896,.987)+vec3(.26,.19,.121)*cloud;
   dusk+=mix(vec3(.011,.041,.084),vec3(.188,.109,.118),1.-altitude)*cover;
   dusk=mix(haze,dusk,smoothstep(-.096,.125,d.y));
   gl_FragColor.rgb=baseSky*(1.-blueTime)+sunset*summerDusk+dusk*whiteNight;
   #include <tonemapping_fragment>
 `)
}
function apartments(m,u){
 if(!m)return
 const make=m.onBeforeCompile,cache=m.customProgramCacheKey()
 m.customProgramCacheKey=()=>cache+'/summer'
 m.onBeforeCompile=function(shader,r){
  make.call(this,shader,r)
  shader.uniforms.turnOn=u.turnOn
  shader.fragmentShader='uniform float turnOn;\n'+shader.fragmentShader.replace('float lit=step(.691,seed);',`
     float lit=max(step(.691,seed),smoothstep(.699,.758,seed+turnOn*.294));
  `).replace('outgoingLight+=transmitted*(.838+.413*lit);',`
     vec3 warmBulb=mix(vec3(1.),mix(vec3(.52,.613,.82),vec3(2.34,1.54,.977),lit),turnOn);
     outgoingLight+=transmitted*(.838+.413*lit)*warmBulb;
     outgoingLight+=turnOn*lit*(1.-frameTex.a)*vec3(.124,.048,.008);
  `)
 }
}
// Precompute illumination from every lamp onto the wet cobbles in one
// compact texture. This can be sampled by the reflections and street view
// without allocating a separate light and shadow map for each post.
function illumination(w,m,u){
 const spots=m.lanterns||[]
 if(!spots.length)return
 const W=864,H=1056,inv=1/3,data=new Uint8Array(W*H)
 for(let [x,y,z] of spots){
   const i=Math.round((x+142)*3),j=Math.round((z+179)*3)
   for(let a=-24;a<=24;a++)for(let b=-24;b<=24;b++){
    let k=i+a+(j+b)*W
    if(k<0||k>=data.length)continue
    const r2=(a*a+b*b)*inv*inv
    const l=Math.max(0,1-r2/61)
    const k0=y>9?.96:.51
    data[k]=Math.min(255,Math.round(data[k]+k0*233*l*l/(1+r2*.081)))
   }
 }
 const map=new T.DataTexture(data,W,H,T.RedFormat)
 map.generateMipmaps=true
 map.minFilter=T.LinearMipMapLinearFilter;map.magFilter=T.LinearFilter;map.needsUpdate=true
 w.cleanup.push(()=>map.dispose())
 for(let surface of [m.tile,m.asphalt,m.granite,m.roadPaint]){
   if(!surface)continue
   const compose=surface.onBeforeCompile,key=surface.customProgramCacheKey()
   surface.customProgramCacheKey=()=>key+'/gaslight'
   surface.onBeforeCompile=function(shader,r){
     compose.call(this,shader,r)
     shader.uniforms.lamplight={value:map};shader.uniforms.turnOn=u.turnOn
     if(surface===m.roadPaint){
      shader.vertexShader='varying vec2 vStreetUV;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
       #include <begin_vertex>
       vStreetUV=((modelMatrix*vec4(position,1.)).xz+vec2(142.,179.))/vec2(288.,352.);
      `)
      shader.fragmentShader='varying vec2 vStreetUV;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
       float rain=.127;
       #include <opaque_fragment>
      `)
     }
     if(!shader.fragmentShader.includes('varying vec2 vStreetUV;'))return
     shader.fragmentShader='uniform sampler2D lamplight;uniform float turnOn;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float lampArc=turnOn*texture2D(lamplight,vStreetUV).r;
      outgoingLight+=lampArc*vec3(1.,.525,.186)*(.123+1.11*diffuseColor.rgb)*(1.+.356*rain);
      #include <opaque_fragment>
     `)
   }
 }
 // Camera-facing light halos are a single draw. They fade into the mist
 // at the far side of a block and are depth tested against the balconies.
 const plate=new T.InstancedBufferGeometry()
 plate.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
 plate.setIndex([0,1,2,0,2,3])
 plate.instanceCount=spots.length
 plate.setAttribute('centre',new T.InstancedBufferAttribute(new Float32Array(spots.flat()),3))
 const haze=new T.ShaderMaterial({
   uniforms:{turnOn:u.turnOn},
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.FrontSide,
   vertexShader:`
    attribute vec3 centre;
    varying vec2 xy;
    varying float weight;
    void main(){
     xy=position.xy;
     vec4 cam=viewMatrix*vec4(centre,1.);
     weight=(1.-smoothstep(69.,172.,-cam.z))*smoothstep(.14,2.84,-cam.z);
     cam.xy+=xy*(1.478+.0041*min(98.,-cam.z));
     cam.z+=.247;
     gl_Position=projectionMatrix*cam;
    }`,
   fragmentShader:`
    uniform float turnOn;
    varying vec2 xy;
    varying float weight;
    void main(){
     float r=length(xy);
     float fall=(1.-smoothstep(.033,1.,r))*(.045+.297*exp(-3.132*r)+.249*exp(-8.83*r));
     gl_FragColor=vec4(1.24,.487,.164,weight*turnOn*fall);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }`
 })
 const lights=mesh(w.scene,plate,haze);lights.frustumCulled=false;lights.renderOrder=4
 lights.castShadow=false;lights.receiveShadow=false
 w.tick(()=>lights.visible=u.turnOn.value>.015)
}
export function whiteNights(w,m){
 const {sun,scene}=w
 const dome=scene.children.find(o=>o.material?.uniforms?.photo&&o.material?.uniforms?.haze)?.material
 const hemi=scene.children.find(o=>o.isHemisphereLight)
 const fill=scene.children.find(o=>o.isDirectionalLight&&o!==sun)
 const fog=scene.fog
 const colors={
  sun:season(sun.color,0xffaa63,0x8db3ff),ground:season(hemi.groundColor,0xffbc86,0x997982),
  zenith:season(hemi.color,0xb5b5db,0x789dd9), fill:season(fill.color,0xffcf9f,0x88adf7),fog:season(fog.color,0xdbac99,0x536e9d)
 }
 const u={turnOn:{value:0},whiteNight:{value:0},summerDusk:{value:0},summerSun:{value:V()}}
 paintSky(dome,u)
 apartments(m.glass,u)
 illumination(w,m,u)
 waterColors(w.nevaWater?.material,u)
 lighthouse(w,u)
 const dir=V()
 let prev=-1
 w.tick((age,dt,s,pos,now)=>{
   const t=w.sunTime??afternoon(s,now,w.sunChoice||0)
   const {day,honey,night}=skylight(t)
   const lights=T.MathUtils.smoothstep(.58*honey+night,.233,.954)
   u.turnOn.value=lights
   u.summerDusk.value=w.dusk=honey
   u.whiteNight.value=w.night=night
   // Keep the sun in register when the centre of the shadow frustum snaps.
   dir.set(79*day+95*honey+60*night,77*day+23*honey+61*night,83*day+88*honey+106*night)
   sun.position.copy(sun.target.position).add(dir)
   u.summerSun.value.copy(dir).normalize()
   if(Math.abs(t-prev)<.000024)return
   prev=t
   sun.intensity=4.463*day+3.04*honey+.434*night
   scene.environmentIntensity=.854*day+.728*honey+.283*night
   hemi.intensity=1.18*day+.975*honey+1.072*night
   fill.intensity=.33*day+.218*honey+.142*night
   tint(sun.color,colors.sun,day,honey,night)
   tint(fill.color,colors.fill,day,honey,night)
   tint(hemi.color,colors.zenith,day,honey,night)
   tint(hemi.groundColor,colors.ground,day,honey,night)
   tint(fog.color,colors.fog,day,honey,night)
   fog.density=.00456*day+.00493*honey+.00574*night
   if(m.lantern)m.lantern.emissiveIntensity=.738+4.29*lights
 })
}

function waterColors(water,u){
 if(!water)return
 const before=water.onBeforeCompile,key=water.customProgramCacheKey()
 water.customProgramCacheKey=()=>key+'/leaden'
 water.onBeforeCompile=function(shader,r){
   before.call(this,shader,r)
   shader.uniforms.uSun=u.summerSun
   shader.uniforms.summerDusk=u.summerDusk
   shader.uniforms.whiteNight=u.whiteNight
   shader.fragmentShader='uniform float summerDusk,whiteNight;\n'+shader.fragmentShader.replace('vec2 refcoord=',`
    // Match off-screen reflections with the actual ambient skylight.
    float shimmer=pow(max(.0,dot(uSun,reflectedRay)),9.);
    reflectedColor=reflectedColor*(1.-summerDusk-whiteNight)
       +summerDusk*(vec3(1.05,.628,.457)*reflectedColor+vec3(.071,.019,.015)
         +shimmer*vec3(.599,.153,.066))
       +whiteNight*(vec3(.044,.067,.181)*reflectedColor+vec3(.013,.018,.037));
    vec2 refcoord=`).replace('glint*vec3(2.34,1.782,1.112)','glint*(1.-whiteNight*.986)*mix(vec3(2.34,1.782,1.112),vec3(3.67,1.431,.607),summerDusk)')
 }
}
// The Fresnel lens is only restored by the crew. At dusk its rotating
// light scatters in the mist. Integrate the path across the cone without a
// screen-space pass; even from inside, the horizon stays visible.
function lighthouse(w,u){
 const material=new T.ShaderMaterial({
  uniforms:{power:{value:0},reach:{value:92}},side:T.BackSide,transparent:true,depthWrite:false,
  blending:T.AdditiveBlending,
  vertexShader:`
   varying vec3 rayPoint,eyePoint;
   void main(){
    rayPoint=position;
    eyePoint=(vec4(cameraPosition-modelMatrix[3].xyz,0.)*modelMatrix).xyz;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   varying vec3 rayPoint,eyePoint;
   uniform float power,reach;
   void main(){
    vec3 line=normalize(rayPoint-eyePoint);
    float len=length(rayPoint-eyePoint);
    float q=max(.0001,dot(line.xy,line.xy));
    float approach=clamp(-dot(eyePoint.xy,line.xy)/q,0.,len);
    vec3 mid=eyePoint+line*approach;
    float z=clamp(mid.z,2.15,92.);
    float rad=.639+z*.071;
    float h=length(mid.xy)/rad;
    float spread=(1.-smoothstep(.421,1.,h))*(1.-.43*h);
    float fade=(1.-smoothstep(26.,reach,z))*smoothstep(1.916,3.79,mid.z);
    float energy=(.071+.339*exp(-.072*z))*min(2.37,inversesqrt(q));
    float air=exp(-.000043*approach*approach);
    gl_FragColor=vec4(1.,.806,.469,power*spread*fade*energy*air);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 })
 const frustum=new T.CylinderGeometry(.639+92*.071,.639+2.15*.071,89.85,36)
 frustum.rotateX(Math.PI*.5);frustum.translate(0,0,47.075)
 const shaft=mesh(w.live,frustum,material,84,42.57,-40.111)
 shaft.castShadow=false;shaft.receiveShadow=false;shaft.visible=false
 const target=V(),axis=V(0,0,1),turn=new T.Quaternion()
 w.tick((t,dt,s,pos,now)=>{
  if(!s.beacon){shaft.visible=false;return}
  const next=rings[s.rings]
  if(next){
    target.fromArray(next).sub(shaft.position)
    material.uniforms.reach.value=Math.min(92,target.length())
    target.normalize()
  }else{
    target.set(Math.sin(now*.000934),0,Math.cos(now*.000934))
    material.uniforms.reach.value=92
  }
  turn.setFromUnitVectors(axis,target)
  if(!shaft.visible)shaft.quaternion.copy(turn)
  else shaft.quaternion.rotateTowards(turn,dt*2.49)
  shaft.visible=true
  material.uniforms.power.value=.812*u.turnOn.value+(next?.657:.074)*(1.-u.turnOn.value)
 })
}
