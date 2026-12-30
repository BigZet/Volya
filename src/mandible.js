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
 [ 123,  0,471.5,471.5],[131, 18,477,467],[139,27,479,464],
 [149,30.9,487,462],[157,31.1,496.5,462.5],[166,29.3,504.2,463.7],
 [173,27.1,508.7,465.1],[182,23.53,504.65,466.4],[189,19.65,501.8,467.7],
 [195,16.7,498.4,470.1],[200,11,493.9,474.2],[203.2,4.79,487.2,480.4],[204,0,482.5,482.5]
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
 const geo=grid(cols,rows,(u,t)=>{
   // Concentrate the rings near the curved anterior rim. The cutting
   // ridge fades at the two poles, leaving a single closed end point.
   const v=t*(2-t),d=123+81*v
   const tip=max(0,(d-200)*.25)
   const profileD=d-.934*tip*(1-tip)
   const w=sample(profileD,1),top=sample(profileD,2),bottom=sample(profileD,3)
   const theta=u===1?0:u*TAU,lateral=sin(theta),up=cos(theta)
   const span=sign(lateral)*pow(abs(lateral),.703-.16*ease(up,.023,.47))
   const center=(1-abs(span)**2.4)
   const round=(1+sign(up)*pow(abs(up),.786-.146*ease(up,0,.427)))*.5
   const hollow=center*ease(up,.16,.693)*ease(v,.029,.319)*(1-ease(v,.791,.997))
   // A narrow cutting rim follows the palate when closed. The tongue
   // sits below it in the hollow and is exposed by opening the bill.
   const cutting=abs(span)**3.8*ease(up,-.18,.484)*ease(v,0,.1)*(1-ease(v,.932,1))
   const x=w*span*(.918+.146*round+.033*ease(up,.114,.59))
   const y=lerp(bottom,top,round)-hollow*(top-bottom)*.492+(1.4+3.16*ease(v,.217,.551)-1.084*ease(v,.589,.874))*cutting
   // The lower cutting edge has a short point that fits just
   // inside the long recurved upper bill when both tomia meet.
   const point=ease(d,184,204)*(1-.43*(1-ease(round,.17,.69))*(1-ease(d,198,204)))
   const z=-d+.0033*x*x*(1-ease(v,.726,.971))-3.94*point
   const color=C(0x33353c).lerp(C(0x686663),.433*cutting+.113*round+.154*ease(v,.754,1))
   const ridge=ease(v,.222,.513)*(1-ease(v,.695,.91))*ease(round,.136,.91)
   color.multiplyScalar(.556+.359*ease(v,.175,.734)+.086*sin(2*theta+.17*y)+.146*ridge)
   const bevel=ease(v,.231,.508)*(1-ease(v,.756,.936))*ease(round,.13,.71)
   const arc=Math.exp(-.0021*(d-153.6-.485*(y-470))**2)
   // The corner underneath the upper bill stays in the shadow of
   // the tomium. A narrow, polished bevel catches the light below it.
   const cup=ease(round,.533,.765)*ease(v,.217,.485)*(1-ease(v,.787,.924))
   color.multiplyScalar((1.+bevel*(.744*arc-.086))*(1-.703*cup))
   color.lerp(C(0x62584f),.116*cutting*(1-cup))
   color.lerp(C(0x8c8170),.21*point*ease(round,.6,.87))
   color.lerp(C(0x210f12),.76*hollow)
   return {p:[x*.001,y*.001-hingeY,z*.001-hingeZ],c:color}
 })
 stitch(geo,cols,rows)
 return shape=tiered(geo,[[cols,rows]])
}

// The folded lining at the hinge narrows into the hard roof of the
// bill. Keep it attached to the skull when the lower horn swings down.
let liningShape
function roof(){
 if(liningShape)return liningShape
 const cols=24,rows=34
 const g=grid(cols,rows,(u,v)=>{
   const t=v*(1.37-.37*v)
   const d=122+91*t,side=u===1?0:sin(TAU*u),up=cos(TAU*u)
   const tip=ease(d,182,213),hinge=1-ease(d,142,177)
   const width=(12.8+9.4*hinge)*(1-.193*tip)
   const cap=pow(ease(t,0,.142)*(1-ease(t,.962,1)),.5)
   const top=498.2+4*(1-hinge)
   // Roll the dark lining over the far corner of an open mouth.
   const corner=ease(d,147,163)*(1-ease(d,169,182))
   // Follow the concave arc down inside the hook. Its end is buried
   // in the upper plate and cannot read as a separate tooth in profile.
   const hook=max(d-183,0)
   const edge=491.1-20.1*hinge-(.011+.00031*hook)*hook*hook-3.24*corner
   const x=width*cap*side
   const underside=up<0?-pow(-up,.693):up
   const y=(top+edge+(top-edge)*underside*cap)*.5
   const color=C(0x211d1a).lerp(C(0x27151a),hinge)
   color.multiplyScalar(.728+.122*abs(side)+.086*cos(41*v))
   return {p:[x*.001,y*.001-.424,-d*.001+.068],c:color}
 })
 stitch(g,cols,rows)
 return liningShape=tiered(g,[[cols,rows]])
}

export function mandible(jaw){
 jaw.position.set(0,hingeY-.424,hingeZ+.068)
 jaw.userData.rest.copy(jaw.position)
 const horn=mat(0xffffff,.48,.001,{vertexColors:true,side:DoubleSide})
 horn.onBeforeCompile=s=>{
   billFinish(s)
   s.fragmentShader=s.fragmentShader.replace('hornHeight+.43*buildup','.799*hornHeight+.381*buildup')
   s.vertexShader=s.vertexShader.replace('hornRest=position;','hornRest=vec3(-position.z,position.y-.146*position.z+5.24*(position.z+.028)*(position.z+.028),.81*abs(position.x))*2890.;')
 }
 horn.customProgramCacheKey=()=> 'ramus-1'
 const lip=mesh(jaw,underside(),horn)
 lip.name='Mandible'
 // The mouth lining stays on the skull underneath the cheek, even
 // when the lower horn rotates away. A soft fold occupies the hinge.
 const lining=mesh(jaw.parent,roof(),mat(0xffffff,.798,0,{vertexColors:true,side:DoubleSide}))
 lining.name='Mouth lining'
 const tongue=oval(jaw,0,-.00662,-.0278,.0147,.0086,.0224,mat(0x532b34,.436),24)
 tongue.name='Tongue'
 tongue.rotation.x=-.164
 return tongue
}
