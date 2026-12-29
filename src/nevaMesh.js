// Indexed, per-district architecture. All distances in metres, UV repetition
// follows the real dimensions of the stone, lead sheet or brickwork.
import * as T from 'three'
import {C,group,mat,mesh,PI,TAU,textured,V} from './geo'
import {finishes,grain} from './details'

export function nevaMaterials(){
 const p={...finishes(),dark:mat(0x1b252d,.54,.44)}
 function pigment(m,repeat=1,sun=true){
  m.vertexColors=true
  m.userData.metres=repeat
  m.userData.shadow=sun
  return m
 }
 const white=0xffffff
 return Object.assign(p,{
  masonry:pigment(textured('white_plaster_02',white,.775,.617),3.721),
  limestone:pigment(textured('white_sandstone_blocks_02',white,.692,.391),2.994),
  stone:pigment(textured('granite_tile_03',0xf8faff,.497,.32),1.774),
  tile:pigment(textured('stone_pavers',white,.519,.609),2.316,false),
  granite:pigment(textured('cobblestone_square',0xe4e4e4,.54,.726),1.871,false),
  red:pigment(textured('red_brick_03',white,.831,.6),2.842),
  patch:pigment(textured('red_brick_plaster_patch_02',white,.699,.608),2.979),
  asphalt:pigment(textured('worn_asphalt',0xeaf7ff,.461,.337),4.113,false),
  wood:pigment(textured('roof_planks',white,.631,.617),1.91),
  fresh:pigment(textured('concrete_floor_02',white,.691,.537),2.821),
  rust:pigment(textured('rusty_metal_sheet',white,.539,.394),2.149),
  trim:pigment(mat(white,.693,.043,{map:grain('speckle')}),1.829),
  cast:pigment(mat(white,.462,.547,{map:grain()}),1),
  sheet:pigment(mat(white,.461,.437,{map:grain('matte')}),1.882),
  paint:pigment(mat(white,.691,.067,{map:grain('speckle'),polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}),1,false),
  plain:pigment(mat(white,.744,.011),1,false)
 })
}

