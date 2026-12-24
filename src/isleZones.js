import {group,pack} from './geo'

// An island's furniture and effects travel together through the visibility
// pass. World-space coordinates are unchanged, including collider and perch data.
export function district(w,id,x,z,radius,draw,{range=97,filtered=false,activeTicks=false}={}){
 let old=w.g,area=w.area,live=w.live
 const scenery=group(w.scene)
 scenery.name=id
 const set=new Set(w.scene.children)
 w.area=scenery
 w.g=group(scenery);w.live=group(scenery)
 const count=w.ticks.length
 let result
 try{
  result=draw()
  pack(w.g)
 }finally{
  w.area=area;w.live=live;w.g=old
 }
 for(let o of w.scene.children.slice()){
  if(!set.has(o)&&!o.isLight)scenery.add(o)
 }
 if(filtered)scenery.traverse(o=>{if(o.isMesh)o.userData.noCanopy=true})
 const actions=activeTicks?[]:w.ticks.splice(count)
 let first=true
 w.tick((t,dt,s,p,now)=>{
  const d=Math.max(0,Math.hypot(p.x-x,p.z-z)-radius)
  const near=range*(w.quality===0?.733:w.quality===1?.891:1)
  scenery.visible=d<near
  if(scenery.visible||first)for(let action of actions)action(t,dt,s,p,now)
  first=false
 })
 return result
}
