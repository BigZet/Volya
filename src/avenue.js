import * as T from 'three'
import {clone as cloneRig} from 'three/addons/utils/SkeletonUtils.js'
import {group,V,C,box,oval,cyl,ring,rod,pipe,rng,mat,mesh,grid,ao,pack,PI,TAU,textured,canvasTex,tex} from './geo'
import {sidewalks} from './nevaRoutes'
import {loadCharacter} from './worldActors'
import {wrap} from './flight'
import {armReach,crouch,pivot,shoeMap,treads} from './avenueRig'
import {promenade} from './avenuePaths'
import {watchers,walkClock,attendFlock} from './avenueFocus'
const {sin,cos,atan2,hypot,min,max,abs,sqrt,pow}=Math
// The pavement paths and the stride calibration are both in metres.
const caps=[0x2c3b48,0x593336,0x6c6f61,0x3e4d42,0x9d875f,0x20282d,0x475669]
const colors=[0xa4573d,0x234252,0x91a070,0x394253,0xb89263,0x455242,0x873c48,0x555253,0x377d96,0x40514a,0xb2a48f,0x762d2c,0x3b5776]
const profiles={
 local:{name:'local',height:1.78,period:1.414,idle:.03,eye:1.62,
  ground:[24,24,26,26,27,26,25,24,23,22,22,22,24,30,21,15,14,13,14,13,14,14,15,15,17,16,17,17,18,17,18,18,20,19,20,19,20,20,23,27,21,19,18,18,19,20,21,20],
  lift:[6,7,8,8,9,9,9,10,11,12,14,16,19,22,23,17,12,9,7,4,3,2,1,1,1,1,2,3,5,7,9,11,14,17,21,23,27,30,33,30,21,16,13,10,8,7,6,6],
  bias:[0,0,0,0,0,0,1,0,0,0,0,0,0,1,0,0,1,1,0,1,1,1,1,1,0,1,1,1,0,1,1,1,0,1,2,1,0,0,0,2,4,2,2,1,1,0,1,0]},
 student:{name:'student',height:1.65,period:1.298,idle:.032,eye:1.454,
  ground:[27,27,29,29,30,29,29,28,28,28,29,31,35,36,19,14,12,11,12,12,13,13,14,15,16,16,17,16,17,16,17,17,18,18,18,17,18,18,22,32,27,26,25,25,26,25,26,24],
  lift:[6,7,8,8,9,9,9,9,10,11,13,16,21,27,23,18,13,10,8,6,5,4,3,3,2,3,4,5,6,7,10,11,13,16,19,21,25,27,30,30,20,15,11,9,7,6,5,5],
  bias:[0,0,0,0,0,1,2,1,0,0,1,3,5,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,1,4,2,1,0,0,0,0,0]},
 studio:{name:'studio',height:1.7,period:1.402,idle:.038,eye:1.552,
  ground:[25,25,26,27,27,26,25,23,23,22,22,22,25,32,27,22,21,19,20,20,20,20,21,21,22,21,23,22,23,22,23,23,24,24,24,24,26,27,33,31,25,23,22,22,23,22,23,21],
  lift:[5,6,7,8,8,8,7,8,9,10,12,14,17,21,22,17,13,9,7,5,3,2,2,1,1,1,3,3,5,7,9,11,13,16,19,23,26,28,32,25,18,14,11,9,7,5,5,4],
  bias:[0,0,1,0,1,0,1,1,1,1,1,1,1,1,0,0,0,1,1,0,1,1,0,0,1,1,0,1,0,1,1,1,1,1,1,1,0,0,-1,4,3,2,2,1,0,1,0,1]},
 sailor:{name:'sailor',height:1.76,period:1.302,idle:.013,eye:1.595,
  ground:[18,18,20,20,21,19,18,16,15,12,11,7,5,4,6,10,10,9,9,9,9,9,9,9,10,10,11,10,11,11,11,11,12,10,11,8,7,3,3,8,17,15,14,14,15,15,16,15],
  lift:[5,5,6,7,8,7,7,8,9,9,11,13,16,18,21,22,19,14,10,6,4,3,1,1,1,2,3,3,5,7,9,10,12,14,18,21,24,27,30,31,31,25,20,14,10,7,4,4],
  bias:[1,1,1,1,1,1,1,1,0,1,0,0,0,0,0,0,5,6,6,3,2,1,1,1,1,1,1,1,1,0,1,0,0,1,0,0,0,0,0,0,2,7,11,9,7,4,2,1]}
}
function pick(i){
 if([3,18,22,26,46].includes(i))return profiles.sailor
 switch(i%11){
  case 1:case 5:case 7:case 10:return profiles.student
  case 2:case 6:case 9:return profiles.studio
  default:return profiles.local
 }
}
const clamp=x=>max(0,min(1,x))
const smooth=x=>{let t=clamp(x);return (3-2*t)*t*t}
const band=(x,a,b,w=.026)=>smooth((x-a)/w)*smooth((b-x)/w)
const rigs=new WeakMap()
function fabrics(g,profile){
 const p=g.attributes.position,rights=profile.name
 const weight=new T.Uint8BufferAttribute(new Uint8Array(p.count*3),3,true)
 for(let i=0;i<p.count;i++){
  const x=abs(p.getX(i)),y=p.getY(i),z=p.getZ(i)
  let coat=0,pants=0,hair=0
  if(rights==='local'){
   coat=band(y,.881,1.488,.034)
   if(x>.18)coat*=smooth((y-.979-1.06*x)/.031)
   if(x>.31)coat=0
   pants=band(y,.102,.907,.036)
   hair=smooth((y-1.672+.061*smooth((.06-z)/.051))/.024)
  }else if(rights==='student'){
   coat=band(y,.745,1.383,.025)
   if(x>.211)coat*=smooth((y-.822)/.018)
   if(y>1.291&&x<.059&&z>-.045)coat*=smooth((1.319-y)/.019)
   pants=band(y,.118,.777,.034)
   hair=band(y,1.302,1.72,.023)*max(smooth((y-1.465)/.054),smooth((-.026-z)/.064))
  }else if(rights==='studio'){
   coat=band(y,.773,1.392,.046)
   if(x>.299)coat*=smooth((y-.921)/.043)
   if(z>.021&&x<.094)coat*=max(smooth((x-.017)/.063),smooth((1.21-y)/.07))
   pants=band(y,.155,.828,.046)
   hair=band(y,1.421,1.739)*max(smooth((y-1.565)/.047),smooth((-.061-z)/.047),smooth((.017-p.getX(i))/.083)*smooth((y-1.5)/.048))
  }else{
   coat=band(y,.69,1.664,.034)
   if(y>1.366&&x<.141&&z>-.013)coat*=smooth((1.434-y)/.061)
   if(x>.314)coat*=smooth((y-.885)/.023)
   pants=band(y,.315,.724,.021)
  }
  pants*=smooth((.291-x)/.081)
  weight.setXYZ(i,coat,pants,hair)
 }
 return weight
}
// Artist variants share the same four rigs, clips and tangent-space maps.
// The weave travels with the bind positions instead of sliding over cloth.
// Centres measured in the original meshes, before skinning. Their UV seams
// cross the eyes, so the pair of lids must be shaped in bind space.
const portrait={
 local:[-.036,.034,1.6404,.083,0xa56a51],
 student:[-.027,.041,1.444,.060,0xb77154],
 studio:[-.034,.033,1.5635,.092,0xc39883],
 sailor:[-.037,.038,1.596,.126,0x965541]
}
const wrists={
 local:[-.476,.948,-.039,.103,.006],
 student:[-.384,.861,-.001,.097,.015],
 studio:[-.422,.92,.004,.099,.025]
}
function detail(mesh,geos,lod){
 const m=mesh.material
 if(m.userData.grade.value===lod&&mesh.geometry===geos[lod])return
 mesh.geometry=geos[lod]
 m.userData.grade.value=lod
 // Coarse UV triangles use their original vertex colours along an atlas cut.
 // Normal detail there would only flicker when a character walks past a lamp.
 m.normalScale.setScalar(lod===0?.616:lod===1?.195:.051)
}
function blink(material,t,near){
 const lens=material.userData.lids
 if(!lens)return
 if(!near){lens.z=0;lens.w=0;return}
 const period=3.14+1.78*(.5+.5*sin(7.23*lens.x+.53))
 const clock=(t+lens.y+.228*sin(t*.762+lens.x)+80)%period
 const close=u=>smooth(u/.068)*(1-smooth((u-.091)/.147))
 lens.z=max(close(clock),clock>.319&&sin(t*.73+lens.y)>.797?close(clock-.319):0)
 lens.w=1
}
function costume(original,profile,i,shop=false){
 const m=original.clone();m.userData.shared=false
 const v=(i*7+3)%colors.length
 const office=profile===profiles.studio,sailor=profile===profiles.sailor,man=profile===profiles.local
 const trouser=C([0x434d60,0x343c42,0x3c4a58,0x485351,0x4f4a45][i%5])
 const hair=C([0x6f482d,0x34261e,0x28221d,0x92867b,0x584536,0xa87545,0x372626][i%7])
 const intensity=[.86,1,.92,1,.78,1,.93][i%7]
 const fabric=man?1.3:office?.823:sailor?1.23:1.07
 const jacket=sailor?[0xc79b32,0x7c5148,0x7c9166,0x345567,0x835a36,0x854636,0x235d51][i%7]:colors[v]
 const tint=C(jacket).multiplyScalar(fabric)
 const skin=[1.015,.95,.879,.827,1.06,.936,.767][(i+1)%7]
 m.color.setRGB(skin,skin,skin)
 m.roughness=.816;m.metalness=0;m.side=T.DoubleSide
 m.normalScale.set(.616,.616)
 const bun=[.027,-.048,-.026,.003,-.063,.013][i%6]
 const silver=office&&(shop||[13,20,31,42].includes(i))?0:1
 const pattern=!shop&&man&&[4,14,25,33,44].includes(i)?1:0
 const fit=new T.Vector3(bun,silver,pattern)
 const [left,right,ey,depth,tone]=portrait[profile.name]
 const centres=new T.Vector4(left,right,ey,depth),loadGrip=new T.Vector4(0,0,0,0)
 m.userData.grade={value:0}
 m.userData.loadGrip=loadGrip
 const lids=m.userData.lids=new T.Vector4(i,i*7.224+(shop?.839:0),0,0)
 m.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{
   coatBase:{value:tint},trouserBase:{value:trouser},hairBase:{value:hair},
   grade:m.userData.grade,centres:{value:centres},tone:{value:C(tone)},lids:{value:lids},loadGrip:{value:loadGrip},
   tintRatio:{value:shop&&profile===profiles.student?0:intensity},
   garment:{value:man?0:sailor?1:office?2:3},tailoring:{value:fit}
  })
  const head='uniform float garment; uniform vec3 tailoring; varying vec3 dye; varying float seam; varying vec3 facial; varying vec3 coarseTint; uniform float grade;\n'
  shader.vertexShader=head+'uniform sampler2D map; uniform vec4 loadGrip; attribute vec3 clothes;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
    dye=clothes; facial=position;
    coarseTint=vec3(0.);
    #ifdef USE_MAP
     if(grade>.5)coarseTint=textureLod(map,vMapUv,.272).rgb;
    #endif
    if(loadGrip.w>1.5&&abs(abs(position.x)-abs(loadGrip.x))<.082&&abs(position.z-loadGrip.z)<.091){
     float bend=loadGrip.y-position.y;
     float t=smoothstep(.061,.134,bend);
     float tip=smoothstep(.112,.182,bend);
     float fingers=1.-smoothstep(.046,.09,position.z-loadGrip.z);
     transformed.x-=sign(position.x)*(.044*t+.033*tip)*fingers;
     transformed.y+=(.009*t+.086*tip)*fingers;
    }else if(loadGrip.w>.5&&abs(position.x-loadGrip.x)<.087&&abs(position.z-loadGrip.z)<.087){
     float below=loadGrip.y-position.y;
     if(below>.078&&below<.214){
      // Curl the four fingers around the handle. The thumb lies alongside.
      float base=smoothstep(.082,.146,below);
      float curl=smoothstep(.121,.187,below);
      float thumb=1.-smoothstep(.073,.099,position.z-loadGrip.z);
      transformed.x+=(.034*base+.029*curl)*thumb;
      transformed.y+=(.008*base+.079*curl)*thumb;
     }
    }
   seam=position.y+.036*position.z-.018*abs(position.x);
   if(garment>2.5){
    float crown=smoothstep(1.489,1.667,position.y)*tailoring.x;
    transformed.x*=1.+crown*2.9;
    transformed.y+=crown;
    transformed.z-=.47*crown;
   }
  `)
  shader.fragmentShader=head+'uniform vec4 centres,lids; uniform vec3 tone; uniform vec3 coatBase,trouserBase,hairBase; uniform float tintRatio;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   #ifdef USE_MAP
    if(grade>.5){
     // UV islands collapse across some distant triangles. Interpolate the
     // three real albedos only on those faces, not across unrelated atlas tiles.
     float stretch=length(fwidth(vMapUv))/max(.00001,length(fwidth(facial)));
     float blend=smoothstep(1.059,2.182,stretch);
     diffuseColor.rgb=mix(diffuseColor.rgb,diffuse*coarseTint,blend);
    }
   #endif
   float lum=max(.001,dot(diffuseColor.rgb,vec3(.27,.61,.12)));
   vec3 keep=diffuseColor.rgb;
   float red=(keep.r-keep.b)/max(.015,keep.r);
   float t=.137+2.38*lum;
   vec3 coat=coatBase*t;
   float tint=dye.r;
   if(garment<.5){
    tint*=1.-smoothstep(.17,.4,red);
    if(tailoring.z>.5){
     float y=seam*31.;
     float aa=clamp(fwidth(y),.001,.5);
     float narrow=1.-smoothstep(.096-aa,.096+aa,abs(fract(y)-.5));
     float edge=smoothstep(.973,.994,seam)*(1.-smoothstep(1.358,1.379,seam));
     coat=mix(coat,vec3(.713,.691,.593)*t,narrow*edge);
    }
   }
   if(garment>.5&&garment<1.5||garment>2.5){
    float wool=1.-smoothstep(.17,.519,keep.b/max(.001,keep.g));
    float warmth=smoothstep(.048,.138,keep.r-keep.b);
    tint*=wool*warmth;
   }
   vec3 bottom=trouserBase*(.168+4.23*lum);
   float shade=1.-smoothstep(.067,.152,lum);
   vec3 hair=hairBase*(.19+7.08*lum);
   if(garment>1.5&&garment<2.5){
    float streak=(1.-smoothstep(.267,.471,red))*tailoring.y;
    shade=max(shade,streak);
    hair=hairBase*(.214+2.37*sqrt(lum));
   }
   diffuseColor.rgb=mix(keep,coat,tint*tintRatio);
   diffuseColor.rgb=mix(diffuseColor.rgb,bottom,dye.g*.78);
    diffuseColor.rgb=mix(diffuseColor.rgb,hair,dye.b*.932*shade);
    if(lids.w>.5&&facial.z>centres.w-.029&&abs(facial.y-centres.z)<.014){
     // Each eye has a gently bowed lash line. Most of the closing motion
     // comes from the upper lid. The lower lid covers the last quarter.
     float cx=facial.x<0.?centres.x:centres.y;
     float iris=garment>2.5?1.11:garment>.5&&garment<1.5?.897:1.;
     vec2 q=(facial.xy-vec2(cx,centres.z))*vec2(53.5,133.3);
     float pupil=length(q*vec2(2.94,1.18)/iris);
     if(max(abs(q.x),abs(q.y))<1.51){
      float lid=lids.z;
      float edge=1.-smoothstep(.8,1.16,length(q*vec2(.92,.85)));
      float x2=q.x*q.x;
      float upper=.91-.411*x2-1.153*lid;
      float lower=-.874+.327*x2+.597*lid;
      float area=max(smoothstep(upper-.162,upper+.138,q.y),1.-smoothstep(lower-.151,lower+.181,q.y));
      float mask=(1.-smoothstep(1.04,1.49,length(q*vec2(1.119,.986))))*smoothstep(.014,.444,lid)*area;
      float line=1.-smoothstep(.035,.247,abs(q.y-upper+.046));
      vec3 eyelid=tone*diffuse*(.869+.151*cos(2.6*q.y+1.4)-.151*x2);
      eyelid*=1.-.685*line*edge;
      float core=(1.-smoothstep(.236,.554,pupil))*.133;
      float shine=1.-smoothstep(.069,.248,length((q-vec2(.061,.219))*vec2(2.76,1.12)));
      diffuseColor.rgb=diffuseColor.rgb*(1.-core)+shine*vec3(.071,.079,.091);
      diffuseColor.rgb=mix(diffuseColor.rgb,eyelid,mask);
     }
    }
  `)
 }
 m.customProgramCacheKey=()=> 'avenue-textile-v6'
 return m
}
function parts(a){
 const bones={},surfaces=[]
 a.traverse(o=>{if(o.isBone)bones[o.name]=o;if(o.isSkinnedMesh)surfaces.push(o)})
 surfaces.sort((a,b)=>b.geometry.index.count-a.geometry.index.count)
 return {bones,surfaces}
}
function sample(source,clips,profile){
 if(rigs.has(source))return rigs.get(source)
 const actor=cloneRig(source),{bones,surfaces}=parts(actor)
 const geos=surfaces.map(m=>m.geometry),layout=fabrics(geos[0],profile)
 for(let g of geos)g.setAttribute('clothes',layout)
 const names=Object.keys(bones)
 const pose=()=>names.map(id=>[bones[id].position.clone(),bones[id].quaternion.clone()])
 const mixer=new T.AnimationMixer(actor)
 mixer.clipAction(clips.find(c=>c.name==='walk')).play()
 const motion=[]
 for(let i=0;i<24;i++){
  mixer.setTime(i/24)
  motion.push(pose())
 }
 // Feet from opposite half-steps meet in the relaxed standing pose.
 const rest=motion[0].map(([p,q],i)=>[p.clone().lerp(motion[12][i][0],.5),q.clone().slerp(motion[12][i][1],.5)])
 names.forEach((name,i)=>{bones[name].position.copy(rest[i][0]);bones[name].quaternion.copy(rest[i][1])})
 actor.updateMatrixWorld(true)
 // Align the two soles once on the standing pose. The rig's hips and
 // ankles are in centimetres and have arbitrary local axes.
 const sole=[1,1],skin=surfaces[0],pos=skin.geometry.attributes.position,point=V()
 for(let i=0;i<pos.count;i++)if(pos.getY(i)<.157){
  const k=pos.getX(i)>0?0:1
  sole[k]=min(sole[k],skin.getVertexPosition(i,point).applyMatrix4(skin.matrixWorld).y)
 }
 for(let k=0;k<2;k++){
  const name=k?'RightUpLeg':'LeftUpLeg'
  const transform=bones[name].parent.matrixWorld.clone().invert()
  point.set(0,profile.idle-sole[k],0).applyMatrix4(transform).sub(V().applyMatrix4(transform))
  rest[names.indexOf(name)][0].add(point)
 }
 names.forEach((name,i)=>bones[name].position.copy(rest[i][0]))
 actor.updateMatrixWorld(true)
 const shared={geos,motion,rest,names,shoes:shoeMap(bones)}
 rigs.set(source,shared)
 mixer.stopAllAction();mixer.uncacheRoot(actor)
 for(let o of surfaces)o.skeleton.dispose()
 return shared
}
function cap(head,tone,soft=false){
 const cotton=textured('fabric_pattern_07',tone,.9,.321)
 cotton.side=T.DoubleSide
 const rim=mat(C(tone).multiplyScalar(.687),.764)
 const point=(u,v)=>{
  const a=u*TAU,r=Math.cos(v*PI*.5),p=sin(a),q=cos(a)
  const peak=soft?.159:.141
  const rad=(1-(soft?.004:.009)*Math.cos(a*6))*(1+.075*v)
  return [p*.111*r*rad,peak*pow(sin(v*PI*.5),.839)+.011*q*r,(q*.129-.003)*r*rad]
 }
 mesh(head,grid(46,16,point),cotton)
 for(let i=0;i<6;i++){
  const ridge=Array.from({length:11},(_,j)=>point(i/6,j/10))
  pipe(head,ridge,.00094,soft?cotton:rim,11,5)
 }
 if(soft){
  const band=mesh(head,grid(40,4,(u,v)=>{
   const [x,y,z]=point(u,0)
   return [x*1.031,y+v*.043,z*1.03]
  }),cotton)
  band.position.y=-.017
 }else{
  const top=mesh(head,grid(20,12,(u,v)=>{
   const x=2*u-1,bulge=sqrt(1-x*x)
   return [x*.103,.009*bulge+.008-.012*x*x-.015*v*v,.027+(.088+.076*v)*bulge]
  }),cotton)
  const under=top.clone();under.material=rim;under.position.y=-.0022;head.add(under)
  oval(head,0,.141,-.003,.008,.006,.009,cotton,9)
  const rope=mat(C(tone).multiplyScalar(1.3),.819)
  for(let k of [.012,.021])pipe(head,Array.from({length:48},(_,i)=>{
   const a=TAU*i/48,p=point(i/48,.026)
   return [p[0]*1.012,k+.01*cos(a),p[2]*1.01]
  }),.0012,rope,46,4,true)
  const thread=mat(0xcec4a0,.8)
  for(let i=0;i<3;i++){
   const gap=.029-.007*i,dy=.057-.0065*i
   pipe(head,[[-gap,dy,.116+.007*i/3],[0,dy-.004,.123+.003*i/3],[gap*.3,dy+.003,.123+.003*i/3]],.00126,thread,6,5)
  }
 }
}
function glasses(head,width=1){
 head.scale.multiplyScalar(width)
 const acetate=mat(0x19171b,.29,.067),gold=mat(0xa98c52,.358,.64)
 const glass=mat(0x14222c,.146,.381,{side:T.DoubleSide})
 const signed=x=>Math.sign(x)*pow(abs(x),.652)
 for(let side of [-1,1]){
  const lens=group(head,.042*side,0,0)
  lens.rotation.y=side*.195
  const pt=u=>[.034*signed(cos(u*TAU)),.021*signed(sin(u*TAU)),0]
  pipe(lens,Array.from({length:24},(_,i)=>pt(i/24)),.0027,acetate,26,6,true)
  mesh(lens,grid(26,4,(u,v)=>{
   const p=pt(u)
   return [p[0]*v,p[1]*v,.002*(1-v*v)]
  }),glass)
  box(lens,side*.033,.009,0,.008,.007,.005,gold)
  pipe(lens,[[.032*side,.01,0],[.042*side,.011,-.006],[.057*side,.004,-.09],[.055*side,-.023,-.119]],.0026,acetate,11,6)
 }
 pipe(head,[[-.01,.008,.005],[0,.012,.011],[.01,.008,.005]],.003,acetate,7,6)
}
function kraftPrint(leaf){
 return tex('street-kraft-'+(leaf?1:0),()=>canvasTex(256,304,(c,w,h)=>{
  const r=rng(16943),side=leaf?'#b48461':'#bd915e',front=leaf?'#c6987c':'#c9a067'
  const tone=c.createLinearGradient(0,0,w,0)
  for(const [x,color]of [[0,side],[.066,front],[.557,front],[.91,front],[1,side]])tone.addColorStop(x,color)
  c.fillStyle=tone;c.fillRect(0,0,w,h)
  c.fillStyle='#38170024';c.fillRect(0,0,w,23);c.fillRect(0,h-12,w,12)
  c.fillStyle='#ffe4b079';c.fillRect(0,22,w,2);c.fillRect(0,h-12,w,2)
  c.strokeStyle=c.fillStyle=leaf?'#26392b':'#532b19'
  c.lineWidth=3;c.lineCap='round'
  c.save();c.translate(128,122)
  c.beginPath();c.arc(0,0,48,0,TAU);c.stroke()
  if(leaf){
   c.rotate(.547)
   c.beginPath();c.moveTo(0,39);c.lineTo(0,-27);c.stroke()
   for(let i=0;i<6;i++){
    const sign=i%2?1:-1
    c.beginPath();c.ellipse(10*sign,23-i*10,5.8,14,sign*.843,0,TAU);c.fill()
   }
  }else{
   c.rotate(-.124)
   c.beginPath();c.ellipse(0,6,31,19,0,0,TAU);c.fill()
   c.strokeStyle=front
   for(let i=0;i<3;i++){
    const x=-10+12*i
    c.beginPath();c.moveTo(x+4,-14);c.lineTo(x-4,0);c.stroke()
   }
  }
  c.restore();c.textAlign='center'
  c.font='bold 33px Georgia';c.fillText(leaf?'ТРАВЫ':'БУЛОЧНАЯ',128,211,215)
  c.font='bold 15px Arial';c.fillText('П Е Т Е Р Б У Р Г',128,240)
  const img=c.getImageData(0,0,w,h)
  for(let i=0;i<img.data.length;i+=4){
   const blot=(r()-.5)*23+(r()>.961?-22:0)
   for(let j=0;j<3;j++)img.data[i+j]+=blot
  }
  c.putImageData(img,0,0)
 }))
}
function paperBag(bag,w,h,d,leaves,trim){
 const paper=mat(0xffffff,.879,0,{map:kraftPrint(leaves),side:T.DoubleSide})
 const end=mat(leaves?0x996745:0x9e7545,.91,0,{side:T.DoubleSide})
 const lip=mat(0x573b22,.876,0)
 const y=-h-.112
 for(const sign of [-1,1]){
  const face=(u,v)=>{
   const q=(u-.5)*d
   const x=.5*w+.0061*v*(1-v)*sin(12*u+3.4*v)-.012*v*v+.0037*v*v*v*cos(3.4*u+sign)
   return [x*sign,y+v*h,-q*sign]
  }
  mesh(bag,grid(12,8,face),paper)
  mesh(bag,grid(8,8,(u,v)=>{
   const a=face(0,v),q=face(1,v)
   return [(a[0]-u*(a[0]+q[0])),a[1],a[2]*(1-.236*v**3*(1-abs(2*u-1)))]
  }),end)
  pipe(bag,Array.from({length:11},(_,j)=>face(j/10,1)),.00114,trim,11,4)
  for(const side of [-1,1]){
   const p=face(.5-side*sign*.31,.946)
   rod(bag,[p[0]+.0013*sign,p[1],p[2]],[p[0]-.0017*sign,p[1],p[2]],.007,lip,7)
  }
 }
 box(bag,0,y+.002,0,w,.006,d,trim)
 box(bag,0,-.152,0,w*.827,.005,d*.795,lip)
}
function carryBag(p,anchor,r,spec,i){
 const office=spec.name==='studio'
 const shade=i%3===0?0x442c24:i%3===1?0x352926:0x151e25
 const trim=mat(office?0x30221f:0x765632,.68,.02)
 const buckle=mat(0xad8851,.422,.615),h=office?.184:.252,d=office?.24:.211,w=office?.094:.141
 const carrier=group(anchor),bag=group(carrier,0,.022,0)
 if(office){
  const leather=textured('fabric_pattern_07',shade,.562,.147)
  box(bag,0,-h/2-.112,0,w,h,d,leather,.015,2)
  pipe(bag,[[0,-.119,-.117],[0,-.112,-.071],[0,-.112,.082],[0,-.119,.117]],.003,buckle,9,5)
 }else paperBag(bag,w,h,d,i%3===0,trim)
 for(let sign of [-1,1]){
  pipe(bag,[[sign*w*.404,-.127,-d*.31],[sign*.009,-.041,-.048],[sign*.009,-.022,-.029],[sign*.009,-.022,.029],[sign*.009,-.041,.048],[sign*w*.404,-.127,d*.31]],.0054,trim,21,5)
  if(office){
   box(bag,w*.47*sign,-.147,0,.011,.084,d-.006,trim,.005,1)
   box(bag,w*.51*sign,-.179,0,.012,.034,.018,buckle,.003,1)
  }else{
   for(let z of [-1,1])rod(bag,[w*.5*sign,-h-.111,z*d*.5],[w*.427*sign,-.114,z*d*.5],.00128,trim,5)
  }
 }
 rod(bag,[0,-.023,-.043],[0,-.023,.043],.012,trim,9)
 pack(bag);p.bag=carrier
}
function headphones(head,i){
 const bass=mat(0x171819,.531,.216)
 const trim=mat(i%3?0xb7ac94:0x566878,.333,.63)
 const fabric=mat(0x282a32,.531,.216),pad=mat(0x3c3936,.531,.216)
 const arc=(sx,sy,steps)=>Array.from({length:steps+1},(_,j)=>{
  const a=PI*(j/steps-.5)
  return [sx*sin(a),sy*pow(max(0,cos(a)),.818),-.013*cos(a)]
 })
 for(let side of [-1,1]){
  let ear=group(head,side*.104,-.009,0)
  ear.rotation.z=.062*side
  ear.rotation.y=.102*side
  oval(ear,-side*.006,0,0,.019,.049,.043,bass,13)
  oval(ear,.008*side,.002,0,.022,.048,.041,fabric,14)
  cyl(ear,side*.024,.002,0,.034,.009,bass,18).rotation.z=PI/2
  ring(ear,.028*side,.002,0,.032,.0015,trim,22).rotation.y=PI/2
  cyl(ear,side*.028,.002,0,.022,.004,fabric,18).rotation.z=PI/2
  box(ear,side*.007,.056,0,.009,.058,.016,trim,.003,1)
  box(ear,side*.006,.086,0,.013,.028,.023,bass,.005,1)
  pipe(ear,[[side*.019,.008,-.035],[side*.019,.033,-.029],[side*.016,.048,0],[side*.019,.033,.029],[side*.019,.008,.035]],.0034,trim,14,5)
 }
 const a=arc(.11,.178,24)
 mesh(head,grid(24,4,(u,v,j)=>{
  const [x,y,z]=a[j]
  return [x,y+.004*sin(v*PI),z+(v-.5)*.031]
 }),mat(0x191b1e,.571,.135,{side:T.DoubleSide}))
 for(let s of [-1,1])pipe(head,a.map(([x,y,z])=>[x,y,z+s*.014]),.0028,bass,22,5)
 pipe(head,arc(.108,.172,26).slice(6,-6),.0088,pad,16,6)
 pack(head)
}
function spectacles(head,i){
 const metal=mat(i%2?0x52352c:0x95774d,.38,.539)
 const ebony=mat(0x251e1b,.38,.539)
 for(let sign of [-1,1]){
  const x=sign*.036
  const lens=group(head,x,0,0)
  lens.rotation.y=sign*.176
  let rim=ring(lens,0,0,0,.026,.00187,metal,26)
  rim.scale.y=.859
  const b=sign*.0242
  box(lens,b,.006,0,.006,.005,.003,ebony)
  pipe(lens,[[b,.006,0],[sign*.036,.006,-.009],[sign*.069,.003,-.068],[sign*.072,-.014,-.099]],.00182,ebony,12,5)
  oval(lens,-sign*.023,-.005,-.004,.003,.006,.005,metal,6)
 }
 pipe(head,[[-.012,.001,.004],[0,.006,.006],[.012,.001,.004]],.002,metal,8,5)
 pack(head)
}
function scarf(chest,i){
 // Follow the two lapels to a knot, then fold the narrow ends down the
 // front of the shirt. The collar hides the ends at the nape.
 const tone=[0x96432e,0x665475,0xa57a4c,0x37655e,0xa5434b,0x46627f,0x876551][i%7]
 const silk=textured('fabric_pattern_07',tone,.553,.157)
 silk.side=T.DoubleSide
 const thread=mat(0xdab888,.507,.181)
 const fold=(line,half)=>{
  const path=new T.CatmullRomCurve3(line.map(p=>V(...p)))
  const at=(u,v)=>{
   const p=path.getPoint(v),axis=path.getTangent(v)
   const q=(u-.5)*2
   p.x+=q*half*axis.y;p.y-=q*half*axis.x
   p.z+=.0025*cos(q*PI*1.34+.377*v)+.0011*sin(31*v)
   return p
  }
  mesh(chest,grid(10,15,at),silk)
  for(let u of [.047,.953])pipe(chest,Array.from({length:17},(_,j)=>at(u,j/16)),.00073,thread,18,4)
 }
 for(let s of [-1,1]){
  fold([[.04*s,1.377,.045],[.038*s,1.357,.083],[.026*s,1.347,.089],[.003,1.324,.093]],.013)
 }
 fold([[.001,1.326,.092],[.005,1.302,.101],[.013,1.274,.118],[.021,1.254,.135],[.019,1.23,.144],[.011,1.211,.142]],.0115)
 fold([[-.004,1.324,.094],[-.011,1.297,.107],[-.014,1.274,.119],[-.023,1.256,.133],[-.037,1.242,.131]],.014)
 const knot=group(chest,0,1.327,.094)
 knot.rotation.x=-.383;knot.rotation.z=-.171
 oval(knot,0,0,0,.019,.017,.014,silk,14)
 ring(knot,0,.002,0,.016,.0016,thread,19).rotation.x=PI*.5
 oval(knot,0,.002,.014,.0054,.0053,.0036,thread,8)
 pack(chest)
}
function look(p,actor,bones,i,r){
 const profile=p.profile
 actor.updateMatrixWorld(true)
 const socket=(id,x,y,z)=>{
  const q=group(actor)
  if(x!==undefined)q.position.set(x,y,z)
  else q.position.copy(actor.worldToLocal(bones[id].getWorldPosition(V())))
  bones[id].attach(q);p.props.push(q)
  return q
 }
 if(profile===profiles.local&&[4,14,19,36].includes(i)){
  headphones(socket('Head',0,1.617,-.014),i)
 }else if(profile===profiles.local&&i%4!==3&&i%9!==4){
  const head=socket('Head',0,1.666,-.012)
  cap(head,caps[(i*3+5)%caps.length],i%5===1);pack(head)
 }
 if(profile===profiles.local&&(i%5===0||i%4===2)){
  const lens=socket('Head',0,1.633,.116)
  glasses(lens,1.015);pack(lens)
 }
 if(profile===profiles.student&&[1,10,21,29,34,45].includes(i)){
  spectacles(socket('Head',.004,1.444,.086),i)
 }
 if(profile===profiles.studio&&[6,13,17,20,35,39].includes(i)){
  scarf(socket('Spine02',0,0,0),i)
 }
 if(profile===profiles.studio&&i%4===1){
  const lens=socket('Head',0,1.559,.115)
  glasses(lens,.971);pack(lens)
 }
 if(!p.platform&&profile!==profiles.sailor&&(i%4===0||profile===profiles.studio&&i%2===0)){
  const [x,y,z,lift,dz]=wrists[profile.name]
  const hand=socket('RightHand',x-.021,y-lift,z+dz)
  p.skin.material.userData.loadGrip.set(x,y,z,1)
  p.gripBasis=hand.quaternion.clone().invert()
  carryBag(p,hand,r,profile,i)
 }
 if(profile===profiles.local&&i%7===3){
  const wrist=socket('LeftForeArm',.433,1.017,-.055)
  let band=ring(wrist,0,0,0,.047,.009,0x28221d,21);band.rotation.x=PI/2
  cyl(wrist,.043,0,0,.021,.013,0xae9671,14).rotation.z=PI/2
  cyl(wrist,.05,0,0,.017,.006,0x152324,14).rotation.z=PI/2
  pack(wrist)
 }
}

