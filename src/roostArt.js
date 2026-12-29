import * as T from 'three'
import {V,PI,group,pack,box,mat,flat,plane,dispose,tex,canvasTex} from './geo'
import {spoolArt} from './spoolArt'
import {roostTrim} from './roostTrim'
import {furniture} from './roostFurniture'
import {den,width,depth,cellSize,edgeX,edgeZ,cellPoint,itemPoint,footprint,stuff} from './roostRules'
const origin=V(...den)
function designGrid(parent){
 const g=group(parent,edgeX+.5*width*cellSize,.012,edgeZ+.5*depth*cellSize)
 const atlas=tex('artel/plan',()=>canvasTex(width*84,depth*84,(c,w,h)=>{
  c.strokeStyle='#ffedb9c9';c.fillStyle='#15373554';c.lineWidth=1.6
  c.fillRect(0,0,w,h)
  for(let i=0;i<width;i++)for(let j=0;j<depth;j++){
   c.strokeRect(i*84+2,j*84+2,80,80)
   c.strokeRect(i*84+41,j*84+41,2,2)
  }
 }))
 plane(g,0,0,0,width*cellSize,depth*cellSize,flat(0xffffff,{map:atlas,transparent:true,depthWrite:false})).rotation.x=-PI*.5
 const pos=group(parent)
 const tile=box(pos,0,.009,0,1,.021,1,flat(0x74ffce,{transparent:true,opacity:.696,depthWrite:false}))
 let ghost
 function set(n,valid,create=true){
  if(!n){pos.visible=false;return}
  pos.visible=true
  pos.position.set(...itemPoint(n)).sub(origin).y=.014
  tile.scale.set(stuff[n.t].w*cellSize-.04,1,stuff[n.t].h*cellSize-.04)
  pos.rotation.y=n.r*.5*PI;tile.material.color.setHex(valid?0x71edb9:0xec5954)
  if(ghost&&(ghost.type!==n.t||ghost.style!==n.c)){
   dispose(ghost.obj);ghost=null
  }
  if(create&&!ghost){
   ghost=furniture(pos,n)
   ghost.obj.traverse(v=>{
    if(!v.material)return
    const m=v.material.clone()
    m.userData.shared=false;m.transparent=true;m.opacity=.693;m.depthWrite=false
    v.material=m
   })
  }
  if(ghost){ghost.obj.visible=create;ghost.obj.position.y=.024}
 }
 g.visible=pos.visible=false
 return {set,g}
}
export function roostHouse(w){
 const root=group(w.scene,...den),base=group(root),walls=group(root),roof=group(root),porch=group(root)
 const tick=roostTrim(w,base,roof,walls,porch),showThread=spoolArt(w)
 const place=group(root),deck=designGrid(root),tiles=[]
 for(let z=0;z<depth;z++)for(let x=0;x<width;x++){
  const [u,h,v]=cellPoint(x,z)
  tiles.push(w.hit(u,h-.118,v,.609,.117,.609))
 }
 let present=new Map(),id=''
 function fill(s){
  const next=new Map()
  for(const a of tiles)a[4]=den[1]-.041
  for(const q of s.items){
   const b=footprint(q),info=stuff[q.t]
   for(let z=q.z;z<q.z+b.h;z++)for(let x=q.x;x<q.x+b.w;x++)tiles[x+z*width][4]=den[1]+info.y
   let o=present.get(q.id)
   if(o&&o.style!==q.c){dispose(o.obj);o=null}
   if(!o)o=furniture(place,q)
   o.obj.position.set(...itemPoint(q)).sub(origin)
   o.obj.rotation.y=q.r*PI*.5
   o.record=q;next.set(q.id,o)
  }
  for(const [key,p] of present)if(!next.has(key))dispose(p.obj)
  present=next
 }
 const home=w.roost={focus:null,crew:[],aim:()=>null,hot:null,design:false,tile:deck.set,present:()=>present}
 w.tick((t,dt,state,p,now)=>{
  const d=p.distanceToSquared(origin),s=state.roost
  const editing=home.design
  root.visible=d<126*126
  if(!root.visible){showThread(t,s,false);return}
  const close=d<31*31
  roof.visible=porch.visible=!editing
  deck.g.visible=editing
  place.visible=close
  tick(t,s,close)
  showThread(t,s,close&&!editing,home.focus,home.crew,home.aim,home.hot)
  if(!close)return
  if(id!==s.items){id=s.items;fill(s)}
  for(const o of present.values())o.animate?.(t,now,o.record,home.riders)
 })
}
