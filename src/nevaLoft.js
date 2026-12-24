// The old pigeon loft doubles as the building's storage room. Foot heights
// on the grand piano, stool and dresser are taken from the model surfaces.
import * as T from 'three'
import {group,mat,flat,plane,pack,mesh,PI,TAU,rng,mix,rod,pipe,textured,V} from './geo'
import {tile} from './details'
import {scenery} from './worldProps'
import {Panorama,coords} from './nevaMesh'

function fadedLight(){
 return tile('neva/mansard/light',(c,W,H)=>{
  c.save()
  c.scale(W/13.42,H/13.24)
  c.translate(-12.842,-14.143)
  function glow(x,z,r,g,b){
   const grad=c.createRadialGradient(x,z,0,x,z,r)
   grad.addColorStop(0,g)
   grad.addColorStop(.53,b)
   grad.addColorStop(1,'rgba(10,7,3,0)')
   c.fillStyle=grad;c.fillRect(x-r,z-r,r*2,r*2)
  }
  c.fillStyle='#080708';c.fillRect(12,14,15,15)
  glow(18.447,14.382,6.3,'#fbdfbb','#664d39')
  glow(18.457,17.912,4.823,'#b17845','#583318')
  glow(21.726,23.622,4.273,'#ad713c','#583318')
  c.restore()
 },512,512)
}
function dust(w,p){
 const next=rng(10934)
 const points=[]
 for(let i=0;i<229;i++)points.push(16.647+next()*5.59,17.217+next()*3.71,14.193+next()*8.38)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
 const motes=new T.Points(geo,new T.PointsMaterial({color:0xffda80,size:.0089,opacity:.37,transparent:true,depthWrite:false}))
 motes.castShadow=false
 p.add(motes)
 w.tick(t=>{
  if(!p.visible)return
  motes.position.set(.1*Math.sin(.113*t),.079*Math.cos(.291*t),.099+.092*Math.sin(.231*t))
 })
}
function cornerWeb(){
 const map=tile('neva/attic-web',(c,W,H)=>{
  let next=rng(9082)
  c.lineWidth=1.313
  c.strokeStyle='#fffff0'
  let a=[]
  for(let i=0;i<=13;i++){
   let angle=PI*.5*i/13
   let r=(.937-.377*next())
   if(i===0||i===13)r=.981
   const x=Math.cos(angle)*r*W,y=Math.sin(angle)*r*H
   c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(x*.491,y*.533,x,y);c.stroke()
   a.push([x,y])
  }
  for(let i=0;i<27;i++){
   let s=(1+i)/27
   for(let j=0;j<13;j++){
    if(next()>.923)continue
    let [x,y]=a[j],[u,v]=a[j+1]
    c.beginPath();c.moveTo(x*s,y*s)
    c.quadraticCurveTo((x+u)*.461*s,(y+v)*.472*s,u*s,v*s);c.stroke()
   }
  }
 },512,512)
 return flat(0xdcdad1,{map,transparent:true,depthWrite:false,opacity:.481,side:T.DoubleSide,vertexColors:true})
}
function floorShadow(){
 const map=tile('neva/attic-shade',(c,W,H)=>{
  const g=c.createRadialGradient(W*.5,H*.5,0,W*.5,H*.5,W*.5)
  g.addColorStop(0,'rgba(12,7,3,.769)');g.addColorStop(.461,'rgba(12,7,3,.638)');g.addColorStop(1,'rgba(12,7,3,0)')
  c.fillStyle=g;c.fillRect(0,0,W,H)
 },128,128)
 return flat(0xffffff,{map,transparent:true,depthWrite:false,vertexColors:true})
}
export function woodOfTheLoft(){
 const m=textured('oak_veneer_01',0xffffff,.796,.553)
 m.color.setRGB(1.126,1.132,1.106)
 m.emissive.setHex(0xbe906a);m.emissiveMap=m.map;m.emissiveIntensity=.086
 m.vertexColors=true;m.userData.metres=1.51
 return m
}
export function loftDetails(w,m){
 const p=new Panorama(),g=w.chunk()
 const y=17.202
 const spots=floorShadow()
 function shade(x,z,width,depth){
  p.floor(x,y+.002,z,width,depth,spots,0xffffff,coords())
 }
 function obstacle(x,z,width,h,depth){
  w.hit(x,17.2+h*.5,z,width,h,depth)
  shade(x,z,width*1.692+.314,depth*1.551+.323)
 }
 const use=(id,rows,cast=true)=>scenery(w,id,rows,{parent:g,distance:25,cast,tag:'На чердаке'})
 // A grand piano turned away from the old hoist doors.
 use('Harpsichord',[[23.576,y,22.343,-PI/2]])
 w.hit(23.576,y+.732,22.343,1.751,.513,1.464)
 w.hit(22.614,y+.665,22.343,.224,.067,1.372)
 w.hit(22.046,y+.459,22.343,.334,.126,.726)
 for(let i=0;i<5;i++)w.hit(23.57,y+1.079+i*.181,21.696+i*.241,1.365,.179,.25)
 for(let dz of [-.598,.597])w.hit(22.834,y+.32,22.343+dz,.092,.64,.088)
 w.hit(24.477,y+.319,22.272,.12,.639,.102)
 w.perch([22.569,17.904,21.696],[22.569,17.904,22.99],'Клавиши старого рояля')
 shade(23.514,22.343,3.214,2.641)
 shade(22.043,22.334,.85,1.292)
 for(let u of [-1,1])for(let v of [-1,1])shade(22.046+u*.157,22.343+v*.34,.198,.188)
 for(let v of [-1,1])shade(22.831,22.343+v*.581,.353,.336)
 shade(24.412,22.311,.298,.333)
 const x=24.024,z=19.779
 use('OakSeat',[[x,y,z,-PI*.588]])
 obstacle(x,z,.573,.449,.589)
 w.hit(x+.205,y+.851,z,.081,.995,.603)
 shade(23.858,19.321,.364,.856)
 use('Balalaika',[{x:23.858,y:y+.007,z:19.329,ry:-1.963,rx:-.192,rz:.114}])
 use('Bureau',[[25.501,y,19.411,-PI*.5,1.151]])
 obstacle(25.501,19.411,.531,.979,1.028)
 use('CurvedBooks',[[25.456,18.178,19.71,-PI*.5,1.22],[25.446,18.178,19.409,-PI*.5,1.155]])
 use('Lantern',[[25.511,18.18,19.103,.677,.883]])
 use('Parcel',[[15.22,y,23.366,.441,.871],[15.063,y,22.798,-.228],[22.714,y,16.741,-.171,.911],[23.237,y,17.299,.14,.763],[16.227,y,25.497,-1.331]])
 for(let [x,z,size] of [[15.22,23.366,.871],[15.063,22.798,1],[22.714,16.741,.911],[23.237,17.299,.763],[16.227,25.497,1]])obstacle(x,z,.617*size,1.116*size,.481*size)
 use('Hoops',[[15.887,y,16.22],[16.532,y,16.065,1.616,.813],[16.257,y,16.827,2.366]])
 for(let [x,z,k] of [[15.887,16.22,1],[16.532,16.065,.813],[16.257,16.827,1]])obstacle(x,z,.598*k,.898*k,.591*k)
 use('BrokenSeat',[[16.711,y+.045,17.524,-.581,.906]])
 use('Books',[[17.27,y,20.258,-.361],[17.873,y,23.221,1.612]])
 shade(17.579,23.821,2.67,1.621)
 shade(16.838,17.466,.916,.693)
 shade(17.281,20.269,.648,.394)
 shade(17.877,23.223,.634,.431)
 for(let side of [-1,1]){
  for(let k=-2;k<=2;k++)shade(19.556+side*5.239,20.767+k*2.855,1.417,1.278)
 }
 for(let [x,z,width] of [[17.02,19.581,4.768],[23.223,25.159,4.769],[24.421,16.954,3.618],[16.227,24.543,3.613],[20.181,26.554,7.211]])shade(x,z,width,2.189)
 for(let side of [-1,1]){
  p.box(19.556+side*6.398,17.302,20.767,.363,.208,13.227,m.trim,0xa08867)
  if(side>0)p.box(19.556,17.303,27.196,13.16,.209,.331,m.wood,0x967852)
 }
 const web=cornerWeb()
 for(let [x,z,yaw,k] of [[14.497,20.617,0,1.261],[24.603,15.268,PI,1.015],[14.492,23.756,0,.861],[24.621,20.909,PI,.85]]){
  p.cloneAt(x,z,yaw).plane(k*.5,21.199-k*.5,0,k,k,web,0xffffff,coords())
 }
 // Warm bands of filtered light across the planks. Local additive shading
 // avoids a new point light, keeping outdoor programs and shadow maps stable.
 const lamp=flat(0xffdbac,{map:fadedLight(),vertexColors:true,transparent:true,opacity:.296,blending:T.AdditiveBlending,depthWrite:false})
 p.floor(19.556,y,20.767,13.411,13.224,lamp,0xffffff,coords())
 const bits=p.flush(w.scene,{name:'Следы на чердаке',cast:false,receive:false})
 dust(w,g)
 w.tick((t,dt,s,pos)=>{
  const near=pos.y<26&&(pos.y>12||pos.z<14.997)&&pos.x>7&&pos.x<32&&pos.z<30&&pos.z>7
  g.visible=bits.visible=near
 })
}
