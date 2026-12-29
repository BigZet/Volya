import * as T from 'three'
import {V,rng,mat,mesh} from './geo'
const {abs,min,max,sin,cos,hypot,PI}=Math

// Surface bins in the skull YZ plane. The cheek is not symmetric in the
// scan. Sample the outside of either cheek independently and mount the
// featherlets on the same rigid cranium as the orbit and the upper bill.
function cheekProfile(geo){
 const idx=geo.index,pos=geo.attributes.position,stride=142
 const cell=x=>Math.floor(135*x)
 const bins=new Map()
 for(let n=0;n<idx.count;n+=3){
   const ia=idx.getX(n),y=pos.getY(ia),z=pos.getZ(ia)
   if(y<.483||y>.58||z<-.217||z>-.088)continue
   const ib=idx.getX(n+1),ic=idx.getX(n+2)
   const by=pos.getY(ib),cy=pos.getY(ic),bz=pos.getZ(ib),cz=pos.getZ(ic)
   const x=pos.getX(ia),bx=pos.getX(ib),cx=pos.getX(ic)
   const u=by-y,v=bz-z,w=cy-y,t=cz-z,det=u*t-v*w
   if(abs(det)<1e-12)continue
   const tri={x,y,z,ux:bx-x,vx:cx-x,uy:t/det,uz:-w/det,vy:-v/det,vz:u/det}
   for(let j=cell(min(y,by,cy));j<=cell(max(y,by,cy));j++){
    for(let i=cell(min(z,bz,cz));i<=cell(max(z,bz,cz));i++){
     const id=stride*j+i
     if(!bins.has(id))bins.set(id,[])
     bins.get(id).push(tri)
    }
   }
 }
 return (k,y,z)=>{
  const bin=bins.get(stride*cell(y)+cell(z))
  let x=0
  if(bin)for(const t of bin){
    const u=t.uy*(y-t.y)+t.uz*(z-t.z)
    if(u<-.001||u>1.001)continue
    const v=t.vy*(y-t.y)+t.vz*(z-t.z)
    if(v<-.001||u+v>1.001)continue
    x=max(x,k*(t.x+t.ux*u+t.vx*v))
  }
  return x
 }
}

let cheek
function buildCheek(geo,anchor){
 const sample=cheekProfile(geo)
 const random=rng(874),points=[],colours=[],indices=[],normals=[]
 function blade(k,z0,y0,z1,y1,w,bias=1){
  const dy=y1-y0,dz=z1-z0,l=hypot(dy,dz)
  const base=points.length/3,ny=dz/l,nz=-dy/l
  const curvature=(random()-.429)*w
  const tip=(random()-.5)*w*.67
  const shade=.71+random()*.572
  for(let i=0;i<8;i++){
   const t=i/7,arch=sin(PI*t),curl=arch*curvature+t*t*tip
   const Y=y0+t*dy+ny*curl,Z=z0+t*dz+nz*curl
   const width=w*(.031+arch**.773)*(.728+.382*t)
   for(let j=0;j<=3;j++){
    const side=[-1,-.071,.074,1][j]
    const spine=abs(side)<.5
    const edge=spine?side:side*(.91+.203*random())
    const across=width*edge
    const y=.53825+(Y+ny*across)*.001,z=-.15875+(Z+nz*across)*.001
    const skin=sample(k,y,z)
    const lift=.00023+.00039*arch+.00039*t+.00019*(1-abs(edge))
    points.push(k*(skin+lift)-anchor.x,y-anchor.y,z-anchor.z)
    const dye=shade*(.654+.403*t)*(spine?1.31:.864+.507*random())*bias
    colours.push(.0126*dye,.0194*dye,.0171*dye)
    const h=.00051
    const py=(sample(k,y+h,z)-sample(k,y-h,z))/(2*h)
    const pz=(sample(k,y,z+h)-sample(k,y,z-h))/(2*h)
    const n=V(k,-py+.284*ny*edge,-pz+.284*nz*edge).normalize()
    normals.push(n.x,n.y,n.z)
    if(i>0&&j>0){
     const u=base+4*i+j
     if(k>0)indices.push(u-5,u-4,u-1,u-1,u-4,u)
     else indices.push(u-5,u-1,u-4,u-1,u,u-4)
    }
   }
  }
 }
 function row(k,points){
  for(let i=0;i<points.length-1;i++){
   const [z,y,w]=points[i],[z1,y1]=points[i+1]
   const [zb,yb]=points[max(0,i-1)]
   const repeat=i?.083+random()*.221:0
   blade(k,z+(zb-z)*repeat,y+(yb-y)*repeat,z1,y1,w)
  }
 }
 for(const k of [-1,1]){
  row(k,[[-31,-5,.68],[-25,-7,.89],[-19,-7.8,1.08],[-12.6,-7.2]])
  row(k,[[-32,-9,.82],[-24,-12,1.12],[-16.1,-13.6,1.376],[-7.6,-14,1.52],
    [.7,-13.4,1.651],[8.52,-10.4,1.85],[13.88,-4.6,1.49],[17.31,.92]])
  row(k,[[-31,-14,.852],[-22.3,-17,1.162],[-15,-19.47,1.661],[-6.93,-20.3,1.674],
    [2.78,-18.34,1.82],[10.78,-15.71,1.954],[17.96,-11.12,2.13],[23.53,-6.43]])
  row(k,[[-24.7,-20.8,.91],[-17.42,-23.9,1.412],[-8.37,-26.6,1.839],[-.65,-27.9,1.859],
    [8.77,-26.28,1.93],[17.98,-22.3,2.01],[25.01,-16.79,1.97],[29.21,-13.46]])
  for(const [z,y,z1,y1,width] of [
   [-34,9,-30,-2,.727],[-28.3,11.44,-24,-2.36,1.105],
   [-22.34,12.6,-19,-1.7,1.218],[-16.4,13.2,-14.5,.4,1.224],
   [-10,13,-10.9,4,.785],[-4.5,13.17,-6,9,.491]
  ])blade(k,z,y,z1,y1,width,.84)
 }
 const g=new T.BufferGeometry()
 for(const [name,v] of [['position',points],['normal',normals],['color',colours]])g.setAttribute(name,new T.Float32BufferAttribute(v,3))
 g.setIndex(indices);g.userData.shared=true
 return g
}

export function cheekPlumes(head,geo){
 if(!cheek)cheek=buildCheek(geo,head.userData.rest)
 const plume=mesh(head,cheek,mat(0xffffff,.817,0,{vertexColors:true,side:T.DoubleSide}))
 plume.castShadow=false
 return plume
}
