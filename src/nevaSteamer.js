import * as T from 'three'
import {PI,TAU,V,mat,group,canvasTex,tex,rng} from './geo'
import {Panorama,coords} from './nevaMesh'
import {palaceAt} from './nevaPalaceClock'

const {sin,cos,min,max}=Math
const black=0x202c2e,dark=0x14252a,vine=0x2f5246,red=0xaa321b,cream=0xffecd0,gold=0xd19c52
const axle=[-.057,-1.322,1.14],radius=.747
const funnel=[-2.851,-.472,0]
const clip=t=>min(1,max(0,t))
const smooth=t=>{t=clip(t);return t*t*t*(10+t*(6*t-15))}
const curve=(a,r,z)=>[cos(a)*r,sin(a)*r,z]
function nameplate(){
 const map=tex('steam-name',()=>canvasTex(768,320,(c,w,h)=>{
  c.clearRect(0,0,w,h)
  c.translate(w*.5,396)
  c.fillStyle='#ffebbf';c.font='700 54px Georgia';c.textAlign='center'
  const title='БЕЛАЯ НОЧЬ'
  for(let n=0;n<title.length;n++){
   c.save();c.rotate((n-4.5)*.177)
   c.fillText(title[n],0,-318);c.restore()
  }
  c.strokeStyle='#e3b65d'
  for(let a of [298,372]){c.beginPath();c.arc(0,0,a,-2.61,-.531);c.lineWidth=7;c.stroke()}
  c.textBaseline='middle'
  c.font='700 97px Georgia';c.fillText('I',0,-186)
  for(let k of [-1,1]){
   c.save();c.rotate(.319*k)
   for(let j=1;j<=6;j++){
    c.rotate(k*.053)
    c.beginPath();c.ellipse(0,-201-58*sin(j*.46),13,47,j*k*.178,0,TAU);c.fill()
   }
   c.restore()
  }
 }))
 return mat(0xfff1de,.432,.217,{map,alphaTest:.366,emissive:0xffe6ae,emissiveMap:map,emissiveIntensity:.163,side:T.DoubleSide})
}
function housing(p,m,banner,side){
 // The paddle boxes remain clear of the cabin roof and the adjoining
 // westbound channel, including the guard frames and brass fasteners.
 const r=.822
 const q=p.cloneAt(axle[0],side*.91,side>0?0:PI)
 const point=(j,r0,z)=>[r0*cos(PI*j/30),axle[1]+r0*sin(PI*j/30),z]
 for(let j=0;j<30;j++){
  const n=point(j,r,.456),k=point(j+1,r,.456)
  q.quad(m.sheet,cream,q.point(...point(j,r,.029)),q.point(...point(j+1,r,.029)),q.point(...k),q.point(...n))
  q.pole(n,k,.018,m.cast,gold,6)
  if(j<5||j>=25)continue
  q.quad(m.cast,vine,q.point(0,axle[1]+.31,.45),q.point(...n),q.point(...k))
 }
 q.box(0,axle[1]+.343,.436,1.441,.104,.032,m.cast,vine)
 q.box(0,axle[1]+.282,.44,1.472,.049,.043,m.cast,gold)
 q.plane(0,axle[1]+.554,.467,1.423,.593,banner,0xffffff,coords())
 for(let x of [-.736,.736]){
  q.box(x,axle[1]+.121,.412,.059,.522,.08,m.cast,black)
  q.pole([x,axle[1]+.369,.411],[x*.86,-.531,.074],.023,m.cast,gold,6)
  q.pole([x,axle[1]+.309,.454],[x,axle[1]+.309,.481],.023,m.cast,gold,7,.022,true)
 }
}
function rotor(parent,m,side){
 const p=new Panorama(),r=radius
 for(let k=0;k<14;k++){
  const a=k*TAU/14
  p.pole(curve(a,.097,0),curve(a,r-.033,0),.027,m.cast,red,5,.018)
  for(let s of [-1,1]){
   const h=s*.097
   p.pole(curve(a,r-.088,h),curve(a+TAU/14,r-.088,h),.019,m.cast,red,5)
   p.pole(curve(a,.087,s*.067),curve(a,r-.049,h),.012,m.cast,red,5,.018)
  }
  for(const a0 of [a-.024,a+.024]){
   const x=curve(a0,r-.127,-.124),y=curve(a0,r,-.124),z=curve(a0,r,.124),u=curve(a0,r-.127,.124)
   const f=[x,y,z,u]
   if(a0>a)f.reverse()
   p.quad(m.wood,0x904426,...f)
  }
  p.pole(curve(a,r,-.129),curve(a,r,.129),.014,m.cast,black,5,.012,true)
 }
 p.pole([0,0,-.17],[0,0,.168],.113,m.cast,black,12,.112,true)
 p.pole([0,0,-.191],[0,0,.194],.063,m.cast,gold,12,.056,true)
 const wheel=p.flush(parent,{name:'Гребное колесо',cast:false})
 wheel.position.set(axle[0],axle[1],side*axle[2])
 // One eccentric and a sliding crosshead at each end of the shaft.
 // Different quarter phases keep the crank from stalling at dead centre.
 const rail=new Panorama(),rod=new Panorama()
 const len=1.169,pin=.154
 rail.box(1.235,.006,0,.739,.073,.059,m.cast,dark)
 rail.box(1.438,.006,0,.178,.137,.107,m.cast,vine)
 rail.pole([1.373,.006,0],[1.403,.006,0],.094,m.cast,gold,9,.096,true)
 const cylinder=rail.flush(parent,{cast:false})
 cylinder.position.set(axle[0],axle[1],side*1.374)
 rod.box(len/2,0,0,len,.038,.036,m.cast,gold)
 for(let x of [0,len]){
  rod.pole([x,0,-.041],[x,0,.041],.054,m.cast,black,8,.052,true)
  rod.pole([x,0,-.053],[x,0,.053],.031,m.cast,gold,8,.033,true)
 }
 const joint=rod.flush(parent,{cast:false})
 return (roll,d)=>{
  wheel.visible=d<79
  wheel.rotation.z=roll+side*PI*.25
  joint.visible=cylinder.visible=d<36
  if(d>=36)return
  const u=wheel.rotation.z,dy=pin*sin(u)
  joint.position.copy(cylinder.position)
  joint.position.x+=pin*cos(u)
  joint.position.y+=dy
  joint.position.z+=side*.034
  joint.rotation.z=-Math.asin(dy/len)
 }
}
function smokestack(parent,m){
 const q=new Panorama()
 for(let [y,h,r,u,tone]of [
  [0,.38,.258,.212,black],[.314,1.576,.194,.164,0xd18d37],[1.566,1.827,.166,.166,red],
  [1.829,2.369,.167,.159,black],[2.358,2.449,.191,.192,black],[2.456,2.502,.187,.219,gold]
 ])q.pole([0,y,0],[0,h,0],r,m.cast,tone,20,u,true)
 q.pole([0,2.491,0],[0,2.499,0],.158,m.cast,dark,16,.144,true)
 for(let y of [.309,.417,1.579,1.807,2.36]){
  const r=y<1?.212:.179
  q.pole([0,y-.012,0],[0,y+.016,0],r,m.cast,gold,16,r,true)
 }
 // Boiler relief pipe and the pair of bronze whistle bells.
 q.pole([.208,.085,0],[.208,1.251,0],.027,m.cast,gold,8,.029)
 for(let s of [-1,1]){
  const h=1.363+s*.083
  q.pole([.206,1.199,0],[.206,1.244,s*.074],.021,m.cast,gold,7)
  q.pole([.206,1.224,s*.074],[.206,h,s*.074],.037,m.cast,gold,9,.038,true)
  q.pole([.206,h,s*.074],[.206,h+.033,s*.074],.048,m.cast,gold,9,.041,true)
  q.pole([0,0,0],[0,0,s*.394],.092,m.cast,black,12,.079,true)
  q.pole([0,.076,s*.342],[.114,.716,s*.251],.015,m.cast,black,6,.013)
 }
 const stack=q.flush(parent,{name:'Откидная труба «Белой ночи»',cast:false})
 stack.position.set(...funnel)
 return stack
}
function smoke(w){
 const haze=tex('funnel-curls',()=>canvasTex(128,128,c=>{
  const random=rng(17595)
  c.clearRect(0,0,128,128)
  for(let j=0;j<132;j++){
   const a=random()*TAU,r=random()**1.6*42
   const x=64+cos(a)*r,y=64+sin(a)*r,sz=8+random()*15
   const g=c.createRadialGradient(x,y,1,x,y,sz)
   g.addColorStop(0,'#e5e0d259');g.addColorStop(1,'#e6eee300')
   c.fillStyle=g;c.fillRect(x-sz,y-sz,sz*2,sz*2)
  }
 }))
 const groupRoot=group(w.live)
 const items=Array.from({length:24},()=>{
  const material=new T.SpriteMaterial({map:haze,color:0xfff0d7,transparent:true,opacity:0,depthWrite:false})
  const obj=new T.Sprite(material)
  groupRoot.add(obj)
  return {obj,material,born:-1e8,origin:V(),scale:0}
 })
 let last=-1,slot=0
 return (top,dt,t,d,phase,signal)=>{
  groupRoot.visible=d<92
  if(!groupRoot.visible)return
  const hard=signal>.08
  if((t-last>(hard?.043:.105)||last>t)&&phase<1.225){
   last=t
   const q=items[slot++%items.length]
   q.origin.copy(top)
   q.born=t;q.speed=.674+.684*signal;q.scale=.423+.213*signal
   q.twist=sin(t*12.361)*.341
  }
  for(const k of items){
   const age=t-k.born,u=clip(age/1.948)
   k.obj.visible=u<1&&age>=0
   if(!k.obj.visible)continue
   const size=k.scale+u*(1.691+1.141*k.speed)
   k.obj.position.copy(k.origin)
   k.obj.position.x+=age*(1.243+sin(age*4.876+k.twist)*.331)
   k.obj.position.y+=age*(1.024+k.speed)-age*age*.297
   k.obj.position.z+=k.twist*age+.319*sin(u*3.483)
   k.obj.scale.set(size,size*.853,1)
   k.material.rotation=age*(.57+k.twist)
   k.material.opacity=.428*(1-u)**1.421
   k.material.color.setScalar(1-.642*(w.night||0))
  }
 }
}
function spray(w,parent){
 const geometry=new T.BufferGeometry(),pts=[],random=rng(72897)
 for(let i=0;i<176;i++)pts.push(random(),random(),random(),i%2?1:-1)
 geometry.setAttribute('seed',new T.Float32BufferAttribute(pts,4))
 geometry.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(176*3),3))
 const uniforms={t:{value:0},night:{value:0}}
 const shader=new T.ShaderMaterial({
  uniforms,depthWrite:false,transparent:true,
  vertexShader:`
   attribute vec4 seed;
   uniform float t;
   varying float opacity;
   void main(){
    float u=fract(t*1.847+seed.x);
    float h=(.61+seed.y*.796)*u*(1.-u);
    vec3 p=vec3(-.642-seed.z*.181-u*(.971+.431*seed.x),-1.583+h,seed.w*(1.11+.193*seed.y+u*seed.z*.55));
    vec4 pos=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*pos;
    gl_PointSize=clamp((11.21+17.54*seed.y)/max(.4,-pos.z),.614,5.871);
    opacity=(.416+.528*seed.x)*(1.-u*u);
   }
  `,
  fragmentShader:`
   uniform float night;
   varying float opacity;
   void main(){
    vec2 p=gl_PointCoord*2.-1.;
    gl_FragColor=vec4((1.-night*.744)*vec3(.864,.933,.986),opacity*(1.-smoothstep(.2,.938,dot(p,p))));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }
  `
 })
 const o=new T.Points(geometry,shader);o.frustumCulled=false;parent.add(o)
 return (t,d)=>{
  o.visible=d<34
  uniforms.t.value=t%600
  uniforms.night.value=w.night||0
 }
}
export function attachSteamer(w,p,m,ship){
 const banner=nameplate(),wheels=[]
 for(const s of [-1,1]){
  housing(p,m,banner,s)
  wheels.push(rotor(ship.obj,m,s))
  const q=p.cloneAt(0,s*1.008,s<0?PI:0)
  q.box(0,-.061,.012,4.946,.069,.086,m.cast,gold)
  q.box(0,-.014,.016,4.932,.044,.089,m.cast,vine)
  q.box(0,-.126,.028,4.897,.038,.071,m.trim,cream)
  for(let j=-13;j<=13;j++){
   const x=j*.177
   q.pole([x,-.064,.052],[x,-.064,.067],.008,m.cast,cream,6,.008,true)
  }
  const steam=p.cloneAt(funnel[0],s*.378,s<0?PI:0)
  steam.box(0,-.613,0,.237,.633,.128,m.cast,vine)
  steam.pole([0,-.472,.057],[0,-.472,.126],.086,m.cast,gold,9,.067,true)
  p.pole([2.481,-.076,.956*s],[3.62,-.588,.039*s],.012,m.cast,gold,5)
 }
 const stack=smokestack(ship.obj,m),wisp=smoke(w),splash=spray(w,ship.obj)
 let call=-1e8
 ship.whistle=now=>{call=now}
 ship.hood=[0,0,0,0,0,0]
 const plume=V()
 return (t,dt,d,x,y,z,now)=>{
  const busy=w.skipLift===palaceAt(now).cycle
  const close=(center)=>smooth((x-center+20.946)/12.336)*smooth((center+24.821-x)/12.931)
  const lean=max(close(97.65),busy?close(32.5):0)
  const tilt=.066+1.422*lean
  stack.rotation.z=tilt
  const roll=-(now*.001*4.867/radius)%TAU
  for(const item of wheels)item(roll,d)
  const px=x+funnel[0],py=y+funnel[1]
  plume.set(px-2.476*sin(tilt),py+2.476*cos(tilt),z)
  const b=ship.hood
  b[0]=plume.x-.221;b[1]=py-.163;b[2]=z-.228
  b[3]=px+.238;b[4]=plume.y+.069;b[5]=z+.228
  wisp(plume,dt,t,d,tilt,1-clip((now-call)/716))
  splash(now*.001,d)
 }
}
