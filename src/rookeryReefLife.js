import * as T from 'three'
import {V,PI,TAU,C,grid,mesh,mat,group,oval,pipe,rod,pack,ao,mix,rng,tint,flat,tex,canvasTex,plane} from './geo'
import {clamp,relative,surface,smooth,shade,ease,rotate,SEA,netX,Z,reefHeight,horizontal} from './rookeryRules'
import {painted,rayPaint} from './rookeryAtlas'
const {sin,cos,pow,abs}=Math

function wingShape(u,v,top){
 const s=2*u-1,x=abs(s),b=sin(PI*v)
 const tip=pow(x,2.38)
 const fore=-.408+.123*pow(x,.52)+.389*tip
 const aft=.408-.193*x-.118*tip
 const z=mix(fore,aft,v)
 const ridge=Math.max(0,1-pow(x,1.56))
 const spine=.097*Math.exp(-32*s*s)
 const r=(.044*ridge+spine)*pow(b,.667)
 const y=(top?r:-.625*r)-.015*tip-.021*pow(2*v-1,4)
 return {p:[s*(.621+.027*sin(v*PI)),y,z],uv:[u,1-v]}
}
function flex(root,top,skin){
 const width=42,height=15
 const geo=grid(width,height,(u,v)=>wingShape(u,v,top),top)
 const o=mesh(root,geo,skin)
 o.castShadow=false
 geo.computeBoundingSphere();geo.boundingSphere.radius+=.35
 const pos=geo.attributes.position,p=pos.array.slice()
 const w=Array.from({length:width+1},(_,i)=>Math.abs(i*2/width-1))
 return (phase,load,sway)=>{
  for(let i=0;i<=width;i++){
   const x=w[i],root=smooth((x-.1)/.9),side=i<width/2?-1:1
   const beat=phase-2.04*x
   const high=root*(load*sin(beat)-.031)+sway*x*.034*side
   const span=.142*root*abs(high)
   for(let j=0;j<=height;j++){
    const k=3*((width+1)*j+i),twist=root*cos(beat)*(j/height-.47)*load*.673
    pos.array[k]=p[k]-span*side
    pos.array[k+1]=p[k+1]+high-twist
   }
  }
  pos.needsUpdate=true
  geo.computeVertexNormals()
 }
}
function rayDisc(g){
 const m=group(g),c=mat(0x415558,.417),sand=mat(0xc3caba,.421)
 const black=mat(0x112427,.245)
 oval(m,0,.009,-.281,.119,.074,.142,c,21)
 oval(m,0,-.013,-.367,.091,.044,.095,sand,20)
 oval(m,0,-.001,-.361,.093,.044,.092,c,20)
 for(const s of [-1,1]){
  const eye=oval(m,s*.083,.048,-.272,.027,.035,.035,c,15)
  eye.rotation.z=s*.398
  oval(m,s*.098,.055,-.282,.019,.018,.021,black,13)
  oval(m,s*.108,.063,-.291,.005,.006,.007,0xd3e2ca,9)
  oval(m,s*.085,.054,-.218,.023,.011,.029,black,14)
  pipe(m,[[s*.069,.053,-.193],[s*.078,.069,-.177],[s*.089,.057,-.184],[s*.099,.057,-.203]],.0043,sand,8,5)
  for(let i=0;i<5;i++){
   const z=-.239+i*.045
   const p=oval(m,s*.119,-.052,z,.028,.004,.0067,0x5f6557,10)
   p.rotation.y=-s*.217
  }
 }
 for(let i=0;i<2;i++)oval(m,0,.083-i*.026,.278+i*.069,.018,.041,.086,c,12).rotation.x=.459
 pack(m)
 const tail=group(g)
 const parts=[]
 let prev=tail
 for(let i=0;i<4;i++){
  const p=group(prev,0,i===0?.009:0,i===0?.331:.267)
  rod(p,[0,0,-.016],[0,-.002,.274],.026-i*.0054,c,9,.0204-i*.0055)
  parts.push(p);prev=p
 }
 return parts
}
export function ray(parent,seed=0){
 const root=group(parent),parts=rayDisc(root)
 const m=painted(rayPaint(),[0xf5ffff,0xbdffdf,0xe3deff,0xffffbc,0xc3e6ff,0xffdac4][seed%6],.382)
 const top=flex(root,true,m),bottom=flex(root,false,mat(0xd0d5c6,.4))
 let step=seed*1.35,heading=0
 root.visible=false
 return {root,pose(v,dt,t){
  const first=!root.visible||root.position.distanceToSquared(V(...v.q))>2.34
  root.visible=!v.gone
  if(!root.visible)return
  if(first){root.position.fromArray(v.q);heading=v.yaw}
  else{
   root.position.lerp(V(...v.q),1-Math.exp(-dt*29))
   heading=rotate(heading,v.yaw,dt,27)
  }
  const pace=clamp(Math.abs(v.speed||0)/1.372),yaw=clamp(v.w||0,-2,2)
  step+=dt*(2.089+pace*3.415)
  root.rotation.set(.013+.022*sin(step+.283),heading,-yaw*.049,'YXZ')
  const load=.09+.116*pace
  top(step,load,yaw);bottom(step,load,yaw)
  for(let i=0;i<parts.length;i++){
   parts[i].rotation.y=.117*sin(step*.774-.683*i)-yaw*(.174-.025*i)
   parts[i].rotation.x=.047*cos(step*.668-.771*i)+.053
  }
 }}
}
function speckle(g){
 const t=tex('moonwatch/crab',()=>canvasTex(324,324,(c,w,h)=>{
  const next=rng(343)
  c.fillStyle='#ffebc4';c.fillRect(0,0,w,h)
  for(let i=0;i<1640;i++){
   const r=.82+next()**4*16,x=w*next(),y=h*next()
   const grad=c.createRadialGradient(x,y,0,x,y,r)
   grad.addColorStop(0,i%3?'#5c32257e':'#fdfbad84');grad.addColorStop(1,'#ffefe900')
   c.fillStyle=grad;c.fillRect(x-r,y-r,2*r,2*r)
  }
 }))
 pack(g)
 for(const o of g.children)if(o.material?.vertexColors){
  o.material.map=t;o.material.roughness=.532;o.material.metalness=.069
 }
}
function clawLobe(g,a,b,c,r,color){
 const path=new T.CatmullRomCurve3([V(...a),V(...b),V(...c)]),f=path.computeFrenetFrames(12,false)
 const shape=grid(9,12,(u,v,i,j)=>{
  const width=r*(1.021-v**1.65)
  const p=path.getPointAt(v).addScaledVector(f.normals[j],sin(TAU*u)*width).addScaledVector(f.binormals[j],cos(TAU*u)*width*.697)
  return {p,c:tint(color,0xf6d5aa,shade(.592,.947,v))}
 })
 mesh(g,shape,mat(0xffffff,.486,.11,{side:T.DoubleSide,vertexColors:true}))
}
function pinch(side,root,big){
 const shoulder=group(root,side*.084,.065,-.047),s=big?1.13:.854
 shoulder.scale.setScalar(s)
 const rust=0xad4525,ivory=0xe7b680
 rod(shoulder,[0,0,0],[side*.044,.006,-.047],.021,rust,11,.026)
 rod(shoulder,[side*.044,.006,-.047],[side*.029,.038,-.099],.023,0xd46a35,11,.025)
 oval(shoulder,side*.021,.053,-.117,.038,.045,.055,0xad4627,16).rotation.x=.387
 clawLobe(shoulder,[side*.021,.031,-.135],[side*.012,.029,-.184],[-side*.002,.058,-.223],.025,0xd95623)
 for(let i=0;i<4;i++)oval(shoulder,side*(.015+.009*i),.093-i*.002,-.122+i*.005,.0046,.005,.006,0xef9763,7)
 speckle(shoulder)
 const jaw=group(shoulder,side*.013,.076,-.131)
 clawLobe(jaw,[0,0,0],[side*.002,.011,-.051],[-side*.011,-.02,-.093],.021,0xc34823)
 speckle(jaw)
 return {arm:shoulder,jaw}
}
export function shoreCrab(parent,seed=1){
 const root=group(parent),body=group(root),legs=[],pincers=[]
 const carapace=grid(28,13,(u,v)=>{
  const a=u*TAU,r=v
  const x=sin(a)*r,z=-cos(a)*r
  const w=(.113-.019*z-.028*z*z)*(1+.019*pow(v,5)*sin(a*23))
  const y=.068+.058*Math.sqrt(1-v*v)+.016*Math.cos(a)*r+.005*sin(4*a)*cos(v*10)
  const tone=tint(0x9d361f,0xe27d43,.426+.233*sin(9*a)*cos(v*34)+.18*Math.cos(4*a-7*v))
  return {p:[w*x,y,.086*z],c:tone}
 })
 mesh(body,carapace,mat(0xffffff,.531,.011,{vertexColors:true,side:T.DoubleSide}))
 oval(body,0,.058,0,.102,.034,.084,0xd97f45,16)
 oval(body,0,.054,-.059,.063,.022,.028,0xe1ad77,15)
 const next=rng(seed*117+974)
 for(const s of [-1,1]){
  rod(body,[s*.042,.088,-.049],[s*.048,.143,-.078],.011,0xcc683c,9,.007)
  oval(body,s*.048,.145,-.079,.012,.015,.013,0x111815,11)
  oval(body,s*.051,.148,-.088,.004,.005,.004,0xf0ffdb,8)
  for(let i=0;i<7;i++){
   const t=i/7,z=-.041+.078*t
   const x=.033+.041*next()
   const y=.065+.053*Math.sqrt(Math.max(.02,1-(z/.086)**2-(x/.114)**2))-.2*z
   oval(body,s*x,y+.003,z,.007,.004,.01,next()>.5?0x90472d:0xf9bc69,7)
  }
  pipe(body,[[s*.016,.093,-.059],[s*.029,.119,-.107],[s*.057,.126,-.138]],.0015,0xc05c36,6,4)
 }
 speckle(body)
 for(const s of [-1,1]){
  for(let i=0;i<4;i++){
   const leg=group(root,s*.079,.061,-.023+.026*i)
   const z=(i-1.42)*.045
   const a=[0,0,0],b=[s*.073,.034,z*.575],c=[s*.092,-.002,z*.823],d=[s*.113,-.058,z]
   rod(leg,a,b,.012,0xbb5530,8,.014);oval(leg,...b,.015,.014,.017,0x8c321e,9)
   rod(leg,b,c,.013,0xe07736,8,.009);rod(leg,c,d,.0092,0xdf9457,8,.003)
   rod(leg,[s*.108,-.046,z*.97],d,.0054,0x4e2e1f,7,.0017)
   speckle(leg);legs.push({leg,i,s})
  }
  pincers.push({s,...pinch(s,root,(seed%2===0)===(s>0))})
 }
 const shadow=ao(parent,0,.005,0,.477,.39,.697)
 let step=seed
 root.visible=false
 return {root,shadow,pose(v,t,dt){
  const q=v.q,first=!root.visible||root.position.distanceToSquared(V(...q))>.719
  root.visible=shadow.visible=!v.gone
  if(!root.visible)return
  if(first){root.position.fromArray(q);root.rotation.y=v.yaw}
  else root.position.lerp(V(...q),1-Math.exp(-dt*27))
  const bearing=rotate(root.rotation.y,v.yaw,dt,13)
  const level=(x,z)=>{const p=relative(q,bearing,x,0,z);return surface(p[0],p[2])}
  root.rotation.set(clamp(Math.atan2(level(0,.098)-level(0,-.098),.196),-.521,.521),bearing,
    clamp(Math.atan2(level(.136,0)-level(-.136,0),.272),-.521,.521),'YXZ')
  const hop=v.hop||0
  root.position.y=q[1]+hop*.193
  const pace=clamp(v.speed||0),excited=v.alert||0
  step+=dt*(3.28+pace*21)
  body.position.y=sin(t*3.81+seed)*.002+pace*.012*Math.abs(cos(step))
  shadow.position.set(q[0],q[1]+.006,q[2]);shadow.material.opacity=.72-.466*hop
  shadow.rotation.copy(root.rotation);shadow.rotateX(-PI/2)
  body.rotation.z=.049*sin(step)*pace
  for(const {leg,i,s} of legs){
   const f=step+(i%2===0?PI:0)+(s<0?PI:0)
   leg.rotation.y=.398*pace*sin(f)
   leg.rotation.z=s*.247*pace*Math.max(0,cos(f))
  }
  for(const {s,arm,jaw} of pincers){
   const dance=sin(t*(excited?11.684:2.679)+s*1.795)
   arm.rotation.x=.066+.114*dance+.861*excited+.213*hop
   arm.rotation.y=s*(.088-.274*excited+.133*sin(t*3.013+seed))
   jaw.rotation.x=.231+.178*dance+.29*excited
  }
 }}
}

