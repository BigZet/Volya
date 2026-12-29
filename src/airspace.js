// Static collision boxes and the exposed parts of branches are immutable
// for a given layout. Expansion makes a whole short sweep fit one cell.
// The order within each cell matches the level's order at touching corners.
const indices=new WeakMap()
const empty=Object.freeze([])
const key=(x,z)=>z*65536+x
export function indexAirspace(list,margin,segments=false){
 if(!list||list.length<48)return
 const prev=indices.get(list)
 if(prev?.length===list.length&&prev.margin===margin)return
 const scale=1/Math.max(1.05,margin*1.35),cells=new Map()
 for(const item of list){
  const u=segments?item.start:null,v=segments?item.end:null
  const x0=Math.floor(((segments?Math.min(u.x,v.x):item[0])-margin)*scale)
  const x1=Math.floor(((segments?Math.max(u.x,v.x):item[3])+margin)*scale)
  const z0=Math.floor(((segments?Math.min(u.z,v.z):item[2])-margin)*scale)
  const z1=Math.floor(((segments?Math.max(u.z,v.z):item[5])+margin)*scale)
  if(!Number.isFinite(x0+x1+z0+z1)||(x1-x0+1)*(z1-z0+1)>48000){
   indices.delete(list);return
  }
  for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){
   const k=key(x,z),batch=cells.get(k)
   if(batch)batch.push(item)
   else cells.set(k,[item])
  }
 }
 indices.set(list,{cells,margin,scale,length:list.length})
}
export function localTo(list,p,reach){
 const index=indices.get(list)
 // A modified world or a long ray always gets the complete list.
 if(!index||index.length!==list.length||reach>index.margin)return list
 const k=key(Math.floor(p.x*index.scale),Math.floor(p.z*index.scale))
 return index.cells.get(k)||empty
}
