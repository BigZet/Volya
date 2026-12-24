import * as T from 'three'
import {clone as cloneRig} from 'three/addons/utils/SkeletonUtils.js'
import {C,PI,TAU,group,box,cyl,grid,mat,mesh,oval,pack,pipe,plane,ring,rng,rod,stitch,V} from './geo'
import {circ,disk,profile,tile} from './details'
import {loadCharacter} from './worldActors'
import {scenery} from './worldProps'

export function stillWater(w,x,y,z,amount){
 const map=tile('aviary/water',(c,W,H)=>{
  const p=c.createRadialGradient(W*.489,H*.461,W*.103,W*.5,H*.5,W*.506)
  p.addColorStop(0,'#91c7c0');p.addColorStop(.445,'#61a8ad')
  p.addColorStop(.862,'#408893');p.addColorStop(.97,'#2e7780');p.addColorStop(1,'#a7d1cb')
  c.fillStyle=p;c.fillRect(0,0,W,H)
  // A soft reflected sash. Fresnel at the rim responds to the viewing angle.
  c.save();c.rotate(-.212)
  c.fillStyle='#dbfafe31'
  for(let i=0;i<3;i++)for(let j=0;j<2;j++)c.fillRect(W*(.157+.171*i),H*(.046+.177*j),W*.158,H*.157)
  c.restore()
 },256)
 const water=mat(0xe7f2ed,.086,.296,{map,envMapIntensity:1.847})
 water.userData.skipBake=true
 const t={value:0},pulse={value:0}
 water.customProgramCacheKey=()=>'aviary-water'
 water.onBeforeCompile=shader=>{
  shader.uniforms.rippleT=t;shader.uniforms.rippleAge=pulse
  shader.fragmentShader='uniform float rippleT,rippleAge;\n'+shader.fragmentShader.replace('#include <normal_fragment_maps>',`
   #include <normal_fragment_maps>
   vec2 q=vMapUv*2.-1.;
   float r=length(q);
   float travel=r-rippleAge*1.86;
   float tap=sin(travel*28.) * exp(-8.*travel*travel-rippleAge*.41);
   float nx=.011*sin(q.x*9.82+q.y*17.12+rippleT*2.37)+.012*cos(q.x*10.+rippleT*1.42);
   float nz=.019*sin(q.y*8.61+q.x*3.79+rippleT*2.17);
   vec2 grad=vec2(nx,nz)+q*vec2(1.,-1.)*(tap*.161-.24*smoothstep(.933,.998,r));
   normal=normalize(normal+mat3(viewMatrix)*vec3(grad.x,0.,grad.y));
  `)
 }
 const surface=mesh(w.live,grid(56,12,(u,v)=>{
  let a=u*TAU,dx=v*Math.sin(a),dz=v*Math.cos(a)
  return {p:[dx*.13,.0026*v**28,dz*.13],uv:[.5+.5*dx,.5-.5*dz]}
 },true),water,x,y-.019,z)
 surface.castShadow=false
 w.tick(time=>{
  t.value=time%1200;pulse.value=Math.min(8,amount())
  surface.position.y=y-.019+.0011*Math.sin(time*2.07)
 })
}

