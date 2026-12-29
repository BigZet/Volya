import * as T from 'three'
import {PI,TAU,V,mesh,grid,group,mat,oval,cyl,pipe,box,rod,ring,pack,plane,lathe,C,glow,ao,canvasTex,tex} from './geo'
import {monument,gilded} from './museumDecor'
import {plaque} from './museumFinish'
import {cog} from './automata'
import {right,settings,MY} from './museumPlan'
import {displays,lensPos,cell,shine,pigments,lensName,letters} from './prismRules'
const {abs,min,max,cos,sin}=Math
function glaze(b){
 return tex('museum/circuit'+b.n,()=>canvasTex(1536,1536,(c,w,h)=>{
   const n=b.n,k=w/n
   const radial=c.createRadialGradient(w/2,h/2,.01,w/2,h/2,.6*w)
   radial.addColorStop(0,'#1c4963');radial.addColorStop(1,'#0e1b31')
   c.fillStyle=radial;c.fillRect(0,0,w,h)
   c.strokeStyle='#c8914a'
   for(let x=0;x<n;x++)for(let y=0;y<n;y++){
    c.save();c.translate(x*k,y*k)
    c.lineWidth=4;c.strokeStyle='#efb65879';c.strokeRect(0,0,k,k)
    c.lineWidth=2;c.strokeStyle='#cab58249';c.strokeRect(9,9,k-18,k-18)
    c.fillStyle='#ffdea2a9';c.font='bold '+Math.floor(153/n)+'px Georgia'
    c.fillText(letters[x]+(y+1),22,26+147/n)
    c.translate(k/2,k/2)
    for(let i=0;i<4;i++){
     c.fillStyle='#c3873a';c.beginPath();c.arc(.392*k,.392*k,3.8,0,TAU);c.fill();c.rotate(PI/2)
    }
    const idx=b.tiles.findIndex(p=>x===p[0]&&y===p[1])
    if(idx>=0){
     for(let i=0;i<36;i++){
      c.fillStyle=i%3?'#dca251c9':'#ffe796';c.fillRect(0,.327*k,2.4,i%3?.037*k:.067*k)
      c.rotate(PI/18)
     }
    }else{
     c.strokeStyle='#d2f6ec4d'
     c.beginPath();c.arc(0,0,k*.041,0,TAU);c.stroke()
    }
    c.restore()
   }
 }))
}
function stage(g,m,b){
 const map=glaze(b)
 const panel=mat(0xffffff,.383,.173,{map,emissiveMap:map,emissive:0xbedfff,emissiveIntensity:.154})
 plane(g,right,.206,-1.732,10.741,10.741,panel).rotation.x=-PI/2
 const lit=pigments.map(tint=>mat(tint,.267,.151,{emissive:tint,emissiveIntensity:1.324}))
 const tops=[]
 for(let j=0;j<b.tiles.length;j++){
  const [x,y,z]=cell(b,j)
  const half=b.split.includes(j)
  const base=group(g,x,.211,z)
  const dial=group(g,x,.355,z)
  const dome=mat(half?0xff7ac3:0x8be4f3,.157,.427,{emissive:half?0xff5d7e:0x69c5df,emissiveIntensity:half?.741:.369})
  cyl(base,0,.038,0,.543,.076,m.brass,27,.563)
  cyl(base,0,.094,0,.514,.074,m.darkMetal,27)
  ring(base,0,.137,0,.462,.024,m.gilt,31).rotation.x=PI/2
  cog(base,0,.157,0,.361,23,m.brass,.036).rotation.x=-PI/2
  cyl(base,0,.173,0,.149,.223,m.brass,11,.118)
  const frame=group(null)
  for(const s of [-1,1]){
   cyl(frame,.505*s,.406,0,.064,.963,m.brass,11,.047)
   oval(frame,.505*s,.914,0,.077,.081,.077,half?m.gilt:m.warm,10)
   rod(frame,[-.54,s>0?.879:.14,0],[.54,s>0?.879:.14,0],.035,m.brass,8)
  }
  box(frame,0,.518,0,.918,.712,.076,dome,.036,2)
  if(half){
   for(let n=0;n<4;n++)box(frame,0,.238+n*.187,0,.923,.048,.083,m.marble,.017,1)
  }else{
   box(frame,0,.528,0,.846,.056,.091,m.warm).rotation.z=.459
  }
  pack(frame);gilded(frame)
  dial.add(frame)
  tops.push(dial)
  if(b.links[j]){
   ring(base,0,.083,0,.623,.037,m.warm,20).rotation.x=PI/2
   for(let n of b.links[j]){
    const [ex,,ez]=cell(b,n)
    const length=Math.hypot(ex-x,ez-z)
    const line=group(g,x,.224+j*.001,z)
    line.rotation.y=Math.atan2(x-ex,z-ez)
    for(let t=.71;t<length-.56;t+=.258)box(line,0,0,-t,.037,.021,.141,m.gilt)
   }
  }
 }
 const receivers=[]
 for(let type=0;type<2;type++){
  let sockets=type?b.ports:b.emit
  for(let n=0;n<sockets.length;n++){
   const [u,v,c]=sockets[n]
   const [x,y,z]=lensPos(b,u,v)
   const source=group(g,x,y,z)
   const phi=u<0?PI/2:u>=b.n?-PI/2:v<0?0:PI
   source.rotation.y=phi
   const shine=lit[type?c:n]
   cyl(source,0,-.469,0,.441,.831,m.blue,8,.27)
   ring(source,0,-.461,0,.39,.027,m.gilt,8).rotation.x=PI/2
   oval(source,0,0,-.036,.441,.449,.309,m.brass,18)
   ring(source,0,0,.209,.361,.049,m.gilt,26)
   oval(source,0,0,.208,.352,.352,.094,m.lining,20)
   ring(source,0,0,.313,.283,.042,shine,24)
   if(type){
    const lens=oval(source,0,0,.316,.231,.231,.087,shine,16)
    lens.userData.dynamic=true
    receivers.push(lens)
   }else{
    oval(source,0,0,.314,.188,.188,.291,shine)
    for(let j of [-1,1])box(source,.136*j,.064,.501,.061,.041,.333,m.gilt).rotation.y=-j*.593
   }
  }
 }
 // The pedestals, tiles and markings form one static batch. Mirrors and
 // photodiodes are attached only after batching, so they can be animated.
 const rest=group(g.parent)
 for(const top of tops)rest.add(top)
 pack(g);gilded(g)
 for(const top of tops)g.add(top)
 rest.removeFromParent()
 return {g,tops,receivers,b}
}
function lights(o){
 const size=72
 const geo=new T.CylinderGeometry(1,1,1,8)
 const material=new T.MeshBasicMaterial({toneMapped:false})
 const core=new T.InstancedMesh(geo,material,size)
 const fog=new T.InstancedMesh(geo,new T.MeshBasicMaterial({transparent:true,opacity:.156,blending:T.AdditiveBlending,depthWrite:false}),size)
 const axis=V(0,1,0),temp=new T.Object3D()
 for(const m of [core,fog]){
  o.add(m);m.frustumCulled=false
  m.castShadow=m.receiveShadow=false
  m.instanceMatrix.setUsage(T.DynamicDrawUsage)
 }
 return (b,segments)=>{
  let i=0
  for(let [x0,z0,x1,z1,k]of segments){
   let a=V(...lensPos(b,x0,z0)),d=V(...lensPos(b,x1,z1)).sub(a)
   const len=d.length(),colour=C(pigments[k])
   temp.position.copy(a).addScaledVector(d,.5);temp.position.y+=k*.041
   temp.quaternion.setFromUnitVectors(axis,d.normalize())
   for(const m of [core,fog]){
    const r=m===core?.036:.126
    temp.scale.set(r,len,r);temp.updateMatrix()
    m.setMatrixAt(i,temp.matrix);m.setColorAt(i,colour)
   }
   if(++i>=size)break
  }
  for(const m of [core,fog]){
   m.count=i;m.instanceMatrix.needsUpdate=true
   if(m.instanceColor)m.instanceColor.needsUpdate=true
  }
 }
}
export function prismRoom(museum){
 const {hit,perch,m,rooms}=museum
 const o=group(rooms[2]),set=group(o)
 const [x,y,z]=settings[2].point
 const desk=monument(set,m,[x,y-.243,z],.998,m.blue)
 const board=group(desk,0,y+.016,0);board.rotation.x=-.224
 box(board,0,0,0,3.126,.297,1.101,m.lining,.073,2)
 hit(x,.68,z,3.116,1.36,1.147)
 for(let s of [-1,1]){
  rod(board,[-1.533,.139,s*.506],[1.533,.139,s*.506],.049,m.brass,9)
  cyl(desk,s*1.382,.61,0,.138,1.22,m.brass,12,.106)
  oval(board,s*1.196,.195,0,.176,.173,.176,m.brass)
  ring(board,s*1.196,.192,0,.181,.027,m.gilt,14).rotation.x=PI/2
 }
 const face=plaque(board,'ОПТИЧЕСКИЙ КАБИНЕТ',0,.161,0,1.811,.67,'#163556','#ffe2a5','I    /    II    /    III')
 face.rotation.x=-PI/2
 perch([x-1.153,1.405,z+.484],[x+1.153,1.405,z+.484],'Пульт призм')
 box(set,right,.099,-1.732,11.029,.198,11.029,m.lining,.053,1)
 hit(right,.097,-1.732,11.027,.194,11.027)
 for(const k of [-1,1]){
  box(set,right,.192,-1.732+5.416*k,10.853,.046,.09,m.gilt)
  box(set,right+5.416*k,.192,-1.732,.09,.046,10.853,m.gilt)
 }
 for(let j=0;j<3;j++){
  const stone=mat(pigments[j],.158,.396,{emissive:pigments[j],emissiveIntensity:.346})
  const arch=group(set,right+(j-1)*3.081,3.973,-10.217)
  ring(arch,0,0,0,1.142,.092,m.gilt,50)
  const gem=mesh(arch,new T.OctahedronGeometry(.961,0),stone)
  gem.scale.set(.611,1.164,.513)
  gem.rotation.y=.6
  rod(arch,[0,1.118,0],[0,9,0],.033,m.brass,8)
 }
 pack(set);gilded(set)
 const layers=[],show=lights(o)
 const blocks=displays.map(b=>{
  const list=[]
  for(const [x,z]of [...b.emit,...b.ports,...b.tiles]){
   const [u,,v]=lensPos(b,x,z)
   list.push(hit(u,-2.5,v,.687,1.307,.687))
  }
  return list
 })
 let step=-1,mask=-1,view,pattern
 museum.prisms=(dt,state)=>{
  if(!o.parent.visible||!state)return
  const n=Math.min(2,state.beam)
  const next=state.beam===3?state.finishMask:state.lenses
  if(step!==n||mask!==next){
   const fresh=step!==n
   step=n;mask=next
   if(fresh)blocks.forEach((list,k)=>{
    for(const box of list){
     box[1]=k===step?MY:MY-6
     box[4]=box[1]+1.307
    }
   })
   if(view)view.g.visible=false
   view=layers[step]??=stage(group(o),m,displays[step])
   view.g.visible=true
   const target=shine(view.b,mask)
   pattern=target.pattern
   show(view.b,target.segments)
   view.receivers.forEach((lamp,i)=>lamp.visible=target.touched[i])
   if(fresh)view.tops.forEach((q,i)=>q.rotation.y=pattern&1<<i?-PI/4:PI/4)
  }
  for(let [i,q]of view.tops.entries()){
   const t=pattern&1<<i?-PI/4:PI/4
   q.rotation.y=T.MathUtils.damp(q.rotation.y,t,22,dt)
  }
 }
}