const axisX=V(1,0,0),axisY=V(0,1,0),axisZ=V(0,0,1)
const ex=new T.Quaternion(),ey=ex.clone(),ez=ex.clone(),wrist=ex.clone(),body=ex.clone(),inverse=ex.clone()
function offset(p,joint,x,y,z){
 // Offset the walk pose in avatar axes, once. Reuse the bind transform for
 // all accessories so a turn of the head never leaves the glasses behind.
 const b=p.bones[joint]
 b.parent.getWorldQuaternion(inverse).invert().multiply(body)
 ex.setFromAxisAngle(axisX,x);ey.setFromAxisAngle(axisY,y);ez.setFromAxisAngle(axisZ,z)
 ex.premultiply(ey).premultiply(ez)
 wrist.copy(inverse).multiply(ex).multiply(inverse.invert())
 b.quaternion.premultiply(wrist)
}
function response(p,q){
 const top=p.profile.eye*p.height
 const duck=q.duck||0,hi=q.invite||0
 if(duck>.002){
  crouch(p,.207*duck)
  offset(p,'Spine01',.431*duck,-q.side*.151*duck,-q.side*.181*duck)
  offset(p,'neck',-.142*duck,q.side*.091*duck,0)
  offset(p,'Head',.186*duck,0,.037*duck)
  armReach(p,0,.171,top-.226*duck,.288,q.shield)
  if(!p.bag)offset(p,'RightArm',.178*duck,.061*duck,-.277*duck)
 }
 if(hi>.001){
  const t=q.clock,nod=sin(9.144*t)
  switch(q.gesture){
   case 0:
    armReach(p,0,.341+.105*sin(10.43*t),top+.022+.025*nod,.221,hi)
    offset(p,'Head',.054*hi*nod,0,.073*hi)
    break
   case 1:
    offset(p,'Head',(.105+.091*nod)*hi,0,-.071*hi)
    offset(p,'Spine01',.121*hi,0,0)
    armReach(p,0,.059,top-.272,.247,hi)
    break
   case 2:
    offset(p,'Spine01',.179*hi,-.137*hi,.062*hi)
    armReach(p,0,.147,top-.449+.039*nod,.517,hi)
    offset(p,'LeftHand',-.289*hi,.695*hi,.073*hi)
    offset(p,'Head',-.059*hi,0,.124*hi)
    break
   case 3:
    armReach(p,0,.144,top+.035-.027*nod,.164,hi)
    offset(p,'Head',.093*hi,0,.035*hi)
    break
  }
 }
}
function swingBag(p,q,time,stride,dt){
 const target=-.106*sin(TAU*time+.29)*stride+.044*(q.accel||0)+.157*(q.duck||0)
 if(!p.bagClock||dt>.21){p.bagClock=true;p.swing=target;p.spin=0}
 // Exact damped pendulum step; the bag trails the hand on a stop or
 // a half turn instead of snapping to a new phase with the walk cycle.
 const damp=3.879,rate=6.38,angle=rate*dt,decay=Math.exp(-damp*dt)
 const x=p.swing-target,v=p.spin,k=(v+damp*x)/rate
 p.swing=target+decay*(x*cos(angle)+k*sin(angle))
 p.spin=decay*(v*cos(angle)-(x*rate+damp*k)*sin(angle))
 p.bag.rotateX(p.swing)
 p.bag.rotateZ(-.35*(q.bank||0)+.065*(q.duck||0))
}
function step(p,q,t,near,notice,k,y,dt){
 const {motion,rest,names,geos}=p.rig
 const {bones,profile,root,width,height}=p
 const time=q.phase/TAU*1.421/(width*profile.period),n=(time%1)*24
 const a=Math.floor(n),b=(a+1)%24,frac=n-a,stride=smooth(q.stride)
 const {ground,lift,bias}=profile
 for(let j=0;j<names.length;j++){
  const bone=bones[names[j]]
  const [pa,qa]=motion[a][j],[pb,qb]=motion[b][j]
  bone.position.copy(pa).lerp(pb,frac);bone.quaternion.copy(qa).slerp(qb,frac)
  if(stride<.9999){
   bone.position.lerp(rest[j][0],1-stride)
   bone.quaternion.slerp(rest[j][1],1-stride)
  }
 }
 // A planted sole traces a curve when blending between walk and rest.
 // Heights in millimetres were measured twice per walk key on each rig.
 const phase=2*n,lo=Math.floor(phase),hi=(lo+1)%48,u=phase-lo
 const heightAt=track=>(1-u)*track[lo]+u*track[hi]
 const contact=.001*heightAt(ground)
 const rise=.004*heightAt(lift)+.00675*(1-2*stride)*heightAt(bias)
 p.actor.position.y=.003-contact*stride-profile.idle*(1-stride)+rise*stride*(1-stride)
 blink(p.skin.material,t,near)
 const damping=1-Math.exp(-min(.125,dt)*(q.duck>.043?11.8:6.7))
 const lookAway=(.05+.19*(1-stride))*sin(t*.792+p.i*2.137)
 const glance=.045*sin(t*1.171+p.i*.327)*smooth((sin(t*.53+p.i)+.12)*5)
 const view=notice?(q.glance??k*.754)+glance:lookAway+(q.look||0)
 p.turn+=damping*(view-p.turn)
 const tilt=q.elevation??-.383*max(-.95,min(.96,y-root.position.y-profile.eye*height))
 p.hi+=damping*((notice?tilt:0)-p.hi)
 p.greet+=damping*((p.platform&&notice&&q.rest>.27?1:0)-p.greet)
 root.getWorldQuaternion(body)
 if(near){
  const bank=q.bank||0,roll=.016*sin(t*.87+p.i)-.661*bank
  const shoulder=p.shop?.073:.263
  offset(p,'Spine01',.057*p.hi+.022*(q.accel||0),shoulder*p.turn,bank)
  offset(p,'neck',p.hi*.285,p.turn*.237,roll*.35)
  offset(p,'Head',p.hi*.658,p.turn*(.763-shoulder),roll*.65)
  if(stride<.991){
   const hold=1-stride
   const breath=(.0074*sin(t*2.1+p.i)+.0021*sin(t*2.327+p.i))*hold
   const rock=.017*hold*sin(t*.93+p.i*2.91)
   offset(p,'Spine01',.003*hold+breath,.011*hold*sin(t*.631+p.i),rock)
   offset(p,'LeftForeArm',-.037*hold+2*breath,.012*hold*sin(t*1.733+p.i),rock*.67)
   offset(p,'RightForeArm',-.027*hold+1.45*breath,0,-rock*.44)
  }
  if(q.steps){
   offset(p,'Spine01',q.lean,0,0)
   offset(p,'Head',-q.lean*.523,0,0)
   treads(p,q.steps)
   const catchRail=smooth((.537-abs(q.rail))/.263)
   if(catchRail>.001)armReach(p,0,q.arm||.467,Math.min(1.075,4.876-q.y),q.rail,catchRail)
  }else if(q.turn>0&&q.turn<1)pivot(p,q.turn,q.turnBy)
  if(q.indoor){
   const sway=q.sway||0
   offset(p,'Spine01',sway*.052,0,.012*sway)
   offset(p,'Head',-sway*.031,0,-.008*sway)
   if(q.hold>.001){
    if(q.strap)armReach(p,0,...q.strap,q.hold)
    else armReach(p,0,.353,1.492,.248+.032*sway,q.hold)
   }
  }
  if(p.greet>.007){
   const s=p.greet,v=.224*sin(t*8.43)*s
   offset(p,'LeftArm',-.854*s,.117*s,.682*s)
   offset(p,'LeftForeArm',-1.16*s,.054*s,v)
  }
  response(p,q)
  for(let i=0;i<2;i++){
   const foot=bones[i?'RightFoot':'LeftFoot'],pad=p.pads[i]
   const point=root.worldToLocal(foot.getWorldPosition(V()))
   const planted=1-smooth((point.y-.128)/.113)
   pad.position.set(point.x,q.steps?(q.steps[i].y-root.position.y)/height+.004:.003,point.z+.029)
   pad.material.opacity=q.steps?.281*planted:.18+.52*planted
   pad.scale.set(.322-.044*planted,.513-.072*planted,1)
  }
  if(p.bag){
   // The wrists follow the handle, while the bag swings gently below them.
   offset(p,'RightArm',-.02,-.016,-.091)
   const hand=bones.RightHand,a=p.bag
   hand.parent.getWorldQuaternion(inverse).invert().multiply(body)
   ex.setFromAxisAngle(axisX,-.062-.091*sin(TAU*time)*stride)
   ey.setFromAxisAngle(axisY,-.109)
   ez.setFromAxisAngle(axisZ,.227)
   inverse.multiply(ez).multiply(ey).multiply(ex).multiply(p.gripBasis)
   hand.quaternion.slerp(inverse,.791)
   a.parent.getWorldQuaternion(wrist).invert()
   a.quaternion.copy(wrist.multiply(body))
   swingBag(p,q,time,stride,dt)
  }
 }
}
function attach(w,p,source,clips){
 const {root,i,profile}=p
 p.rig=sample(source,clips,profile)
 const actor=p.actor=cloneRig(source),{bones,surfaces}=parts(actor)
 const main=p.skin=surfaces[0]
 for(let i=1;i<surfaces.length;i++){
  surfaces[i].removeFromParent()
  if(surfaces[i].skeleton!==main.skeleton)surfaces[i].skeleton.dispose()
 }
 w.cleanup.push(()=>main.skeleton.dispose())
 p.bones=bones
 main.frustumCulled=false
 main.material=costume(main.material,profile,i,p.shop)
 p.props=[]
 if(!p.shop)look(p,actor,bones,i,rng(5868+i*167))
 root.add(actor)
 const shade=ao(root,0,.002,.01,.962,.648,.292)
 p.pads=[ao(root,0,.003,.015,.312,.455,.633),ao(root,0,.003,.015,.312,.455,.633)]
 p.shadow=shade
 root.scale.set(p.width,p.height,p.width)
}
// A waiting passenger follows the timetable rather than the continuous
// pavement loops. The tram supplies a short articulated walk at the doors.
export function platformWalker(w,i){
 const root=group(w.live),index=[11,23,26,17,14,29,20][i],profile=pick(index)
 const p={i:index,root,profile,width:.947+.062*(i%3),height:.969+.032*(i%4),turn:0,hi:0,greet:0,last:0,platform:true}
 root.name='Пассажир '+(i+1)
 root.visible=false
 loadCharacter(w,'party-'+profile.name,(source,clips)=>attach(w,p,source,clips))
 return (t,q,pos)=>{
  if(!q||!p.skin){root.visible=false;return}
  const dist=(q.x-pos.x)**2+(q.z-pos.z)**2
  root.visible=dist<(w.quality===0?29:51)**2
  if(!root.visible)return
  root.position.set(q.x,q.y,q.z);root.rotation.y=q.yaw
  if(t-p.last<(dist<260?0:dist<791?.037:.103))return
  const near=dist<352
  detail(p.skin,p.rig.geos,dist<91?0:dist<601?1:2)
  p.skin.castShadow=near
  for(const node of p.props)node.visible=near
  p.shadow.visible=dist<1117&&!q.steps
  for(const pad of p.pads)pad.visible=near&&!q.steps
  const k=wrap(atan2(pos.x-q.x,pos.z-q.z)-q.yaw)
  step(p,q,t,near,dist<19&&abs(k)<1.32&&q.rest>.5,k,pos.y,Math.min(.123,t-p.last))
  p.last=t
 }
}
export function pedestrians(w,g){
 const people=[],r=rng(33444)
 const watch=watchers(w,g)
 for(let i=0;i<sidewalks.length;i++){
  const root=group(w.live),at=promenade(i,sidewalks[i],rng(129819+i*167))
  const profile=pick(i),width=.901+r()*.192,height=.937+r()*.122
  const p={i,root,at,profile,width,height,next:0,last:0,turn:0,hi:0,greet:0}
  root.name='Прохожий '+(i+1)
  root.visible=false;people.push(p)
  loadCharacter(w,'party-'+profile.name,(source,clips)=>attach(w,p,source,clips))
 }
 w.tick((t,dt,s,pos,now)=>{
  const flock=watch(t,dt)
  for(let p of people){
   const {root,rig,skin}=p
   if(!rig||!skin)continue
   const q=walkClock(p,t,now)
   const dist=(q.x-pos.x)**2+(q.z-pos.z)**2
   root.visible=dist<(w.quality===0?44**2:75**2)
   if(!root.visible)continue
   const far=dist>48*48,near=dist<21*21
   const notice=near&&attendFlock(w,p,q,flock,t,dt)
   root.position.set(q.x,3.206,q.z)
   root.rotation.y=q.yaw
   if(p.next<t){
    const fine=dist<(w.quality===0?7.5**2:12.8**2)
    const lod=fine?0:dist<27*27?1:2
    detail(skin,rig.geos,lod)
    skin.castShadow=dist<(w.quality===0?10:21)**2
    for(let prop of p.props)prop.visible=near
    p.shadow.visible=!far;for(let pad of p.pads)pad.visible=near
    p.next=t+(far?.117:near?dist<9*9?0:.028:.062)
    step(p,q,t,near,notice,q.glance||0,notice?.y||pos.y,t-p.last)
    p.last=t
   }
  }
 })
 return people
}