function caustic(source,clock,variant=0,fish=false){
 const material=source.clone()
 material.userData.shared=false
 material.userData.skipBake=true
 material.customProgramCacheKey=()=>'aquatic-led/'+variant+'/'+Number(fish)
 material.onBeforeCompile=shader=>{
  shader.uniforms.tankTime=clock
  shader.vertexShader='varying vec3 reefPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',`
   #include <project_vertex>
   vec4 aquaPos=vec4(transformed,1.);
   #ifdef USE_INSTANCING
    aquaPos=instanceMatrix*aquaPos;
   #endif
   reefPoint=(modelMatrix*aquaPos).xyz;
  `)
  shader.fragmentShader='varying vec3 reefPoint; uniform float tankTime;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec2 xy=reefPoint.xz+reefPoint.y*vec2(.31,.21);
   float now=tankTime;
   vec2 a=vec2(sin(xy.x*27.+now*.613+sin(xy.y*37.)),cos(xy.y*41.+now*.421+sin(xy.x*26.)));
   float edge=abs(sin(a.x*2.41+a.y*2.04+xy.x*14.+.277*now)+sin(a.y+xy.y*28.+now*.31));
   float bounce=pow(max(0.,1.-edge),5.);
   #if ${fish?1:0}
    outgoingLight=mix(outgoingLight.bgr,outgoingLight,${variant===2?'.196':variant===1?'.719':'1.'});
    outgoingLight+=diffuseColor.rgb*vec3(.117,.162,.203);
   #else
    outgoingLight+=diffuseColor.rgb*vec3(.21,.369,.408);
   #endif
   outgoingLight*=vec3(.924,1.016,1.082);
   outgoingLight+=diffuseColor.rgb*vec3(.293,.374,.397)*bounce;
   #include <opaque_fragment>
  `)
 }
 return material
}

// Keep a real skeletal swim on the larger fish. Their lanes avoid the coral
// and leave enough space to turn while a bird approaches the front glass.
function imperial(w,x,y,z,clock){
 const holder=group(w.live,x,y,z)
 const mixers=[],tracks=[]
 const visible=w.area
 let attention=0,bait=0
 w.tick((t,dt,s,pos)=>{
  if(!visible.visible)return
  clock.value=t%1200
  const near=Math.max(0,1-((pos.x-x)**2*.209+(pos.z-z)**2*.47+(pos.y-y-.55)**2*.793))
  attention+=(near-attention)*(1-Math.exp(-dt*2.714))
  bait+=(Math.max(-.729,Math.min(.729,pos.x-x))-bait)*(1-Math.exp(-dt*1.876))
  for(let [o,m,r,d,h,tempo,phase] of tracks){
   const a=t*tempo+phase,u=Math.cos(a),v=Math.sin(a)
   const focus=attention*.38
   o.position.set(r*u*(1-focus)+bait*focus,h+(.628-h)*attention*.74+.026*Math.sin(a*2.71+phase),.028+v*d+attention*.081)
   o.rotation.y=Math.atan2(-v*r*(1-focus)*tempo,u*d*tempo)
   o.rotation.x=.112*Math.sin(a*3.748)
   o.rotation.z=.064*Math.cos(a*2.6)
   m.update(dt*(.929+attention*.316))
  }
 })
 loadCharacter(w,'envFish',(model,clips)=>{
  const swim=clips.find(a=>a.name==='swim')||clips[0]
  const styles=[]
  for(let [scale,r,d,h,tempo,phase,id] of [
   [1.06,.81,.128,.468,.487,.19,0],[.91,.602,.092,.318,.512,.942,2],[.794,.733,.119,.561,-.426,2.02,1],
   [.715,.892,.109,.296,-.383,4.09,0],[.959,.651,.121,.435,-.443,4.942,2],[.66,.771,.138,.534,.381,2.32,0]
  ]){
   const o=cloneRig(model);o.scale.setScalar(scale)
   holder.add(o)
   w.school.push({node:o,scale,offset:0,big:true})
   o.traverse(q=>{
    if(!q.isMesh)return
    q.castShadow=false;q.receiveShadow=false;q.frustumCulled=false
    if(!styles[id])styles[id]=caustic(q.material,clock,id,true)
    q.material=styles[id]
   })
   const m=new T.AnimationMixer(o)
   if(swim)m.clipAction(swim).play()
   m.setTime(phase)
   mixers.push(m)
   tracks.push([o,m,r,d,h,tempo,phase])
  }
 })
 w.cleanup.push(()=>{for(let m of mixers){m.stopAllAction();m.uncacheRoot(m.getRoot())}})
}
function glassGauge(tank,m){
 const map=tile('room/thermometer',(c,W,H)=>{
  c.fillStyle='#132d32';c.fillRect(0,0,W,H)
  c.textAlign='center';c.font='bold 24px Arial'
  for(let i=0;i<8;i++){
   const n=32-i*2
   c.fillStyle=n===26?'#cbf2c1':n===24?'#a6d3eb':'#a7b8b6'
   c.fillText(n+'°',W*.54,26+i*35)
   c.fillRect(1,17+i*35,6,2)
  }
 },64,288)
 const label=mat(0xffffff,.559,.041,{map,emissive:0x24443d,emissiveIntensity:.34})
 plane(tank,1.021,.296,.351,.047,.211,label)
 const tube=group(tank,-.997,.431,-.18)
 box(tube,0,.031,.036,.103,.219,.092,m.iron,.009)
 for(let i=0;i<6;i++)box(tube,0,-.036+.017*i,.087,.074,.005,.007,m.chrome)
 pipe(tube,[[0,.069,0],[0,.261,0],[0,.295,.048],[0,.302,.134],[.129,.302,.182]],.016,m.iron,13,8)
 rod(tube,[0,-.066,0],[0,-.243,0],.021,m.iron,11)
 for(let i=0;i<6;i++)circ(tube,0,-.151-i*.015,0,.021,.004,m.gun,14)
 for(let s of [-1,1]){
  const conduit=group(tank,.817*s,.109,.118)
  cyl(conduit,0,.011,0,.033,.024,m.iron,12)
  pipe(conduit,[[0,.022,0],[s*.051,.003,0],[s*.147,-.009,-.111],[0,-.015,-.412]],.0048,m.gun,11,5)
 }
}
export function reefTank(w,tank,m,x,y,z,sand){
 const clock={value:0}
 w.school=[]
 imperial(w,x,y,z,clock)
 glassGauge(tank,m)
 sand.material=caustic(sand.material,clock)
 for(let [u,v,d,h] of [[-.426,-.079,1.111,.609],[.615,-.068,.876,.571],[.083,.196,.218,.131],[-.916,.17,.211,.128],[.293,.24,.135,.105],[.558,.186,.197,.151]])w.contact(x+u,y+.104,z+v,d,h,.739)
 const prop=(name,sites)=>scenery(w,name,sites,{distance:24,tag:'Риф',cast:false,indoors:false,prepare(batch,o){
  batch.material=caustic(o.material,clock)
  batch.receiveShadow=false
 }})
 prop('Reef',[[x-.418,y+.098,z-.077,.123,.214],[x+.623,y+.099,z-.089,-.117,.172]])
 prop('Coral',[[x-.413,y+.105,z-.064,.001,.204],[x+.776,y+.098,z+.059,PI,.199]])
 prop('Star',[[x+.082,y+.107,z+.197,.41,.729],[x-.916,y+.109,z+.171,.817,.529]])
 prop('Clam',[[x+.294,y+.104,z+.24,.683,.989],[x+.558,y+.105,z+.186,-.132,1.411]])
}

// Damped pair separation in tank space. Each fish is an ellipsoid whose
// long axis rotates with its heading. The previous correction decays smoothly.
export function schoolSpacing(w){
 const school=w.school,owner=w.area
 const box=(v,min,max)=>Math.max(min,Math.min(max,v))
 const relax=f=>{
  f.p.x=box(f.x+f.ox,-1.079+f.rx,1.079-f.rx)
  f.p.y=box(f.y+f.oy,.234+f.ry,.712-f.ry)-f.offset
  f.p.z=box(f.z+f.oz,-.137+f.rz,.29-f.rz)
 }
 w.tick((t,dt)=>{
  if(!owner.visible)return
  const damp=Math.exp(-7*dt)
  for(let p of school){
   const o=p.node,s=p.scale
   p.p=o.position
   p.x=p.p.x;p.y=p.p.y+p.offset;p.z=p.p.z
   const a=o.rotation.y
   const u=Math.abs(p.big?Math.sin(a):Math.cos(a)),v=Math.abs(p.big?Math.cos(a):Math.sin(a))
   p.rx=(.105*u+.025*v)*s;p.ry=(p.big?.068:.044)*s;p.rz=(.105*v+.025*u)*s
   p.ox=(p.ox||0)*damp;p.oy=(p.oy||0)*damp;p.oz=(p.oz||0)*damp
   relax(p)
  }
  for(let n=0;n<3;n++)for(let i=0;i<school.length;i++)for(let j=0;j<i;j++){
   const a=school[i],b=school[j]
   const r=a.rx+b.rx+.018,h=a.ry+b.ry+.017,d=a.rz+b.rz+.018
   const x=(a.p.x-b.p.x)/r,y=(a.p.y+a.offset-b.p.y-b.offset)/h,z=(a.p.z-b.p.z)/d
   let len=x*x+y*y+z*z
   if(len>=1||len<1e-8)continue
   const factor=.531*(1/Math.sqrt(len)-1)
   const u=x*factor*r,v=y*factor*h,s=z*factor*d
   a.ox+=u;b.ox-=u;a.oy+=v;b.oy-=v;a.oz+=s;b.oz-=s
   relax(a);relax(b)
  }
 })
}
