import {localTo} from './airspace'
const {min,max,sin,cos,exp,abs,hypot}=Math
export const heights=[.318,.26,.204,.289,.31,.292]
export const halfSpan=[.528,.359,.219,.414,.511,.373]
const origin=[0,0,0],movement=[0,0,0],axis=[0,0,0],bounds=[0,0,0,0,0,0]
const lo=new Float64Array(4),hi=new Float64Array(4),slope=new Float64Array(4)
hi[0]=1
// A primary feather sweeps out a parallelogram p + a*wing + t*travel
// between now and the next quarter stroke. Clip it against the six slab
// planes, eliminating time from the inequalities. Unlike a few forward
// rays, this still notices the edge of a very thin post between frames.
export function spanLimit(box,p,wing,travel,pad=0){
 let a=0,b=1,count=1
 for(let k=0;k<3;k++){
  const w=wing[k],m=travel[k],u=box[k]-p[k]-pad,v=box[k+3]-p[k]+pad
  if(abs(m)<.000001){
   if(abs(w)<.000001){if(u>0||v<0)return 1;continue}
   a=max(a,(w>0?u:v)/w)
   b=min(b,(w>0?v:u)/w)
   if(b<a)return 1
  }else{
   lo[count]=(m>0?u:v)/m
   hi[count]=(m>0?v:u)/m
   slope[count]=-w/m
   count++
  }
 }
 for(let i=0;i<count;i++)for(let j=0;j<count;j++){
  const d=slope[i]-slope[j],bound=hi[j]-lo[i]
  if(d>1e-8)b=min(b,bound/d)
  else if(d< -1e-8)a=max(a,bound/d)
  else if(bound<0)return 1
  if(b<a)return 1
 }
 return max(0,min(1,a))
}
export function reachSpace(f,dt){
 const a=f.drive
 if(!f.fly&&!f.launching){
  f.room=a.leftRoom=a.rightRoom=1
  return
 }
 const w=halfSpan[f.b],h=f.height,v=f.v,p=f.p
 const yaw=f.heading,theta=-(f.lean||0)+(a.twist||0)
 const bankY=sin(theta),radius=w*cos(theta)
 const cs=cos(yaw),sn=sin(yaw)
 // At full speed trigger the folding reflex just before the shoulder
 // reaches the edge, including the upper part of the next recovery stroke.
 const sec=min(f.zone?.103:.137,(f.zone?1.82:.794)/max(.18,hypot(v.x,v.z)))
 origin[0]=p.x+sn*h*.052;origin[1]=p.y+h*.605;origin[2]=p.z+cs*h*.052
 movement[0]=v.x*sec;movement[1]=min(w*.528,max(-w*.283,v.y*sec));movement[2]=v.z*sec
 const pad=.017+w*.028
 for(let k=0;k<3;k++){
  bounds[k]=origin[k]+min(0,movement[k])-w-pad
  bounds[k+3]=origin[k]+max(0,movement[k])+w+pad
 }
 const ceiling=f.limits[4]-origin[1]-max(0,movement[1])-pad
 const cap=min(1,max(.342,ceiling/(w*.789)))
 const close=localTo(f.boxes,p,max(abs(movement[0]),abs(movement[2]))+w+pad+.056)
 const elev=a.rate>3?.413:.162
 for(let j=0;j<2;j++){
  const sign=j?1:-1
  let room=cap
  axis[0]=sign*cs*radius;axis[1]=sign*w*bankY;axis[2]=-sign*sn*radius
  for(let k=0;k<=2;k+=2){
   const dir=axis[k]
   if(abs(dir)<.000001)continue
   const gap=dir>0?f.limits[k+3]-pad-origin[k]-max(0,movement[k]):f.limits[k]+pad-origin[k]-min(0,movement[k])
   room=min(room,gap/dir)
  }
  for(const box of close){
   if(box[0]>bounds[3]||box[2]>bounds[5]||box[3]<bounds[0]||box[5]<bounds[2]||box[1]>bounds[4]||box[4]<bounds[1])continue
   if(box[4]<origin[1]-.031&&box[4]<=p.y+.031||f.rods?.has(box))continue
   axis[1]=sign*w*bankY
   room=min(room,spanLimit(box,origin,axis,movement,pad))
   if(room<.218)break
   // A broad lintel above a level bird can clip only the raised tips.
   if(box[1]>origin[1]-.056){
    axis[1]=min(w,(sign*bankY+elev)*w)
    room=min(room,spanLimit(box,origin,axis,movement,pad))
   }
  }
  const key=j?'rightRoom':'leftRoom'
  const old=a[key]??1,target=max(.204,min(1,room*1.024-.024))
  a[key]=old+(target-old)*(1-exp(-dt*(target<old?43.4:9.58)))
  if(target===1&&a[key]>.998)a[key]=1
 }
 f.room=.5*(a.leftRoom+a.rightRoom)
}