// Workers start from the same weighted rest frames as the crowd, then
// reach for the exact focus knob, shutter release, palette or brush.
export function artist(w,role,position,yaw){
 const painter=role==='painter',cook=role==='cook'
 const marshal=role==='marshal',fan=role==='fan'
 const coach=role==='coach',skater=role==='skater'
 const index=coach?13:skater?8:painter?39:cook?14:marshal?21:fan?17:28
 const profile=coach?profiles.sailor:painter||fan?profiles.studio:cook||skater?profiles.student:profiles.local
 const root=group(w.live,...position)
 root.name=coach?'Тренер у рампы':skater?'Группа поддержки':painter?'Художница у Невы':cook?'Пекарь на причале':marshal?'Судья автодрома':fan?'На трибуне':'Фотограф на мосту'
 root.rotation.y=yaw;root.visible=false
 const p={i:index,root,profile,width:1,height:1,shop:true,turn:0,hi:0,greet:0}
 loadCharacter(w,'party-'+profile.name,(source,clips)=>{
  attach(w,p,source,clips)
  const {actor,bones}=p
  const attachTo=(name,x,y,z,draw)=>{
   const item=group(actor,x,y,z)
   bones[name].attach(item)
   draw(item);pack(item);p.props.push(item)
  }
  if(coach||skater){
   attachTo('Head',0,profile.eye+.046,-.024,item=>cap(item,coach?0x294e53:0xa55625))
  }else if(marshal){
   attachTo('Head',0,1.661,-.012,item=>cap(item,0xb63821))
  }else if(fan){
   attachTo('Head',0,profile.eye,-.014,item=>headphones(item,7))
  }else if(cook){
   attachTo('Head',0,1.519,-.014,item=>{
    const linen=textured('fabric_pattern_07',0xfbf0d8,.819,.43)
    const band=cyl(item,0,.026,-.008,.124,.103,linen,24,.131)
    band.scale.z*=1.179
    for(let i=0;i<8;i++){
     const a=i*PI/4
     oval(item,.091*sin(a),.133,.096*cos(a)-.009,.076,.083,.073,linen,14)
    }
    oval(item,0,.161,-.012,.133,.071,.139,linen,18)
   })
  }else if(painter){
   attachTo('Head',0,1.606,-.023,item=>{
    const wool=textured('fabric_pattern_07',0x94332b,.883,.5)
    oval(item,.007,.054,.009,.139,.064,.148,wool,24).rotation.z=.182
    cyl(item,0,.013,.011,.106,.039,0x522620,28,.125).scale.z*=1.178
    oval(item,.016,.119,.017,.007,.013,.007,wool,8)
   })
   attachTo('Spine02',0,0,0,item=>scarf(item,index))
  }else{
   attachTo('Head',0,1.673,-.014,item=>{
    const felt=textured('fabric_pattern_07',0x393431,.923,.42)
    oval(item,0,.004,.001,.171,.011,.183,felt,34)
    oval(item,0,.072,-.011,.117,.103,.129,felt,28)
    const ribbon=cyl(item,0,.039,-.009,.12,.038,0x80261f,32,.119)
    ribbon.scale.z*=1.109
    oval(item,.114,.048,.029,.008,.014,.017,0xcea15f,8)
   })
  }
 })
 let last=0
 function poseActor(t,pos,pose){
  if(!p.skin||w.disposed)return
  const d=pos.distanceTo(root.position)
  root.visible=d<(w.quality===0?37:59)
  if(!root.visible||d>19&&t-last<.084)return
  const dt=min(.12,max(.001,t-last));last=t
  const near=d<19
  p.skin.castShadow=d<24
  detail(p.skin,p.rig.geos,d<12?0:d<26?1:2)
  for(const item of p.props)item.visible=d<27
  for(const pad of p.pads)pad.visible=near
  const q={stride:0,phase:0,rest:1,turn:0,glance:pose.yaw,elevation:pose.pitch}
  step(p,q,t,near,true,pose.yaw,0,dt)
  if(!near)return
  if(pose.knee)crouch(p,pose.knee)
  if(pose.lean||pose.turn||pose.roll)offset(p,'Spine01',pose.lean||0,pose.turn||0,pose.roll||0)
  if(pose.left)armReach(p,0,...pose.left)
  if(pose.right)armReach(p,1,...pose.right)
  pose.hands?.(p.bones.LeftHand,p.bones.RightHand)
 }
 poseActor.hide=()=>{root.visible=false}
 return poseActor
}

