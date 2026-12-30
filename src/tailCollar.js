import {MathUtils} from 'three'
const {abs,sin,cos,sqrt,pow,max}=Math
const {lerp:mix,smoothstep:ease,clamp}=MathUtils
const tau=2*Math.PI

// Sections are sampled along the oblique tail, normal to the central
// shaft. The first section is buried in the rump. The last, thin one
// is covered by the tapered ends of the long upper and lower coverts.
export function loft(rows,t){
 let i=0
 while(i<rows.length-2&&rows[i+1][0]<t)i++
 const a=rows[i],b=rows[i+1],before=rows[i-1]||a,after=rows[i+2]||b
 const h=b[0]-a[0],x=clamp((t-a[0])/h,0,1)
 return a.map((v,k)=>{
   const start=(b[k]-before[k])*h/(b[0]-before[0])
   const end=(after[k]-a[k])*h/(after[0]-a[0])
   return mix(v,b[k],x*x*(3-2*x))+x*(1-x)*(start*(1-x)-end*x)
 })
}

// Five staggered rings overlap around the tail cylinder. The tip of a
// covert is free, while its root sits below the previous row. The same
// irregularities stay with the shaft in every skin and level of detail.
export function collar(rows,origin,limit,h,random,surface,quill,weights){
 const shapes=[],layout=[],span=limit-origin
 shapes.push(quill(32,16,0,0,(u,v)=>{
   const t=mix(rows[0][0],origin+span*(.843+.071*cos(2*tau*u)+.014*sin(7*tau*u)),v)
   return surface(t,u*tau,-h*.051,.77)
 },weights))
 layout.push([32,16])
 let j=0
 for(const [count,start,len,offset] of [[22,-.172,.48,.41],[24,.011,.526,.862],[22,.193,.525,.17],[20,.383,.548,.68],[18,.557,.557,.06]]){
   // The proximal row lies close to the skin. Stagger its tips along
   // and across the back so no hard annular edge casts a shadow.
   const first=1-ease(start,-.203,.499)
   for(let i=0;i<count;i++){
    const angle=(i+offset+.24*(random()-.5))*tau/count
    const width=(.789+.19*random())*tau/count
    const arrow=cos(angle)**2-.48+.21*sin(7*angle+.41)+.29*sin(5*angle+.71)
    const root=start+(.057+.124*first)*(random()-.5)
    const length=len*(.901+.264*random()-.034*abs(sin(angle))+.39*arrow*first)
    const skew=.057*(random()-.5)-.067*sin(2*angle)
    const tint=.799+.231*random(),height=.101+.032*random()-.091*first
    const lobe=4.51+random()*2.68
    shapes.push(quill(6,9,2.1*i+start,102,(u,l)=>{
      const v=1-pow(1-l,1.482)
      const x=u*2-1
      const blade=(.934+.066*v)*sqrt(max(.001,1-pow(v,lobe)))
      const t=origin+span*(root+v*length-.016*x*x*blade+.012*x*sin(angle))
      const q=angle+width*x*blade+skew*v
      const lift=h*(-.083*(1-v)+height*pow(v,1.293)+(.022-.054*x*x)*blade)
      const brightness=tint*(.637+.335*ease(v,.063,.876))*(1-.173*x*x*blade)
      return surface(t,q,lift,brightness)
    },weights))
    j++
   }
 }
 layout.push([6,9,j,3])
 return {shapes,layout}
}
