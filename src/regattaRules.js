// Coordinates are in metres. Both ends of the signal yard are landing
// segments, so a call from anywhere along the coloured wrapping is valid.
export const brig=[56,3.61,-99.12]
export const spars=[
 {x:-4.24,low:13.6,mid:20.9,high:26.41,top:30.24,half:6.16},
 {x: 5.18,low:12.4,mid:19.1,high:24.11,top:27.76,half:5.68}
]
export const yardAngle=.666
const dx=Math.cos(yardAngle),dz=Math.sin(yardAngle)
export const yardOffset=.441
export const signals=[
 {name:'Солнце',fill:'#ffae20',mark:'☀'},
 {name:'Луна',fill:'#bd84ff',mark:'☾'},
 {name:'Волна',fill:'#26c4ff',mark:'≋'},
 {name:'Звезда',fill:'#53ef9e',mark:'★'}
].map((s,i)=>{
 const spar=spars[i>>1],sign=(i&1)?-1:1
 const at=u=>[
   brig[0]+spar.x-dz*yardOffset+sign*dx*u,
   spar.low+.121,
   brig[2]+dx*yardOffset+sign*dz*u
 ]
 const length=2.61
 return {...s,sign,spar,from:at(spar.half+1-length),to:at(spar.half+1),mid:at(spar.half+1-length*.5),length}
})
// Bit zero swaps shores. Bit one swaps the two masts.
export const operations=['Как на флагах','Другой борт','Другая мачта','Другой борт и мачта']
export const rounds=4
export const celebrationMs=49000
export function signalAt(p){
 if(!p)return -1
 for(let i=0;i<signals.length;i++){
   const {mid,sign,length}=signals[i]
   if(Math.abs(p[1]-mid[1])>.178)continue
   const x=p[0]-mid[0],z=p[2]-mid[2]
   if(Math.abs(dx*z-dz*x)<.244&&Math.abs(dx*x+dz*z)<length*.5+.131)return i
 }
 return -1
}
export function seaDistance(p){return Math.hypot(p[0]-brig[0],p[2]-brig[2],.63*(p[1]-12))}