// Shopkeepers share the walkers' maps and skeletons. Their callback is driven
// by the shop so a vendor can stand still even while its counter is hidden.
export function trader(w,variant,[x,y,z],yaw=0){
 const profile=[profiles.local,profiles.student,profiles.studio,profiles.sailor][variant]||profiles.local
 const root=group(w.live,x,y,z)
 root.rotation.y=yaw;root.visible=false
 const p={i:[10,7,9,18][variant]||0,root,profile,width:1,height:1,shop:true,turn:0,hi:0,greet:0}
 const q={stride:0,phase:0,rest:1,turn:0}
 loadCharacter(w,'party-'+profile.name,(source,clips)=>{
  attach(w,p,source,clips)
  step(p,q,0,true,false,0,0,.016)
 })
 let t=0,last=0
 return (dt,playerPos)=>{
  if(!p.skin||w.disposed)return
  t+=dt
  const dx=playerPos.x-x,dz=playerPos.z-z,d2=dx*dx+dz*dz
  root.visible=d2<65*65
  if(!root.visible||d2>15*15&&t-last<.07)return
  const k=wrap(atan2(dx,dz)-yaw)
  const notice=d2<7.29*7.29&&abs(k)<1.55
  detail(p.skin,p.rig.geos,d2<14*14?0:d2<32*32?1:2)
  p.skin.castShadow=d2<24*24
  step(p,q,t,true,notice,k,playerPos.y,t-last)
  last=t
 }
}

