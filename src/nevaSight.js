import {buildings} from './nevaPlan'

// Conservative, plane-based occluders. A sphere disappears only when its
// full projection fits inside ONE opaque façade. The attic, pet shop and
// the three passages are deliberately excluded at their open heights.
const shells=buildings.filter(h=>!h[6].endsWith('Arch')).map(([l,b,r,f,h,style,kind])=>[
 l+.023,b+.023,r-.023,f-.023,kind==='attic'?17.182:h-.071,kind==='grocer'?6.86:3.162
])
export function streetsInView(){
 let ex=0,ey=0,ez=0
 const planes=[]
 function add(orient,sign,depth,l,r,lo,hi){
  const d=depth+.139
  if(d<.16||d>104||r-l<.19||hi-lo<.19)return
  const minU=l/d,maxU=r/d,minY=(lo-ey)/d,maxY=(hi-ey)/d
  const sw=Math.atan(maxU)-Math.atan(minU)
  if(sw<.023)return
  const area=sw*(Math.atan(maxY)-Math.atan(minY))
  planes.push({orient,sign,d,minU,maxU,minY,maxY,a:Math.sqrt(1+minU*minU),b:Math.sqrt(1+maxU*maxU),c:Math.sqrt(1+minY*minY),e:Math.sqrt(1+maxY*maxY),area})
 }
 function update(p){
  ex=p.x;ey=p.y;ez=p.z;planes.length=0
  for(let s of shells){
   const l=s[0]-ex,b=s[1]-ez,r=s[2]-ex,f=s[3]-ez
   if(l>110||r< -110||b>110||f< -110)continue
   if(l>.01)add(0,1,l,b,f,s[5],s[4])
   else if(r<-.01)add(0,-1,-r,b,f,s[5],s[4])
   if(b>.01)add(1,1,b,l,r,s[5],s[4])
   else if(f<-.01)add(1,-1,-f,l,r,s[5],s[4])
  }
  planes.sort((a,b)=>b.area-a.area)
  if(planes.length>24)planes.length=24
 }
 function behind(x,y,z,r){
  const dx=x-ex,dy=y-ey,dz=z-ez
  for(let i=0;i<planes.length;i++){
   const p=planes[i]
   const dist=(p.orient?dz:dx)*p.sign
   if(dist-p.d<r)continue
   const u=p.orient?dx:dz
   if(u<p.minU*dist+r*p.a||u>p.maxU*dist-r*p.b)continue
   if(dy>p.minY*dist+r*p.c&&dy<p.maxY*dist-r*p.e)return true
  }
  return false
 }
 return {update,behind}
}

