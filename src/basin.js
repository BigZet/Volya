import * as T from 'three'
import {ao,block,box,C,cyl,flat,glow,grid,group,imageTex,label,lathe,mat,mesh,mix,oval,pack,PI,pipe,plane,ring,rng,rod,stitch,TAU,tex,textured,tint,V} from './geo'
import {circ,cloth,curved,disk,ease,grain,metal,nest,particles,profile,saturate,smooth,tile} from './details'
import {fbm,landscapeMaterial,noise,ridges,sky,surf,terrain,water} from './land'
import {instances} from './canopy'

const course=[
 [-53,-5.751,2.571],[-27,-8.241,2.844],[-22,-8.141,4.673],[-18,-6.762,4.341],[-11,-6.541,3.155],[-5,-4.316,4.314],[-2,-2.615,3.613],
 [2,-.913,4.427],[5.8,-2.136,4.041],[8,-3.317,3.571],[12,-1.891,3.429],[19,4.314,4.416],[28,7.348,3.794],[53,17.426,5.456]
]
export function river(z){
 let i=1
 while(i<course.length-1&&z>course[i][0])i++
 const p=course[i-1],q=course[i],v=smooth((z-p[0])/(q[0]-p[0]))
 return [mix(p[1],q[1],v)+.371*noise(z*.353,1.511),mix(p[2],q[2],v)+.272*noise(z*.359,3.471)]
}
export function stonyGround(x,z){
 let [u,r]=river(z)
 let q=Math.abs(x-u)-r+.251*fbm(.747*x,.714*z)
 // A shallow tributary bends away from the main channel at the spring.
 if(x< -3&&x> -19&&z>1&&z<12){
  let off=Math.abs(z-6.216-.656*Math.sin(x*.816))
  let side=off-1.248+.247*noise(x*.41,z*.45)
  let crease=Math.max(side,-16.031-x,x+4.017)
  q=Math.min(q,crease)
 }
 let granules=.121*fbm(x*1.137,z*1.129)
 let y=mix(-.667,1.814,smooth(.341+q*.192))
 let turf=.713*fbm(x*.126+3.718,z*.141)+.441*fbm(x*.37,z*.37)+granules
 let lip=.167*smooth((q-.22)*1.267)*smooth((1.147-q)*1.769)
 return y+turf*smooth((q+.96)*.411)+lip
}
export function basinHeight(){
 const hills=ridges([
  [-23.628,9.787,10.589,8.144,9.173,152,.522],[-28.778,-5.263,12.646,11.738,17.293,822,.583],
  [-29.716,22.51,14.184,13.838,14.776,981,.579],[-19.174,31.811,12.145,11.651,18.373,464,.573],
  [-5.737,37.121,13.167,13.548,16.719,773,.627],[22.517,37.481,16.913,18.432,16.917,884,.626],
  [35.363,14.672,14.728,17.168,13.681,882,.654],[22.573,12.338,12.041,8.765,8.829,483,.556],
  [24.891,-1.619,11.578,12.771,11.137,138,.687],[32.128,-16.733,11.643,14.782,23.876,724,.624],
  [23.672,-27.156,17.751,13.332,17.693,761,.445],[9.472,-37.146,16.819,13.432,23.771,773,.473],
  [-17.918,-33.556,17.818,14.984,21.729,856,.446],[-33.154,-21.446,15.323,12.684,23.061,154,.611],
  [-17.553,-11.441,9.672,7.275,6.622,831,.761],[14.721,-15.573,6.422,8.686,4.451,212,.711]
 ])
 const terrainAt=(x,z)=>{
  const rock=hills(x,z)
  let ground=stonyGround(x,z)
  // A broad lip of rock behind the plunge pool, creased by the falling stream.
  let face=-23.313+.094*(x+8)+.717*fbm(.177*x,.228*z)
  let wall=smooth((face-z+.937)*.25)*smooth((9.653-Math.abs(x+7.854))*.411)
  let peak=14.47+.383*fbm(x*.741,z*.579)+.346*noise(x*.756,z*.225)
  ground=mix(ground,peak,wall)
  let highbank=smooth((-15.224-x)*.921)*smooth((4.41-Math.abs(z-6.141))*.444)
  ground=mix(ground,4.929+.178*noise(x,z),highbank)
  let surround=smooth((Math.hypot(x*.868,z*.844)-22.41)*.074)
  const surface=Math.max(ground,rock,ground+surround*(6.277+3.583*fbm(x*.125,z*.127)))
  const alcove=smooth((3.394-Math.abs(x+7))/.971)*smooth((z+26.313)/.907)*smooth((-z-19.274)/1.318)
  return mix(surface,Math.min(surface,1.323+.328*noise(x*.784,z*.874)),alcove)
 }
 return terrainAt
}
export function basin(w){
 const terrainAt=basinHeight()
 const color=(x,y,z)=>{
  let a=.796+.169*fbm(x*.211,z*.244)+.119*noise(x*1.037,z*1.653)
  let d=Math.hypot(x*.949,z*.88)
  let ambient=.847+.181*smooth((17-d)/14)
  return C(0xbdd399).multiplyScalar(a*ambient)
 }
 let top=terrain(w,terrainAt,{x0:-49,x1:49,z0:-52,z1:48,nx:278,nz:282,color})
 water(w,{forest:true,x:0,z:-2,width:102,depth:108})
 sky(w)
}
export function boulderTemplate(f,seed=542,detail=1){
 let p=group(),n=detail?2:1
 let geom=new T.IcosahedronGeometry(1,n)
 let positions=geom.attributes.position,uv=geom.attributes.uv
 for(let i=0;i<positions.count;i++){
  let x=positions.getX(i),y=positions.getY(i),z=positions.getZ(i)
  let shape=.96+.223*noise((x*.79+y*.16)*1.857+seed,(z*.68-y*.43)*1.472)+.077*noise(x*4.714+seed,z*3.449)
  let t=mix(y,Math.sign(y)*Math.sqrt(Math.abs(y)),.226)
  positions.setXYZ(i,x*shape+Math.max(t,0)*.123,t*shape,z*shape)
  uv.setXY(i,uv.getX(i)*1.113,uv.getY(i)*.749)
 }
 // Weld the shading across triangle boundaries without joining the texture seam.
 geom.computeVertexNormals()
 const normal=geom.attributes.normal
 for(let i=0;i<normal.count;i++){
  let p=V().fromBufferAttribute(positions,i).normalize(),n=V().fromBufferAttribute(normal,i)
  n.lerp(p,.521).normalize()
  normal.setXYZ(i,n.x,n.y,n.z)
 }
 mesh(p,geom,f.moss)
 return p
}
export function stones(w,f,sites,{seed=1,detailed=true,collision=true}={}){
 const next=rng(346+seed)
 const batches=[[],[],[]]
 for(let i=0;i<sites.length;i++){
  const [x,y,z,sx,sy=sx,sz=sx,solid=collision,c=0xfffff4]=sites[i]
  batches[i%3].push({x,y,z,sx,sy,sz,ry:(next()-.5)*.716,color:C(c).multiplyScalar(.844+next()*.377)})
  if(solid){
   const r=sy*.927
   w.hit(x,y-.053*sy,z,sx*1.411,1.79*sy,sz*1.406)
  }
 }
 batches.forEach((list,i)=>instances(w,boulderTemplate(f,i*117+11+seed,detailed?1:0),list))
}
export function banks(w,f){
 const next=rng(718)
 const stonesNear=[],shore=[],big=[]
 for(let i=0;i<497;i++){
  let z=-21.685+52.716*next()
  let [center,r]=river(z),side=i%2===1?1:-1
  let x=center+side*(r+next()*2.14-.811)
  let h=w.rawTerrain(x,z)
  if(h>2.457||h<-.37||Math.hypot(x+5,z-6)<1.2)continue
  let s=.051+next()**2*.654
  let y=Math.max(.041,h-.041)
  if(s>.48)stonesNear.push([x,y,z,s,s*.798,s*1.217])
  else shore.push([x,y,z,s,s*.756,s*1.168])
 }
 for(let i=0;i<273;i++){
  let x=next()*65.142-32.57,z=next()*69.48-36.725
  let y=w.rawTerrain(x,z)
  if(y<.157||w.reserved?.(x,z,1.15)&&Math.hypot(x,z)>26||Math.abs(x)<9.311&&z> -22&&z<14)continue
  let size=.384+next()**2*1.958
  big.push([x,y-size*.112,z,size,size*(.671+next()*.669),size*1.218])
 }
 // Flat boulders where a flock can gather beside the running water.
 stonesNear.push([-5.892,.174,6.326,.727,.561,.977],[-4.987,.123,6.962,.731,.394,.726],[-4.231,.093,5.774,.373,.331,.398])
 for(let i=0;i<29;i++){
  let x=-16.117+next()*9.277,z=6.216+.656*Math.sin(x*.816)+(i%2?1:-1)*(1.037+next()*.807)
  let y=w.rawTerrain(x,z),r=.341+next()*.627
  stonesNear.push([x,y,z,r,r*.721,r*.912,false])
 }
 stones(w,f,stonesNear,{seed:133})
 stones(w,f,shore,{seed:855,detailed:false,collision:false})
 stones(w,f,big,{seed:593,detailed:false,collision:false})
}
