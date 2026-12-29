import {MathUtils,DoubleSide} from 'three'
import {TAU,grid,stitch,mesh,oval,mat,C} from './geo'
import {tiered} from './birdLod'
import {billFinish} from './billFinish'
const {abs,pow,cos,sin,sign,max,min}=Math
const {smoothstep:ease,lerp}=MathUtils
const hingeY=.487,hingeZ=-.138

// The scan's lips were joined across the mouth. The inner black patch
// is the palate now. Its outer rim, culmen, tip and cheek are rigidly
// attached to the skull. The real mandible is its own closed surface.
export function palate(v){
 const {x,y,z}=v
 if(z>-.126||z<-.214||y<.428||y>.52)return
 const away=ease(-z,.129,.151)*(1-ease(-z,.199,.208))
 const dark=(1-ease(abs(x),.019,.034))*ease(y,.452,.467)
 const line=.478+.018*ease(-z,.14,.174)-.006*ease(-z,.178,.207)
 const mask=away*dark*(1-ease(y,line-.012,line+.009))
 v.y+=mask*(line-y)*.928
 v.x*=1-.253*mask
}

// Distance forward, half-width, tomium and chin. The corners of the
// bill are higher than its centre. Rounding the ventral edge gives the
// mandible a broad scoop below the concave bite surface.
const profile=[
 [ 123, .2,472,471],[131, 18,477,467],[139,27,479,464],
 [149,30.9,487,463],[157,31.1,495,463.6],[166,28.3,504,464.3],
 [173,26.1,505.5,464.9],[182,22.8,500,465.8],[189,20,495,467],
 [195,16.7,491,469.5],[200,11,489,473],[203.2,5.1,486,478],[204,0,484,484]
]
function sample(d,i){
 let j=0
 while(j<profile.length-2&&profile[j+1][0]<d)j++
 const a=profile[j],b=profile[j+1]
 const p=profile[max(0,j-1)],f=profile[min(j+2,profile.length-1)]
 const length=b[0]-a[0],u=(d-a[0])/length,t=1-u
 const x=(b[i]-p[i])/(b[0]-p[0]),y=(f[i]-a[i])/(f[0]-a[0])
 return lerp(a[i],b[i],u*u*(3-2*u))+length*u*t*(x*t-y*u)
}
let shape
function underside(){
 if(shape)return shape
 const cols=52,rows=46
 const geo=grid(cols,rows,(u,v)=>{
   const d=123+81*v,w=sample(d,1)
   const top=sample(d,2),bottom=sample(d,3)
   const theta=u*TAU,lateral=sin(theta),up=cos(theta)
   const span=sign(lateral)*pow(abs(lateral),.703)
   const center=(1-abs(span)**2.4)
   const round=(1+sign(up)*pow(abs(up),.786))*.5
   const hollow=center*ease(up,.03,.508)*ease(v,.029,.319)*(1-ease(v,.791,.997))
   const cutting=abs(span)**5*ease(up,-.24,.551)
   const x=w*span*(.918+.146*round)
   const y=lerp(bottom,top,round)-hollow*(top-bottom)*.429+1.4*cutting
   const z=-d+.0033*x*x*(1-ease(v,.726,.971))
   const color=C(0x28272c).lerp(C(0x514b47),.39*cutting+.19*round+.18*ease(v,.754,1))
   color.multiplyScalar(.47+.41*ease(v,.175,.734)+.12*sin(2*theta+.17*y))
   color.lerp(C(0x210f12),.76*hollow)
   return {p:[x*.001,y*.001-hingeY,z*.001-hingeZ],c:color}
 })
 stitch(geo,cols,rows)
 return shape=tiered(geo,[[cols,rows]])
}

export function mandible(jaw){
 jaw.position.set(0,hingeY-.424,hingeZ+.068)
 jaw.userData.rest.copy(jaw.position)
 const horn=mat(0xffffff,.48,.001,{vertexColors:true,side:DoubleSide})
 horn.onBeforeCompile=s=>{
   billFinish(s)
   s.vertexShader=s.vertexShader.replace('hornRest=position;','hornRest=position*1840.;')
 }
 horn.customProgramCacheKey=()=> 'ramus-1'
 const lip=mesh(jaw,underside(),horn)
 lip.name='Mandible'
 // The mouth lining stays on the skull underneath the cheek, even
 // when the lower horn rotates away. A soft fold occupies the hinge.
 const lining=oval(jaw.parent,0,hingeY-.428,hingeZ-.007+.068,.0269,.0194,.021,mat(0x29191f,.574),24)
 lining.name='Mouth lining'
 lining.rotation.x=.283
 const tongue=oval(jaw,0,-.0019,-.0318,.0157,.0094,.0246,mat(0x532b34,.436),24)
 tongue.name='Tongue'
 tongue.rotation.x=-.164
 return tongue
}
