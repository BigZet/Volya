import * as T from 'three'
import {tiered} from './birdLod'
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
 const sample=cheekProfile(geo),random=rng(874)
 const points=[],colours=[],indices=[],normals=[],layout=[]
 const offset=()=>random()-.5
 // The bare cheek is crossed by sparse, curved rows of tiny feathers.
 // At close range the shaft divides at the edges into several fine barbs.
 function blade(k,z0,y0,z1,y1,w,bow=0,barb=false){
  const dy=y1-y0,dz=z1-z0,l=hypot(dy,dz)
  const base=points.length/3,ny=dz/l,nz=-dy/l
  const curvature=bow+offset()*w*.94
  const turn=offset()*w*1.72,tip=offset()*w*.52
  const shade=.755+random()*.521
  const rows=barb?3:9,cols=barb?1:2
  layout.push([cols,rows,1,barb?1:5])
  for(let i=0;i<=rows;i++){
   const t=i/rows,arch=sin(PI*t),curl=arch*(curvature+turn*(t-.5))+t*t*tip
   const Y=y0+t*dy+ny*curl,Z=z0+t*dz+nz*curl
   const width=w*(.061+arch**.54)*(.81+.388*t)
   const u=.53825+Y*.001,v=-.15875+Z*.001,h=.00041
   const py=(sample(k,u+h,v)-sample(k,u-h,v))/(2*h)
   const pz=(sample(k,u,v+h)-sample(k,u,v-h))/(2*h)
   const n=V(k,-py,-pz).normalize(),q=V()
   for(let j=0;j<=cols;j++){
    const side=2*j/cols-1
    const edge=side*(.941+.417*offset())
    const across=width*edge
    const y=u+ny*across*.001,z=v+nz*across*.001
    const skin=sample(k,y,z)
    const lift=.000179+.00025*arch+.000276*t+.000119*(1-abs(edge))
    points.push(k*(skin+lift)-anchor.x,y-anchor.y,z-anchor.z)
    const shine=side?.82+.525*random():1.32
    const dye=shade*(.673+.432*t)*shine
    colours.push(dye*.0133,dye*.0193,dye*.0216)
    q.set(n.x,n.y+.224*ny*edge,n.z+.224*nz*edge).normalize()
    normals.push(q.x,q.y,q.z)
    if(i>0&&j>0){
     const d=base+(cols+1)*i+j,a=d-cols-2
     if(k>0)indices.push(a,a+1,d-1,d-1,a+1,d)
     else indices.push(a,d-1,a+1,d-1,d,a+1)
    }
   }
  }
  if(barb)return
  for(let k1=0;k1<(w>.751?4:2);k1++){
    const t=.207+.478*random(),q=.265+.246*random()
    const e=(k1%2?1:-1)*w,root=sin(PI*t)*(curvature+e*.49)
    const end=sin(PI*min(1,t+q))*curvature+e*(.968+.511*random())
    blade(k,z0+t*dz+nz*root,y0+t*dy+ny*root,z0+(t+q)*dz+nz*end,y0+(t+q)*dy+ny*end,
      w*(.105+.129*random()),e*.065,true)
  }
 }
 function row(k,guide){
  for(let i=0;i<guide.length-1;i++){
   const [z,y,w,bow=0]=guide[i],[z1,y1]=guide[i+1]
   const [zb,yb]=guide[max(0,i-1)]
   const repeat=i?.023+.248*random():0
   const width=w*(.813+.262*random())
   blade(k,z+(zb-z)*repeat+offset(),y+(yb-y)*repeat+offset(),z1+offset(),y1+offset(),width,bow)
  }
 }
 // Coordinates in millimetres from the outer orbit. The upper streaks
 // fan out below the brow. The lower lines converge near the beak.
 for(const k of [-1,1]){
  row(k,[[-31,-5,.43,-.11],[-25,-6.9,.45],[-20,-7.2,.578],[-13.3,-6.5]])
  row(k,[[-33,-7,.45],[-25,-9,.612],[-17,-10.9,.671],[-9,-12.1,.65],
    [-1,-13.65,.681],[7,-11.6,.782],[12.6,-7.9,.783],[16.4,-4.7]])
  row(k,[[-31,-10,.564],[-23,-13,.62],[-15,-15.31,.84],[-7,-17.18,.921],
    [1,-17.71,1.076],[10,-17.52,.962],[19,-16.37,1.027],[28.1,-16.6]])
  row(k,[[-29,-13.6,.64],[-23.2,-17.9,.793],[-17.42,-20.4,1.097],[-10.6,-23.2,.808],
    [-3.6,-25.5,1.091],[3.1,-26.4,1.386],[12.3,-26.3,1.115],[20.7,-26,1.26],[28.6,-27.5]])
  row(k,[[16.53,-10.6,.701],[23.53,-9.6,.721],[32.6,-8.86]])
  row(k,[[14.67,-25.2,.751],[23.5,-26.4,.871],[32.7,-28.4,1.119],[43.6,-36.2]])
  for(const [z,y,z1,y1,w,bow] of [
   [-33,-4.2,-35.6,4.81,.573,.72],[-30.1,-2.61,-31.2,8.35,.686,-.81],
   [-27,-3.45,-26.1,10.8,.78,.307],[-24,-2.4,-20.57,12.41,.84,.9],
   [-20.28,-2.74,-15.72,12.74,.81,-.43],[-16.71,-2.38,-10.15,12.7,.765,-.74],
   [-12.7,.87,-5.1,12.13,.683,.53]
  ]){
   const gap=.055+.32*random()
   blade(k,z+offset(),y+offset(),z1+offset(),y1+(y-y1)*gap+offset(),w*.861,bow)
   blade(k,z1+(z-z1)*gap*.97+offset(),y1+(y-y1)*gap*1.243+offset(),z1+offset(),y1+offset(),w*.628,-bow*.253)
  }
 }
 const g=new T.BufferGeometry()
 for(const [name,v] of [['position',points],['normal',normals],['color',colours]])g.setAttribute(name,new T.Float32BufferAttribute(v,3))
 g.setIndex(indices)
 return tiered(g,layout)
}

export function cheekPlumes(head,geo){
 if(!cheek)cheek=buildCheek(geo,head.userData.rest)
 const plume=mesh(head,cheek,mat(0xffffff,.817,0,{vertexColors:true,side:T.DoubleSide}))
 plume.castShadow=false
 return plume
}
