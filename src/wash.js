import * as T from 'three'
import {sample} from './sound'
import {clamp} from './shared'

// One instanced draw for up to six trails. Ripples are camera-independent
// ellipses lying on the water. Drops use the ballistic time in the shader.
const N=608
const vertexShader=`
 attribute vec4 origin;
 attribute vec4 flow;
 attribute vec4 effect;
 uniform float clock;
 varying vec2 p;
 varying vec3 info;
 void main(){
  float seconds=max(0.,clock-origin.w),age=seconds*flow.w;
  p=position.xy;info=vec3(age,effect.w,effect.z);
  if(age>1.){
   gl_Position=vec4(0.,0.,2.,1.);return;
  }
  vec3 center=origin.xyz;
  if(effect.w<.5){
    vec2 forward=normalize(flow.xz+vec2(.0001));
    float size=effect.x+effect.y*age;
    center.xz+=flow.xz*seconds;
    center.xz+=(forward*p.y+vec2(-forward.y,forward.x)*p.x*.785)*size;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(center,1.);
  }else{
    center+=flow.xyz*seconds;
    center.y-=5.1*seconds*seconds;
    if(center.y<origin.y-.016)info.x=1.;
    vec4 screen=modelViewMatrix*vec4(center,1.);
    screen.xy+=p*vec2(effect.x,effect.y)*(.74+.29*age);
    gl_Position=projectionMatrix*screen;
  }
 }
`
const fragmentShader=`
 varying vec2 p;
 varying vec3 info;
 void main(){
   float d=length(p);
   if(d>1.||info.x>=1.)discard;
   float alpha;
   vec3 tint;
   if(info.y<.5){
     float line=d+.029*sin(p.x*21.+info.x*3.)*cos(15.*p.y);
     float wide=max(.028,min(.122,fwidth(d)*1.6));
     float crest=(1.-smoothstep(.0,wide,abs(line-.802)))+.52*(1.-smoothstep(.0,wide,abs(line-.59)));
     float ice=.31+.23*sin(p.y*59.+p.x*9.)+.26*cos(p.x*48.+p.y*21.);
     float trail=(1.-info.x)*(1.-info.x);
     alpha=(crest*(.21+.53*abs(p.x))+.53*ice*(1.-smoothstep(.06,.68,d)))*info.z*trail;
     tint=vec3(.69,.888,.966);
   }else{
     float edge=1.-smoothstep(.43,1.,d);
     alpha=info.z*edge*(1.-smoothstep(.57,1.,info.x));
     tint=mix(vec3(.71,.91,.99),vec3(1.,.98,.93),smoothstep(.31,.91,d));
   }
   gl_FragColor=vec4(tint,clamp(alpha,0.,.85));
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }
`
function sheet(w){
 const geo=new T.InstancedBufferGeometry(),quad=new T.PlaneGeometry(2,2)
 geo.index=quad.index;geo.setAttribute('position',quad.getAttribute('position'))
 const channels=['origin','flow','effect'].map(name=>{
  const data=new T.InstancedBufferAttribute(new Float32Array(N*4),4)
  data.setUsage(T.DynamicDrawUsage);geo.setAttribute(name,data);return data
 })
 const clock={value:0}
 const mat=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:{clock},transparent:true,side:T.DoubleSide,depthWrite:false})
 mat.forceSinglePass=true
 const mesh=new T.Mesh(geo,mat)
 mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=1;w.live.add(mesh)
 geo.instanceCount=0
 let head=0,end=-1,changed=false
 return {
  add(t,x,y,z,vx,vy,vz,duration,width,height,opacity,mode=0){
   channels[0].setXYZW(head,x,y,z,t)
   channels[1].setXYZW(head,vx,vy,vz,1/duration)
   channels[2].setXYZW(head,width,height,opacity,mode)
   geo.instanceCount=Math.min(N,geo.instanceCount+1)
   head=(head+1)%N;end=t+Math.max(1.11,duration);changed=true
  },
  update(t){
   clock.value=t
   mesh.visible=t<end
   if(changed)for(const ch of channels)ch.needsUpdate=true
   changed=false
  }
 }
}
const {sin,cos,hypot,random}=Math
export function wash(g){
 let fx,water,anchor,shuffle=0
 const prev=new Map()
 function load(w){
  if(!w.zone||!w.waterAt)return
  water=w.waterLevel
  anchor=water+.012
  fx=sheet(w)
 }
 function drop(x,z,vx,vz,burst,weight){
  const size=(.006+random()*.014)*(burst?1.26:1)
  const lift=(burst?.82+random()*2.49:.188+random()*1.66)
  fx.add(g.t,x,anchor+.008,z,vx,lift,vz,.197*lift,size,size*(1.04+random()*.74),weight,1)
 }
 function contact(who,pos,fly,local,dt){
  const id=who.id
  let base=pos.y-water
  const wet=fly&&base<.86&&base>-.014&&g.world.waterAt(pos.x,pos.z)
  if(!wet){prev.delete(id);return}
  let meta=prev.get(id)
  if(!meta){
   meta={last:pos.clone(),clock:0,y:base,impact:0}
   prev.set(id,meta)
  }
  let x=pos.x,z=pos.z,dx=x-meta.last.x,dz=z-meta.last.z
  const low=base<.117
  if(low&&meta.y>.134&&meta.impact<g.t){
   meta.impact=g.t+.26
   for(let j=0;j<21;j++){
    const a=6.28*random(),power=.27+random()*1.39
    drop(x,z,sin(a)*power,cos(a)*power,true,.87)
   }
   for(let j=0;j<3;j++)fx.add(g.t,x,anchor,z,.08,0,.06,.629+.22*j,.029,.47+.41*j,1.39)
  }
  meta.y=base
  const len=hypot(dx,dz)
  meta.clock+=dt
  const flow=clamp(len/(meta.clock||1),0,29)
  if(local&&low&&g.flight.surf>.24&&g.t>shuffle){
   sample('splash',.074,.96+flow*.019,.13,.495)
   shuffle=g.t+.37+random()*.23
  }
  if(len<(low?.23:.41)&&meta.clock<.1)return
  if(len>0&&len<3.6&&flow>.55){
   const f=clamp(1-base/.86,0,1),ax=dx/len,az=dz/len
   const span=[.517,.329,.218,.348,.449,.246][who.bird]
   const count=low?Math.min(5,Math.ceil(len/.31)):1
   for(let i=0;i<count;i++){
    const px=x-dx*i/count,pz=z-dz*i/count
    const width=low?.088:span*.329
    fx.add(g.t,px,anchor,pz,ax*.263,0,az*.263,low?.937:.635,width,(low?.967:.731)*f,low?.86:.33*f)
    if(low){
     for(const side of [-1,1]){
      const push=random()*.633+.22
      const x0=px+az*side*.052,z0=pz-ax*side*.052
      const forward=flow*.086
      drop(x0,z0,ax*forward+az*side*push,az*forward-ax*side*push,false,.63)
      drop(x0,z0,ax*forward+az*side*push*1.6,az*forward-ax*side*push*1.6,false,.44)
      fx.add(g.t,x0,anchor,z0,ax*.26+az*side*.91,0,az*.26-ax*side*.91,.721,.039,.41,.69)
     }
    }
   }
  }
  meta.last.copy(pos);meta.clock=0
 }
 function frame(dt){
  if(!fx||!g.active)return
  const eye=g.flight.p
  for(const p of g.players.values()){
   const me=p.id===g.id,pos=me?eye:p.actor?.obj.position
   if(!pos||pos.distanceToSquared(eye)>72*72||g.party?.hidden?.(p.id)){
    prev.delete(p.id);continue
   }
   contact(p,pos,me?g.flight.fly:p.flags&1,me,dt)
  }
  fx.update(g.t)
 }
 return {load,frame,clear(){fx=null;prev.clear();shuffle=0}}
}
