// Street-scale 3D vista behind the apartment. The tower, its lantern, the
// observatory and the red post office are the same meshes as in the city.
// The eastern telescope is calibrated to their true city coordinates.
import * as T from 'three'
import {box,C,flat,group,mat,mesh,mix,pack,PI,rng,TAU,textured} from './geo'
import {tile} from './details'
import {vistaGroves,viewTrees} from './vistaGroves'
import {vistaHouse} from './vistaHouse'
import {vistaCars} from './vistaTraffic'
import {Panorama,coords,nevaMaterials} from './nevaMesh'
import {asphalt,shoreRuns} from './nevaGround'
import {bridges,buildings,shapeOf,WALK,ROAD} from './nevaPlan'
import {backgroundHouse,distantMaterials,skyline} from './nevaSky'
import {houses,paintsets} from './nevaHouses'
import {monuments} from './nevaMonuments'
import {port} from './nevaHarbor'
import {roofs} from './nevaRoofs'

function shadows(p,m,plan){
 // Cached contact tint and building silhouettes avoid adding every tower
 // and every tree to the small, high-resolution shadow pass in the room.
 const map=tile('neva/shadows',(c,W,H)=>{
  c.save()
  c.scale(W/131,H/139);c.translate(62,71)
  for(let [x,z,x2,z2,h] of plan){
   const u=.489*h,v=.759*h
   c.fillStyle='rgba(15,25,48,.32)'
   c.beginPath();c.moveTo(x,z);c.lineTo(x2,z);c.lineTo(x2+u,z+v)
   c.lineTo(x2+u,z2+v);c.lineTo(x+u,z2+v);c.lineTo(x,z2);c.closePath();c.fill()
   for(let i=0;i<6;i++){
    const size=.179*i
    c.fillStyle='rgba(22,17,14,.069)';c.fillRect(x-size,z-size,x2-x+2*size,z2-z+2*size)
   }
  }
  for(let [x,z,h] of viewTrees){
   const r=h*.411
   const g=c.createRadialGradient(x,z,0,x,z,r*1.36)
   g.addColorStop(0,'rgba(12,27,27,.599)');g.addColorStop(.74,'rgba(21,29,27,.238)');g.addColorStop(1,'rgba(26,19,37,0)')
   c.fillStyle=g;c.fillRect(x-1.51*r,z-1.51*r,r*3.02,r*3.02)
  }
  c.restore()
 },1280,1280)
 const shadow=flat(0xffffff,{map,transparent:true,depthWrite:false,vertexColors:true})
 const [u,v,x,z]=[-62,-71,69,68]
 const t=1/131,s=1/139
 for(let [a,b,c,d,k] of shoreRuns().flats){
  const left=Math.max(a,u),top=Math.max(b,v),right=Math.min(x,c),down=Math.min(z,d)
  if(right<=left||down<=top)continue
  const y=k===1?ROAD:WALK
  p.floor((left+right)/2,y+.017,(top+down)/2,right-left,down-top,shadow,0xffffff,coords((left-u)*t,(z-down)*s,(right-left)*t,(down-top)*s))
 }
}
function ground(w,m,p){
 const {flats,front,side}=shoreRuns()
 for(const [a,b,c,d,k] of flats){
  const y=k===1?ROAD:WALK
  p.floor((a+c)/2,y,(b+d)/2,c-a,d-b,k===1?m.asphalt:k===3?m.granite:m.tile,k===2?0xe2dfdc:0xffffff)
 }
 for(let [a,b,c,d] of bridges){
  const x=(a+c)/2,z=(b+d)/2
  p.box(x,ROAD-.217,z,c-a,.434,d-b,m.stone,0x66716d)
  p.floor(x,ROAD+.004,z,c-a,d-b,m.asphalt,0xffffff)
 }
 p.floor(0,.271,0,720,740,m.sheet,0x315467)
 for(let axis of [0,1])for(let [v,a,b,kind] of axis?side:front){
  const len=b-a,x=axis?v:(a+b)*.5,z=axis?(a+b)*.5:v
  const q=p.cloneAt(x,z,axis?PI*.5:0)
  if(kind[1]==='K')q.box(0,ROAD+.061,0,len,.142,.193,m.stone,0xcbc2b9)
  else{
   q.box(0,1.479,0,len,3.428,.451,m.limestone,0x927f74)
   q.box(0,3.293,0,len,.188,.544,m.stone,0xa7a29f)
   if(kind[1]!=='B')q.box(0,3.956,0,len,.641,.066,m.cast,0x405458)
  }
 }
 asphalt(w,m,p)
}
function plaza(p,m){
 // Bus shelter and shelter bench, bicycle hoops, lamps and overhead wires.
 p.box(-4.31,5.913,8.612,2.494,.136,4.061,m.sheet,0x2b4f48)
 p.box(-3.309,4.656,8.531,.057,2.141,3.961,m.trim,0x576360)
 p.box(-3.784,3.633,8.591,.494,.096,2.104,m.wood,0xca9a5f)
 for(let z of [6.659,10.573])p.box(-4.311,4.548,z,2.377,2.601,.061,m.sheet,0x53625e)
 const rows=[[-6.28,-14.51],[-6.28,-.514],[-14.667,-15.211],[-14.667,6.992],
 [27.933,-25.471],[27.933,-9.317],[27.933,6.821],
 [39.874,-26.234],[39.874,-18.027],[39.874,-4.113],[39.874,9.445],
 [14.276,-6.921],[6.119,-8.488],[.113,-14.939],[-2.619,-12.627]]
 for(let [x,z] of rows){
  p.pole([x,WALK,z],[x,7.497,z],.091,m.cast,0x273a39,6,.053)
  p.pole([x,7.414,z],[x,7.913,z],.139,m.trim,0xf8ecc0,6,.237,true)
  p.pole([x,7.899,z],[x,8.291,z],.291,m.cast,0x36403a,6,.019,true)
 }
 for(let x of [-10.5,32.5])for(let dx of [-1.54,1.54]){
  for(let z=-44;z<22;z+=13){
   p.pole([x+dx,10.317,z],[x+dx,10.092,z+6.5],.021,m.cast,0x313537,4)
   p.pole([x+dx,10.092,z+6.5],[x+dx,10.317,z+13],.021,m.cast,0x313537,4)
   p.pole([x-4.581,10.481,z],[x+4.573,10.481,z],.024,m.cast,0x313537,4)
   for(let d of [-4.519,4.519])p.pole([x+d,WALK,z],[x+d,10.629,z],.084,m.cast,0x354543,6,.061)
  }
 }
 for(let [x,z] of [[4.135,-7.72],[-3.447,-15.63],[10.977,-12.624],[23.463,1.611]]){
  for(let i=-2;i<=2;i++)p.box(x,3.656,z+i*.109,2.071,.063,.093,m.wood,0xdda268)
  for(let dx of [-.89,.89])p.box(x+dx,3.431,z,.119,.448,.469,m.cast,0x2b4d47)
  p.box(x,3.896,z-.262,2.086,.469,.059,m.wood,0xd6975e)
 }
}
export function vista(w){
 const base=group(w.area,0,-13,0)
 const v={
  scene:base,live:group(base),g:group(base),
  hit:()=>{},perch:()=>{},tick:fn=>w.tick(fn),cleanup:w.cleanup,
  chunk:(x=0,y=0,z=0)=>group(base,x,y,z),terrain:()=>WALK,vista:true
 }
 w.scene.fog=new T.Fog(0xbad0e0,15.7,188)
 const m=nevaMaterials(),q=new Panorama(),d=distantMaterials()
 const plan=buildings.filter((b,i)=>i!==7)
 const selected=new Set([1,5,6,8,9,10,11,12,20,21,22,23,25,26])
 // The kitchen overlooks the lower court wing, facing the observatory.
 const near=buildings.filter((b,i)=>selected.has(i)).map(data=>{
  if(data!==buildings[5])return data
  const lower=data.slice()
  lower[4]=11.67
  return lower
 })
 houses(v,m,near)
 for(let [i,data] of buildings.entries()){
  if(selected.has(i)||i===7)continue
  const h=shapeOf(data),colors=paintsets[h.theme]
  backgroundHouse(q,d,h.cx,h.cz,h.width,h.depth,h.h,colors[0],colors[4],false,Math.abs(h.cx)<77)
 }
 ground(v,m,q)
 shadows(q,m,plan)
 plaza(q,m)
 vistaHouse(q,m)
 vistaGroves(w,base,q)
 roofs(v,m)
 port(v,m)
 monuments(v,m)
 skyline(v)
 q.flush(base,{cast:false,receive:false,name:'Набережная за окном'})
 pack(v.g)
 vistaCars(w,base)
 const seen=new Map()
 base.traverse(o=>{
  if(!o.isMesh)return
  o.castShadow=false
  o.receiveShadow=false
  if(!o.material.isMeshStandardMaterial)return
  const p=o.material
  if(!seen.has(p)){
   let a=p.userData.shared?p.clone():p
   a.userData.skipBake=true
   a.userData.shared=false
   seen.set(p,a)
  }
  o.material=seen.get(p)
 })
}
