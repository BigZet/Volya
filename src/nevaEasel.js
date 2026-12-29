import * as T from 'three'
import {PI,TAU,V,mesh,group,canvasTex,plane,mat,ao,rng} from './geo'
import {Panorama,coords} from './nevaMesh'
import {sheet,troughX,potZ,pigments} from './nevaPigment'
import {atelierSheets} from './nevaGouache'
import {moths} from './nevaMoths'
import {artist} from './avenue'

const floor=3.206-sheet.y,wood=0xb26032,shadow=0x5c2c1e,frame=0x7d3927,gold=0xd99f4b,light=0xf5c777,green=0x20463f
const {sin,cos,min,max}=Math
const center=V(sheet.x,sheet.y,sheet.z)
const colors=pigments.map(a=>Number.parseInt(a[1].slice(1),16))
const xPot=troughX-sheet.x
const origin=[-16.196,3.206,-105.517],angle=-.613
const anchor=V(...origin).sub(center)
const panel=[-.189,1.278,.536],wide=.944
const frameFace=V(...panel).applyAxisAngle(V(0,1,0),angle).add(V(...origin))
function woodwork(w,parent,q,m){
 // Fold-up trestles, strap hinges and a removable brass-clamped board.
 const left=-2.565,right=2.157,depth=1.328
 const x=(left+right)*.5
 const width=right-left
 const boardH=.104
 q.box(x,-.103,0,width,boardH,2*depth,m.wood,wood)
 q.box(x,-.166,0,width-.06,.064,2*depth-.084,m.wood,shadow)
 q.box(0,-.027,0,4.244,.053,2.553,m.wood,frame)
 q.box(0,-.011,0,4.171,.018,2.498,m.trim,0xd1ad76)
 q.box(xPot,-.045,0,.406,.035,2.564,m.cast,0x84472e)
 q.box(xPot,-.026,0,.398,.014,2.538,m.trim,green)
 for(const s of [-1,1]){
  const z=s*(depth-.015)
  q.box(x,-.044,z,width,.037,.028,m.cast,gold)
  q.box(xPot+s*.211,-.014,0,.027,.071,2.609,m.wood,shadow)
  for(const leg of [-1.824,-.214,1.394]){
   const f=[leg,floor,s*1.084],g=[leg,-.182,s*.846]
   q.pole(f,g,.057,m.wood,wood,8,.064,true)
   q.box(leg,floor+.021,s*1.084,.166,.043,.178,m.cast,shadow)
   q.pole([leg,floor+.053,s*1.075],[leg,floor+.123,s*1.047],.068,m.cast,gold,8)
   q.pole([leg,floor+.106,s*1.059],[leg+.58*s,-.167,s*1.017],.022,m.cast,green,5)
   q.box(leg,-.125,s*(depth+.004),.114,.159,.018,m.cast,gold)
   for(const y of [-.076,-.161])q.pole([leg,y,s*depth],[leg,y,s*(depth+.021)],.014,m.cast,shadow,8,.014,true)
   w.hit(sheet.x+leg,sheet.y+floor/2,sheet.z+s*.994,.154,-floor,.248)
  }
  for(const a of [-1,1]){
   const cx=a*1.53
   q.box(cx,.003,s*1.251,.26,.009,.092,m.cast,light)
   q.pole([cx-.138,.018,s*1.273],[cx+.138,.018,s*1.273],.016,m.cast,0x665144,8,.016,true)
   for(const p of [-1,1])q.pole([cx+p*.096,.003,s*1.228],[cx+p*.096,.014,s*1.228],.012,m.cast,0x8c5c37,8,.011,true)
  }
 }
 const plaque=canvasTex(1024,94,(c,w,h)=>{
  c.fillStyle='#153737';c.fillRect(0,0,w,h)
  c.strokeStyle='#e3b661';c.lineWidth=3;c.strokeRect(4,4,w-8,h-8)
  c.textBaseline='middle';c.textAlign='center';c.fillStyle='#ffe2aa';c.font='bold 59px Georgia'
  c.fillText('ЖИВЫЕ  КРАСКИ',w/2,h/2+2)
 })
 const plate=mat(0xffffff,.461,.014,{map:plaque,vertexColors:true})
 for(const a of [0,PI]){
  const face=q.cloneAt(0,0,a)
  face.plane((a?.997:.585),-.119,depth+.003,1.401,.129,plate,0xffffff,coords())
 }
 ao(parent,x,floor+.003,0,5.592,3.399,.56)
 w.hit(sheet.x+x,sheet.y-.099,sheet.z,width,.198,2*depth)
}
function cups(q,m){
 const random=rng(596)
 const gel=mat(0xffffff,.241,.068,{vertexColors:true})
 for(let i=0;i<8;i++){
  const z=potZ(i)-sheet.z
  const hue=colors[i],x=xPot
  q.pole([x,-.025,z],[x,.015,z],.121,m.cast,0x82421e,26,.14,true)
  q.pole([x,.014,z],[x,.021,z],.142,m.cast,i%2?gold:light,26,.139,true)
  q.pole([x,.021,z],[x,.022,z],.13,m.cast,0x4a271c,26,.128,true)
  const point=(j,k)=>{
   const a=TAU*j/28,f=k/8,r=.128*f
   const swirl=.0051*sin(1.41*k+.154*sin(3*a)+a+i*.891)+.0017*cos(2*a+.41*k+i)+.0012*sin(a*7)
   const y=.0231+(1-f)*.0142+f*swirl-.0038*Math.pow(f,3)
   return [x+sin(a)*r,y,z+cos(a)*r]
  }
  for(let k=0;k<8;k++)for(let j=0;j<28;j++){
   const a=point(j,k),b=point(j,k+1),c=point(j+1,k+1),d=point(j+1,k)
   q.quad(gel,hue,a,b,c,k?d:null,null,[1,1.021,.975,1])
  }
  for(let j=0;j<5;j++){
   const a=random()*TAU,r=random()*.013+.006
   const rx=x+sin(a)*.128,rz=z+cos(a)*.128
   q.pole([rx,.016,rz],[rx,.024+random()*.003,rz],r,gel,hue,7,r*.79,true)
  }
  for(let j=0;j<10;j++){
   const side=random()>.5?1:-1,r=random()**2*.013+.002
   const x0=x+side*(.166+random()*.021),z0=z+.25*(random()-.5)
   q.pole([x0,-.019,z0],[x0,-.016,z0],r,m.plain,hue,5,r*.84,true)
  }
 }
}
function painting(q,m){
 const [x,y,z]=panel
 for(const sign of [-1,1]){
  q.pole([x+sign*.395,.004,z+.168],[x+sign*.217,.918,z+.014],.03,m.wood,wood,7,.029,true)
  q.box(x+sign*.5,y,z,.041,.65,.051,m.wood,shadow)
  q.box(x+sign*.48,y,z+.031,.014,.61,.014,m.cast,gold)
  q.box(x,y+sign*.305,z,1.038,.041,.048,m.wood,shadow)
  q.box(x,y+sign*.29,z+.031,.958,.015,.013,m.cast,gold)
 }
 q.pole([x,0,z-.16],[x,.918,z-.036],.036,m.wood,wood,7,.028,true)
 q.box(x,.921,z,1.124,.061,.126,m.wood,wood)
 q.box(x,1.629,z,.517,.059,.096,m.wood,frame)
 q.box(x,1.661,z,.096,.156,.071,m.wood,wood)
 q.pole([x,1.677,z-.043],[x,1.677,z+.075],.02,m.cast,gold,10,.019,true)
 q.box(x,y,z,.964,.576,.043,m.trim,0xead8b1)
 q.pole([x-.357,.992,z-.042],[x-.272,.992,z-.04],.012,m.cast,gold,8,.012,true)
}
function brushRack(q,m){
 const t=q.cloneAt(.457,.102,.179)
 t.box(0,.204,0,.311,.405,.313,m.wood,wood)
 for(const sign of [-1,1]){
  t.box(0,.378,sign*.166,.328,.084,.019,m.wood,shadow)
  t.box(0,.085,sign*.166,.328,.033,.019,m.cast,green)
 }
 t.pole([0,.395,0],[0,.598,0],.083,m.cast,green,16,.104,true)
 t.pole([0,.598,0],[0,.614,0],.108,m.cast,gold,16,.107,true)
 t.pole([0,.611,0],[0,.617,0],.097,m.cast,0x32201b,16,.097,true)
 for(let i=0;i<9;i++){
  const a=i/9*TAU,h=.739+.062*sin(a*7.51)
  const tip=(y)=>[(y-.467)*cos(a)*.444,y,(y-.467)*sin(a)*.416]
  t.pole(tip(.51),tip(h),.006,m.trim,i%2?shadow:light,6,.01)
  t.pole(tip(h),tip(h+.039),.013,m.cast,gold,6,.012)
  t.pole(tip(h+.039),tip(h+.082),.014,m.plain,colors[i%7],6,.003,true)
 }
}
function tools(parent,m){
 const rack=group(parent),dish=group(rack),pen=group(rack),q=new Panorama(),p=new Panorama()
 rack.visible=false
 q.pole([0,-.008,0],[0,.009,0],.122,m.wood,wood,20,.124,true)
 for(let i=0;i<8;i++){
  const a=i*TAU/9+.134,x=.093*sin(a),z=.092*cos(a)
  q.pole([x,.009,z],[x,.022,z],.023,m.plain,colors[i],10,.016,true)
 }
 q.flush(dish,{cast:false})
 p.pole([0,-.087,0],[0,.162,0],.0053,m.wood,frame,7,.009,true)
 p.pole([0,.147,0],[0,.192,0],.011,m.cast,gold,8,.01)
 p.pole([0,.191,0],[0,.228,0],.011,m.plain,0xc55826,8,.004,true)
 p.flush(pen,{cast:false})
 const target=V(),upright=V(0,1,0),vec=V(),right=V(),left=V(),aim=V()
 function hands(a,b){
  rack.visible=true
  parent.worldToLocal(a.getWorldPosition(left))
  parent.worldToLocal(b.getWorldPosition(right))
  dish.position.copy(left).add(vec.set(.019,.011,.084))
  dish.rotation.set(.111,.071,.061)
  pen.position.copy(right).add(vec.set(.007,-.021,.034))
  vec.copy(target).sub(pen.position)
  const reach=vec.length()
  if(reach>1e-4){
   aim.copy(vec).normalize()
   pen.quaternion.setFromUnitVectors(upright,aim)
   pen.scale.y=min(1.42,max(.82,reach/.228))
  }
 }
 return {target,hands,hide(){rack.visible=false}}
}
function painter(w,m,parent,page){
 const stand=group(parent,...anchor.toArray())
 stand.rotation.y=angle
 const q=new Panorama()
 painting(q,m);brushRack(q,m)
 q.flush(stand,{name:'Складной этюдник'})
 const picture=mat(0xffffff,.836,.012,{map:page.tex})
 const [x,y,z]=panel
 for(const sign of [-1,1]){
  const postcard=plane(stand,x,y,z+sign*.024,wide,wide*sheet.h/sheet.w,picture)
  if(sign<0)postcard.rotation.y=PI
  postcard.castShadow=false
 }
 ao(stand,0,.004,.279,1.55,1.328,.425)
 const woman=artist(w,'painter',origin,angle),art=tools(stand,m)
 const [ax,ay,az]=origin
 w.hit(ax,ay+.829,az,.379,1.658,.349)
 for(let i=0;i<5;i++){
  const pt=V(x+(i-2)*.204,y,z).applyAxisAngle(V(0,1,0),angle).add(V(...origin))
  w.hit(pt.x,pt.y,pt.z,.231,.679,.182)
 }
 w.hit(frameFace.x,ay+.477,frameFace.z,.496,.953,.213)
 const casePos=V(.457,.25,.102).applyAxisAngle(V(0,1,0),angle).add(V(...origin))
 w.hit(casePos.x,casePos.y,casePos.z,.278,.5,.287)
 let ux=0,uy=0,turn=0
 const local=V(),axis=V(0,1,0)
 return (t,dt,pos,d,latest,recent)=>{
  if(d>45){woman.hide();art.hide();return}
  art.hide()
  const lively=latest&&recent<6.28
  const active=min(1,max(0,sin(t*.413)*3+.91))
  const focus=lively?1:active
  const tx=lively?(latest.u/1024-.5)*.51:.179*sin(1.35*t)+.023*sin(3.21*t)
  const ty=lively?(.5-latest.v/608)*.279:.085*cos(t*2.013)+.047*cos(.812*t)
  const approach=1-Math.exp(-dt*5.634)
  ux+=(tx-ux)*approach;uy+=(ty-uy)*approach
  local.copy(pos).sub(V(...origin)).applyAxisAngle(axis,-angle)
  const watching=d<4.4&&local.z>-.13&&sin(t*.753)>.072
  turn+=((watching?1:0)-turn)*(1-Math.exp(-dt*3.23))
  const glance=Math.atan2(local.x,local.z)
  const light=cos(2.76*t)
  const raise=1-focus
  const yaw=turn*max(-.953,min(.873,glance))+(1-turn)*Math.atan2(x+ux,z)
  const pitch=turn*.473+(1-turn)*(.214-uy)
  art.target.set(x+ux,y+uy-.186*raise,z-.029-.064*raise)
  woman(t,pos,{
   yaw,pitch,knee:.023+.012*light,lean:.098+.048*focus,turn:yaw*.122,roll:.033*sin(t*.762),
   left:[.246,1.025+.021*light,.257,1],
   right:[x+ux*.79-.016,1.22+uy*.878-.205*raise,.287+.021*focus,1],
   hands:art.hands
  })
 }
}
export function easel(w,m){
 const root=group(w.live,...center.toArray())
 root.name='Живые краски'
 const q=new Panorama()
 woodwork(w,root,q,m);cups(q,m)
 q.flush(root,{name:'Палитра художницы'})
 const pages=atelierSheets(),paper=pages.desk.tex
 const material=mat(0xffffff,.961,.003,{map:paper})
 const card=plane(root,0,.0013,0,sheet.w,sheet.h,material)
 card.castShadow=false;card.rotation.x=-PI/2
 const pose=painter(w,m,root,pages.easel)
 const flight=moths(root)
 let latest=null,last=-100,visible=true
 const bird=V()
 return {
  pages,flight,frameFace,
  aim(q,t){latest=q;last=t},
  update(g,dt){
   const t=g.t,pos=g.flight.p,d=pos.distanceTo(center)
   if(d>66){
    if(visible){root.visible=visible=false;pose(t,dt,pos,d)}
    return
   }
   root.visible=visible=true
   pose(t,dt,pos,d,latest,t-last)
   flight.hover(g.now(),dt,bird.copy(pos).sub(center),d)
  }
 }
}
