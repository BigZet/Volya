// Distances in metres. Only the server creates and releases a pair.
// The same slack, contact point and kite paths are used for visuals and scoring.
export const cable=[1.11,4.4,3.32]
export const clipRange=[2.5,8.5,6.6]
export const kites=[
 [-57,29,-96.8,0xeb4c37,0xfab34c,'Киноварь'],
 [-69.8,23,-94.5,0x128cc2,0x5cffe7,'Лазурь'],
 [-82.3,16,-96.3,0xf6a90a,0xffdb63,'Мёд'],
 [-95.2,9,-94.7,0x8e47bd,0xfc8bca,'Сирень'],
 [-107.6,4.7,-91.5,0x05a16f,0xaff753,'Мята']
]
export const fullNet=(1<<kites.length)-1
export const clamp01=x=>Math.min(1,Math.max(0,x))
export const gap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
export function kiteAt(n,ms,out=[]){
 const [x,y,z]=kites[n],t=(ms%240000)*Math.PI/120000
 out[0]=x+.42*Math.sin(13*t+2*n)
 out[1]=y+.86*Math.sin(21*t+.92*n)+.16*Math.sin(37*t-.31*n)
 out[2]=z+1.15*Math.sin(16*t-.91*n)
 return out
}
export function lineHit(a,b,c,r=1.38){
 const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],d2=dx*dx+dy*dy+dz*dz
 // The lure needs to pass between the two birds. A solitary collision
 // with either head doesn't catch it.
 if(d2<3.38*3.38||d2>8.52*8.52)return false
 const t=((c[0]-a[0])*dx+(c[1]-a[1])*dy+(c[2]-a[2])*dz)/d2
 if(t<=.092||t>=.908)return false
 return (a[0]+t*dx-c[0])**2+(a[1]+dy*t+.135-c[1])**2+(a[2]+t*dz-c[2])**2<r*r
}
export function netHit(a,b,prev,at){
 let bits=0
 const x=[],y=[],p=[]
 const span=prev&&at-prev.at<295&&at>=prev.at?Math.max(gap(a,prev.a),gap(b,prev.b)):0
 // Sampling the swept ribbon between packets avoids tunnelling in a dive.
 const steps=span>0&&span<6?Math.ceil(span/.51):0
 for(let i=0;i<kites.length;i++){
  const q=kites[i]
  if(Math.abs((a[0]+b[0])*.5-q[0])>12||Math.abs((a[1]+b[1])*.5-q[1])>12||Math.abs((a[2]+b[2])*.5-q[2])>12)continue
  if(lineHit(a,b,kiteAt(i,at,p))){bits|=1<<i;continue}
  for(let j=1;j<steps;j++){
   const k=j/steps
   for(let h=0;h<3;h++){
    x[h]=a[h]+(prev.a[h]-a[h])*k
    y[h]=b[h]+(prev.b[h]-b[h])*k
   }
   if(lineHit(x,y,kiteAt(i,at+(prev.at-at)*k,p))){bits|=1<<i;break}
  }
 }
 return bits
}
export function linePower(zone,d,extension,speed){
 // Spring with axial damping. The cord cannot push or pull an anchored bird.
 const r=cable[zone],pull=Math.max(0,d-r*extension)
 if(!pull)return 0
 return Math.min([12,49,33][zone],Math.max(0,pull*[18,8.8,11.6][zone]+speed*Math.min(4.5,pull/r*23)))
}
export const catchCount=bits=>kites.reduce((n,_,i)=>n+Number(!!(bits&1<<i)),0)
