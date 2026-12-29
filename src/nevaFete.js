import * as T from 'three'
import {C,rng,V} from './geo'
import {brig,spars,signals} from './regattaRules'
import {sfx} from './sound'

const vertex=`
 uniform float fete;
 uniform float night;
 uniform float clock;
 uniform float reply;
 attribute vec3 flight;
 attribute vec4 hue;
 attribute vec4 spark;
 varying vec4 tint;
 void main(){
  vec3 p=position;
  float t=fete-spark.x-spark.z;
  float u=t/spark.y;
  float kind=spark.w;
  float amp=1.,size=hue.a;
  vec3 col=hue.rgb;
  if(kind>3.5){
   float blink=.93+.07*sin(p.x*3.+clock*2.);
   amp=night*.957;
   if(fete>=0.)amp+=smoothstep(0.,2.,fete)*(1.-smoothstep(42.,48.,fete));
   if(kind>4.5){
    float on=1.-step(.25,abs(reply-(kind-5.)));
    amp=max(.46+.12*sin(2.*clock+p.x*4.),amp);
    size*=1.+on*.72;
    col=mix(col,vec3(1.,.951,.37),on);
    amp+=on*.84;
   }
   amp=clamp(amp*blink,0.,1.);
  }else if(u<0.||u>1.){
   gl_Position=vec4(0.,0.,2.,1.);gl_PointSize=1.;tint=vec4(0.);return;
  }else if(kind>2.5){
   // A luminous winged silhouette lingers while the outer shells rain.
   float spread=1.-pow(1.-u,5.);
   p+=flight*spread;
   p.y-=.254*t*t;
   amp=(1.-smoothstep(.76,1.,u))*(.916+.084*cos(22.*t+flight.x));
  }else if(kind>1.5){
   amp=1.-u;
   size*=1.+u*.6;
  }else if(kind>.5){
   p.y=mix(.28,p.y,u*(1.676-.676*u));
   p.x+=sin(u*3.14159)*flight.x;
   p.z+=sin(u*3.14159)*flight.z;
   amp=1.-spark.z*1.93;
  }else{
   p+=flight*(1.-exp(-2.127*t));
   p.y-=1.881*t*t;
   p.x+=.582*t;
   float fade=1.-smoothstep(.36,1.,u);
   float twinkle=.843+.157*sin(24.*t+flight.x*35.1+flight.z);
   amp=(1.-2.662*spark.z)*fade*twinkle;
   size*=.54+.46*fade;
   col=mix(vec3(1.76,1.08,.56),col,smoothstep(.04,.298,t));
  }
  if(kind<3.5){
   float sunlight=1.-min(1.,night);
   amp*=1.+sunlight*.44;
   size*=1.+sunlight*.177;
   col*=1.-.195*sunlight;
  }
  vec4 mv=modelViewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*mv;
  gl_PointSize=clamp(size*704.*projectionMatrix[1][1]/max(.5,-mv.z),1.,106.);
  tint=vec4(col,amp*(1.-smoothstep(138.,249.,-mv.z)));
 }`
const fragment=`
 varying vec4 tint;
 void main(){
  vec2 q=gl_PointCoord*2.-1.;
  float r=dot(q,q);
  if(r>=1.)discard;
  float cone=1.-sqrt(r);
  float glow=cone*cone;
  float a=tint.a*(glow*.601+1.116*exp(-16.*r));
  if(a<.018)discard;
  vec3 color=tint.rgb*(.823+.988*glow)+vec3(.632,.501,.328)*exp(-55.*r);
  gl_FragColor=vec4(color,min(1.,a));
  #include <colorspace_fragment>
 }`
