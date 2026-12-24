import {V,group,pipe,oval,cyl,ring,mat,flat,mesh,box,pack,rod,glow,grid} from './geo'
import {tryPerch} from './landing'
import {delta,dist,sum,dot,unit,clamp} from './partyTracks.js'
import {pole,slotPoint,onWire} from './partyRoost.js'
import {displayProp} from './partyArenaArt'
import {tau} from './partyArena.js'
export function perchChoice(p,index,count){
 let q=V(...slotPoint(p,index,count))
 const line={start:V(...p.start),end:V(...p.end),delta:V(...p.dir).multiplyScalar(p.width),width:p.width,label:p.label}
 const t=q.clone().sub(line.start).dot(line.delta)/(p.width*p.width)
 return {line,q,t,label:p.label,party:true}
}
export function landable(g,choice,max,cone=.797){
 const q=choice.q,f=g.flight,p=f.p
 let d=q.distanceTo(p)
 const aim=g.aimCam,v=aim.getWorldDirection(V())
 const angle=v.dot(q.clone().sub(aim.position).normalize())
 const aimed=angle>=cone||d<max*.44
 return {d,near:d<=max,aimed,ok:d<=max&&aimed&&!f.dock}
}
export function settle(g,choice){
 const f=g.flight
 choice={...choice,q:choice.q.clone()}
 if(f.seat)f.unseat()
 return f.settle(choice.q.toArray(),null,choice)
}
function crown(parent,y){
 const root=group(parent,0,y,0)
 const gold=mat(0xfec835,.29,.39),garnet=0xbe3621
 const form=grid(96,4,(u,v)=>{
  const t=u*tau,h=(.079*Math.cos(5*t)**4+.082)
  const r=.114+v*.033
  return [Math.cos(t)*r,h*v,Math.sin(t)*r]
 })
 const piece=mesh(root,form,mat(0xffcf49,.34,.4))
 piece.material.side=2
 for(let i=0;i<10;i++){
  let t=tau*i/10
  oval(root,.141*Math.sin(t),.164,.141*Math.cos(t),.015,.015,.015,gold,7)
  oval(root,.125*Math.sin(t),.044,.125*Math.cos(t),.014,.019,.014,i%2?garnet:0x57dcc0,8)
 }
 ring(root,0,.004,0,.117,.018,gold).rotation.x=Math.PI/2
 return displayProp(pack(root))
}
const brass=0xc17c3c,dark=0x303e44,ivory=0xe5c88a
// Classic rooftop aerial on the river, telescoping desk masts at home.
export class Antenna{
 constructor(parent,field,p,id){
  const root=this.root=group(parent,...p.q)
  const prop=group(root)
  root.rotation.y=p.yaw
  const s=field.id===1?1.52:field.id===2?1.21:1
  const width=p.width,height=p.q[1]-(field.id?-.11:.002)
  const bar=mat(0xa5b6b8,.29,.65),shaft=mat(0x536363,.43,.67)
  rod(prop,[0,-height,0],[0,-.053,0],.049*s,shaft,12,.021*s)
  cyl(prop,0,-height+.09*s,0,.236*s,.18*s,dark,18,.146*s)
  cyl(prop,0,-height+.024*s,0,.244*s,.047*s,brass,18)
  for(let h=.28;h<height-.13;h+=.79*s)cyl(prop,0,-h,0,.059*s,.059*s,bar,11)
  const b=width*.5
  rod(prop,[-b,-.027,0],[b,-.027,0],.027,bar,16)
  for(let k=0;k<2;k++){
   const x=(k?1:-1)*b
   cyl(prop,x,-.04,0,.047*s,.13*s,dark,10,.039*s)
   rod(prop,[x,-.027,0],[x,-.35*s,0],.013*s,brass,9)
   rod(prop,[x,-.35*s,0],[0,-.11*s,0],.008*s,shaft,6)
   for(let j=1;j<=3;j++)cyl(prop,x,-(.146+.052*j)*s,0,.027*s,.021*s,bar,9)
  }
  for(let j=0;j<3;j++){
   const y=-(.28+j*.17)*s,z=.079*s,w=width*(.29-j*.065)
   rod(prop,[-w,y,z],[w,y,z],.011*s,bar,10)
   box(prop,0,y,.032*s,.094*s,.068*s,.13*s,j%2?brass:dark,.009)
   for(let side of [-1,1])oval(prop,side*w,y,z,.024*s,.022*s,.023*s,0xaba89b,8)
  }
  pipe(prop,[[0,-.2,0],[-.13*s,-.34*s,.028],[.073*s,-.66*s,0],[.05*s,-.77*s,0]],.009*s,dark,12,5)
  displayProp(pack(prop))
  this.strip=flat(0x8eead7)
  rod(root,[-b,-.065,0],[b,-.065,0],.018*s,this.strip,8)
  this.glows=[]
  for(let sign of [-1,1]){
   oval(root,b*sign,.022,0,.038*s,.039*s,.038*s,this.strip,10)
   this.glows.push(glow(root,b*sign,.033,0,.42*s,0xffdb69,.81))
  }
  this.emblem=crown(root,.57*s)
  this.emblem.scale.setScalar(s)
  this.s=s;this.id=id
 }
 update(now,active,next,clash){
  this.emblem.visible=active
  this.strip.color.setHex(clash?0xff765a:active?0xffcc59:next?0x87efc1:0x598789)
  if(active){
   this.emblem.rotation.y=now*.0017
   this.emblem.position.y=(.622+.051*Math.sin(now*.0031+this.id))*this.s
  }
  for(let o of this.glows){
   o.visible=active||next
   if(!o.visible)continue
   o.material.color.copy(this.strip.color)
   o.material.opacity=.64+.31*Math.sin(now*(active?.004:.016))
  }
 }
}
