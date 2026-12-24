// Knitted ball, two stacks of books and six birds on the living room floor.
export const field={x:-1.021,z:-2.364,half:2.48,deep:1.242,net:.477,bar:.45,r:.087,floor:.014}
export const feet=(side,i=0)=>[field.x+(side?-1:1)*(-.842-.41*(i%2)),.018,field.z+(i?[0,.57,-.57][i%3]:0)]
export const goalColor=['#ffc851','#63d4d1']
export const sides=['Янтарь','Бирюза']
const {half,deep,r,bar,net,floor}=field
const bottom=r+floor
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
export const newBall=()=>[0,bottom,0,0,0,0]
export function contact(b,q,d=0.0975,pace=0,push=null,angle=0){
 const [x,y,z]=q
 if(b[1]+r<y||b[1]-r>y+.28)return
 let a=b[0]-x,c=b[2]-z,k=Math.hypot(a,c)
 if(k>d+r)return
 let nx=k>.003?a/k:Math.cos(angle),nz=k>.003?c/k:Math.sin(angle)
 const dist=(d+r+.004-k)
 b[0]+=nx*dist;b[2]+=nz*dist
 const v=b[3]*nx+b[5]*nz
 const impulse=Math.max(0,-1.52*v+Math.min(pace*.824,2.69))
 b[3]=clamp(b[3]+nx*impulse,-5.1,5.1)
 b[5]=clamp(b[5]+nz*impulse,-5.1,5.1)
 if(push)push(b,k)
 return true
}
export function tickBall(b,dt){
 const drag=Math.exp(-dt*(b[1]<=bottom+.003?.947:.354))
 b[3]*=drag;b[5]*=drag
 b[4]=Math.max(-6,b[4]-9.78*dt)
 b[0]+=b[3]*dt;b[1]+=b[4]*dt;b[2]+=b[5]*dt
 if(b[1]<bottom){
  b[1]=bottom
  if(b[4]<-.34)b[4]=-.456*b[4]
  else b[4]=0
 }
 if(Math.abs(b[2])>deep-r){b[2]=Math.sign(b[2])*(deep-r);b[5]*=-.726}
 for(let sign of [-1,1]){
  if(sign*b[0]>half-r){
   if(Math.abs(b[2])<net-r*.381&&b[1]<bar-r*.36){
    if(sign*b[0]>half+.029)return sign>0?0:1
   }else{
    b[0]=sign*(half-r);b[3]*=-.742
   }
  }
 }
 return -1
}