function bank(){
 const pos=[],flight=[],spark=[],hue=[]
 function add(p,v,t,l,delay,kind,c,size){
  pos.push(...p);flight.push(...v)
  spark.push(t,l,delay,kind);hue.push(c.r,c.g,c.b,size)
 }
 function done(){
  const g=new T.BufferGeometry()
  for(let [key,data,n] of [['position',pos,3],['flight',flight,3],['spark',spark,4],['hue',hue,4]])g.setAttribute(key,new T.Float32BufferAttribute(data,n))
  g.boundingSphere=new T.Sphere(V(56,24,-88),49)
  return g
 }
 return {add,done}
}
const gold=0xffb452,blue=0x5bc8ff,rose=0xff2863,green=0x4fe591,purple=0xb983ff
function pyrotechnics(low){
 const list=bank(),score=[],next=rng(188)
 const golden=C(0xffcb71)
 function tube(start,x,y,z,r,color,shape=0){
  const n=low?42:77,trail=low?4:8
  const p=[x,y,z]
  const launch=1.645+.226*(y/30)
  score.push({start:start-launch,p,blast:false},{start,p,blast:true})
  const drift=[next()*6-3,0,next()*3-1.5]
  for(let j=0;j<20;j++)list.add(p,drift,start-launch,launch,j*.022,1,golden,.593-j*.017)
  list.add(p,[0,0,0],start,.397,0,2,C(0xffcf83),4.813)
  const tint=C(color)
  for(let i=0;i<n;i++){
   const h=1-2*(i+.5)/n
   const a=2.399963*i,b=Math.sqrt(1-h*h)
   const size=r*(.84+.29*next())
   const v=shape===1?[r*Math.cos(a),r*Math.sin(a),.214*r*h]:[size*b*Math.cos(a),size*h,size*b*Math.sin(a)]
   const life=shape===2?3.14+next()*.89:1.324+next()*1.14
   const c=i%8?tint:golden
   const scale=.303+.319*next()
   for(let j=0;j<trail;j++){
    const t=j/trail
    list.add(p,v,start+next()*.027,life,.257*t,0,c,scale*(1-.48*t))
   }
  }
 }
 for(const v of [
  [3.84,56,30,-79,8.9,gold],[5.15,41,33,-76,8.3,rose],[5.58,72,33,-76,8.3,blue],
  [7.54,57,38,-78,9.37,green,1],[8.46,57,38,-78,12.1,gold,2],
  [11.77,34,32,-76,7.8,purple],[12.35,47,38,-76,9.44,rose],[12.88,62,38,-76,9.47,green],[13.46,75,32,-76,7.91,blue],
  [16.34,46,34,-74,9.1,gold,2],[16.51,67,34,-74,9.6,gold,2],
  [19.49,40,36,-77,9.11,blue,1],[19.64,72,36,-77,9.11,rose,1],
  [21.54,56,41,-78,13.43,purple],
  [24.19,40,27,-78,6.675,gold],[24.54,72,27,-78,6.675,gold],[25.158,56,38,-74,13.55,rose,2],
  [29.34,36,32,-75,6.44,rose],[29.563,76,32,-75,6.44,blue],
  [34.43,37,29,-76,6.119,gold],[34.713,76,29,-76,6.119,gold],
  [36.115,56,36,-79,14.279,gold,2],[36.719,56,36,-79,11.331,rose,1],[37.329,56,36,-79,8.544,blue,1]
 ])tube(...v)
 for(const s of [-1,1]){
  const wing=[[0,0],[1.23,1.01],[3.1,3.54],[6,5.51],[10.23,6.5],[14.78,6.27],[11.28,4.56],[14.02,4.39],[10.73,2.797],[12.51,2.643],[9.2,1.354],[10.42,1.281],[6.45,.289],[7.74,.178],[4.51,-.709],[1.36,-1.69],[.824,-2.179],[2.654,-6.69],[.81,-5.56],[0,-7.21]]
  for(let j=1;j<wing.length;j++){
   const [x,y]=wing[j-1],[u,v]=wing[j],n=Math.ceil(2.501*Math.hypot(u-x,v-y))
   for(let k=0;k<n;k++){
    const a=k/n
    list.add([56,37,-78],[s*(x+(u-x)*a),y+(v-y)*a,0],29.084,5.516,0,3,j>=16?C(rose):golden,.505)
   }
  }
 }
 return {geo:list.done(),score:score.sort((a,b)=>a.start-b.start)}
}
function bulbs(){
 const [x,y,z]=brig
 const list=bank(),warm=C(0xffb751)
 const emit=(p,n=.41,c=warm,k=4)=>list.add(p,[0,0,0],0,1,0,k,c,n)
 for(const s of [-1,1]){
  emit([x-13.225,5.613,z+s*1.554],1.13)
  for(let i=0;i<30;i++){
   const t=i/29
   const a=25*t-12.5,v=3.067-.981*Math.pow(Math.abs(a)/12.5,2.4)
   emit([x+a,y+(a< -7.5?.92:a>9.6?.824:.331),z+s*(v+.064)],.462)
  }
 }
 for(let [i,b] of signals.entries()){
  emit([b.to[0]+b.sign*.143,b.to[1]+1.81,b.to[2]+b.sign*.114],.823,C(b.fill),5+i)
 }
 for(let s of spars){
  const a=[x+s.x,s.top,z]
  emit(a,.715)
  for(let j=0;j<18;j++){
   const u=(j+1)/18
   emit([a[0],a[1]-(a[1]-y)*u,z+.174],.37)
  }
 }
 return list.done()
}
export function harbourFete(w){
 const {geo,score}=pyrotechnics(w.quality===0)
 const u={fete:{value:-1},clock:{value:0},night:{value:0},reply:{value:-1}}
 const mat=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms:u,transparent:true,depthWrite:false,toneMapped:false})
 const lights=new T.Points(bulbs(),mat),shells=new T.Points(geo,mat)
 lights.name='Огни на вантах';shells.name='Праздничный залп'
 lights.renderOrder=6;shells.renderOrder=5
 w.live.add(lights,shells)
 let prev=-1
 w.tick((t,dt,s,p,now)=>{
  const phase=w.regatta?.finish?(now-w.regatta.finish)*.001:-1
  const night=.94*(w.night||0)+.619*(w.dusk||0)
  shells.visible=phase>=0&&phase<=43
  u.clock.value=t;u.night.value=night;u.fete.value=phase;u.reply.value=w.regatta?.first??-1
  if(shells.visible&&phase-prev<.824){
   for(const cue of score){
    const dist=Math.hypot(cue.p[0]-p.x,(cue.blast?cue.p[1]:.3)-p.y,cue.p[2]-p.z)
    const at=cue.start+dist/339
    if(prev<at&&phase>=at&&dist<119)sfx(cue.blast?'festivalBoom':'festivalLaunch',0,.774/(1+dist*.023))
   }
  }
  prev=phase
 })
}
