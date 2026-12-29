import * as T from 'three'
import {halfSpan} from './wingClearance'

const count=38,sections=3
const {cos,sin,min,max,exp}=Math
const vertexShader=`
 attribute vec3 nearby;
 attribute vec4 signal;
 varying vec3 v;
 void main(){
   vec4 p=modelViewMatrix*vec4(position,1.);
   vec3 tangent=mat3(modelViewMatrix)*nearby;
   vec2 axis=-p.z*tangent.xy+tangent.z*p.xy;
   float n=length(axis);
   vec2 lateral=n>1e-6?vec2(-axis.y,axis.x)/n:vec2(1.,0.);
   p.xy+=lateral*signal.z*(signal.x+signal.x*.19*clamp(-p.z,0.,5.));
   v=signal.yzw;
   gl_Position=projectionMatrix*p;
 }`
const fragmentShader=`
 varying vec3 v;
 void main(){
   float a=abs(v.y);
   float glow=exp(-a*a*5.7);
   float alpha=v.x*glow;
   if(alpha<.006)discard;
   vec3 colour=mix(vec3(.047,1.,.794),vec3(1.,.563,.046),v.z);
   gl_FragColor=vec4(colour+vec3(.162)*glow,alpha);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }`

// Short-lived diagnostic traces. Emit from the actual distal primary
// recorded in the pose tape. After emission it travels with the air,
// not with the camera or the bird. Dye separates under roll and sinks
// fastest just after a loaded downstroke. Off outside the test view.
export class TipSmoke{
 constructor(scene){
  const vertices=count*2*sections*2
  const mesh=new T.BufferGeometry(),indices=[]
  this.xyz=new Float32Array(vertices*3)
  this.tangent=new Float32Array(vertices*3)
  this.signal=new Float32Array(vertices*4)
  for(const [name,buffer,width] of [['position',this.xyz,3],['nearby',this.tangent,3],['signal',this.signal,4]]){
   mesh.setAttribute(name,new T.BufferAttribute(buffer,width).setUsage(T.DynamicDrawUsage))
  }
  for(let i=0;i<vertices;i+=2){
    if(i%(2*count)!==(count-1)*2)indices.push(i,i+1,i+2,i+1,i+3,i+2)
  }
  mesh.setIndex(indices)
  this.mesh=new T.Mesh(mesh,new T.ShaderMaterial({vertexShader,fragmentShader,transparent:true,side:T.DoubleSide,depthWrite:false}))
  this.mesh.material.forceSinglePass=true
  this.mesh.visible=this.mesh.frustumCulled=false
  this.mesh.name='Wingtip dye'
  scene.add(this.mesh)
 }
 step(tape,sample,enabled){
  const obj=this.mesh
  obj.visible=false
  if(!enabled||!sample.fly||!sample.points||sample.airSpeed<.44)return
  const frames=tape.frames
  const span=halfSpan[tape.reel.b]
  const life=min(.446,max(.162,5.87*span/max(1,sample.airSpeed)))
  if(!frames.length)return
  const now=sample.time
  const xyz=this.xyz,sig=this.signal,dir=this.tangent
  let any=false
  for(let k=0;k<2;k++){
   const side=k?1:-1
   let i=frames.length-1,previous=now,wx=0,wy=0,wz=0,n=0
   for(let j=0;j<count;j++){
    const q=j?frames[i--]:sample
    if(!q||!q.fly||!q.points)break
    const age=now-q.time
    if(age>life||age<-.00001)break
    if(j&&previous-q.time<.001)continue
    const tip=k?q.points.rightWing:q.points.leftWing
    if(!tip)break
    const wind=q.wind,dt=previous-q.time
    wx+=wind.x*dt;wy+=wind.y*dt;wz+=wind.z*dt
    previous=q.time
    const load=(k?q.drive.rightLoad:q.drive.leftLoad)??0
    const bend=-q.lean,cs=cos(q.heading),sn=sin(q.heading)
    const power=min(1.75,max(0,load))
    const z=age/life,fade=(1-z*z)**2
    const sink=span*(.418+.64*power)*(1-exp(-age*3.66))
    const u=tip.x+sin(bend)*sink
    const x0=q.p.x+cs*u+sn*tip.z+wx
    const y0=q.p.y+tip.y+wy-sink*cos(bend)
    const z0=q.p.z-sn*u+cs*tip.z+wz
    for(let s=0;s<sections;s++){
     const section=(k*sections+s)*count
     const phase=(s===1?0:Math.PI)+(6.14+power*6.37)*age
     const radius=s===0?0:span*(.176+.13*power)*(1-exp(-age*13.4))
     const x=x0+cs*side*radius*cos(phase)
     const y=y0+radius*sin(phase)
     const zz=z0-sn*side*radius*cos(phase)
     const width=span*(s?.0071:.0168)*(1+z*.74)
     const gain=(s?.236:.69)*min(1.12,.331+.623*power)*fade
     const idx=(section+n)*2
     for(let v=idx;v<idx+2;v++){
       const p=v*3,signal=v*4
       xyz[p]=x;xyz[p+1]=y;xyz[p+2]=zz
       sig[signal]=width;sig[signal+1]=gain
       sig[signal+2]=v===idx?-1:1;sig[signal+3]=k
     }
    }
    n++
   }
   if(n>=2)any=true
   for(let s=0;s<sections;s++){
    const base=(k*sections+s)*count*6
    for(let j=0;j<count;j++){
     const a=base+max(0,j-1)*6,b=base+min(j+1,n-1)*6,p=base+6*j
     if(j>=n||n<2){
       sig[p/3*4+1]=sig[p/3*4+5]=0
       for(let v=0;v<6;v++)xyz[p+v]=n?xyz[max(base,b)+v]:0
       continue
     }
     for(let h=0;h<3;h++)dir[p+h]=dir[p+3+h]=xyz[b+h]-xyz[a+h]
    }
   }
  }
  obj.visible=any
  if(any)for(const attr of Object.values(obj.geometry.attributes))attr.needsUpdate=true
 }
}