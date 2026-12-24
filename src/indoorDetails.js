import * as T from 'three'
import {ao,flat,mesh,tex,canvasTex} from './geo'

// One draw per visible room for all stationary ground contacts.
// A lamp, the legs under a bench and a pair of wellies all share a texture.
const quad=[[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]
export function contactField(w){
 const fields=new Map()
 const field=node=>{
  if(!fields.has(node))fields.set(node,{position:[],uv:[],color:[]})
  return fields.get(node)
 }
 w.live.userData.mobileRoom=true
 w.contact=(x,y,z,sx,sz=sx,opacity=.52,angle=0)=>{
  const f=field(w.area||w.scene),c=Math.cos(angle),s=Math.sin(angle)
  for(const [u,v] of quad){
   const a=(u-.5)*sx,b=(.5-v)*sz
   f.position.push(x+a*c+b*s,y+.0013,z-a*s+b*c)
   f.uv.push(u,v)
   f.color.push(1,1,1,opacity)
  }
 }
 w.finishContacts=()=>{
  const sample=ao(null,0,0,0,1,1)
  const old=sample.material.map
  sample.material.dispose()
  // Collect the original static floor shadows, including those in transformed
  // furniture hierarchies. A swinging door, courier or cat keeps its own shadow.
  const inactive=[],vtx=new T.Vector3(),roots=new Set(Object.values(w.sections))
  function visit(o,root){
   if(o.userData.mobileRoom||o.userData.dynamic||!o.visible||o===w.sections.outside)return
   if(roots.has(o))root=o
   if(o.isMesh&&o.material.map===old){
    const f=field(root)
    for(const [u,v] of quad){
     const p=vtx.set(u-.5,v-.5,0).applyMatrix4(o.matrixWorld)
     f.position.push(p.x,p.y,p.z);f.uv.push(u,v)
     f.color.push(1,1,1,o.material.opacity)
    }
    inactive.push(o)
   }else for(const child of o.children)visit(child,root)
  }
  w.scene.updateMatrixWorld(true)
  visit(w.scene,w.scene)
  for(const o of inactive){o.removeFromParent();o.material.dispose()}
  const map=tex('room-contact',()=>canvasTex(72,72,c=>{
   const g=c.createRadialGradient(36,36,0,36,36,35)
   for(let [t,a] of [[0,1],[.3,.83],[.59,.43],[.85,.067],[1,0]])g.addColorStop(t,'rgba(26,14,5,'+a+')')
   c.fillStyle=g;c.fillRect(0,0,72,72)
  }))
  const m=flat(0xffffff,{vertexColors:true,map,transparent:true,depthWrite:false})
  for(let [root,field] of fields){
   const geo=new T.BufferGeometry()
   for(const attr in field)geo.setAttribute(attr,new T.Float32BufferAttribute(field[attr],attr==='position'?3:attr==='color'?4:2))
   let o=mesh(root,geo,m)
   o.name='Контактные тени'
   o.renderOrder=2
  }
  fields.clear()
 }
}

