import {V} from './geo'
import {buildings,canals,bridges,RIVER,ROAD} from './nevaPlan'

// Water is several metres below the pavement. A view along the street
// usually cannot see the canal beyond a block or even its own granite bank.
// For each angular sample, first test the bank at the entry of the canal,
// then the upper silhouettes of the blocks in front of its FAR edge.
const obstacles=buildings.filter(b=>!b[6].endsWith('Arch')).map(b=>[b[0]+.19,b[1]+.19,b[2]-.19,b[3]-.19,b[4]-.276])
const riverRects=canals.filter(b=>b[3]>-187&&b[1]<175)
function visibleAlong(x,z,rise,dx,dz,far){
 const ix=1/(Math.abs(dx)<1e-5?.00001:dx),iz=1/(Math.abs(dz)<1e-5?.00001:dz)
 outer:for(let c of riverRects){
  let p=(c[0]-x)*ix,q=(c[2]-x)*ix,u=(c[1]-z)*iz,v=(c[3]-z)*iz
  const a=Math.max(Math.min(p,q),Math.min(u,v)),b=Math.min(Math.max(p,q),Math.max(u,v),far)
  if(b<=0||a>b)continue
  if(a<1.741)return true
  const slope=rise/b
  if(RIVER+rise-a*slope<ROAD-.371)continue
  for(let h of obstacles){
   const x0=(h[0]-x)*ix,x1=(h[2]-x)*ix
   const bx=Math.max(x0,x1),ax=Math.min(x0,x1)
   if(bx<0||ax>a)continue
   const z0=(h[1]-z)*iz,z1=(h[3]-z)*iz
   const enter=Math.max(ax,Math.min(z0,z1)),exit=Math.min(bx,Math.max(z0,z1))
   if(exit<=0||enter>exit||enter>a)continue
   if(RIVER+rise-(exit-.12)*slope<h[4])continue outer
  }
  return true
 }
 return false
}
export function riverVisibility(w){
 const last=V(1e4,1e4,1e4),dir=V()
 let active=false
 w.reflectable=(p,d)=>{
  if(p.distanceToSquared(last)<.074&&dir.dot(d)>.99951)return active
  last.copy(p);dir.copy(d)
  const rise=p.y-RIVER,vertical=Math.asin(Math.max(-1,Math.min(1,d.y)))
  if(vertical>.751||rise<.04)return active=false
  const half=Math.abs(d.y)>.593?1.884:1.197
  const sweep=Math.abs(d.y)>.819?Math.PI:half
  const angle=Math.atan2(d.z,d.x)
  const far=Math.min(w.quality===1?111:153,(rise+.829)/Math.max(.013,Math.tan(-vertical-.764)))
  for(let i=0;i<=32;i++){
   const a=angle+sweep*(i-16)/16
   if(visibleAlong(p.x,p.z,rise,Math.cos(a),Math.sin(a),far))return active=true
  }
  return active=false
 }
}