const vec3=([x,y,z])=>V(x,y,z)
const norm=[0,0,0]
const color=C()
const tone=(value,f)=>{
 if(!value?.isColor)color.set(value)
 else color.copy(value)
 return color.multiplyScalar(f)
}
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
const unit=(v)=>{const f=Math.hypot(...v)||1;return [v[0]/f,v[1]/f,v[2]/f]}
function cross(a,b,c){
 const u=b[0]-a[0],v=b[1]-a[1],w=b[2]-a[2],x=c[0]-a[0],y=c[1]-a[1],z=c[2]-a[2]
 norm[0]=v*z-w*y;norm[1]=w*x-u*z;norm[2]=u*y-v*x
 const f=Math.hypot(...norm)||1
 norm[0]/=f;norm[1]/=f;norm[2]/=f
 return norm
}
export const allSides=63
// An oriented construction frame, local +Z points out of a façade. Height
// is always absolute unless translated explicitly via .point().
export class Panorama{
 constructor(root=null,x=0,z=0,dx=1,dz=0){
  this.root=root||this
  this.tables=this.root.tables||new Map()
  this.x=x;this.z=z;this.dx=dx;this.dz=dz
 }
 cloneAt(x=0,z=0,dir=0){
  let [a,,b]=this.point(x,0,z)
  const c=Math.cos(dir),s=-Math.sin(dir)
  return new Panorama(this.root,a,b,this.dx*c-this.dz*s,this.dz*c+this.dx*s)
 }
 point(x,y,z=0){return [this.x+x*this.dx-z*this.dz,y,this.z+x*this.dz+z*this.dx]}
 piece(m){
  let t=this.tables.get(m)
  if(!t)this.tables.set(m,t={pos:[],normal:[],rgb:[],uv:[],tri:[]})
  return t
 }
 // Points are already in world coordinates. UVs can address a region of an
 // atlas or project perpendicular to a cardinal axis for seamless corners.
 quad(m,c,a,b,d,e,uv=null,ao=null){
  const t=this.piece(m),n=cross(a,b,e||d)
  // A shaped cornice can terminate in a single point. If one edge has
  // collapsed, take the normal from the triangle that still has area.
  if(!(n[0]||n[1]||n[2])){
   if(!e)return this
   cross(a,b,d)
   if(!(n[0]||n[1]||n[2]))cross(a,d,e)
   if(!(n[0]||n[1]||n[2]))return this
  }
  const k=t.pos.length/3
  const rep=m.userData.metres||1
  const dim=Math.abs(n[1])>.609?1:Math.abs(n[0])>.703?0:2
  let i=0
  if(!ao)tone(c,1)
  for(let p of [a,b,d,e]){
   if(!p)break
   t.pos.push(...p)
   t.normal.push(...n)
   if(ao)tone(c,ao[i])
   t.rgb.push(color.r,color.g,color.b)
   if(uv)t.uv.push(uv[i*2],uv[i*2+1])
   else t.uv.push(((dim===0?p[2]:p[0])+.181)/rep,((dim===1?-p[2]:p[1])+.967)/rep)
   i++
  }
  t.tri.push(k,k+1,k+2)
  if(e)t.tri.push(k+2,k+3,k)
  return this
 }
 plane(x,y,z,w,h,m,c=0xffffff,uv=null,ao=null){
  const u=w*.5,v=h*.5
  return this.quad(m,c,this.point(x-u,y-v,z),this.point(x+u,y-v,z),this.point(x+u,y+v,z),this.point(x-u,y+v,z),uv,ao)
 }
 floor(x,y,z,w,d,m,c=0xffffff,uv=null,ao=null){
  const u=w*.5,v=d*.5
  return this.quad(m,c,this.point(x-u,y,z+v),this.point(x+u,y,z+v),this.point(x+u,y,z-v),this.point(x-u,y,z-v),uv,ao)
 }
 // Bits: front, sides, top and bottom, back. Skipping embedded surfaces
 // saves shaded triangles on hundreds of deep ledges and window sills.
 box(x,y,z,w,h,d,m,c=0xffffff,mask=63,ao=null){
  if(w<=.00001||h<=.00001||d<=.00001)return this
  const l=x-w/2,r=x+w/2,t=y+h/2,b=y-h/2,f=z+d/2,n=z-d/2
  const a=this.point(l,b,f),e=this.point(r,b,f),q=this.point(r,t,f),p=this.point(l,t,f)
  const i=this.point(l,b,n),j=this.point(r,b,n),k=this.point(r,t,n),o=this.point(l,t,n)
  if(mask&1)this.quad(m,c,a,e,q,p,null,ao)
  if(mask&2)this.quad(m,c,i,a,p,o,null,ao)
  if(mask&4)this.quad(m,c,e,j,k,q,null,ao)
  if(mask&8)this.quad(m,c,p,q,k,o)
  if(mask&16)this.quad(m,c,a,i,j,e)
  if(mask&32)this.quad(m,c,j,i,o,k,null,ao)
  return this
 }
 // Capless tubes for fine ironwork and low-sided pipes.
 pole(a,b,r,m,c=0xffffff,n=6,r2=r,caps=false){
  const p=vec3(this.point(...a)),q=vec3(this.point(...b))
  const u=q.clone().sub(p).normalize()
  const v=Math.abs(u.y)>.956?V(0,0,1):V(0,1,0)
  v.cross(u).normalize()
  const s=u.clone().cross(v)
  const p0=p.toArray(),q0=q.toArray()
  let prevA,prevB
  for(let j=0;j<=n;j++){
   const phi=TAU*j/n
   const a=Math.cos(phi),b=Math.sin(phi)
   const A=p.clone().addScaledVector(v,r*a).addScaledVector(s,r*b).toArray()
   const B=q.clone().addScaledVector(v,r2*a).addScaledVector(s,r2*b).toArray()
   if(j){
    this.quad(m,c,prevA,A,B,prevB)
    if(caps){
     this.quad(m,c,prevA,p0,A)
     this.quad(m,c,prevB,B,q0)
    }
   }
   prevA=A;prevB=B
  }
  return this
 }
 // Vertical masonry panel between two profiles sampled in local X.
 shape(x0,x1,steps,depth,outer,inner,m,c=0xffffff){
  let aPrev,bPrev,cPrev,dPrev
  for(let i=0;i<=steps;i++){
   let x=x0+(x1-x0)*i/steps
   let top=outer(x),bottom=inner(x)
   let a=this.point(x,bottom,depth[1]),b=this.point(x,top,depth[1]),c0=this.point(x,top,depth[0]),d=this.point(x,bottom,depth[0])
   if(i){
    this.quad(m,c,aPrev,a,b,bPrev)
    this.quad(m,c,d,dPrev,cPrev,c0)
    this.quad(m,c,bPrev,b,c0,cPrev)
    this.quad(m,c,dPrev,d,a,aPrev)
   }
   aPrev=a;bPrev=b;cPrev=c0;dPrev=d
  }
 }
 flush(parent,{cast=true,receive=true,name='',w,distance=0}={}){
  const out=group(parent)
  out.name=name
  for(let [material,t] of this.tables){
   if(!t.tri.length)continue
   let geometry=new T.BufferGeometry()
   geometry.setAttribute('position',new T.Float32BufferAttribute(t.pos,3))
   geometry.setAttribute('normal',new T.Float32BufferAttribute(t.normal,3))
   geometry.setAttribute('uv',new T.Float32BufferAttribute(t.uv,2))
   geometry.setAttribute('color',new T.Float32BufferAttribute(t.rgb,3))
   geometry.setIndex(t.tri)
   geometry.computeBoundingSphere()
   let o=mesh(out,geometry,material)
   o.castShadow=cast&&material.userData.shadow!==false
   o.receiveShadow=receive
   o.userData.dynamic=true
   if(parent.registerStreetMesh){parent.registerStreetMesh(o,distance)}
   else if(w&&distance){
    const {center,radius}=geometry.boundingSphere
    w.tick((t,dt,s,pos)=>{o.visible=center.distanceToSquared(pos)<(radius+distance*(w.quality===0?.81:1))**2})
   }
  }
  this.tables.clear()
  return out
 }
}
export const coords=(u=0,v=0,w=1,h=1)=>[u,v,u+w,v,u+w,v+h,u,v+h]
export function district(table,x,z,scale=72){
 const key=Math.floor((x+scale*.49)/scale)+'_'+Math.floor((z+scale*.49)/scale)
 if(!table.has(key))table.set(key,new Panorama())
 return table.get(key)
}
