import * as T from 'three'
import {PI,TAU,V,mesh,grid,group,mat,oval,cyl,pipe,box,rod,ring,pack,plane,lathe,C,glow,ao,canvasTex,tex} from './geo'
import {left,right,west,MX,MY,MZ,wing,depth,ceiling,guards,curtains,jewels,rubyNames,gaze,aperture,homeCup} from './museumPlan'
import {plaque} from './museumFinish'
import {gilded,monument} from './museumDecor'
import {clockbird,cog,enamelSet} from './automata'
const {cos,sin,abs,pow,min,max}=Math
const down=V(0,-1,0),zero=V()
export function cutRuby(g,size=.176){
 const o=group(g)
 const jewel=mat(0xffffff,.136,.163,{side:T.DoubleSide,flatShading:true,vertexColors:true,emissive:0xff0020,emissiveIntensity:.162})
 const facets=grid(9,4,(u,v,i,j)=>{
   const a=TAU*(u+(j%2)*.051)
   const r=[.014,.771,1,.616,.001][j]
   return {p:[sin(a)*r,[ -1.164,-.267,.154,.67,.67][j],cos(a)*r],c:C([0x610516,0xcb0024,0xff2444,0xff8096,0xff3f61][j]).multiplyScalar(1-.216*(i%3))}
 })
 mesh(o,facets,jewel)
 const top=mat(0xffc073,.186,.75)
 ring(o,0,-.099,0,.941,.073,top,9).rotation.x=PI*.5
 for(let k=0;k<4;k++){
   const a=TAU*k/4
   oval(o,.87*sin(a),.084,.87*cos(a),.106,.198,.105,top,8)
 }
 pack(o)
 o.scale.setScalar(size)
 return o
}
function stageCurtain(root,hit,m,i){
 const c=curtains[i],a=left+c.x,dx=c.wide*.5,dy=c.h*.5,low=c.y-dy,high=c.y+dy
 const o=group(root,0,ceiling,c.z)
 const silk=mat(0xffffff,.756,.0,{side:T.DoubleSide,vertexColors:true}),boxes=[]
 function panel(u,v,b,t){
  const count=2*Math.ceil(6.6*(v-u)),rows=9
  const drape=(x,y)=>{
   const row=u+x*(v-u),height=b+(t-b)*y
   const phi=(row+.06)*12.661+.14*sin(y*5+row*.27)
   const depth=.103*cos(phi)+.023*sin(phi*2+1.93)
   return {p:[row,height-ceiling,depth],c:C(0x781625).multiplyScalar((.75+.221*cos(phi)+.099*cos(phi*2+1))*(.79+.134*y))}
  }
  mesh(o,grid(count,rows,drape),silk)
  const wall=hit((u+v)/2,(b+t)/2,c.z,v-u,t-b,.244)
  boxes.push([wall,wall[1],wall[4]])
  for(let y of [0,1]){
    const points=Array.from({length:count+1},(_,k)=>drape(k/count,y).p)
    pipe(o,points,.043,m.gilt,Math.min(count,91),5)
  }
 }
 panel(west+.26,a-dx,0,ceiling)
 panel(a+dx,-wing-.26,0,ceiling)
 panel(a-dx,a+dx,high,ceiling)
 panel(a-dx,a+dx,0,low)
 for(const x of [a-dx,a+dx]){
  rod(o,[x,low-ceiling,0],[x,high-ceiling,0],.106,m.brass,11,.073)
  for(let j=0;j<=9;j++){
   const y=low-ceiling+c.h*j/9
   oval(o,x,y,0,.119,.101,.136,m.warm,10)
  }
  for(const s of [-1,1]){
   const off=x+s*(x===a-dx?-.18:.18)
   rod(o,[off,-.136,s*.118],[off,-ceiling+.181,s*.131],.027,m.gilt,6)
  }
 }
 for(const s of [-1,1]){
  const y=high-ceiling+.469
  box(o,a,y,s*.161,2.079,.801,.093,m.lining,.073,2)
  plaque(o,'0'+(i+1)+'   '+rubyNames[i].toUpperCase(),a,y,s*.216,2.041,.741,'#641524','#ffdc91','К А Р А У Л',s>0?0:PI)
  for(let j=-1;j<2;j++){
    const x=left+j*4.44
    const points=Array.from({length:26},(_,k)=>[x+4.621*(k/25-.5),-.7-1.304*sin(k/25*PI),s*.203])
    pipe(o,points,.043,m.gilt,28,5)
    const drop=group(o,x,-2.026,s*.231)
    cyl(drop,0,-.25,0,.119,.469,m.gilt,12,.053)
  }
 }
 pack(o);gilded(o)
 return level=>{
  const q=1-.946*level
  o.scale.y=q
  for(const [b,y0,y1]of boxes){
   b[1]=MY+ceiling+(y0-MY-ceiling)*q
   b[4]=MY+ceiling+(y1-MY-ceiling)*q
  }
 }
}
function owl(root,m,tint,i,hit){
 const pt=guards[i]
 const o=group(root,...pt)
 const cage=group(o)
 const lamp=mat(0xffcc79,.179,.116,{emissive:0xffc25a,emissiveIntensity:2})
 const watch=clockbird(o,tint,true)
 watch.base.position.y=.177
 watch.base.scale.setScalar(1.37)
 rod(cage,[0,1.462,0],[0,ceiling-pt[1],0],.041,m.brass,8)
 for(let s of [-1,1]){
  pipe(cage,[[s*.357,.153,0],[s*.89,.411,0],[s*.931,1.217,0],[s*.63,1.691,0],[0,1.871,0]],.056,m.gilt,14,7)
  const gear=cog(cage,.907*s,.921,-.051,.286,17,m.brass)
  rod(cage,[s*.941,.89,-.091],[s*.941,.89,.147],.074,m.gilt,9)
 }
 cyl(cage,0,.14,0,.658,.073,m.brass,26,.713)
 hit(pt[0],pt[1]+.942,pt[2],1.34,1.787,1.21)
 oval(cage,0,0,0,.26,.154,.26,lamp,18)
 pack(cage);gilded(o)
 const beam=new T.ShaderMaterial({
  uniforms:{tint:{value:new T.Color(0xffdb94)},floor:{value:MY},middle:{value:MZ+pt[2]}},
  transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false,
  vertexShader:'varying vec3 world,norm,eye; varying float along; void main(){world=(modelMatrix*vec4(position,1.)).xyz; along=-position.y; norm=normalMatrix*normal; vec4 mv=viewMatrix*vec4(world,1.); eye=-mv.xyz; gl_Position=projectionMatrix*mv;}',
  fragmentShader:'varying vec3 world,norm,eye; varying float along;uniform vec3 tint;uniform float floor;uniform float middle;void main(){float edge=smoothstep(.01,.29,world.y-floor)*(1.-smoothstep(2.31,2.44,abs(world.z-middle)));float radial=pow(abs(dot(normalize(eye),normalize(norm))),.76);float k=(.043+.132*pow(max(.0,1.-along),2.))*edge*radial;gl_FragColor=vec4(tint,k);}'
 })
 const shape=new T.ConeGeometry(1,1,39,1,true)
 shape.translate(0,-.5,0)
 const shaft=mesh(o,shape,beam)
 const pool=group(root)
 const disk=tex('museum/searchlight',()=>canvasTex(256,256,(c,w,h)=>{
  const grad=c.createRadialGradient(128,128,0,128,128,128)
  for(const [t,color]of [[0,'#fffada'],[.47,'#ffe0aeeb'],[.76,'#ffc067bb'],[.835,'#ffb7478a'],[.86,'#fff084c3'],[.90,'#ffd44a36'],[1,'#ffad0600']])grad.addColorStop(t,color)
  c.fillStyle=grad;c.fillRect(0,0,w,h)
 }))
 const patch=new T.MeshBasicMaterial({map:disk,transparent:true,opacity:.47,depthWrite:false,blending:T.AdditiveBlending})
 plane(pool,0,.008,0,2.3,2.3,patch).rotation.x=-PI/2
 const spark=glow(o,0,-.106,0,2.8,0xffc249,.846)
 const hitColor=C(0xff3f21),ready=C(0xffe7a3),quiet=C(0x5ef6c1)
 return (t,dt,now,alarms,alert,retired)=>{
  const aim=gaze(i,now,alarms)
  const n=zero.set(aim[0]-pt[0],-pt[1],aim[2]-pt[2])
  const length=n.length()
  shaft.quaternion.setFromUnitVectors(down,n.normalize())
  shaft.scale.set(length*aperture,length,length*aperture)
  pool.position.set(aim[0],.024,aim[2])
  pool.scale.set(min(pt[1]*.328,length*aperture),1,min(1.812,length*aperture))
  const wake=alarms?.[i]?.end>now
  const color=beam.uniforms.tint.value
  color.lerp(alert?hitColor:wake?quiet:ready,1-Math.exp(-dt*13))
  lamp.emissive.copy(color);spark.material.color.copy(color);patch.color.copy(color).lerp(new T.Color(0xffffff),.58)
  const yaw=Math.atan2(n.x,n.z)
  const ux=watch.base.rotation.y
  watch.base.rotation.y+=Math.atan2(sin(yaw-ux),cos(yaw-ux))*(1-Math.exp(-dt*5.2))
  watch.update(t+i*.171,dt,{aim:sin(t*3)*.116,dip:.497,alarm:alert?1:0,sing:wake?.436:0})
  shaft.visible=pool.visible=spark.visible=!retired
 }
}
export function guardRoom(museum){
 const {m,rooms,hit,perch}=museum
 const o=group(rooms[0]),set=group(o)
 const tint=enamelSet()
 // The red cups and pressure pads are solid, even when a stone is away.
 const [x,y,z]=homeCup
 const rim=monument(set,m,homeCup,.817,m.ruby)
 lathe(rim,0,y,0,[[.011,.087],[.394,.007],[.747,.223],[.811,.354],[.821,.401],[.753,.388],[.641,.286],[.286,.202],[.001,.188]],m.brass,36)
 hit(x,(y+.258)/2,z,1.388,y+.258,1.388)
 ring(rim,0,y+.391,0,.816,.041,m.gilt,34).rotation.x=PI/2
 plaque(set,'ЧАШКА РУБИНОВ',x,.889,z+.672,1.427,.456,'#671321','#ffdc91','ДЛЯ ЧАСОВ')
 const lips=[],gems=[],heads=[],shades=[],lifting=[0,0,0]
 for(let i=0;i<3;i++){
  const [x,y,z]=jewels[i],r=.617
  const holder=monument(set,m,[x,y-.196,z],r,m.ruby)
  ring(holder,0,y-.178,0,.394,.033,m.gilt,27).rotation.x=PI/2
  hit(x,(y-.171)*.5,z,r*1.466,y-.171,r*1.466)
  perch([x-.312,y-.164,z+.336],[x+.312,y-.168,z+.336],'Постамент')
  const cut=cutRuby(o,.331)
  cut.position.set(x,y+.166,z)
  const flare=glow(o,x,y+.226,z,2.223,0xff284f,.59)
  gems.push({cut,flare})
  const home=cutRuby(o,.191)
  home.position.set(homeCup[0]+.393*cos(i*TAU/3),homeCup[1]+.314,homeCup[2]+.396*sin(i*TAU/3))
  lips.push(home)
  heads.push(owl(o,m,tint,i,hit))
  shades.push(stageCurtain(o,hit,m,i))
 }
 pack(set);gilded(set)
 museum.guards=(t,dt,now,state={stones:0},info={})=>{
  for(let i=0;i<3;i++){
   const done=!!(state.stones&1<<i)
   lips[i].visible=done
   const gem=gems[i]
   gem.cut.visible=gem.flare.visible=!done&&!info.riders?.[i]
   gem.cut.rotation.y=t*1.631+i*2.7
   gem.cut.position.y=jewels[i][1]+.184+.036*sin(2.773*t+i)
   const goal=done?1:0
   if(abs(goal-lifting[i])>.0001){
    const u=lifting[i]=min(1,max(0,lifting[i]+(done?1:-1)*dt*.819))
    shades[i](T.MathUtils.smoothstep(u,0,1))
   }
   if(!rooms[0].visible)continue
   heads[i](t,dt,now,info.alarms,info.watch?.includes(i),done)
  }
 }
}
