// Sculpted petioles, curling leaf blades, split philodendron leaves and flower clusters.
import * as T from 'three'
import {ao,block,box,C,canvasTex,cyl,flat,glow,grid,group,lathe,mat,mesh,mix,oval,pack,PI,pipe,plane,ring,rng,rod,stitch,TAU,tex,textured,tint,V} from './geo'
import {china,circ,curved,ease,grain,metal,profile,saturate,smooth,tile} from './details'

export function bladeMap(kind){
 return tile('leaf'+kind,(c,w,h)=>{
  const random=rng(8901+kind*17)
  const veins=kind===3?23:kind===2?15:kind===1?8:7
  const width=w/2
  const p=c.createImageData(w,h)
  const phase=x=>(1-x*.55),mid=(v)=>.5+.019*Math.sin(v*9)
  // A smooth midrib, arching lateral veins and tiny mottling of the cuticle.
  for(let y=0,i=0;y<h;y++){
   const v=1-y/h
   for(let x=0;x<w;x++){
    const s=x/w-.5,u=Math.abs(s)*2
    const branch=(v-u*(.14-.064*v)+.013*Math.sin(v*3+(s>0?2:0)))*veins
    const dist=Math.abs(branch-Math.round(branch))
    const fine=(Math.sin(branch*84+Math.sin(branch*16))*.5+.5)
    const leaf=.52+.15*v+.141*u+.077*Math.cos(branch*TAU+8*u*u*.2)+.045*fine+.062*(random()-.5)
    let f=leaf+.146*Math.exp(-dist*49)+.345*Math.exp(-Math.abs(s)*146)
    if(kind===3)f=leaf*.8+.13*Math.sin(s*148)+.115*Math.sin(s*67+v*8)+.16
    if(kind===4)f+=.28*smooth(1-4*Math.abs(u-.65+.066*Math.sin(v*17+Math.sin(v*9))))+.05*Math.cos(s*39+v*11)
    const brown=smooth((u-.91)*13)*.055+(random()>.995?.15:0)
    p.data[i++]=255*(f*.97+brown)
    p.data[i++]=255*(f*1.11-brown)
    p.data[i++]=255*(f*.89-brown)
    p.data[i++]=255
   }
  }
  c.putImageData(p,0,0)
  const dot=(x,y,r,s,color)=>{
   c.fillStyle=color;c.beginPath();c.ellipse(x,y,r,s,0,0,TAU);c.fill()
  }
  for(let i=0;i<210;i++){
   const u=random()*w,v=random()*h,r=random()*1.71+.42
   dot(u,v,r,r*(.63+random()*.9),'rgba(229,227,137,.16)')
  }
  for(let i=0;i<65;i++){
   let u=random()*w,v=random()*h,r=random()*2.3+.26
   dot(u,v,r,r*(.5+random()*.43),'rgba(66,19,6,.14)')
  }
  if(kind===1||kind===2){
   c.globalCompositeOperation='destination-out'
   const n=kind===1?7:13
   for(let side of [-1,1])for(let j=0;j<n;j++){
    let t=.125+j*.783/n+random()*.027
    const a=w*.5+side*w*(kind===1?.041+.126*random():.03+random()*.3)
    const b=w*.5+side*w*.553,d=b-a
    const y=h*(1-t),k=kind===1?.11:.06
    let base=h*(k*random()*.79+.011)
    let shape=(kind===1?1:.2)*(.47+random()*.53)
    c.fillStyle='#000'
    c.beginPath();c.moveTo(a,y)
    c.bezierCurveTo(a+d*.23,y-base*.55*shape,a+d*.58,y-base*.8,b,y-.112*h)
    c.lineTo(b,y-.112*h+base*.93*shape)
    c.bezierCurveTo(a+d*.59,y-base*.8+base*.74*shape,a+d*.2,y+base*.35*shape,a,y+3*shape)
    c.closePath();c.fill()
    if(kind===1&&j>0&&j<6)for(let n=0;n<1+random()*2;n++){
     const x=w*.5+side*w*(.05+.104*random())
     const v=y+(.018+.014*random())*h
     c.beginPath();c.ellipse(x,v,w*(.013+random()*.025),h*(.005+.013*random()),-side*.6,0,TAU);c.fill()
    }
   }
   c.globalCompositeOperation='source-over'
  }
 },384,640)
}
export function botany(){
 let leaves=new Map()
 return {
  stem:mat(0x556337,.9,0,{map:grain('speckle')}),
  bark:textured('wood_table_001',0xb79775,.83,.93),
  straw:mat(0xb0a54b,.69,.05,{map:grain('speckle')}),
  dry:mat(0x955125,.88,.03,{map:grain('speckle')}),
  leaf(kind=0){
   if(!leaves.has(kind)){
    const map=bladeMap(kind)
    const m=mat(0xffffff,.51,.015,{side:T.DoubleSide,map,vertexColors:true,alphaTest:kind===1||kind===2?.55:0,alphaToCoverage:true,emissive:0x182006,emissiveIntensity:.32})
    m.shadowSide=T.DoubleSide;leaves.set(kind,m)
   }
   return leaves.get(kind)
  }
 }
}
// Angle measured from local Z. The tip follows a bending arc in elevation.
export function blade(g,b,base,ang,len,width,start,fall,tone,kind=0,seed=.5,quality=1){
 let axis=V(Math.sin(ang),0,Math.cos(ang))
 let side=V(Math.cos(ang),0,-Math.sin(ang))
 let origin=V(...base)
 let rgb=C(tone)
 let twist=(seed-.5)*.94
 const n=quality>1?11:quality?7:3
 const q=quality>1?20:quality?13:7
 const shape=grid(n,q,(u,v)=>{
  const f=fall*v
  let z=fall!==0?(Math.sin(start)-Math.sin(start-f))/fall:v*Math.cos(start)
  let y=fall!==0?(Math.cos(start-f)-Math.cos(start))/fall:v*Math.sin(start)
  const w=2*u-1,k=Math.abs(w)
  const t=kind===1?Math.pow(Math.sin((.061+.938*v)*PI),.51)*(1.25-.63*v):kind===3?.31+.69*Math.sin(.27*PI+v*.73*PI):Math.pow(Math.max(.04,Math.sin((v*.966+.032)*PI)),kind===4?.67:.58)
  const edge=(kind===1?.29:kind===3?.16:.21)*width
  let span=(w*width*t)*(1+.027*Math.sin(v*27+14*seed))+Math.sin(v*3.7)*twist*.3*width
  let ripple=Math.sin(v*PI*6.3+seed*9+w)*width*.044*k
  let bend=edge*(Math.sin(k*2.35)-.69*k)-edge*.37*Math.cos(k*2.11)+ripple+twist*v*span
  if(kind===3)bend-=edge*k*.85
  let lateral=kind===1?-.27*(1-v)*k**.65*Math.max(1-v*3.1,0):.008*Math.abs(w)
  let dv=v*PI
  const p=origin.clone().addScaledVector(axis,len*(z+lateral)-bend*Math.sin(start-f)).addScaledVector(side,span)
  p.y+=len*y+bend*Math.cos(start-f)
  const c=rgb.clone().multiplyScalar((.57+v*.36)+.09*k+.026*Math.sin(dv*4+seed*7))
  return {p,uv:[u,v],c}
 },true)
 const leaf=mesh(g,shape,b.leaf(kind))
 if(!quality)leaf.castShadow=false
 return leaf
}
export function pot(g,x,y,z,r,h,shade,bowl=false){
 let clay=shade?.isMaterial?shade:china(shade)
 let a=bowl?.86:.72
 profile(g,x,y,z,[[0,0],[r*.62,0],[r*.72,h*.03],[r*a,h*.12],[r*.98,h*.84],[r,h*.94],[r*.99,h*.98],[r*.94,h],[r*.897,h*.965],[r*.884,h*.86],[0,h*.843]],clay,32)
 circ(g,x,y+h*.923,z,r*.996,r*.015,0xbb965d,34)
 circ(g,x,y+h*.112,z,r*a,r*.013,0x64432b,28)
 cyl(g,x,y+h*.891,z,r*.884,h*.04,0x41291b,29)
 ao(g,x,y,z,r*3.2,r*3.2,.62)
 return y+h*.91
}
export function broadPlant(g,b,x,y,z,h,r,next=rng(6),kind=1,count=11,{potColor=0x8b492f,quality=1}={}){
 const locals=group(g,x,y,z)
 let soil=pot(locals,0,0,0,r,r*1.48,potColor)
 let trunk=h-soil
 const rawPalette=kind===4?[0x9fbe4b,0x7ebe46,0x8dd248,0x6a9735]:[0x467833,0x74962f,0x559735,0x2f6d32,0x348246,0x457638]
 for(let i=0;i<count;i++){
  const f=(i+.9)/count,a=i*2.392+next()*.5
  let reach=(.28+next()*.125)*trunk*(1.25-f*.83)
  let end=[reach*Math.sin(a),soil+(.346+f*.536+next()*.056)*trunk,reach*Math.cos(a)]
  const root=[end[0]*.18,soil-.01,end[2]*.18]
  const elbow=[end[0]*.42,.56*(end[1]-soil)+soil,end[2]*.42]
  if(quality)curved(locals,[root,elbow,end],v=>trunk*(.0078-.0037*v),b.stem,8,6)
  else rod(locals,root,end,trunk*.006,b.stem,5,trunk*.003)
  const len=(.201+.135*next())*trunk*(1.27-.32*f)
  const color=rawPalette[Math.floor(next()*rawPalette.length)]
  const angle=-.37+.96*f+.25*next()
  blade(locals,b,end,a,len,(kind===1?.421:kind===2?.155:.252)*len,angle,(1.08+.32*next()),color,kind,next(),quality)
 }
 return locals
}
export function ficus(g,b,x,y,z,h,r,next=rng(681),quality=1,potColor=0x9f643c){
 const p=group(g,x,y,z)
 const soil=pot(p,0,0,0,r,r*1.44,potColor)
 let t=h-soil
 for(let j=0;j<3;j++){
  const a=j*TAU/3+next()*.35
  const top=[t*.16*Math.cos(a),soil+t*(.95-j*.14),t*.16*Math.sin(a)]
  const mid=[.36*top[0],soil+t*.36,.29*top[2]]
  curved(p,[[0,soil-.02,0],mid,top],v=>.011*t*(1-.68*v),b.bark,10,7)
  for(let i=0;i<16;i++){
   const v=.16+i/19.4,phi=i*2.39+j*.42,len=(.124+.059*next())*t
   const pos=[top[0]*v,soil+(top[1]-soil)*v,top[2]*v]
   const end=[pos[0]+Math.cos(phi)*len*.27,pos[1]+len*.16,pos[2]+Math.sin(phi)*len*.27]
   rod(p,pos,end,len*.017,b.stem,5)
   blade(p,b,end,PI*.5-phi,len,len*.217,.79+next()*.37,1.2+next()*.83,[0x38753b,0x659a39,0x408e46,0x336e37,0x91b74a][(next()*5)|0],0,next(),quality)
  }
 }
 return p
}
export function frond(g,b,origin,angle,len,start,fall,color,next=rng(9),n=17,quality=0){
 const forward=V(Math.sin(angle),0,Math.cos(angle)),right=V(Math.cos(angle),0,-Math.sin(angle))
 const base=V(...origin)
 const along=v=>{
  const z=(Math.sin(start)-Math.sin(start-fall*v))/fall
  const y=(Math.cos(start-fall*v)-Math.cos(start))/fall
  const p=base.clone().addScaledVector(forward,z*len)
  p.y+=y*len
  return p
 }
 let ps=[]
 for(let i=0;i<=7;i++)ps.push(along(i/7).toArray())
 curved(g,ps,v=>len*(.008-.0075*v),b.stem,9,5)
 const mat=b.leaf(3),rgb=C(color)
 for(let a of [-1,1]){
  for(let i=0;i<n;i++){
   const v=.11+.871*(i+next()*.18)/n
   const p=along(v),f=Math.sin((v*.961+.019)*PI)**.67
   let wb=(.039+next()*.031)*len*(15/n)
   const l=len*(.05+.13*f)*(.9+.22*next())
   const t=start-v*fall
   const sweep=.28+v*.53
   const droop=.39+next()*.34
   const baseC=rgb.clone().multiplyScalar(.62+next()*.43)
   const geometry=grid(quality?2:1,quality?5:3,(u,k)=>{
    const w=(u-.5)*wb*Math.pow(Math.sin((.025+k*.95)*PI),.36)
    const z=l*k*sweep+w
    const tip=p.clone().addScaledVector(right,a*k*l).addScaledVector(forward,z*Math.cos(t))
    tip.y+=Math.sin(t)*z+(.525*k-droop*k*k*1.43)*l-.19*Math.abs(w)
    const c=baseC.clone().multiplyScalar(.53+k*.63)
    return {p:tip,uv:[u,k],c}
   },a===1)
   let o=mesh(g,geometry,mat)
   if(!quality)o.castShadow=false
  }
 }
}
export function palm(g,b,x,y,z,h,r,next=rng(663),quality=0,potted=false){
 const p=group(g,x,y,z)
 let soil=potted?pot(p,0,0,0,r*3.71,r*5.51,0xa05635):0
 let lean=(next()-.5)*.244*h,leanZ=(next()-.5)*.176*h
 let height=h-soil
 const center=v=>[lean*(1-(1-v)**1.6),soil+height*v,leanZ*v*v]
 const trunk=stitch(grid(quality?10:7,quality?51:18,(u,v,i,j)=>{
  let [x,y,z]=center(v),t=u*TAU
  let rad=r*(1-.28*v+.14*(j%2)+.39*Math.exp(-v*17)+.45*Math.exp((v-1)*19))
  return {p:[x+Math.cos(t)*rad,y,z+Math.sin(t)*rad],uv:[u,v*5]}
 },true),quality?10:7,quality?51:18)
 mesh(p,trunk,b.bark)
 let end=center(1)
 p.userData.tip=[x+end[0],y+end[1],z+end[2]]
 if(quality){
  for(let i=0;i<15;i++){
   let v=.22+i/19.5,[x,y,z]=center(v)
   circ(p,x,y,z,r*(1-.22*v),r*.069,b.dry,10)
  }
 }
 for(let i=0;i<(quality?13:10);i++){
  const a=i*2.39+next()*.16
  let alpha=(i%3)*.51+.18
  const len=h*(.317+next()*.176)*(potted?.9:1)
  const opts=[0x777d23,0x688737,0x63913b,0x4f8838,0x92aa46,0x58832d]
  const color=opts[Math.floor(next()*opts.length)]
  if(quality||h>5)frond(p,b,end,a,len,alpha,1.6+next()*.62,color,next,quality?16:11,quality)
  else blade(p,b,end,a,len,len*.115,alpha,1.48+next()*.47,color,2,next(),0)
 }
 return p
}
export function flowers(g,b,x,y,z,size,next=rng(862),shade=0xf394a5,potColor=0x3d747d){
 const p=group(g,x,y,z)
 const soil=pot(p,0,0,0,size*.216,size*.371,potColor)
 let pale=C(shade).lerp(C(0xfff0df),.32)
 const silk=mat(0xffffff,.43,.015,{side:T.DoubleSide,vertexColors:true,emissive:shade,emissiveIntensity:.066,map:grain('silk')})
 for(let i=0;i<11;i++){
  const a=i*2.4+next()*.46,len=size*(.266+next()*.114)
  blade(p,b,[0,soil,0],a,len,len*.23,.61+next()*.52,1.4+next()*.6,i%2?0x54882a:0x43863a,0,next(),1)
 }
 for(let j=0;j<3;j++){
  const angle=TAU*j/3+.2*(next()-.5)
  const dx=.292*size*Math.cos(angle),dz=.292*size*Math.sin(angle)
  const h=size*(.57+next()*.23)
  let stem=new T.CatmullRomCurve3([V(0,soil,0),V(dx*.38,soil+h*.55,dz*.135),V(dx*.62,soil+h*.912,dz*.516),V(dx,soil+h,dz)])
  mesh(p,new T.TubeGeometry(stem,13,size*.0046,5,false),b.stem)
  const count=3+(j%2)
  for(let i=0;i<count;i++){
   const v=.581+(i/count)*.41
   const a=stem.getPoint(v),fl=i%2?1:-1
   const q=a.clone().add(V(fl*size*.083,size*.043,size*.073))
   rod(p,a,q,size*.0043,b.stem,5)
   const bud=group(p,q.x,q.y,q.z)
   bud.rotation.set(-.37-next()*.34,fl*(.1+next()*.69),next()*.37)
   const r=size*(.096-.035*i/count)
   for(let l=0;l<5;l++){
    const ang=l*TAU/5
    const j=group(bud);j.rotation.z=ang
    const wide=(l===1||l===4)
    const geom=grid(4,6,(u,v)=>{
     const span=(u-.5)*r*(wide?1.13:.76)*Math.sin(PI*v)**.49
     const c=C(0xb92952).lerp(pale,smooth(v*1.6)).multiplyScalar(1-Math.abs(u-.5)*.21)
     return {p:[span,r*v,(wide?.28*v:0)*r+.13*r*Math.sin(v*PI)+span*span*1.1/r],c}
    })
    mesh(j,geom,silk)
   }
   oval(bud,0,-r*.135,r*.281,r*.266,r*.217,r*.17,0xc93556,10)
   oval(bud,0,0,r*.361,r*.108,r*.139,r*.129,0xeab742,10)
  }
  let tip=stem.getPoint(1)
  oval(p,tip.x,tip.y,tip.z,size*.028,size*.028,size*.041,pale,10)
 }
 return p
}
export function trailing(g,b,x,y,z,r,next=rng(119),shade=0xae6a48,n=7){
 const h=pot(g,x,y,z,r,r*1.55,shade)
 for(let i=0;i<n;i++){
  let a=TAU*i/n,d=r*(1.08+next()*.68),dx=Math.cos(a)*d,dz=Math.sin(a)*d
  const drop=r*(1.3+next()*2.54)
  const stem=new T.CatmullRomCurve3([V(x,h,z),V(x+.64*dx,h+.52*r,z+dz*.68),V(x+dx,h,z+dz),V(x+dx*1.09,h-drop*.46,z+dz*.99),V(x+dx*.97,h-drop,z+dz)])
  mesh(g,new T.TubeGeometry(stem,11,r*.033,5,false),b.stem)
  for(let j=0;j<10;j++){
   let point=stem.getPoint((j+.4)/10),l=r*(.61+.346*next())
   blade(g,b,point.toArray(),PI/2-a+(j%2?1:-1)*.7,l,l*.39,.56-j*.126,.96,j%2?0x679e4c:0x95bc52,4,next(),0)
  }
 }
}
export function twig(w,id,b,next=rng(835)){
 const g=group(w.live,...id.pos)
 let trunk=b.dry
 let path=[[-.136,0,-.037],[-.043,.019,-.018],[.087,.022,.04],[.152,.034,.06]]
 curved(g,path,v=>.0075-.0042*v,trunk,10,7)
 curved(g,[[.029,.025,.012],[.046,.05,-.015],[.062,.08,-.065]],v=>.005-.003*v,trunk,6,5)
 blade(g,b,[.054,.066,-.051],2.52,.08,.018,.39,.56,0x90bc34,0,.78,1)
 blade(g,b,[.12,.027,.048],1.26,.09,.021,.27,.66,0xa6c944,0,.26,1)
 let spark=glow(g,.036,.037,-.03,.25,0xfcce55,.25)
 pack(g)
 ;(w.pickups??={})[id.id]=g
 w.tick((t,dt,s)=>{
  g.visible=!s.twigs.includes(id.id)&&!s.freight?.[id.id]
  spark.material.opacity=.21+.15*Math.sin(t*3)
 })
}