// Solve the seated rest pose in model space before the vehicle is rotated.
// The two shoulder pivots stay anchored to the torso. The knees lead the
// bend, then the ankles bring the soles back parallel to the cabin floor.
function sit(actor,bones,driver,compact,profile,high){
 // The shoe-to-ankle angle differs on the boots, heels and trainers.
 // Match the heel height to the floor and keep shins clear of the
 // wheel wells. A car driver keeps both feet extended to the pedals.
 const [knee,shin,ankle]=compact?[.084,.323,-.036]:driver?[.016,.126,-.036]:
  profile===profiles.student?[high?-.051:-.016,-.039,-.257]:
  profile===profiles.studio?[.014,-.058,-.257]:
  profile===profiles.sailor?[-.106,-.039,-.119]:[.008,-.058,-.185]
 actor.updateMatrixWorld(true)
 const origin=bones.Hips.getWorldPosition(V())
 const guide=(start,end,x,y,z)=>{
  const first=bones[start],last=bones[end]
  const actual=last.getWorldPosition(V()).sub(first.getWorldPosition(V())).normalize()
  const change=new T.Quaternion().setFromUnitVectors(actual,V(x,y,z).normalize())
  const base=first.parent.getWorldQuaternion(new T.Quaternion())
  first.quaternion.premultiply(base.clone().invert().multiply(change).multiply(base))
  first.updateMatrixWorld(true)
 }
 for(let s of [-1,1]){
  const side=s<0?'Right':'Left'
  guide(side+'UpLeg',side+'Leg',.03*s,knee,.353)
  guide(side+'Leg',side+'Foot',-.015*s,compact?-.134:-.35,shin)
  guide(side+'Foot',side+'ToeBase',.015*s,ankle,.121)
  guide(side+'Arm',side+'ForeArm',.05*s,driver?-.144:-.22,driver?.207:.103)
  guide(side+'ForeArm',side+'Hand',driver?-.073*s:-.13*s,driver?.127:-.115,driver?.218:.167)
 }
 return origin
}



