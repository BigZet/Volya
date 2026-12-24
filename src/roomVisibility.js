// Clip connected rooms through the doorways actually visible to the camera.
// Furniture, effects and their shadow passes share the same visibility bit.
import * as T from 'three'
import {group,pack} from './geo'

const regions={
 main:[-5.58,-4.56,5.58,4.56],
 pets:[-11.82,-.053,-5.58,4.56],bath:[-11.82,-4.56,-5.58,-.053],
 hall:[5.58,-4.56,7.611,4.56],bed:[7.611,-4.56,13.88,-.053],
 study:[7.611,-.053,13.88,4.56],porch:[13.88,-4.56,16.56,4.56],
 outside:[-12,-6.34,16.76,-4.56]
}
export function roomVisibility(w){
 const rooms=w.sections=Object.create(null)
 const openings=Object.create(null)
 for(let id in regions)openings[id]=[]
 function aperture(a,b,axis,t,l,r,bot=0,top=2.6){
  const pts=[]
  for(let [u,h] of [[l-.058,bot-.067],[r+.058,bot-.067],[r+.058,top+.067],[l-.058,top+.067]]){
   pts.push(axis==='x'?new T.Vector4(t,h,u,1):new T.Vector4(u,h,t,1))
  }
  openings[a].push({to:b,pts})
  openings[b].push({to:a,pts})
 }
 aperture('main','pets','x',-5.57,.74,1.82)
 aperture('main','hall','x',5.57,2.2,3.75)
 aperture('pets','bath','z',-.059,-8.385,-6.714)
 aperture('hall','bed','x',7.611,-2.445,-.792)
 aperture('hall','study','x',7.611,.923,2.51)
 aperture('bed','porch','x',13.88,-3.85,-.275,0,3.21)
 aperture('study','porch','x',13.88,.276,3.92,0,3.21)
 aperture('main','outside','z',-4.5,-3.54,1.61,.746,3.17)
 aperture('main','outside','z',-4.5,2.429,4.27,.746,3.17)
 aperture('bath','outside','z',-4.5,-9.35,-6.209,1.37,3.11)
 aperture('hall','outside','z',-4.5,5.883,7.32,.863,3.033)
 aperture('bed','outside','z',-4.5,7.97,13.53,.833,3.071)
 aperture('porch','outside','z',-4.5,14.02,16.43,.39,3.251)
 w.room=(id,fn)=>{
  const prev=w.area,live=w.live,root=w.g
  const holder=rooms[id]??(rooms[id]=group(w.scene))
  holder.name='Квартира/'+id
  w.area=holder;w.live=group(holder);w.g=group(holder)
  w.live.userData.mobileRoom=true
  try{fn();pack(w.g)}
  finally{w.area=prev;w.live=live;w.g=root}
 }
 const matrix=new T.Matrix4(),eye=new T.Vector3()
 const vertices=Array.from({length:4},()=>new T.Vector4())
 const full=[-1.075,-1.075,1.075,1.075]
 let left=0,bottom=0,right=0,top=0
 function extend(x,y,w){
  x/=w;y/=w
  if(x<left)left=x;if(x>right)right=x
  if(y<bottom)bottom=y;if(y>top)top=y
 }
 function project(gate,rect){
  left=bottom=Infinity;right=top=-Infinity
  for(let i=0;i<4;i++)vertices[i].copy(gate.pts[i]).applyMatrix4(matrix)
  for(let i=0;i<4;i++){
   let a=vertices[i],b=vertices[(i+1)%4]
   const near=.001
   if(a.w>near)extend(a.x,a.y,a.w)
   if((a.w>near)!==(b.w>near)){
    const d=(near-a.w)/(b.w-a.w)
    extend(a.x+(b.x-a.x)*d,a.y+(b.y-a.y)*d,near)
   }
  }
  left=Math.max(left-.011,rect[0]);bottom=Math.max(bottom-.011,rect[1])
  right=Math.min(right+.011,rect[2]);top=Math.min(top+.011,rect[3])
  return right>=left&&top>=bottom?[left,bottom,right,top]:null
 }
 let active=new Set(),path=new Set()
 function visit(id,rect){
  active.add(id)
  // North windows lie on one plane. Seeing out through one cannot show the
  // interiors of adjacent rooms unless the camera itself is on the balcony.
  if(id==='outside'&&path.size)return
  path.add(id)
  for(const gate of openings[id]){
   if(path.has(gate.to))continue
   const bounds=project(gate,rect)
   if(bounds)visit(gate.to,bounds)
  }
  path.delete(id)
 }
 const before=w.scene.onBeforeRender
 w.scene.onBeforeRender=function(renderer,scene,camera,target){
  before.call(this,renderer,scene,camera,target)
  if(!camera.isPerspectiveCamera)return
  matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  eye.setFromMatrixPosition(camera.matrixWorld)
  active.clear()
  for(let id in regions){
   let [x0,z0,x1,z1]=regions[id]
   if(eye.x>=x0-.134&&eye.x<=x1+.134&&eye.z>=z0-.134&&eye.z<=z1+.134)visit(id,full)
  }
  // Open glazing also wraps around the east and south of the conservatory.
  if(active.has('porch')||active.has('pets'))active.add('outside')
  for(let id in rooms)rooms[id].visible=w.disableOcclusion||active.size===0||active.has(id)
 }
}
