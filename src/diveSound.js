// The Dubok, the siphon and an arch made of tufa are solids. Every hull,
// the chest, the camera and the grappling lines use this same little survey.
import {glass,berth,clamp,curve,distance,along,nowSeconds} from './diveRules.js'
const {cos,sin,abs,pow,hypot}=Math
export function sand(x,z){
 return .486+.147*sin(x*.579+z*.786)+.114*cos(z*.911-x*.238)+.099*cos(.76*x)*sin(2.739*z)
   +.021*sin(x*3.93+z*2.35)+.049*cos(z*4.68-x*.61)
   +.53*curve((abs(z)-6.5)/2.271)+.46*curve((abs(x)-24.13)/3.3)
}
export const islets=[
 [-25.281,-5.375,1.98,3.8,1.506],[-20.154,-7.214,2.273,2.593,1.413],
 [-16.617,6.651,1.372,2.651,1.121],[-19.296,7.726,2.44,1.993,.843],
 [-13.371,-7.991,2.124,4.561,1.712],[-10.156,-7.453,2.463,2.31,1.716],
 [-7.864,-1.522,1.201,2.431,.979],[-8.542,-.838,1.146,1.472,.692],
 [-3.344,7.686,2.38,3.111,1.417],[-1.147,7.945,1.721,1.841,1.146],
 [3.581,-7.445,3.174,2.479,1.655],[1.658,-7.446,.963,3.328,.975],
 [9.141,7.226,2.761,2.333,1.619],[7.512,7.311,1.72,2.88,1.16],
 [13.702,-7.318,1.983,3.814,1.474],[14.749,-6.591,1.092,2.01,.917],
 [16.723,6.847,1.413,1.76,1.069],[24.372,7.587,2.88,1.512,1.031],
 [26.291,.71,1.542,3.03,1.481]
]
// Rounded collision columns supporting the arch and the pumping station.
export const arch=[-12.14,4.625]
export const pump=[24.795,-5.061]
export const aerators=[[-17.11,3.979,1.252],[12.72,2.386,1.143],[-6.832,-4.491,.929]]
export const bellGlass=[18.92,-5.661]
export const earthenware=[-21.705,-4.656]
export const posts=[
 [arch[0],1.636,.83,6.036],[arch[0],7.625,.869,6.013],
 [pump[0],pump[1],1.441,16.68],[bellGlass[0],bellGlass[1],1.329,4.941],
 [earthenware[0],earthenware[1],1.33,2.601],
 [-25.184,berth[2]-4.244,.213,9.313],[-25.184,berth[2]+4.244,.213,9.313]
]
// [left,bottom,back,right,top,front]. The hold runs between the fore
// and aft deck. There is water above it even when the shutters are closed.
const bulkheads=[
 [-2.594,.641,-2.262,1.294,4.606,2.488],
 [5.266,.641,-2.262,9.166,4.606,2.488],
 [-3.251,.981,-1.721,-2.512,4.576,1.932],
 [9.096,.918,-1.747,9.969,4.626,1.918],
 [9.769,1.261,-1.078,10.691,4.771,1.35],
 [1.207,.641,-2.262,5.344,4.602,-1.817],
 [1.207,.641,2.041,5.344,4.602,2.488],
 [1.214,.47,-1.931,5.36,1.471,2.16],
 [-1.988,4.56,-.959,-.046,5.686,1.217],
 [6.659,4.56,-.971,8.596,5.686,1.211],
 [arch[0]-1.04,5.482,.923,arch[0]+1.04,6.923,8.369],
 [20.827,7.686,-4.885,24.952,9.342,-3.14],
 [-26.557,3.582,-3.257,-21.493,4.213,5.484],
 [-26.662,0,-2.788,-24.758,3.701,4.939]
]
export const lid=[1.298,4.43,-1.824,5.258,4.693,2.049]
const caps=[[-1.026,.112,.541,6.563],[7.644,.112,.541,6.563]]
export const tubes=posts.concat(caps)
function impact(q,v,axis,end,side,bounce){
 const a=v&&v[axis]*side
 q[axis]=end
 if(v&&a<0)v[axis]=-v[axis]*bounce
 return abs(a||0)
}
function resolveBox(q,v,r,b,bounce){
 if(q[0]<=b[0]-r||q[0]>=b[3]+r||q[1]<=b[1]-r||q[1]>=b[4]+r||q[2]<=b[2]-r||q[2]>=b[5]+r)return -1
 let nearest=100,j=0,sign=1,end=0
 for(let k=0;k<3;k++){
  const lo=b[k]-r,hi=b[k+3]+r,d=q[k]-lo,g=hi-q[k]
  if(d<nearest){nearest=d;j=k;sign=-1;end=lo}
  if(g<nearest){nearest=g;j=k;sign=1;end=hi}
 }
 return impact(q,v,j,end,sign,bounce)
}
function resolveBar(q,v,r,x,z,rx,rz,h,bounce){
 if(q[1]>=h+r||abs(q[0]-x)>rx+r||abs(q[2]-z)>rz+r)return -1
 const dx=(q[0]-x)/(rx+r),dz=(q[2]-z)/(rz+r)
 const norm=hypot(dx,dz)
 if(norm>=1)return -1
 if(h+r-q[1]<(1-norm)*Math.min(rx+r,rz+r))return impact(q,v,1,h+r,1,bounce)
 const nx=norm?dx/norm:1,nz=norm?dz/norm:0
 q[0]=x+nx*(rx+r);q[2]=z+nz*(rz+r)
 const speed=v&&v[0]*nx+v[2]*nz
 if(v&&speed<0){v[0]-=(1+bounce)*speed*nx;v[2]-=(1+bounce)*speed*nz}
 return Math.abs(speed||0)
}
export function collide(q,v,r=.632,open=1,bounce=.113){
 const floor=sand(q[0],q[2])+r
 let hit=-1
 const test=val=>{if(val>hit)hit=val}
 if(q[0]<-glass.x+r)test(impact(q,v,0,-glass.x+r,1,bounce))
 if(q[0]>glass.x-r)test(impact(q,v,0,glass.x-r,-1,bounce))
 if(q[2]<-glass.z+r)test(impact(q,v,2,-glass.z+r,1,bounce))
 if(q[2]>glass.z-r)test(impact(q,v,2,glass.z-r,-1,bounce))
 if(q[1]<floor)test(impact(q,v,1,floor,1,bounce))
 if(q[1]>glass.y-r)test(impact(q,v,1,glass.y-r,-1,bounce))
 for(const b of bulkheads)test(resolveBox(q,v,r,b,bounce))
 if(open<.992)test(resolveBox(q,v,r,lid,bounce))
 for(const [x,z,radius,h]of tubes)test(resolveBar(q,v,r,x,z,radius,radius,h,bounce))
 for(const [x,z,rx,h,rz]of islets){
  if(q[1]>=h+r||abs(q[0]-x)>rx+r||abs(q[2]-z)>rz+r)continue
  const p=clamp((q[1]-r)/h),width=1-.293*pow(p,3)
  test(resolveBar(q,v,r,x,z,rx*width,rz*width,h,bounce))
 }
 return hit
}
export function clearLine(a,b,r=.04,open=1){
 const n=Math.max(2,Math.ceil(distance(a,b)/.245))
 for(let i=1;i<n;i++)if(collide(along(a,b,i/n),null,r,open)>=0)return false
 return true
}
export function cameraLine(a,b,open){
 const segments=Math.max(2,Math.ceil(distance(a,b)/.181))
 for(let i=1;i<=segments;i++){
  const q=along(a,b,i/segments)
  if(collide(q,null,.158,open)>=0)return along(a,b,Math.max(0,i-1.11)/segments)
 }
 return b
}
export const bottlesByArea=[
 [[-18.232,.013],[-20.212,5.153],[-20.122,-1.153],[-15.386,-4.318]],
 [[-8.812,4.582],[-12.211,-2.464],[-5.883,-3.111],[-12.178,4.438]],
 [[3.491,4.731],[10.113,-4.634],[14.935,.437],[5.824,-4.364]],
 [[21.443,-.911],[18.742,3.964],[23.649,4.669],[15.774,-4.623]]
]
export const bottleAt=([x,z])=>[x,sand(x,z)+.329,z]
export const targetFor=([x,y,z])=>[x,y+1.543,z]
export function jetAt(q,t,hard){
 const [x,y,z]=q
 const tube=clamp((x-5.73)/9.63)*clamp((22.32-x)/1.07)
 const a=(y-8.49+.616*sin(t*.71-x*.41))*.47
 const b=(z+4.021-.991*sin(t*.684+x*.263))*.406
 const flow=tube*clamp(1-a*a-b*b)
 const gust=.58+.42*cos(.434*t+x*.101)
 return flow*gust*(hard?6.145:4.381)
}
export function current(q,t,hard){
 const [x,y,z]=q
 const k=hard?1.64:1
 let rise=0,spin=0,bend=0
 for(const [cx,cz,r]of aerators){
  const tx=x-cx,uz=z-cz,h=clamp(1-(tx*tx+uz*uz)/((r+y*.03)**2))
  if(h>0){
   const boost=clamp(1-y/16.6)*h*(.88+.12*cos(t*2.63))
   spin+=uz*boost;bend-=tx*boost;rise+=boost*3.748
  }
 }
 const jet=jetAt(q,t,hard)
 const swell=.288+.13*cos(t*.495+z*.83)
 const n=curve((y-1.03)/1.891)
 return [spin-.12-jet+.181*k*sin(z*.911+t*.526-x*.376),
  rise+n*.086*k*sin(.633*x+t*.987)+.166*jet*cos(t*1.93),
  bend+n*swell*k*cos(t*.411+x*.393)+.127*jet*sin(t*1.27)]
}
// The glass trembles before the cat's paw lands. Nearby submarines get
// pushed away from the contact point. The spectacle has no hard fail.
export const prowlerTime=(d,now)=>d.hard?30.68:45.86
export function prowler(d,now){
 const cycle=prowlerTime(d,now),t=(now-d.started)*.001+.944+cos(d.tide)*.389
 const n=Math.floor(t/cycle),at=t-cycle*n
 const x=sin((n+1)*1.417+d.tide*.711)*17.342
 return {n,at,q:[x,7.167+1.873*cos(n*.832),8.712],watch:at<13.54,slam:at-8.319}
}
