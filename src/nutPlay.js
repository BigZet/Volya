import * as T from 'three'
import {V,PI,TAU,group,mat,mesh,oval} from './geo'
import {billPoint,grasp} from './care'

const {sin,cos,min,max,abs}=Math
const {smoothstep:s,clamp}=T.MathUtils
const envelope=(t,a,b,c,d)=>s(t,a,b)*(1-s(t,c,d))
const tap=(t,start,length)=>sin(PI*clamp((t-start)/length,0,1))**2
const radius=[.0193,.0136,.0105,.017,.0178,.0196]
const phaseA=.749,phaseB=1.189,phaseC=1.452,phaseD=1.95,split=2.677
const mouth=V(),point=V()

export function nutPlay(a,t,fly,walk,wall,launch){
 const stamp=a.actions.juggle
 const age=t-stamp
 const blocked=fly||walk||wall>.04||launch>.016||a.duet||a.care
 if(Number.isFinite(stamp)&&stamp!==a.lastNut&&age>=0){
  a.lastNut=stamp
  if(!blocked&&age<3.4){
   const x=a.obj?.position?.x||0
   const side=((Math.trunc(x*8)+a.b)%2)?1:-1
   a.nut={stamp,side,r:radius[a.b],last:V(),start:V(),burst:V(),pad:V()}
  }
 }
 const n=a.nut
 if(!n)return
 if(blocked||age<0||age>3.4||Object.values(a.actions).some(when=>when>stamp&&when<=t)){
   if(a.nutProp)a.nutProp.root.visible=false
   a.nut=null
   return
 }
 const l=n.side
 n.age=age
 n.focus=envelope(age,.003,.149,2.978,3.349)
 n.size=envelope(age,.221,.33,2.799,3.044)
 const first=envelope(age,.622,.981,1.015,1.282)
 const second=envelope(age,1.311,1.72,1.758,2.061)
 n.toss=first+second
 n.draw=tap(age,.426,.282)+tap(age,1.143,.223)
 n.drop=tap(age,.008,.446)
 n.lunge=tap(age,.592,.276)+tap(age,1.306,.274)
 n.take=tap(age,1.131,.217)+tap(age,1.866,.269)
 n.chomp=envelope(age,2.192,2.36,2.716,2.865)*(.5+.5*cos(age*32.86))
 n.snap=tap(age,2.586,.189)
 n.chew=envelope(age,2.049,2.373,2.778,3.031)
 n.lift=a.b===2||a.b===5?0:envelope(age,1.991,2.382,2.717,3.064)
 n.finish=tap(age,2.803,.526)
 n.gape=.174*n.drop+.294*n.lunge+.331*n.take+.126*n.chomp+.135*n.chew+.187*n.snap+.072*n.finish+.032*n.size
 n.cover=max(.624*n.drop,.468*n.take,.918*n.snap,.631*n.finish)
 n.sideTurn=l*(.116*(first-second)-.313*n.lift-.071*n.draw)
 n.arc=age>=phaseA&&age<=phaseB?1:age>=phaseC&&age<=phaseD?2:0
 n.time=n.arc===1?(age-phaseA)/(phaseB-phaseA):n.arc===2?(age-phaseC)/(phaseD-phaseC):0
 return n
}
export function tossPose(a,m,n){
 const l=n.side
 m.nod+=-.414*n.drop-.237*n.draw+.666*n.toss+.184*n.lunge-.244*n.take-.693*n.lift-.094*n.chomp+.194*n.snap+.381*n.finish
 m.tilt+=l*(.073*n.lunge-.116*n.take-.204*n.chew+.097*n.finish)
 m.stow+=.614*l*n.lift
 m.rock+=l*(.097*n.lift-.035*n.take)
 m.rise+=-.046*n.drop-.037*n.draw+.032*n.lunge-.029*n.take+.013*n.finish
 m.puff+=.194*n.take+.348*n.snap
 if(n.lift>.001){
   const leg=m.legs[l>0?1:0]
   leg.hold=n.lift
   leg.loadRadius=.77*n.r
   leg.pinned=false
   leg.curl=max(leg.curl,n.lift*.962)
 }
 for(let i=0;i<2;i++){
   const k=i?1:-1,w=m.wings[i]
   w.raise=max(w.raise,(.084*n.take+.116*n.lunge+.109*n.snap)*(l===k?.728:1.291))
   w.puff+=.163*n.lunge+.144*n.take+.198*n.snap
 }
}

