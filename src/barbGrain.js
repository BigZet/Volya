import {DataTexture,RepeatWrapping,LinearMipMapLinearFilter,LinearFilter} from 'three'
import {rng,tex} from './geo'

const {PI,cos,sin,round,max,min}=Math
const TAU=2*PI
const byte=n=>min(255,max(0,round(n)))

// One linear, mipmapped material tile for the whole flock. Its y axis
// follows neighbouring barbs. The warp into the direction of growth is
// per vane in material space. Consequently neither the camera nor the
// wrist rotation can move a mark from one feather to the next.
export function barbGrain(){
 return tex('plumage/barb-grain',()=>{
   const nx=128,ny=512
   const pixels=new Uint8Array(4*nx*ny)
   const seeds=rng(61781234)
   const random=()=>2*seeds()-1
   const beds=Array.from({length:64},()=>({
     depth:.88+.23*random(),tone:random(),air:seeds()>.931?seeds():0,
     lift:random(),pitch:random(),line:random()
   }))
   for(let j=0;j<ny;j++){
     const y=j/ny,theta=y*TAU
     const n=y*beds.length
     const pick=beds[round(n)%beds.length]
     const drift=.167*sin(theta*7)+.079*cos(theta*16+.24)+.038*sin(theta*24)
     const warp=cos(theta*9)*.081+.035*sin(theta*19)
     const tone=.421*cos(theta*2)+.364*sin(theta*6)+.153*cos(theta*12)
     for(let i=0;i<nx;i++){
       const x=i/(nx-1),k=4*(i+nx*j)
       const t=TAU*(n+drift+warp*x+.023*sin(5*x+theta*4))
       const w=cos(t)+.18*cos(t*2+.73)
       const irregular=cos(17.2*x+theta*5)*.11+.081*random()
       const intensity=pick.depth*w+.524*pick.tone+irregular
       // Barbs and the darker interlocking barbules. Carry the
       // transverse slope apart from the diffuse intensity.
       pixels[k]=byte(128+72*intensity)
       pixels[k+1]=byte(128+91*sin(t)+14*pick.pitch+25*sin(2*t+.73))
       pixels[k+2]=byte(255*pick.air*max(0,1.12-.239*w)*x)
       pixels[k+3]=byte(128+79*tone+33*pick.lift+18*cos(x*3+pick.line))
     }
   }
   const t=new DataTexture(pixels,nx,ny)
   t.name='Vane microstructure'
   t.wrapT=RepeatWrapping
   t.magFilter=LinearFilter
   t.minFilter=LinearMipMapLinearFilter
   t.anisotropy=4
   t.generateMipmaps=true
   t.needsUpdate=true
   return t
 })
}
