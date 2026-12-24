import * as T from 'three'
import {C,PI,rng,imageTex,TAU} from './geo'
import {coords} from './nevaMesh'
import {WALK} from './nevaPlan'
import {scenery} from './worldProps'

// Preserve the view of the dome and the golden spire. The tall trees flank
// the bay and keep the telescope line to the lighthouse clear.
const planted=[
 ['Birch',-5.709,-12.876,13.294],['Rowan',-3.611,-8.739,10.661],
 ['Rowan',3.627,-11.387,9.931],['Birch',6.221,-11.219,12.316],
 ['Rowan',10.611,-7.984,11.121],['Birch',14.292,-10.457,12.852],
 ['Birch',18.87,-6.23,10.039],['Rowan',20.219,3.237,9.157],
 ['Rowan',25.612,-3.721,10.311],['Birch',25.329,4.476,12.726]
]
const backdrop=[
 [-16.267,7.363,9.9],[-27.684,7.449,12.1],[-35.417,10.489,12.3],
 [-26.337,-16.521,11.8],[-25.41,-23.51,14.7],[-18.027,-15.213,13.5],
 [22.721,11.466,9.1],[12.467,10.746,8.6],[19.733,6.44,8.7],[1.771,9.46,12.8],[7.822,8.277,11.5],
 [40.136,-57,14.3],[40.136,-47,12.4],[40.136,-28.337,11.2],[40.136,-19.941,10.2],
 [40.136,-10.573,13.4],[40.136,-1.143,10.1],[40.136,14.861,9.9],[40.136,23.412,10.2],[40.136,35.448,12.2],
 [-15.89,-28.498,12.4],[-16.114,-24.712,13.2],[-16.369,-19.541,9.9],[-6.039,-23.472,12.6]
]
export const viewTrees=[...planted.map(([id,...tree])=>tree),...backdrop]
export function vistaGroves(w,base,p){
 const next=rng(7389)
 const materials=new T.MeshBasicMaterial({
  map:imageTex('textures/nevskyGroves.webp'),alphaTest:.347,vertexColors:true,
  side:T.DoubleSide,toneMapped:false
 })
 for(const [x,z,h] of backdrop){
  const i=Math.floor(next()*6)
  const uv=coords(i%4*.25+.003,(i<4?.5:0)+.003,.244,.494)
  const yaw=next()*TAU,y=WALK+h*.5-.059
  for(let a of [yaw,yaw+PI*.5])p.cloneAt(x,z,a).plane(0,y,0,h,h,materials,0xfff7ed,uv,[.711,.711,1.338,1.338])
 }
 const pool={}
 for(const [name,x,z,h] of planted){
  const sy=h/(name==='Birch'?17.022:7.72),sx=sy*(.937+.124*next())
  const ry=next()*TAU,color=C(0xfffae8).multiplyScalar(.95+next()*.421)
  ;(pool[name]??=[]).push({x,y:WALK-.006,z,sx,sy,sz:sx,ry,color})
 }
 for(const [name,list] of Object.entries(pool)){
  scenery(w,name,list,{
   parent:base,distance:78,cast:false,wind:.073,indoors:false,tag:'Деревья во дворе',
   prepare:batch=>batch.receiveShadow=false
  })
 }
}
