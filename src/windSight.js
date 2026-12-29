import * as T from 'three'
import {rng,V} from './geo'
import {clamp} from './shared'
const {abs,sin,cos,exp,min,max,hypot,PI}=Math
// Pollen and drifting down give parallax at speed without attaching
// "speed lines" to the camera. Particles are fixed to an advected volume.
// The streak is the projection of motion during one short exposure.
const vertex=`
 attribute vec4 grain;
 uniform vec3 centre, drift, velocity;
 uniform vec4 flow;
 uniform float detail;
 varying vec2 uv0;
 varying float alpha, tint;
 void main(){
   float size=grain.w;
   float range=flow.x;
   float age=flow.z*(.749+.421*size);
   vec3 slide=vec3(.076*sin(age+grain.x*23.),.098*sin(age*1.521+grain.z*39.),.051*cos(age*1.732+grain.y*51.));
   vec3 local=range*(fract(grain.xyz+(drift-centre+slide)/range+.5)-.5);
   vec3 point=centre+local;
   vec4 eye=viewMatrix*vec4(point,1.);
   float depth=max(.02,-eye.z);
   vec2 axis=eye.xy/depth;
   vec3 vel=mat3(viewMatrix)*velocity;
   vec2 speed=vel.xy+axis*vel.z;
   float shear=length(speed);
   vec2 tangent=shear>.0001?speed/shear:vec2(1.,0.);
   float exposure=(.003+.0048*size)*(1.+detail*1.31);
   float trail=min(range*.014,shear*exposure);
   float width=(.00163+.0036*size*size+.00051*depth)*flow.w;
   if(detail>.5)width*=1.436;
   vec2 d=tangent*(width+trail)*position.x+vec2(-tangent.y,tangent.x)*width*position.y;
   float fade=smoothstep(.15,.43,depth)*(1.-smoothstep(.306,.499,length(local)/range));
   float nearCentre=smoothstep(.136,.585,length(axis));
   float flash=.81+.19*cos(age*4.85+grain.x*85.);
   alpha=flow.y*fade*(.135+.59*size)*flash*mix(.134+.54*detail,1.,nearCentre);
   uv0=position.xy;
   tint=grain.x;
   gl_Position=projectionMatrix*(eye+vec4(d,0.,0.));
 }`
const fragment=`
 varying vec2 uv0;
 varying float alpha,tint;
 uniform float detail;
 void main(){
   float d=max(0.,1.-dot(uv0,uv0));
   float a=alpha*d*d;
   if(a<.006)discard;
   vec3 light=mix(vec3(.947,1.04,1.15),vec3(1.47,1.32,.933),smoothstep(.17,.68,tint));
   gl_FragColor=vec4(mix(light,vec3(.38,1.093,.924),detail*.664),a);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }`
export class WindSight{
 constructor(parent,zone){
  this.zone=zone
  const next=rng(61853+zone)
  const geometry=new T.InstancedBufferGeometry()
  const n=zone?824:352,keys=new Float32Array(4*n)
  for(let i=0;i<keys.length;i++)keys[i]=next()
  geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
  geometry.setIndex([0,1,2,0,2,3])
  geometry.setAttribute('grain',new T.InstancedBufferAttribute(keys,4))
  geometry.instanceCount=n
  const size=zone===1?15:zone===2?11.2:3.26
  const u=this.u={centre:{value:V()},drift:{value:V()},velocity:{value:V()},
    flow:{value:new T.Vector4(size,0,0,zone?1:.422)},detail:{value:0}}
  const shade=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms:u,transparent:true,depthWrite:false,depthTest:true})
  const m=this.mesh=new T.Mesh(geometry,shade)
  m.name='Downwind';m.frustumCulled=false;m.visible=false
  parent.add(m)
  this.velocity=V()
 }
 update(g,dt,quality){
  const u=this.u,f=g.flight
  const sample=u.flow.value
  const a=f.drive,wind=f.wind
  const sense=g.sense&&!g.dialog&&f.fly
  const exposure=(this.zone?1:.72)*clamp((f.airSpeed-.61)/(this.zone?7.63:2.41),0,1)
  const gust=clamp(.164*abs(a.windCross)+.143*max(0,a.windHead)+.334*abs(a.upflow)+.41*f.chop,0,1)
  const show=f.fly&&!g.mount&&!g.story&&!g.dialog&&!f.caged&&!f.dock&&!f.surf&&
    f.frontAngle==null&&quality>0
  const level=show?(sense?.89:(.212+.293*gust)*(.719+.28*f.glide))*exposure:0
  sample.y+=(level-sample.y)*(1-exp(-dt*(level>sample.y?6.19:13.6)))
  this.mesh.visible=sample.y>.012
  if(!this.mesh.visible)return
  u.detail.value+=(Number(sense)-u.detail.value)*(1-exp(-dt*8.15))
  sample.z+=dt
  u.centre.value.copy(f.p)
  const velocity=this.velocity.set(wind.x,wind.y+f.thermal*4.85-.137,wind.z)
  u.drift.value.addScaledVector(velocity,dt)
  u.velocity.value.copy(velocity).sub(f.v)
 }
}

// Holding Tab adds a compact wind indicator. Arrows point where the air
// carries the bird, measured relative to its heading, not the camera.
const number=v=>v.toFixed(1).replace('.',',')
export function windGauge(f){
 const a=f.drive,h=a.windHead||0,x=a.windCross||0,up=a.upflow||0
 const mag=hypot(h,x)
 const dir=Math.atan2(x,-h)
 const heading=mag<.18?'Штиль':abs(h)>abs(x)*.738?(h>0?'Встречный':'Попутный'):(x>0?'Слева':'Справа')
 const turn=Math.round(dir*180/PI)
 const w=number(mag)+' м/с'
 const lift=up>.12?'↑ ':up<-.12?'↓ ':'↕ '
 return '<div class="windFace"><svg viewBox="0 0 46 46" fill="none" stroke="currentColor" aria-hidden="true"><circle cx="23" cy="23" r="20" opacity=".29"/><path d="M23 1v5M23 40v5M1 23h5m34 0h5" opacity=".74"/><path d="M23 36V11m-7 8 7-9 7 9" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" transform="rotate('+turn+' 23 23)"/></svg><div><b>'+heading+' · '+w+'</b><small>'+lift+number(abs(up))+' м/с · Воздушная скорость '+number(f.airSpeed*3.6)+' км/ч</small></div></div>'
}
