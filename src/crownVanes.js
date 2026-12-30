import {V,rng,TAU} from './geo'
const {abs,atan2,cos,floor,hypot,min,sin}=Math

// A straight stroke in atlas space either points towards the bill or fans
// out at the top pole. Work on a spherical cap and project each barb back
// onto the species' own skull. Its UVs then follow the existing cheek and
// nape markings, including the green-to-peach boundary of a lovebird.
export function crownVanes(p,detail,sample){
 const [ez,ey,er]=p.eye,top=p.body[0][0],height=p.body.at(-1)[0]-top
 // Clear the eyelids and the inner edge of the opening mandible. Cull
 // whole blades, preserving row order and complete 3 × 4 LOD patches.
 const h=p.foot,safe2=er*er*(p.crest?2.36:1.93)
 let write=0
 for(const feather of detail){
  const [x,y,z]=feather[1].p
  if(abs(y+ey)<.107*h&&abs(z-ez)<.116*h&&feather.some(v=>
    (v.p[2]-ez)**2+(v.p[1]+ey)**2<safe2))continue
  if(abs(x)<.852*p.upper[3][3]&&-y>p.beakPivot[1]-.031*h&&-y<p.chin-.027*h&&z<p.beakPivot[0]+.008*h)continue
  detail[write++]=feather
 }
 detail.length=write
 const equator=(ey-top)/height
 const noise=rng(12886+p.foot)
 const near=V(),along=V(),across=V(),at=V()
 const rows=15,scale=p.crest?.841:p.name==='grey'?.906:.956
 const spread=[.187,.849,.99,.279],rise=[-.195,.535,.917,.693]
 for(let row=0;row<rows;row++){
  const arc=(row+.52)*1.99/rows
  const count=4+floor(51*sin(min(arc,1.58)))
  for(let col=0;col<count;col++){
   const lon=TAU*(col+.43*(row%2)+.362*(noise()-.5))/count
   const lat=arc+.073*(noise()-.5)
   near.set(sin(lon)*sin(lat),cos(lat),-cos(lon)*sin(lat))
   const rear=.5+.5*near.z
   if(lat>1.159+1.12*rear)continue
   along.set(.172*near.x+.147*(noise()-.5),-.174-.581*rear+.108*(noise()-.5),1)
   along.addScaledVector(near,-along.dot(near))
   if(along.lengthSq()<.014)continue
   along.normalize()
   across.crossVectors(along,near)
   const length=scale*(.142+.083*noise())
   const width=scale*(.042+.031*noise())
   const lift=h*scale*(.00258+.00162*noise())
   const lean=(noise()-.5)*.51,color=.961+.078*noise()
   const feather=[]
   let safe=true,spans=false
   for(let j=0;j<4&&safe;j++){
    const t=j/3
    for(let k=-1;k<=1;k++){
     const side=abs(k)
     at.copy(near).addScaledVector(along,length*t*(1-.05*side))
       .addScaledVector(across,width*(k*spread[j]+lean*t*t)).normalize()
     const u=atan2(at.x,-at.z)/TAU,v=(1-at.y)*equator
     const point=sample(u,v)
     if(at.z*near.z<0)spans=true
     if(v<.0032){
      const texture=sample(u,.0032)
      point.uv=texture.uv;point.fb=texture.fb;point.blend=texture.blend
     }
     const [x,y,z]=point.p
     if(hypot(z-ez,y+ey)<er*2.15||(-y>p.upper[0][0]-.009*h&&z<p.beakPivot[0]+.026*h)){
      safe=false
      break
     }
     const d=lift*(rise[j]-.153*side)
     point.p[0]=x+.947*at.x*d
     point.p[1]=y+1.081*at.y*d
     point.p[2]=z+.832*at.z*d
     point.c.multiplyScalar(color*(.922+.108*t-.043*side))
     feather.push(point)
    }
   }
   if(!safe)continue
   // The front and the nape occupy two non-adjacent atlas islands.
   // Across the pole only the continuous profile is safe to interpolate.
   if(spans){
    const ref=feather.reduce((a,b)=>a.blend>b.blend?a:b)
    for(const point of feather)if((point.fb[0]>.5)!==(ref.fb[0]>.5)){
     point.fb=ref.fb
     point.blend=0
    }
   }
   detail.push(feather)
  }
 }
}