// The three steering columns sit at different rakes. Fit each elbow with
// the original lengths of the upper arm and forearm, then angle both wrists
// relative to the neutral hand bones. The cabin pose remains rigid afterwards.
function steeringHands(actor,bones,skin,profile,seat){
 const man=profile===profiles.local,teen=profile===profiles.student
 const [x,y,z]=seat>.2?(man?[.181,.341,.365]:[.171,.292,.325]):
               seat>.08?[.181,.328,.398]:[.174,.313,.389]
 const [wx,wy,wz]=wrists[profile.name]
 skin.material.userData.loadGrip.set(wx,wy,wz,2)
 actor.updateMatrixWorld(true)
 const origin=bones.Hips.getWorldPosition(V())
 const bind=skin.skeleton
 for(let sign of [-1,1]){
  const name=sign<0?'Right':'Left'
  const a=bones[name+'Arm'],b=bones[name+'ForeArm'],c=bones[name+'Hand']
  const p=a.getWorldPosition(V()),q=b.getWorldPosition(V()),r=c.getWorldPosition(V())
  const target=origin.clone().add(V(x*sign,y,z))
  const first=p.distanceTo(q),second=q.distanceTo(r)
  const d=Math.min(first+second-.0001,p.distanceTo(target))
  const u=target.clone().sub(p).normalize(),v=V(.242*sign,-1,0)
  v.addScaledVector(u,-v.dot(u)).normalize()
  const along=(first*first-second*second+d*d)/(2*d)
  const drop=sqrt(max(0,first*first-along*along))
  const elbow=p.clone().addScaledVector(u,along).addScaledVector(v,drop)
  const aim=(base,tip,dest)=>{
   const pos=base.getWorldPosition(V())
   const before=tip.getWorldPosition(V()).sub(pos).normalize()
   const after=dest.clone().sub(pos).normalize()
   const delta=new T.Quaternion().setFromUnitVectors(before,after)
   const parent=base.parent.getWorldQuaternion(new T.Quaternion())
   base.quaternion.premultiply(parent.clone().invert().multiply(delta).multiply(parent))
   base.updateMatrixWorld(true)
  }
  aim(a,b,elbow)
  aim(b,c,target)
  const rotation=new T.Quaternion().setFromAxisAngle(axisX,-1.793)
  const neutral=bind.boneInverses[bind.bones.indexOf(c)].clone().invert()
  rotation.multiply(new T.Quaternion().setFromRotationMatrix(new T.Matrix4().extractRotation(neutral)))
  c.quaternion.copy(c.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(rotation))
 }
}
function shoulderStrap(rig,profile,seat){
 const man=profile===profiles.local,teen=profile===profiles.student
 const z=man?[38,84,118,129,141,159,166,174,175,174,172,171,167,164,146,126,103,74]:
  teen?[-18,13,38,64,82,108,119,137,155,163,177,184,185,182,173,161,143,104]:
       [-11,19,59,84,103,114,129,145,155,168,172,171,165,148,133,105,82,64]
 // Anchor the reel inside the B-post, just below the roof lining.
 const post=seat>.2?-.067:seat>.08?-.236:-.452
 const path=[V(.346,.563,post),V(.314,.557,post*.861),V(.227,.534,-.086),V(.197,.52,-.031)]
 for(let k=0;k<z.length;k++)path.push(V(.159-.317*k/17,.499-.428*k/17,z[k]*.001))
 path.push(V(-.195,.031,.018),V(-.204,.008,-.032))
 const curve=new T.CatmullRomCurve3(path)
 const belt=grid(7,29,(u,v,i)=>{
  const p=curve.getPoint(v),e=curve.getTangent(v)
  const w=V(-e.y,e.x,0).normalize()
  p.addScaledVector(w,.043*(u-.5))
  return {p,c:i===0||i===7?0x0b0c0d:i===1||i===6?0x414140:0x24252a}
 })
 const webbing=mesh(rig,belt,mat(0xffffff,.768,.043,{vertexColors:true,side:T.DoubleSide}))
 box(webbing,.345,.562,post,.031,.067,.058,0x20252a,.009,1).castShadow=false
 cyl(webbing,.328,.567,post,.011,.007,0x525a5f,12).rotation.z=PI*.5
 webbing.castShadow=false
 return webbing
}
// Riders reuse pedestrian body maps and the same three index buffers.
// Only the head has to move per frame, and only at street level.
export function passenger(w,parent,i,[x,y,z],driver=false,compact=false,tram=false){
 const profile=[profiles.local,profiles.studio,profiles.student,profiles.sailor][i%4]
 const rig=group(parent,x,y,z)
 rig.rotation.y=PI;rig.visible=false
 const height=compact?(profile===profiles.local?.944:.972):1
 rig.scale.setScalar(height)
 const p={root:rig,width:height,height}
 let target=0
 loadCharacter(w,'party-'+profile.name,(source,clips)=>{
  const {rest,names,geos}=sample(source,clips,profile)
  const actor=cloneRig(source),{bones,surfaces}=parts(actor)
  const main=surfaces[0]
  for(let k=1;k<surfaces.length;k++){
   surfaces[k].removeFromParent()
   if(surfaces[k].skeleton!==main.skeleton)surfaces[k].skeleton.dispose()
  }
  w.cleanup.push(()=>main.skeleton.dispose())
  main.material=costume(main.material,profile,i+3)
  main.material.color.multiplyScalar(compact?.607:.856)
  main.frustumCulled=false;main.castShadow=false;main.receiveShadow=true
  main.geometry=geos[1]
  names.forEach((name,j)=>{
   const [t,q]=rest[j]
   bones[name].position.copy(t);bones[name].quaternion.copy(q)
  })
  const center=sit(actor,bones,driver,compact,profile,y>1.2)
  if(tram){
   const head=group(actor,0,profile.eye+.041,-.013)
   bones.Head.attach(head)
   cap(head,0x243043)
   oval(head,0,.077,.102,.018,.021,.009,0xc3a359,12)
   pack(head)
   head.traverse(o=>{o.castShadow=false})
   p.cap=head
  }
  if(driver&&compact){
   steeringHands(actor,bones,main,profile,z)
   p.strap=shoulderStrap(rig,profile,z)
  }
  actor.position.sub(center)
  rig.add(actor)
  Object.assign(p,{bones,geos,main,bind:bones.Head.quaternion.clone(),
     neck:bones.neck.quaternion.clone(),back:bones.Spine01.quaternion.clone()})
 })
 let previous=0,sway=0,roll=0,elevation=0,hello=0
 return (d,t,rest=0,accel=0,bank=0,rear=false,steer=0,observer=null)=>{
  const {bones,geos,main,bind}=p
  if(!main)return
  rig.visible=d<(compact?15:30)*(w.quality===0?.683:1)
  if(!rig.visible)return
  if(p.strap)p.strap.visible=d<8.6
  if(p.cap)p.cap.visible=d<16
  detail(main,geos,d<(w.quality===0?4.5:6.641)?0:d<14?1:2)
  blink(main.material,t*.001,d<7)
  if(d<24){
   const phase=t*.001+i*4.345
   const dt=Math.max(.001,Math.min(.441,(t-previous)*.001));previous=t
   const toward=observer?Math.atan2(x-observer.side,observer.ahead+z):0
   const watch=observer&&Math.abs(toward)<1.972
   const look=watch?max(-1.156,min(1.156,toward)):rear?.391+.32*sin(phase*.669):driver?(rest?-.377:.066*sin(phase)+.551*steer):sin(phase*.57)*.571
   target+=(look-target)*(1-Math.exp(-dt*5.61))
   const pitch=watch?-.573*Math.min(1,Math.max(-.76,observer.up)) :0
   elevation+=(pitch-elevation)*(1-Math.exp(-dt*4.68))
   sway+=(accel-sway)*(1-Math.exp(-dt*7.06))
   roll+=(bank-roll)*(1-Math.exp(-dt*4.12))
   rig.getWorldQuaternion(body)
   bones.Head.quaternion.copy(bind)
   bones.neck.quaternion.copy(p.neck)
   bones.Spine01.quaternion.copy(p.back)
   const rock=compact?.0032:.022
   const lean=rock*sway+.006*sin(phase*1.826)
   offset(p,'Spine01',lean,target*(rear?.216:.031),-roll*(compact?.19:2.33))
   offset(p,'neck',-.23*lean,target*.244,.008*sin(phase*.827))
   offset(p,'Head',elevation+.023*cos(phase*.8)+(rear?.137:driver?0:.071)-.238*lean,target*.756,.021*sin(phase*.51))
   if(watch||p.wave){
    const side=x>0?'Left':'Right',k=x>0?1:-1
    const a=side+'Arm',b=side+'ForeArm'
    p.wave??=[bones[a].quaternion.clone(),bones[b].quaternion.clone()]
    bones[a].quaternion.copy(p.wave[0]);bones[b].quaternion.copy(p.wave[1])
    hello+=((watch&&d<4.96&&sin(phase*1.398)>.181?1:0)-hello)*(1-Math.exp(-dt*6.79))
    if(hello>.005){
     offset(p,a,-.587*hello,.223*k*hello,.094*k*hello)
     offset(p,b,-1.621*hello,.031*hello,.269*k*hello*sin(phase*7.14))
    }
   }
  }
 }
}
