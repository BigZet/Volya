// The playable district carries right on into the fog. Use coarse, static
// architecture here with no physics; every object is beyond the flight area.
import * as T from 'three'
import {imageTex,PI,TAU,rng,mix} from './geo'
import {wet,WALK} from './nevaPlan'
import {tile} from './details'
import {coords} from './nevaMesh'

const avenues=[
 [-258,11.62,-118,11.62,3.43],[-261,94.38,-118,94.38,5.911],
 [-237,122,-118,122,5.37],[-234,-111.47,-118,-111.47,5.62],
 [-231,-147.66,-118,-147.66,6.87],
 [132,55.24,267,55.24,6.991],[134,11.52,268,11.52,4.79],
 [132,94.38,266,94.38,5.969],[131,122,265,122,5.37],
 [136,-111.47,279,-111.47,5.62],[132,-147.66,259,-147.66,6.87],
 [133,-36.24,258,-36.24,6.991],[133,-23.27,259,-23.27,3.857],
 [32.5,-292,32.5,-167,7],[97.65,-288,97.65,-164,6.7],
 [32.5,155,32.5,284,7],[97.65,156,97.65,289,6.7]
]
const promenades=[
 [-142,-126],[-105,-68],[-105,-2],[136,-103],[135,-68],[137,44],
 [-105,42],[-110,55],[-121,90],[-108,98],[132,58],[136,90],[134,98],
 [131,118],[132,127],[-106,142],[-103,-145],[-104,-104]
]
// The atlas is an orthographic bake of the seven trees used in this district.
function groves(q,m,next){
 const shadow=new T.MeshBasicMaterial({transparent:true,depthWrite:false,opacity:.496,map:tile('neva/walk-shade',(c,W,H)=>{
  let gradient=c.createRadialGradient(W/2,H/2,0,W/2,H/2,W/2)
  gradient.addColorStop(0,'#132120')
  gradient.addColorStop(.376,'rgba(28,32,37,.789)')
  gradient.addColorStop(1,'rgba(28,32,37,0)')
  c.fillStyle=gradient;c.fillRect(0,0,W,H)
 },96,96)})
 const foliage=new T.MeshBasicMaterial({
  map:imageTex('textures/nevskyGroves.webp'),alphaTest:.344,vertexColors:true,
  side:T.DoubleSide,toneMapped:false
 })
 function tree(x,z,kind,h){
  if(x> -122&&x<136&&z> -168&&z<160||wet(x,z))return
  const p=q.cloneAt(x,z,PI*next())
  p.floor(0,WALK+.019,0,h*.674,h*.591,shadow,0xffffff,coords())
  const y=WALK-.092
  const shade=next()>.75?0xb6b87e:next()>.6?0xeafbd4:0xebe8e5
  const id=kind%8
  const uv=coords(id%4*.25+.003,(id<4?.5:0)+.003,.244,.494)
  for(let i=0;i<2;i++){
   const s=p.cloneAt(0,0,i*PI*.5)
   s.plane(0,y+.5*h,0,h,h,foliage,shade,uv,[.472,.472,1.08,1.08])
  }
 }
 for(let [x,z] of promenades){
  const d=x<0?-1:1,n=12+Math.floor(next()*9)
  for(let i=0;i<n;i++){
   const a=x+d*(i*5.831+next()*1.164)
   const b=z+next()-.52
   tree(a,b,Math.floor(next()*6),7.3+next()*6.46)
  }
 }
 // Rows of poplars flanking the north bank and beyond the southern viaduct.
 for(const [x,z,h] of [[24,-173,15],[41,-171,14],[90,-171,18],[105,-171,19],[25,161,15],[40,163,14],[90,164,17],[105,164,15]]){
  const sign=z>0?1:-1
  for(let i=0;i<18;i++)tree(x+next(),z+sign*(i*6.782+next()),i%5===0?0:5,h*(next()*.447+.713))
 }
 for(let x=-121;x<134;x+=5.448){
  if(x>24&&x<39||x>89&&x<108)continue
  for(let sign of [-1,1]){
   const z=sign>0?162.627:-169.064
   if(next()>.311)tree(x+next()*2,z+next()*3.929,Math.floor(next()*4),7.631+5.74*next())
  }
 }
}
function roads(q,m,next){
 const surface=m.solid
 const asphalt=new T.MeshStandardMaterial({color:0x909294,map:imageTex('textures/worn_asphaltD.webp'),roughness:.56})
 asphalt.userData.metres=4.119
 for(const [x,z,X,Z,d] of avenues){
  const n=Math.hypot(x-X,z-Z)
  const p=q.cloneAt((x+X)*.5,(z+Z)*.5,x===X?-PI/2:0)
  // Parallel asphalt and kerbs on the city apron. Both ends recede into haze.
  const y=WALK+.013+Math.abs((x+z)%3)*.002
  p.floor(0,y,0,n,d,asphalt,0xffffff)
  // Meet the road bed with a shallow ramp over the last kerbstone.
  const inner=x===X?(z<0?1:-1):x<0?1:-1
  const end=p.cloneAt(inner*n*.5,0,inner>0?0:PI)
  const a=3.065,b=y+.002
  end.quad(asphalt,0xffffff,end.point(0,b,d*.5),end.point(1.376,a,d*.5),end.point(1.376,a,-d*.5),end.point(0,b,-d*.5),coords(0,0,.344,d*.25))
  for(let s of [-1,1]){
   const v=s*(d*.5-.282)
   end.quad(surface,0xacb1aa,end.point(0,b+.011,v+.052),end.point(1.376,a+.011,v+.052),end.point(1.376,a+.011,v-.052),end.point(0,b+.011,v-.052))
  }
  for(let s of [-1,1]){
   p.floor(0,y+.013,s*(d*.5+.067),n,.184,surface,0xc1bea8)
   if(d>4)p.floor(0,y+.016,s*(d*.5-.287),n,.114,surface,0xafb4ad)
  }
  if(d>4){
   const markings=Math.floor(n/5.231)
   for(let k=0;k<markings;k++)p.floor((k+.5-markings*.5)*5.231,y+.011,0,2.68,.109,surface,0xbcb9ac)
  }
  const lamps=Math.floor(n/21.417)
  for(let k=0;k<lamps;k++){
   const s=k%2?-1:1
   const u=(k+.553-lamps*.5)*20.971
   const v=s*(d*.5+.734)
   p.box(u,y+3.13,v,.183,6.26,.183,surface,0x435653,39)
   p.box(u,y+6.108,v-s*.621,.248,.151,1.634,surface,0x394347,47)
   p.box(u,y+6.029,v-s*1.263,.292,.164,.729,surface,0xffd678)
  }
  // The traffic in the playable area is animated. Keep these cars parked.
  for(let j=0;j<9;j++){
   const u=n*(next()-.5)*.941,v=(d*.5+.961)*(next()<.5?1:-1)
   const parallel=p.cloneAt(u,v,v>0?PI:0)
   const [a,,b]=parallel.point(0,0)
   if(wet(a,b)||a> -147&&a<158&&b> -196&&b<186)continue
   const tint=[0x746a6a,0xd6d4cc,0x726652,0x2c3b4b,0x61697c,0x9d6255,0x647b77][Math.floor(7*next())]
   parallel.box(0,y+.572,0,3.975,.691,1.749,surface,tint,47)
   const f=(u,h,d)=>parallel.point(u,y+h,d)
   for(let sign of [-1,1]){
    const s=parallel.cloneAt(0,0,sign>0?0:PI)
    const fx=sign>0?.094:-.094
    s.plane(fx,y+1.12,.742,1.998,.399,surface,0x41454a)
    s.box(fx,y+1.11,.734,.109,.461,.047,surface,0x212838,47)
    for(let side of [-1,1]){
     s.pole([side*1.244,y+.293,.651],[side*1.244,y+.293,.892],.308,surface,0x2c2d2e,7,.308,true)
     s.plane(side*1.244,y+.293,.908,.298,.286,surface,0xbfc4c9)
     s.box(sign*1.976,y+.658,side*.649,.03,.151,.276,surface,0xc43327)
    }
    let x=fx+1.039,u=fx+1.464
    q.quad(surface,0x4e5c69,s.point(u,y+.894,.756),s.point(u,y+.894,-.756),s.point(x,y+1.321,-.732),s.point(x,y+1.321,.732))
   }
   parallel.box(.101,y+1.336,0,2.148,.094,1.514,surface,tint,47)
  }
 }
}
function chimneys(q,m,next){
 for(let [x,z,h] of [[-169,74,59],[-174,77,58.52],[179,58,41],[192,52,50],[187,-57,62.13],[173,-42,52.71],[-117,-205,63.6],[-122,-202,63.1],[12,208,54]]){
  let r=1.897+next()*.333
  const p=q.cloneAt(x,z)
  p.pole([0,3,0],[0,h*.652,0],r*1.461,m.solid,0x824135,10,r)
  for(let i=0;i<6;i++){
   let a=i/6,b=(i+1)/6
   p.pole([0,h*mix(.652,1,a),0],[0,h*mix(.652,1,b),0],r*(1-.231*a),m.solid,i%2?0xb53831:0xe9dfd7,10,r*(1-.231*b))
  }
  p.pole([0,h-.369,0],[0,h+.035,0],r*.85,m.solid,0x35464a,10,r*.823,true)
 }
}
function silhouette(q,m,x,z,h,s){
 const p=q.cloneAt(x,z,PI*.25)
 function ring(y1,y2,r,t,c){
  p.pole([0,h+y1*s,0],[0,h+y2*s,0],r*s,m.solid,c,12,t*s,true)
 }
 const ochre=0xe3ac48,iron=0x3d756a,gilt=0xfddd86
 p.box(0,h*.5+1.5,0,10.448*s,h-3,10.448*s,m.solid,0xdcb279,47)
 for(let i=0;i<4;i++){
  const r=p.cloneAt(0,0,i*PI/2)
  r.plane(0,(h+3.2)*.5,5.241*s,10.43*s,h-3.2,m.wall,0xe9be92,coords(0,0,.75,2))
 }
 p.box(0,h-.447*s,0,10.887*s,1.146*s,10.887*s,m.solid,0xf6e9d8,47)
 ring(0,2,5.195,4.049,iron)
 ring(2,7.21,4.103,4.103,0xe0b895)
 for(let i=0;i<12;i++){
  const a=p.cloneAt(0,0,i*TAU/12+PI/12)
  a.plane(0,h+4.668*s,4.111*s,.898*s,3.931*s,m.solid,0x30414a)
 }
 ring(7,7.683,4.357,4.357,0xefe4c8)
 ring(7.678,10.4,4.347,3.891,iron)
 ring(10.38,12.29,3.891,2.888,iron)
 ring(12.27,13.97,2.888,1.291,iron)
 ring(13.97,16.18,1.339,1.337,gilt)
 ring(16,17.27,1.441,1.751,ochre)
 ring(17.27,19.08,1.751,1.272,ochre)
 ring(19.08,20.32,1.272,.678,gilt)
 ring(20.31,36.4,.636,.062,gilt)
 ring(27.4,28,.531,.456,ochre)
 p.pole([0,h+35.92*s,0],[1.528*s,h+36.411*s,0],.143*s,m.solid,ochre,5)
}
export function outskirts(q,m){
 const next=rng(62828)
 roads(q,m,next)
 groves(q,m,next)
 chimneys(q,m,next)
 for(let a of [[-144,-40,26,1.126],[56,-195,26.515,.839],[-92,179,28.43,1.021],[171,27.396,23.416,1.219]])silhouette(q,m,...a)
}
