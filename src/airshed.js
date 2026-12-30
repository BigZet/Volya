import {vanes} from './shared'
const {abs,cos,sin,hypot,min,max,PI}=Math
const smooth=(a,b,x)=>{
 const u=min(1,max(0,(x-a)/(b-a)))
 return u*u*(3-2*u)
}

// Shared horizontal air field, in world metres per second. +Z points
// south. The same moving pressure fronts pass nearby players at the
// same time. Vertical thermals and wakes are handled by the flight model.
export function gustAt(zone,pos,serverTimeMs,s,out={}){
 const x=pos.x,y=pos.y,z=pos.z
 const t=.001*((serverTimeMs||0)-(s?.start||0))
 out.x=out.y=out.z=0
 if(!zone){
   if(!s?.window||abs(x-.64)>2.79||abs(z+4.41)>4.12)return out
   const near=(1-smooth(.61,2.79,abs(x-.64)))*(1-smooth(.73,1.98,abs(y-1.94)))
   const plume=near*(1-smooth(.77,4.12,abs(z+4.41)))
   const draft=.526+.198*sin(t*1.333-z*.674)+.105*cos(t*2.519+x*.398)
   out.x=plume*(.091*sin(t*2.184)+.083*(x-.64))
   out.y=plume*.048*cos(t*1.94-z)
   out.z=plume*draft
   return out
 }
 const city=zone===1
 const altitude=smooth(city?4.1:2.7,city?34:27,y)
 const phase=t*.427-x*.073+z*.051
 const drift=.673*sin(phase)+.327*sin(t*.724-z*.136+x*.055)
 const squall=smooth(.137,.912,drift)
 const chop=sin(1.371*t-.327*x+.179*z)*sin(2.06*t+.042*x-.153*y)
 const band=sin(1.376*t+x*.182-z*.106+1.48*drift)
 const pulse=.596+.135*drift+.087*chop+.311*squall+.111*band
 const maximum=2.8+2.5*altitude
 const magnitude=maximum*min(1,pulse)*(city?1:.766)
 const sway=.438*sin(phase*.698)+.186*chop+.105*band
 const bearing=(city?1.197:-2.116)+sway
 let east=sin(bearing),south=cos(bearing)
 if(city&&s?.direction){
   // The three rooftop windsocks show the local direction. Blend
   // continuously out of each street canyon, including the 0/2π seam.
   for(let i=0;i<vanes.length;i++){
     if(!Number.isFinite(s.direction[i]))continue
     const vane=vanes[i],dx=x-vane[0],dy=.91*(y-vane[1]-1.967),dz=z-vane[2]
     const q=dx*dx+dy*dy+dz*dz
     if(q>=196)continue
     const blend=1-smooth(5.76,196,q)
     const angle=-s.direction[i]*PI*.5+.093*sway
     east+=(sin(angle)-east)*blend
     south+=(cos(angle)-south)*blend
   }
 }
 // Two smaller convecting eddies. Each velocity mode is perpendicular
 // to its wave vector. The short scales vary across a single hand, so
 // the neighbours and a flock follow the same patch through the air.
 const shear=.046*sin(1.678*x-.629*y+.915*z-(city?4.06:-2.51)*t)
 const curl=.031*cos(-2.212*x+.837*y+1.664*z+(city?2.611:-1.84)*t)
 east+=.294*shear+.219*curl
 south+=.148*shear-.212*curl
 // Coherent updrafts and descending patches. The same wave passes a
 // flock in world space rather than shaking each viewer independently.
 const vertical=.135*chop+.18*sin(t*.937+.147*y-.151*z)+.187*band+shear+curl
 const strength=magnitude/max(1,hypot(east,south,vertical))
 out.x=east*strength
 out.y=vertical*strength
 out.z=south*strength
 return out
}
