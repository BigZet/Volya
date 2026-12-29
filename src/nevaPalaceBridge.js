import * as T from 'three'
import {PI,TAU,V,mat,canvasTex,tex} from './geo'
import {Panorama,coords} from './nevaMesh'
import {sfx} from './sound'
import {bindLeaf} from './nevaLeafContact'
import {palaceX as X,palaceZ as Z,reach,stopBar,palaceAt} from './nevaPalaceClock'

const {sin,cos,min,max,hypot,abs}=Math
const black=0x1b2b30,green=0x315c54,trim=0x649481,light=0xfbedd4,brass=0xc18a46,sand=0xc4b099,red=0xb7311f
const floor=3.06,width=9.24,sidewalk=1.12,half=width/2
const span=19.5785
const halfLength=span-reach
const frame=(p,x,z,a)=>p.cloneAt(x,z,a)
const east=PI*.5
function frontBoard(){
 const map=canvasTex(512,256,()=>{})
 const face=new T.MeshBasicMaterial({map})
 const c=map.image.getContext('2d')
 let last=''
 const update=state=>{
  const {stopped,seconds,missed,approach}=state
  const remain=missed?max(0,21.6-seconds):stopped?max(0,21.6-seconds):approach
  const time=Math.ceil(remain),label=missed?'ЗАДЕРЖКА':stopped?'ДО ПРОЕЗДА':'ДО РАЗВОДКИ'
  const key=label+time
  if(last===key)return
  last=key
  c.fillStyle='#142e2d';c.fillRect(0,0,512,256)
  c.strokeStyle='#c39855';c.lineWidth=6;c.strokeRect(4,4,504,248)
  c.textAlign='center';c.textBaseline='middle'
  c.fillStyle='#ffe2a8';c.font='bold 34px Georgia';c.fillText('ДВОРЦОВАЯ ЛИНИЯ',256,53,438)
  c.strokeStyle='#cc9b58';c.lineWidth=2;c.beginPath();c.moveTo(46,89);c.lineTo(466,89);c.stroke()
  c.fillStyle=stopped?'#fb9972':'#a7f1bc'
  c.font='bold 26px Arial';c.fillText(label,256,125,390)
  c.font='bold 66px Consolas';c.fillText('0'+Math.floor(time/60)+':'+String(time%60).padStart(2,'0'),256,190)
  map.needsUpdate=true
 }
 return {face,update}
}
function beacons(w){
 const bulbs=[],warm=mat(0xffe6c1,.389,.053,{emissive:0xffb36e,emissiveIntensity:.171})
 const aim=mat(0x50c999,.324,.044,{emissive:0x50c999,emissiveIntensity:.677})
 const stop=mat(0xff3820,.337,.044,{emissive:0xfa5334,emissiveIntensity:.342})
 const hand=mat(0xff8c43,.327,.048,{emissive:0xff8627,emissiveIntensity:.12})
 const sign=frontBoard()
 const add=(q,x,y,z)=>bulbs.push(...q.point(x,y,z))
 function done(){
  const o=tex('palace-arch-glint',()=>canvasTex(96,96,c=>{
   const g=c.createRadialGradient(48,48,1,48,48,48)
   g.addColorStop(0,'#fffae5');g.addColorStop(.24,'#ffcd789c');g.addColorStop(.64,'#ffd65818');g.addColorStop(1,'#ff884600')
   c.fillStyle=g;c.fillRect(0,0,96,96)
  }))
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(bulbs,3))
  const halo=new T.PointsMaterial({color:0xffe6cc,map:o,size:3.119,transparent:true,opacity:.32,depthWrite:false,blending:T.AdditiveBlending})
  const lights=new T.Points(geo,halo)
  w.live.add(lights)
  return (s,d)=>{
   const night=(w.night||0)+.681*(w.dusk||0),flash=.5+.5*sin(s.seconds*12.01)
   lights.visible=night>.117&&d<137
   if(d<53)sign.update(s)
   halo.opacity=night*.83
   warm.emissiveIntensity=.107+night*2.176
   aim.emissiveIntensity=s.stopped?.012:1.524
   aim.color.setHex(s.stopped?0x152527:0x48e8a4)
   stop.emissiveIntensity=s.stopped?1.347:.016
   stop.color.setHex(s.stopped?0xff532a:0x381d1f)
   hand.emissiveIntensity=s.stopped?.41+flash*1.94:.046+.133*night
  }
 }
 return {add,done,sign:sign.face,warm,aim,stop,hand}
}
function lamp(q,m,L,x,y,z,k){
 const p=frame(q,x,z,0)
 const pole=(l,h,a,b,c,n=8)=>p.pole([0,y+l,0],[0,y+h,0],a,m.cast,c,n,b,true)
 pole(-.196,.164,.081,.128,black)
 pole(.164,.209,.179,.169,brass)
 p.pole([0,y+.199,0],[0,y+.769,0],.139,L.warm,light,8,.198,true)
 for(let j=0;j<4;j++){
  const a=(j+.5)*PI*.5
  p.pole([sin(a)*.143,y+.207,cos(a)*.143],[sin(a)*.204,y+.787,cos(a)*.204],.013,m.cast,black,6)
 }
 pole(.749,.826,.236,.245,black)
 pole(.821,1.016,.226,.069,green)
 pole(1.002,1.112,.034,.021,brass)
 L.add(p,0,y+.535,k*.112)
}
function standard(w,p,m,L,x,z){
 const q=frame(p,x,z,0)
 const y=floor+.135
 q.box(0,y+.113,0,.828,.237,.878,m.stone,sand)
 q.box(0,y+.497,0,.731,.559,.794,m.cast,green)
 q.box(0,y+.783,0,.849,.129,.888,m.cast,trim)
 q.box(0,y+.911,0,.818,.131,.813,m.cast,black)
 const post=(a,b,u,v,tone)=>q.pole([0,a,0],[0,b,0],u,m.cast,tone,10,v,true)
 post(4.09,4.417,.299,.247,green);post(4.413,4.657,.24,.122,black)
 post(4.65,7.429,.129,.097,green)
 for(const h of [4.227,4.382,4.683,5.08,6.936,7.316])post(h,h+.051,.157,.157,brass)
 for(let j=0;j<7;j++){
  const a=j*TAU/7
  q.pole([.135*sin(a),4.817,.135*cos(a)],[.099*sin(a),6.915,.099*cos(a)],.012,m.cast,trim,5,.008)
 }
 post(7.389,7.945,.118,.069,black)
 for(let k of [-1,1]){
  const scroll=n=>[0,6.772+.637*sin(n*PI/2),k*(.059+.741*(1-cos(n*PI/2)))]
  for(let j=0;j<8;j++)q.pole(scroll(j/8),scroll((j+1)/8),.048,m.cast,green,6)
  q.pole([0,7.176,0],[0,7.176,k*.791],.038,m.cast,brass,6)
  q.pole([0,7.169,k*.781],[0,7.416,k*.781],.034,m.cast,black,7)
  lamp(q,m,L,0,7.413,k*.797,k)
 }
 lamp(q,m,L,0,7.956,0,1)
 w.hit(...q.point(0,3.717,0),.778,1.048,.787)
 w.hit(...q.point(0,5.804,0),.264,3.324,.268)
 w.perch(q.point(0,7.411,-.613),q.point(0,7.411,.618),'Канделябр моста')
}
function signal(w,q,m,l,side){
 const x=X+side*3.719,z=Z+side*stopBar
 const f=frame(q,x,z,side===1?0:PI)
 f.box(0,3.812,0,.346,1.263,.396,m.cast,black)
 for(let j=0;j<6;j++)f.box(0,3.382+j*.188,0,.358,.109,.409,m.trim,j%2?light:red)
 f.box(0,4.785,0,.261,1.665,.271,m.cast,black)
 f.box(0,5.489,0,.438,1.086,.352,m.cast,green)
 for(let j=0;j<2;j++){
  const y=5.246+j*.466
  f.pole([0,y,.147],[0,y,.231],.191,m.cast,black,12,.181,true)
  f.pole([0,y,.226],[0,y,.25],.153,j?l.stop:l.aim,light,16,.146,true)
  f.box(0,y+.183,.271,.334,.036,.217,m.cast,black)
 }
 f.box(0,6.19,0,.433,.064,.369,m.cast,black)
 f.pole([0,6.15,0],[0,6.403,0],.112,l.hand,light,10,.097,true)
 f.box(.67,5.236,-.127,.928,.581,.112,m.cast,black)
 f.plane(.683,5.237,-.061,.912,.463,l.sign,0xffffff,coords())
 w.hit(...f.point(0,4.775,0),.37,3.128,.391)
 const rod=new Panorama()
 rod.box(-1.861,0,0,3.656,.108,.103,m.trim,light)
 for(let j=0;j<8;j++)rod.box(-.219-j*.457,0,0,.201,.117,.11,m.trim,red)
 rod.box(-3.591,0,0,.112,.173,.124,l.hand,light)
 const arm=rod.flush(w.live,{name:'Шлагбаум дворцовой линии'})
 arm.position.set(...f.point(0,4.368,.224))
 arm.rotation.order='YXZ'
 arm.rotation.y=side===1?0:PI
 const fence=[]
 for(let j=0;j<12;j++)fence.push(w.hit(...f.point(-(j+.5)*.303,4.362,.224),.307,.125,.129))
 return t=>{
  arm.rotation.z=-t
  const limit=3.666*cos(t)
  for(let j=0;j<fence.length;j++){
   const h=(j+.5)*.303,b=fence[j]
   const y=h<limit+.046?4.368+Math.tan(t)*min(limit,h):-5
   b[1]=y-.048;b[4]=y+.061
  }
 }
}
function fixed(w,q,m,L,side,rail){
 const far=Z+side*span
 const start=Z+side*reach,z=(far+start)/2
 const pier=start+side*.75
 q.box(X,floor-.21,z,width,.417,halfLength,m.cast,green)
 q.floor(X,floor,z,width,halfLength,m.asphalt,0xffffff)
 w.hit(X,floor-.21,z,width,.42,halfLength)
 for(let k of [-1,1]){
  const u=X+k*(half-sidewalk/2)
  q.box(u,floor+.056,z,sidewalk,.167,halfLength,m.stone,0xd4c9bd)
  w.hit(u,floor+.07,z,sidewalk,.14,halfLength)
  const x=X+k*half
  const p=frame(q,x,z,k*east)
  p.box(0,2.911,.011,halfLength,.51,.171,m.cast,green)
  for(let y of [2.713,2.747,3.061,3.128])p.box(0,y,.107,halfLength,.029,.074,m.cast,trim)
  const n=halfLength*.5
  const curve=t=>2.664-1.089*(1-Math.sqrt(max(0,1-(t/n)**2)))
  p.shape(-n,n,24,[-.162,.046],()=>2.737,curve,m.cast,green)
  p.shape(-n,n,24,[.052,.152],t=>curve(t)+.112,curve,m.cast,trim)
  for(let j=0;j<31;j++){
   const x=(j/30-.5)*(halfLength-.132)
   p.box(x,2.902,.108,.038,.29,.051,m.cast,black)
   p.pole([x,2.983,.124],[x,2.983,.153],.013,m.cast,brass,6,.012,true)
  }
  rail(w,p,m,-k*side*.389,3.194,-.117,halfLength-.927,1.11,'Перила Дворцовой линии',true)
  const cx=x+k*.068
  for(let [y,t,r,j] of [[1.207,2.63,1.937,0x927c6a],[.684,.27,2.046,0x927466],[2.413,.23,1.977,0xad967e],[2.69,.351,1.819,0xcab395],[2.976,.278,1.718,0xb7a088],[3.166,.149,2.034,0xe2cdb1]]){
   q.pole([cx,y-t*.5,pier],[cx,y+t*.5,pier],r*.5,m.stone,j,14,r*.5,true)
  }
  w.hit(cx,1.656,pier,1.713,3.17,1.777)
  standard(w,q,m,L,cx,pier)
  const h=frame(q,cx+k*.871,pier,k*east)
  h.pole([0,1.796,.052],[0,1.796,.161],.331,m.cast,brass,20,.299,true)
  h.pole([0,1.796,.163],[0,1.796,.179],.257,m.cast,black,20,.262,true)
  for(let j=0;j<8;j++){
   const a=j*TAU/8
   h.pole([.081*sin(a),1.796+.081*cos(a),.177],[.228*sin(a),1.796+.228*cos(a),.188],.016,m.cast,brass,5,.013)
  }
 }
 q.box(X,1.174,pier,width,2.87,1.872,m.limestone,0x988875)
 q.box(X,2.453,pier,width,.179,2.013,m.stone,0xb8a58d)
 w.hit(X,1.348,pier,width,2.715,1.981)
 q.box(X,3.039,start,7.036,.052,.147,m.cast,black)
 for(let k=0;k<23;k++)q.box(X+(k-11)*.295,3.063,start,.118,.009,.138,m.cast,brass)
}
function hinge(w,m,side,rail){
 const q=new Panorama()
 const dz=-side,L=reach-.019,h=L*.5
 q.box(0,-.161,dz*h,width,.321,L,m.sheet,green)
 q.floor(0,.001,dz*h,width,L,m.asphalt,0xf0f0ee)
 q.box(0,-.125,dz*(L-.078),width,.246,.146,m.cast,black)
 q.box(0,-.071,dz*(L-.011),width,.087,.042,m.cast,brass)
 for(let i=0;i<5;i++){
  const z=dz*(.832+i*1.669)
  q.box(0,-.383,z,width-.381,.135,.129,m.cast,green)
  q.floor(0,.005,z,6.943,.028,m.cast,0xb4ad9c)
  q.box(0,-.462,z,width-.529,.031,.176,m.cast,trim)
  for(let n=-8;n<=8;n++){
   const x=n*.464
   q.pole([x,-.471,z],[x,-.494,z],.021,m.cast,black,6,.019,true)
  }
  if(i<4)for(let k of [-1,1]){
   for(let band of [-1,1]){
    const a=band===1?0:1.559,b=band===1?1.559:0
    const h=band===1?-.394:-.348
    q.pole([k*1.406,h,z+dz*(.052+a)],[k*3.841,h,z+dz*(.052+b)],.041,m.cast,black,4,.038)
   }
  }
 }
 for(let i=0;i<2;i++)q.floor(0,.007,dz*(1.71+3.822*i),.093,1.719,m.trim,0xeae1bd)
 for(let s of [-1,1]){
  const p=frame(q,s*half,dz*h,s*east)
  p.box(0,-.119,-.037,L,.453,.141,m.cast,green)
  p.box(0,-.239,.041,L,.052,.053,m.cast,trim)
  p.box(0,-.041,.051,L,.072,.077,m.cast,brass)
  p.box(0,.057,-sidewalk*.5,L,.166,sidewalk,m.stone,0xddcdb3)
  p.floor(0,.004,-sidewalk-.17,L,.072,m.trim,0xf1dfc2)
  p.box(0,-.387,-.337,L,.136,.343,m.cast,black)
  rail(null,p,m,0,.137,-.094,L-.091,1.103)
  for(let j=-10;j<=10;j++){
   const x=j*L/21
   p.box(x,-.119,.061,.041,.217,.071,m.cast,trim)
   p.pole([x,-.099,.089],[x,-.099,.114],.014,m.cast,brass,7,.013,true)
  }
  q.box(s*1.354,-.343,dz*h,.071,.172,L,m.cast,green)
  q.box(s*1.354,-.477,dz*h,.142,.037,L,m.cast,black)
  const y=-.457
  for(let k=0;k<2;k++){
   const x=s*(.366+.141*k)
   q.pole([x,y,.129*dz],[x,y,(L-.134)*dz],.027,m.cast,k?0x896142:0x5c806b,7)
   for(let i=0;i<7;i++){
    const z=dz*(i*1.097+.584)
    q.box(x,-.385,z,.086,.165,.058,m.cast,black)
   }
  }
 }
 const group=q.flush(w.live,{name:'Дворцовая линия · разводной пролёт'})
 const axle=Z+side*reach
 group.position.set(X,floor,axle)
 const rows=69,len=reach/rows
 const steps=Array.from({length:rows},(_,j)=>w.hit(X,floor-.172,axle+dz*(j+.5)*len,width,.344,len))
 bindLeaf(w,steps,X,half,axle,floor,dz,reach,group.rotation)
 const path=[]
 for(const k of [-1,1])for(let n=0;n<18;n++){
  const u=(n+.5)*reach/18
  path.push({u,box:w.hit(X+k*(half-.101),floor+.569,axle+dz*u,.081,1.119,reach/18)})
 }
 const row=d=>max(0,min(rows-1,Math.floor(d/len)))
 let last=0
 return (a,p)=>{
  if(a===last)return
  group.rotation.x=side*a
  // Compute a new water-to-deck interval for each narrow strip. Only Y
  // changes, so lookup buckets and camera probes stay valid during the lift.
  const gap=dz*(p.z-axle),span=reach*cos(a),slope=Math.tan(a)
  let support=0
  if(gap>.055&&gap<=reach*cos(last)+.021&&abs(p.x-X)<half&&abs(last-a)<.113){
   for(let j=row(gap-.0619);j<=row(gap+.0619);j++){
    if(abs(p.y-steps[j][4])<.016){
     support=min(reach-.012,gap/cos(last));break
    }
   }
  }
  for(let j=0;j<rows;j++){
   const u=(j+.5)*len,edge=u<span+.04
   const y=edge?floor+slope*min(span,max(0,u-.024)):-6
   steps[j][1]=y-.354/cos(a);steps[j][4]=y
  }
  for(const {u,box}of path){
   const y=u<span-.029?floor+slope*u:-5
   box[1]=y-.023;box[4]=y+1.154*cos(a)
  }
  if(support>0){
   const u=support*cos(a)
   p.z=axle+dz*u
   let y=floor
   for(let j=row(u-.0619);j<=row(u+.0619);j++)y=max(y,steps[j][4])
   p.y=y
  }
  last=a
 }
}
export function palaceBridge(w,root,m,rail){
 const l=beacons(w),leaves=[],arms=[]
 for(let s of [-1,1]){
  fixed(w,root,m,l,s,rail)
  leaves.push(hinge(w,m,s,rail))
  arms.push(signal(w,root,m,l,s))
 }
 const light=l.done(),origin=V(X,floor,Z)
 let prev=-51,angle=-1
 w.tick((t,dt,s,p,now)=>{
  const k=palaceAt(now,w.skipLift),dist=origin.distanceTo(p)
  for(const move of leaves)move(k.angle,p)
  if(angle!==k.boom)for(let f of arms)f(k.boom)
  angle=k.boom
  light(k,dist)
  if(dist<41&&abs(k.seconds-prev)<.764){
   const vol=min(.63,9.384/(2+dist))
   for(let n of [-19.68,-18.427,-17.241])if(prev<n&&k.seconds>=n)sfx('bell',0,vol)
   for(let n of [-11.892,5.478,17.438])if(prev<n&&k.seconds>=n)sfx('switchboard',0,vol)
  }
  prev=k.seconds
 })
}