// Schools bend around the bird and the ray without sending per-fish packets.
export function school(parent){
 const next=rng(73138)
 const shape=group()
 const body=new T.MeshStandardMaterial({roughness:.381,metalness:.163,side:T.DoubleSide,vertexColors:true})
 const fish=grid(10,12,(u,v)=>{
  const a=u*TAU
  const p=Math.sin(v*PI)**.87
  const r=.021+.114*p+.061*shade(.735,1,v)
  const f=.149+.167*p+.024*sin(v*28)
  const light=cos(a)
  let c=tint(0x314955,0xd4e7d9,.61-.34*light)
  if(sin(v*31)>.419&&v>.174&&light>-.55)c.multiplyScalar(.36)
  return {p:[sin(a)*r,cos(a)*p*f,(v-.5)*.947],c}
 },true)
 const tail=grid(1,2,(u,v)=>{
  const z=.41+u*(.108+.153*abs(v-.5)*2)
  return {p:[.013*sin(v*5),(v-.5)*(.22+.39*u),z],c:tint(0xecd07c,0x684d27,u)}
 })
 mesh(shape,fish,body);mesh(shape,tail,body);pack(shape)
 const rows=Array.from({length:64},(_,i)=>({k:i%4,a:next()*TAU,r:.27+next()*1.08,h:-.017+.179*next(),scale:.078+next()*.135,drift:.316+next()*.43}))
 const groupFish=new T.InstancedMesh(shape.children.find(o=>o.isMesh).geometry,body,rows.length)
 const tmp=new T.Object3D()
 groupFish.frustumCulled=false;groupFish.castShadow=false;groupFish.receiveShadow=true
 parent.add(groupFish)
 for(let i=0;i<rows.length;i++)groupFish.setColorAt(i,C([0x92e4e6,0xf5c05e,0xe98858,0xb4e1f4][rows[i].k]))
 return {
  update(t,q){
   for(let i=0;i<rows.length;i++){
    const {k,a,r,h,scale,drift}=rows[i]
    const b=a+t*drift
    const x0=-21.163+2.688*k+.694*sin(t*.211+k)
    const z0=Z+(k%2?1:-1)*1.933+sin(t*.386+k)*1.42
    let x=x0+r*cos(b),z=z0+r*.78*sin(b)
    if(q&&q[1]<1.1){
     const d=Math.hypot(x-q[0],z-q[2])
     if(d<1){
      x+=(x-q[0])*(1-d)*2.1
      z+=(z-q[2])*(1-d)*2.1
     }
    }
    const hide=reefHeight(x,z)>h-.067
    tmp.position.set(x,h+.014*sin(t*4.74+i),z)
    tmp.rotation.set(.123*cos(t*4.16+i),Math.atan2(-sin(b),.78*cos(b))+.176*sin(t*15.3+i),.129)
    tmp.scale.setScalar(hide?.0001:scale);tmp.updateMatrix()
    groupFish.setMatrixAt(i,tmp.matrix)
   }
   groupFish.instanceMatrix.needsUpdate=true
  },
  dispose(){groupFish.dispose()}
 }
}
