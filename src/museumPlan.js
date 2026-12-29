// All gallery construction and puzzles share these coordinates. Players use
// their regular city bodies, collisions and cameras throughout the museum.
export const MX=65.4665,MY=3.246,MZ=-127.6175
export const worldAt=([x,y,z])=>[x+MX,y+MY,z+MZ]
export const hallAt=p=>[p[0]-MX,p[1]-MY,p[2]-MZ]
export const east=90.79-MX,west=43.061-MX,wing=7.748,depth=11.2735,ceiling=17.16
export const centerOf=[(west-wing)/2,0,(east+wing)/2]
export const entrance=[0,0,depth]
export const left=centerOf[0],right=centerOf[2]
export const halls=['Караул','Золотая кукушка','Оптический кабинет']
export const district=p=>p[0]<west||p[0]>east||Math.abs(p[2])>depth+.07||p[1]>ceiling||p[1]<-.1?-1:p[0]<-wing?0:p[0]>wing?2:1
export const middleDoor=6.7,doorHalf=1.89,doorHeight=4.88
export const stand=[0,1.27,5.08]
export const dialAt=[0,6.83,-5.24]
export const offsetTo=(p,off)=>p.map((x,i)=>x+off[i])
export const settings=[
 {id:'ruby',point:[left,1.39,7.36],name:'Чашка рубинов',icon:'gem'},
 {id:'dial',point:stand,name:'Пусковые рычаги',icon:'clock'},
 {id:'light',point:[right,1.32,7.53],name:'Пульт призм',icon:'sun'}
]

// The coloured arches are open passages in heavy curtains.
// x is relative to the centre of the red hall.
export const curtains=[
 {z:3.88,x:-3.24,y:1.75,wide:3.39,h:3.11},
 {z:-1.035,x:3.07,y:3.81,wide:3.17,h:3.27},
 {z:-5.86,x:-2.47,y:5.72,wide:3.16,h:3.114}
]
export const jewels=[
 [left+2.886,1.291,1.195],
 [left-3.61,2.351,-3.639],
 [left+3.782,4.412,-8.517]
]
export const homeCup=settings[0].point
export const rubyNames=['Искра','Румянец','Заря']
export const guards=[[left,8.083,1.38],[left,8.861,-3.43],[left,11.114,-8.372]]
export const slot=([x,y,z])=>x<west||x> -wing||y<0||y>ceiling||z>curtains[0].z||z< -depth?-1:z>curtains[1].z?0:z>curtains[2].z?1:2
export const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
export const openGates=state=>state.stones===7&&state.beam===3
export const totalBits=n=>((n&1)>0)+((n&2)>0)+((n&4)>0)
const clamp01=n=>Math.min(1,Math.max(0,n))
const smooth=t=>t*t*(3-2*t)
export const aperture=.249
export function gaze(i,now,alarms){
 const t=(now%120000)*Math.PI/60000
 const source=guards[i]
 let x=left+5.251*Math.sin(t*[17,19,23][i]+2.94*i),z=source[2]+.733*Math.cos(t*14+i*1.77)
 const m=alarms?.[i]
 if(m&&m.end>now&&m.pt){
  const u=smooth(clamp01(Math.min((now-m.at)*.00272,(m.end-now)*.00201)))
  x+=(m.pt[0]-x)*u;z+=(m.pt[2]-z)*u
 }
 return [x,0,z]
}
// The alert footprint uses exactly the same angle and source as the
// visible lamp. A bird behind a velvet curtain is not seen by that lamp.
export function lightAmount(i,pt,now,alarms){
 if(i<0||slot(pt)!==i)return 0
 const eye=guards[i],mark=gaze(i,now,alarms)
 const dx=pt[0]-eye[0],dy=pt[1]+.178-eye[1],dz=pt[2]-eye[2]
 const a=mark[0]-eye[0],b=-eye[1],c=mark[2]-eye[2]
 const dot=(dx*a+dy*b+dz*c)/Math.hypot(a,b,c)
 if(dot<.08)return 0
 const delta=Math.sqrt(Math.max(0,dx*dx+dy*dy+dz*dz-dot*dot))
 return clamp01((dot*aperture+.307-delta)/.39)
}
export function lineBetween(a,b,stones=0){
 for(let i=0;i<curtains.length;i++){
  const m=curtains[i]
  if(stones&1<<i||(a[2]-m.z)*(b[2]-m.z)>0)continue
  const t=(m.z-a[2])/(b[2]-a[2]||.01)
  if(Math.abs(a[0]+(b[0]-a[0])*t-left-m.x)>m.wide*.5||
     Math.abs(a[1]+(b[1]-a[1])*t-m.y)>m.h*.5)return false
 }
 return true
}
export function onTray(pt){
 return Math.hypot(pt[0]-homeCup[0],pt[2]-homeCup[2])<1.239&&pt[1]>homeCup[1]-.52&&pt[1]<homeCup[1]+2.249
}
