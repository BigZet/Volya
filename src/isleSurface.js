import * as T from 'three'
import {C,imageTex,mat,mix,V} from './geo'
import {smooth} from './details'
import {water} from './land'

// Triplanar detail stays continuous across the cliff faces and valley floor.
// The macro snow cover and moisture are independent of the high-frequency
// photographic detail, so no biome begins along a straight texture seam.
export function earth(w){
 const material=mat(0xffffff,.873,.013,{vertexColors:true})
 const atlas={
  grassIsle:'leafy_grassD',thermalMap:'aerial_grass_rockD',tropicStone:'mossy_rockD',tropicNormal:'mossy_rockN',
  loessMap:'coast_sand_01D',northMap:'lichen_rockD',northNormal:'lichen_rockN',snowMap:'snow_02D',
  powderMap:'snow_field_aerialD',powderNormal:'snow_field_aerialN'
 }
 const reefTime={value:0}
 w.tick(t=>reefTime.value=t)
 const bindings={reefTime}
 for(let [name,stem] of Object.entries(atlas))bindings[name]={value:imageTex('textures/'+stem+'.webp',stem.endsWith('N'))}
 material.onBeforeCompile=s=>{
  Object.assign(s.uniforms,bindings)
  s.vertexShader='varying vec3 earthPoint;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    earthPoint=position;
  `)
  s.fragmentShader=`
    varying vec3 earthPoint;
    uniform float reefTime;
    uniform sampler2D grassIsle,thermalMap,tropicStone,tropicNormal,loessMap,northMap,northNormal,snowMap,powderMap,powderNormal;
    vec3 triplet(sampler2D surface,vec3 p,vec3 a){
      return texture2D(surface,p.zy).rgb*a.x+texture2D(surface,p.xz).rgb*a.y+texture2D(surface,p.xy).rgb*a.z;
    }
    vec3 detail3(sampler2D source,vec3 p,vec3 a){
      vec2 b0=texture2D(source,p.xz).xy*2.-1.;
      vec2 b1=texture2D(source,p.xy).xy*2.-1.;
      vec2 b2=texture2D(source,p.zy).xy*2.-1.;
      return a.x*vec3(0.,b2.y,b2.x)+a.y*vec3(b0.x,0.,b0.y)+a.z*vec3(b1.x,b1.y,0.);
    }
  `+s.fragmentShader
   .replace('#include <map_fragment>',`
    vec3 upNormal=normalize(inverseTransformDirection(normalize(vNormal),viewMatrix));
    vec3 mask=pow(max(vec3(.0001),abs(upNormal)),vec3(4.));
    mask/=max(.001,dot(mask,vec3(1.)));
    vec3 ep=earthPoint;
    float elev=ep.y;
    vec2 shoreCoord=ep.xz;
    vec3 largeDetail=texture2D(thermalMap,shoreCoord*.0371).rgb;
    float wake=largeDetail.y-.137;
    float slope=upNormal.y;
    float coast=smoothstep(21.,57.,ep.z+abs(ep.x)*.19+11.*wake);
    float frost=smoothstep(67.,96.,-ep.z+17.*wake+.37*elev+4.61*cos(ep.x*.11));
    float highSnow=smoothstep(71.,117.,-ep.z+elev+sin(ep.x*.43)+9.*wake);
    float arctic=max(frost,highSnow*.593);
    float sand=smoothstep(.173,1.771,elev-1.137*coast+.249*largeDetail.b);
    vec3 ground=vec3(0.);
    vec3 micro=vec3(0.);
    float sheen=0.;
    if(arctic<.999){
     vec3 rock=triplet(tropicStone,ep*.171,mask);
     vec3 turf=texture2D(grassIsle,ep.xz*.161).rgb;
     vec3 loess=texture2D(loessMap,ep.xz*.186).rgb;
     vec3 rockColor=rock*mix(vec3(.447,.582,.347),vec3(.854,.819,.731),coast);
     vec3 forest=mix(turf*vec3(.63,.873,.472),largeDetail*vec3(.153,.411,.172),.71);
     vec3 green=mix(rockColor,forest,smoothstep(.487,.871,slope+.432*wake));
     vec3 river=rock*vec3(.466,.661,.342);
     vec3 beach=loess*vec3(1.73,1.464,1.172);
     float shell=smoothstep(.243,.821,slope+.277*wake);
     vec3 sediment=mix(river,mix(rockColor,beach,shell),coast);
     ground=mix(sediment,green,sand);
     float darken=1.-smoothstep(.26,1.17+.17*wake,elev);
     sheen=.342*darken;
     ground*=mix(vec3(1.),vec3(.535,.633,.707),darken);
     if(coast>.11&&elev<.343){
      vec2 wav=ep.xz*2.374;
      float a=sin(wav.x+sin(wav.y+reefTime*.741)*1.243-reefTime*.863);
      float b=cos(wav.y*1.367+sin(wav.x*.641+reefTime)*2.883+reefTime*.637);
      float lightline=1.-smoothstep(.017,.191,abs(a+b));
      ground=mix(ground,loess*vec3(.327,.639,.588)*(1.+lightline*.529),coast*(1.-smoothstep(.033,.343,elev)));
     }
     micro=detail3(tropicNormal,ep*.174,mask)*mix(.351,.114,shell*coast*(1.-sand));
    }
    if(arctic>.001){
     vec3 rockUV=ep*.151;
     rockUV.y+=.257*rockUV.x+.066*rockUV.z;
     vec3 rock=triplet(northMap,rockUV,mask);
     float stone=dot(rock,vec3(.33,.51,.16));
     vec3 basalt=mix(vec3(.031,.047,.072),vec3(.369,.412,.463),smoothstep(.019,.294,stone));
     float swale=triplet(powderMap,ep*.043,mask).r;
     vec3 white=triplet(snowMap,ep*.227,mask);
     float drift=.654+.517*swale+.13*white.r;
     float powder=smoothstep(.387,.811,slope+(swale-.417)*.397+(.153-stone)*1.803+.19*(highSnow-.774));
     vec3 snow=vec3(.697,.79,.853)*drift*(.474+white.r);
     vec3 blueIce=mix(vec3(.081,.216,.291),vec3(.469,.721,.794),swale);
     vec3 polar=mix(basalt,snow,powder);
     float sheet=(1.-smoothstep(.737,1.384+.473*swale,elev))*frost;
     polar=mix(polar,blueIce,sheet);
     ground=mix(ground,polar,arctic);
     vec3 cryo=detail3(northNormal,rockUV,mask);
     vec3 iceBump=detail3(powderNormal,ep*.094,mask);
     micro=mix(micro,mix(cryo*.786,iceBump*.216,powder),arctic);
     sheen=mix(sheen,.097+.564*sheet,arctic);
    }
    diffuseColor.rgb*=max(vec3(.002),ground);
   `)
   .replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    roughnessFactor=max(.107,roughnessFactor-sheen);
   `)
   .replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    normal=normalize(normal+mat3(viewMatrix)*micro);
   `)
  w.tracks?.(s)
 }
 material.customProgramCacheKey=()=>'island-terrain-v2'
 return material
}
function dome(w){
 const sky=w.scene.environment
 const material=new T.ShaderMaterial({
  side:T.BackSide,depthTest:true,depthWrite:false,
  uniforms:{
   skyBackdrop:{value:sky},
   skyAngle:{value:w.scene.backgroundRotation.y},
   skyTint:{value:w.scene.fog.color},
   snow:{value:0}
  },
  vertexShader:`
   varying vec3 worldRay;
   void main(){
    worldRay=position;
    vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
    gl_Position=p.xyww;
   }
  `,
  fragmentShader:`
   varying vec3 worldRay;
   uniform sampler2D skyBackdrop;
   uniform float skyAngle,snow;
   uniform vec3 skyTint;
   void main(){
    vec3 n=normalize(worldRay);
    vec2 uv=vec2(fract((atan(n.z,n.x)+skyAngle)/6.2831853+.5),asin(n.y)/3.1415926+.5);
    vec3 c=textureLod(skyBackdrop,uv,.417).rgb;
    float seam=min(uv.x,1.-uv.x);
    if(seam<.027)c=mix(c,textureLod(skyBackdrop,vec2(1.-uv.x,uv.y),.417).rgb,.5*(1.-smoothstep(0.,.027,seam)));
    float elevation=smoothstep(-.031,.217,n.y);
    c*=mix(vec3(1.31,1.39,1.421),vec3(.828,1.051,1.226),snow);
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    gl_FragColor.rgb=mix(skyTint,gl_FragColor.rgb,elevation);
    #include <colorspace_fragment>
   }
  `
 })
 const shell=new T.Mesh(new T.SphereGeometry(1,44,26),material)
 shell.frustumCulled=false;shell.renderOrder=998
 shell.castShadow=shell.receiveShadow=false
 w.scene.background=null
 w.live.add(shell)
 return material.uniforms.snow
}
export function atmosphere(w){
 const photo=imageTex('art/kloppenheim_06_puresky.webp')
 photo.mapping=T.EquirectangularReflectionMapping
 const scene=w.scene
 scene.environment=photo
 scene.backgroundRotation.y=scene.environmentRotation.y=1.371
 const night=dome(w)
 const sun=w.sun
 const sunFrom=V(-35,52,-45)
 const anchor=V(0,4,0),dir=V(-70,104,-90)
 sun.position.copy(dir).add(anchor)
 sun.target.position.copy(anchor)
 const c=sun.shadow.camera
 Object.assign(c,{left:-36,right:36,top:36,bottom:-36,near:.21,far:281})
 c.updateProjectionMatrix()
 const north=C(0xaac3da),south=C(0xb1d5d6),center=C(0x97b8a9)
 const warm=C(0xffdc9f),cold=C(0xfff1dd)
 const sky=scene.children.find(o=>o.isHemisphereLight)
 const ground=C(0x80983e),silver=C(0x9dabc7)
 w.tick((t,dt,s,pos)=>{
  const snow=smooth((-pos.z-63)/39)
  const clear=smooth((Math.max(Math.abs(pos.x),Math.abs(pos.z))-17)/34)
  const under=1-smooth((pos.y-7)/19)
  scene.environmentIntensity=mix(.752,1.142,snow)
  scene.fog.density=mix(.0137+.0075*under,.00899,clear)+.00063*snow
  scene.fog.color.copy(center).lerp(south,clear).lerp(north,snow)
  night.value=snow
  sky.groundColor.copy(ground).lerp(silver,snow)
  sky.intensity=mix(1.376,1.518,snow)
  sun.color.copy(warm).lerp(cold,snow)
  sun.intensity=mix(5.483,4.109,clear)-snow*.872
  if(pos.distanceToSquared(anchor)>8.7**2){
   anchor.set(Math.round(pos.x/4)*4,Math.round(pos.y/5)*5,Math.round(pos.z/4)*4)
   sun.target.position.copy(anchor)
   sun.position.copy(dir).add(anchor)
  }
 })
}
export function lagoonWater(w){
 const surface=water(w,{forest:true,y:.214,width:1040,depth:1040,x:0,z:12})
 surface.material.transparent=true
 surface.material.depthWrite=true
 surface.renderOrder=-2
 const previous=surface.material.onBeforeCompile
 surface.material.onBeforeCompile=(shader,r)=>{
  previous.call(surface.material,shader,r)
  shader.fragmentShader=shader.fragmentShader.replace('vec3 waterBody=mix(outgoingLight',`
    float ocean=smoothstep(24.,57.,wpWater.z+.41*abs(wpWater.x));
    vec3 reef=mix(vec3(.014,.144,.179),vec3(.033,.362,.339),smoothstep(.23,1.,1.-depth));
    reef+=vec3(.029,.143,.119)*smoothstep(.41,.794,waves);
    reflectedColor=mix(reflectedColor,reflectedColor*vec3(.88,1.084,1.27),ocean);
    outgoingLight=mix(outgoingLight,reef*1.391,ocean*.93);
    vec3 waterBody=mix(outgoingLight`)
  shader.fragmentShader=shader.fragmentShader.replace('outgoingLight=mix(waterBody,reflectedColor',`
    waterBody=mix(waterBody,reef+outgoingLight*.46,ocean*.636);
    vec2 offsetSkiff=wpWater.xz-vec2(-26.591,63.127);
    float boatCross=abs(dot(offsetSkiff,vec2(.11673,-.99316)));
    float boatLong=dot(offsetSkiff,vec2(.99316,.11673));
    float hull=.581-.599*pow(clamp((boatLong+.353)*.499,0.,1.),2.39);
    if(boatLong> -1.483&&boatCross<hull)discard;
    float clearPool=(1.-smoothstep(8.,26.,length(cameraPosition-wpWater)))*smoothstep(.057,.71,eyeDir.y);
    diffuseColor.a=1.-clearPool*ocean*mix(.741,.482,depth);
    outgoingLight=mix(waterBody,reflectedColor`)
 }
 surface.material.customProgramCacheKey=()=>'island-water-v3'
 w.reflectable=(p,look)=>p.z> -87&&!(p.y>25&&look.y>-.285)
}