// Two continuous, ribbed shell halves. The smoother inner surface doubles
// back to the lip so the open shell is watertight when it tumbles.
function husk(sign){
 const vertices=[],colors=[],faces=[]
 const detail=32,sections=28
 const dark=new T.Color(0x71401d),light=new T.Color(0xd99b58),line=new T.Color(0xf0c689)
 const color=new T.Color()
 for(let layer=0;layer<=1;layer++){
   for(let j=0;j<=detail;j++)for(let i=0;i<=sections;i++){
    const u=j/detail,v=i/sections
    const a=PI*u,b=PI*v
    const seam=1-s(min(v,1-v),0,.085)
    const waves=cos(17.88*b+1.663*sin(8*a+3*b)+.904*sin(23*a+7*b))
    const fold=cos(10*b+1.42*sin(14*a+.632*b))
    const grain=sin(31*b+13*a)*sin(29*a+5*b)
    const r=sin(a)*(.969+.047*seam+.065*cos(a)-.011*sin(3*b))
    const profile=r*(layer?.863:1+.018*waves+.021*fold+.012*grain-.061*max(0,waves)**4)
    vertices.push(sign*(.863*profile*sin(b)+.0065*layer),1.134*cos(a)*(layer?.912:1),profile*cos(b))
    const tint=.709+.132*fold-.396*max(0,waves)**3+.148*grain
    if(layer)color.copy(line).lerp(light,.179-.076*waves)
    else color.copy(dark).lerp(light,tint).lerp(line,.726*seam)
    colors.push(color.r,color.g,color.b)
    const index=vertices.length/3-1
    const x=index-sections-1
    if(i>0&&j>0)faces.push(x-1,index-1,x,x,index-1,index)
    if(layer&&j>0&&(i===0||i===sections)){
     const half=(detail+1)*(sections+1)
     faces.push(index-half,index,x-half,x-half,index,x)
    }
   }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setIndex(faces);g.computeVertexNormals()
 return g
}
function nutModel(parent,metal){
 const root=group(parent),shell=group(root),hulls=[],core=group(root)
 if(metal){
   // The pipe bird juggles a hex nut.
   const gasket=new T.Shape()
   for(let i=0;i<=6;i++){
     const a=TAU*i/6
     gasket[i?'lineTo':'moveTo'](cos(a),sin(a))
   }
   const hole=new T.Path()
   hole.absarc(0,0,.512,0,TAU,true)
   gasket.holes.push(hole)
   const steel=mat(0xc8ced5,.304,.821)
   const piece=new T.ExtrudeGeometry(gasket,{depth:.684,bevelSegments:2,bevelSize:.069,bevelThickness:.077,curveSegments:18})
   piece.translate(0,0,-.342)
   mesh(shell,piece,steel)
   for(let i=-1;i<=1;i++)mesh(shell,new T.TorusGeometry(.511,.044,5,32),steel,0,0,i*.197)
 }else{
   const material=mat(0xffffff,.834,0,{side:T.DoubleSide,vertexColors:true})
   for(const k of [-1,1])hulls.push(mesh(shell,husk(k),material))
   const flesh=mat(0xe9c68e,.814)
   for(const k of [-1,1])oval(core,k*.288,0,0,.453,.877,.653,flesh,11)
 }
 return {root,shell,hulls,core}
}
function toss(n,position){
 if(!n.arc){n.previous=0;position.copy(mouth);return 0}
 if(n.previous!==n.arc){
   n.previous=n.arc
   const release=n.arc===1?phaseA:phaseC
   const alpha=n.found&&n.age>n.at?clamp((release-n.at)/(n.age-n.at),0,1):1
   n.start.copy(n.last).lerp(mouth,alpha)
 }
 // Constant acceleration between release and catch. A small inward
 // sweep aligns the landing point with the moving lower mandible.
 const u=n.time,k=n.arc===1?1:-1
 const dt=k>0?phaseB-phaseA:phaseD-phaseC
 const hat=4*u*(1-u)
 position.copy(n.start).lerp(mouth,u)
 position.y+=4.905*dt*dt*u*(1-u)
 position.x+=k*n.side*hat*n.r*1.927
 position.z-=hat*n.r*2.581
 return k*TAU*(k>0?1:2)*u
}
function crack(n,prop,metal){
 const elapsed=n.age-split
 const {shell,hulls,core}=prop
 if(!n.cracked){
   n.cracked=true
   n.burst.copy(n.found?n.last:mouth)
 }
 const r=n.r
 const y=.476*elapsed-4.905*elapsed**2
 const land=n.burst.y+y<0
 shell.position.copy(n.burst)
 shell.position.y=max(.77*r,n.burst.y+y)
 shell.position.z-=elapsed*.26
 const span=min(.371,elapsed)
 const decay=1-s(elapsed,.333,.528)
 shell.scale.setScalar(r*decay)
 shell.rotation.set(.16,-.316*n.side,.136)
 if(metal){
   shell.rotation.y+=10.4*elapsed
   shell.rotation.x-=18.62*elapsed
   shell.position.x+=n.side*.312*span
 }else for(let i=0;i<hulls.length;i++){
   const k=i?1:-1,h=hulls[i]
   h.position.set(k*.527*span/r,.06*k*span/r,-k*.172*span/r)
   h.rotation.set(-elapsed*(k>0?14.12:9.66),k*3.86*span,-k*span*6.37)
 }
 if(land)shell.position.y+=r*.48*abs(sin(span*52.5))
 shell.visible=decay>.002
 core.position.copy(mouth)
 core.scale.setScalar(r*n.size)
 core.visible=!metal&&n.size>.015
}
export function tossAtBill(a){
 const n=a.nut
 if(!n)return
 if(n.age<.221||n.age>=3.211){
   if(a.nutProp)a.nutProp.root.visible=false
   return
 }
 const metal=a.b===5
 const prop=a.nutProp??(a.nutProp=nutModel(a.obj,metal))
 const {root,shell,hulls,core}=prop
 root.visible=true
 billPoint(a,point,n.r*.719)
 mouth.copy(point);a.obj.worldToLocal(mouth)
 if(n.lift>.001)grasp(a,n.pad,point)
 if(n.age<split){
   const rotation=toss(n,shell.position)
   shell.visible=true;core.visible=false
   shell.scale.setScalar(n.r*n.size)
   shell.rotation.set(.16+rotation,-.316*n.side+.106*sin(n.age*13),.136+.34*n.chomp+rotation)
   if(metal)shell.rotation.z+=PI*.334*s(n.age,2.121,2.631)
   for(const h of hulls){h.position.set(0,0,0);h.rotation.set(0,0,0)}
 }else crack(n,prop,metal)
 n.last.copy(mouth);n.at=n.age;n.found=true
}

// In first person the bird itself is hidden. Reproject the same events
// in the bill's layer without pitching the player's camera upwards.
export function nutAtEye(root,actor,foreground,equip,horizon){
 const n=actor?.nut,source=actor?.nutProp
 if(!root.visible||!n||!source?.root.visible){
   if(foreground)foreground.root.visible=false
   return foreground
 }
 if(!foreground){
   foreground=nutModel(root,actor.b===5)
   foreground.root.traverse(equip)
 }
 const {shell,hulls,core}=foreground
 foreground.root.visible=true
 const dt=max(0,n.age-split),fall=max(0,4.905*dt*dt-.476*dt)
 const arc=4*n.time*(1-n.time)
 const rise=n.arc===2?.496:.366
 const bill=root.userData.bill
 point.set(0,-.196*horizon,-.196).applyQuaternion(bill.quaternion).add(bill.position)
 const scale=-.301/point.z
 const x=point.x*scale-.006*n.side*n.chew
 const y=point.y*scale+.0193-.008*dt
 const tiny=actor.b===2
 const factor=(tiny?.0216:.0237)/n.r
 shell.visible=source.shell.visible
 shell.position.set(x+n.side*arc*(n.arc===2?.106:-.085),y+arc*rise-fall,-.301-.089*arc)
 shell.scale.copy(source.shell.scale).multiplyScalar(factor)
 shell.quaternion.copy(source.shell.quaternion)
 if(actor.b===5)shell.position.x+=n.side*.39*dt
 for(let i=0;i<hulls.length;i++){
   hulls[i].position.copy(source.hulls[i].position)
   hulls[i].quaternion.copy(source.hulls[i].quaternion)
 }
 core.visible=source.core.visible
 core.position.set(x,y,-.299)
 core.scale.copy(source.core.scale).multiplyScalar(factor)
 return foreground
}
