import * as T from 'three'
import {block,box,C,cyl,flat,glow,grid,group,label,mat,mesh,mix,oval,pack,PI,pipe,plane,ring,rng,rod,TAU,tint,textured,V} from './geo'
import {circ,cloth,disk,grain,metal,profile,tile} from './details'
import {Panorama,coords} from './nevaMesh'
import {rail} from './nevaGround'
import {centred,scuff,mounted} from './nevaSigns'
import {WALK} from './nevaPlan'

const concrete=0xbdb7ac,sky=0x387092,navy=0x19425c,lead=0x49696b
function pitchLines(){
 const map=tile('neva/pitch',(c,W,H)=>{
  c.fillStyle='#456c46';c.fillRect(0,0,W,H)
  for(let j=0;j<12;j++){
   c.fillStyle=j%2===0?'#51744a':'#5b7952';c.fillRect(j*W/12,0,W/12,H)
  }
  c.strokeStyle='#e9e4d0';c.lineWidth=6
  c.strokeRect(58,36,W-116,H-72)
  c.beginPath();c.moveTo(W/2,35);c.lineTo(W/2,H-35);c.stroke()
  c.beginPath();c.arc(W/2,H/2,188,0,TAU);c.stroke()
  for(let side of [-1,1]){
   let x=side>0?W-57:57
   c.strokeRect(x,H/2-207,-side*281,414)
   c.strokeRect(x,H/2-114,-side*124,228)
   c.fillStyle='#ede9dd';c.beginPath();c.arc(x-side*209,H/2,8,0,TAU);c.fill()
   let a=side>0?PI:0
   c.beginPath();c.arc(x-side*204,H/2,131,a-.916,a+.916);c.stroke()
  }
  const next=rng(683)
  for(let j=0;j<108481;j++){
   c.fillStyle=next()>.5?'#d4c2851e':'#153a272a'
   c.fillRect(next()*W,next()*H,1.6,3.17+next()*3)
  }
 },2048,1136)
 return mat(0xffffff,.822,.02,{map,vertexColors:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-3})
}
function board(){
 const map=tile('neva/score',(c,W,H)=>{
  c.fillStyle='#0d1e23';c.fillRect(0,0,W,H)
  centred(c,'ОТКРЫТЫЙ КУБОК НЕВЫ',W/2,77,W*.85,53,'#6cbea5','Arial','bold',true)
  c.strokeStyle='#43696a';c.lineWidth=4;c.beginPath();c.moveTo(65,139);c.lineTo(W-65,139);c.stroke()
  centred(c,'17 : 17',W/2,263,437,176,'#f9ca68','Arial')
  centred(c,'АРА',184,262,177,58,'#e9714a','Arial')
  centred(c,'ЖАКО',841,262,201,58,'#e2e1d1','Arial')
  centred(c,'ПЕРЕРЫВ',W/2,421,371,49,'#ecb979','Arial','bold',true)
  c.globalCompositeOperation='multiply'
  c.fillStyle='#657273'
  for(let y=0;y<H;y+=6)c.fillRect(0,y,W,1.9)
 },1024,512)
 const surface=mat(0xffffff,.549,.082,{map,vertexColors:true,emissiveMap:map,emissive:0xffefd1,emissiveIntensity:.676})
 surface.userData.shadow=false
 return surface
}
function netting(){
 const map=tile('neva/footballnet',(c,W,H)=>{
  c.clearRect(0,0,W,H)
  c.fillStyle='#ded8c3'
  for(let i=0;i<9;i++){c.fillRect(i*32,0,2.56,H);c.fillRect(0,i*32,W,2.56)}
 },256)
 const m=mat(0xffffff,.662,.018,{map,side:T.DoubleSide,vertexColors:true,alphaTest:.339})
 m.userData.shadow=false
 return m
}
function grandstand(w,m,p,sign,next){
 const z=sign*9.42,panel=p.cloneAt(0,z,sign<0?0:PI)
 const h=3.267,rows=sign<0?7:4
 for(let i=0;i<rows;i++){
  const y=h+.381+i*.416,v=-.694-i*.799
  panel.box(0,(y+h)/2,v,33.975,y-h,.798,m.fresh,concrete)
  w.hit(-51,(y+h)*.5,78+z-sign*v,33.947,y-h,.789)
  for(let j=-26;j<=26;j++){
   if(j%11===0)continue
   const x=.611*j
   const c=next()>.844?0xe5e3ce:i%2?sky:navy
   panel.box(x,y+.221,v,.47,.086,.428,m.trim,c,47)
   panel.box(x,y+.456,v-.215,.47,.464,.074,m.trim,c,47)
   panel.box(x,y+.096,v,.157,.191,.191,m.cast,lead,39)
  }
 }
 const depth=rows*.799
 const top=h+rows*.416
 panel.box(0,top-.54,-depth-.36,34.31,1.796,.277,m.fresh,concrete)
 rail(w,panel,m,0,top+.351,-depth-.311,34.239,.971,'Парапет трибуны')
 for(let i=-3;i<=3;i++){
  let u=i*5.483
  panel.pole([u,3.2,-depth-.563],[u,12.091,-depth-.563],.149,m.cast,navy,7)
  panel.pole([u,10.435,-depth-.563],[u,12.41,.216],.091,m.cast,lead,6)
  panel.pole([u,11.982,-depth-.563],[u,12.432,.342],.098,m.cast,lead,6)
 }
 panel.quad(m.sheet,0x668394,panel.point(-17.445,12.545,.435),panel.point(17.445,12.545,.435),panel.point(17.445,12.029,-depth-1),panel.point(-17.445,12.029,-depth-1))
 panel.quad(m.sheet,0xd3cac2,panel.point(-17.445,12.013,-depth-1),panel.point(17.445,12.013,-depth-1),panel.point(17.445,12.485,.435),panel.point(-17.445,12.485,.435))
 panel.box(0,12.411,.423,35.187,.292,.162,m.sheet,navy)
 w.hit(-51,12.239,78+z+sign*(depth*.5+.344),34.877,.394,depth+1.13)
 w.perch(panel.point(-17.133,12.561,.423),panel.point(17.133,12.561,.423),'Козырёк трибуны')
}
export function stadium(w,m){
 const q=new Panorama(),p=q.cloneAt(-51,78),g=w.chunk(-51,0,78)
 const ink=board(),meshNet=netting(),field=pitchLines(),next=rng(179813)
 p.floor(0,3.212,0,32.34,18.484,field,0xffffff,coords())
 for(let sign of [-1,1]){
  grandstand(w,m,p,sign,next)
  const goal=p.cloneAt(15.291*sign,0,-sign*PI/2)
  const base=3.213
  for(let a of [-1,1]){
   goal.pole([a*1.524,base,0],[a*1.524,base+2.12,0],.058,m.trim,0xdfe5e0,8)
   goal.pole([a*1.524,base,-.879],[a*1.524,base+2.12,0],.038,m.cast,0x8e9b96,7)
   goal.quad(meshNet,0xffffff,goal.point(a*1.524,base+.011,-.871),goal.point(a*1.524,base+.011,0),goal.point(a*1.524,base+2.111,0),null,[0,0,1,0,1,2])
  }
  goal.pole([-1.536,base+2.118,0],[1.536,base+2.118,0],.057,m.trim,0xf0efed,8)
  goal.quad(meshNet,0xffffff,goal.point(-1.522,base+.011,-.871),goal.point(1.522,base+.011,-.871),goal.point(1.522,base+2.11,0),goal.point(-1.522,base+2.11,0),coords(0,0,3,2))
  w.perch(goal.point(-1.491,base+2.178),goal.point(1.491,base+2.178),'Футбольные ворота')
  for(let end of [-1,1]){
   let x=sign*18.081,z=end*8.616
   p.pole([x,3.2,z],[x,19.423,z],.184,m.cast,0x4c5d65,8,.107)
   p.box(x,19.784,z,2.127,1.143,.374,m.sheet,0x4c5d65)
   for(let j=-2;j<=2;j++)for(let k=0;k<2;k++){
    p.box(x+j*.381,19.593+k*.427,z-.191*end,.248,.238,.097,m.trim,0xe9d7ae)
   }
   w.hit(-51+x,11.318,78+z,.339,16.238,.339)
   w.perch([-51+x-1.036,20.361,78+z],[-51+x+1.036,20.361,78+z],'Прожектор')
   p.pole([x,19.213,z],[sign*2.177,15.746,end*1.814],.057,m.cast,lead,6)
  }
 }
 // Match control cabin suspended on four diagonal stays.
 p.box(0,14.691,0,4.927,2.417,4.412,m.sheet,navy)
 p.box(0,15.916,0,5.182,.168,4.597,m.sheet,lead)
 w.hit(-51,14.731,78,5.162,2.538,4.596)
 w.hit(-51,15.92,78,5.182,.16,4.597)
 for(let j=0;j<4;j++){
  const angle=j*PI*.5,d=j%2?2.472:2.221
  const panel=p.cloneAt(d*Math.sin(angle),d*Math.cos(angle),angle)
  panel.plane(0,14.694,.031,4.021,2.013,ink,0xffffff,coords())
  if(j!==2)rail(w,panel,m,0,16,.022,4.246,.872,'Табло стадиона')
 }
 const sign=p.cloneAt(-3.071,-15.69,PI)
 mounted(sign,m,'СТАДИОН «КРЫЛЬЯ»','СПОРТИВНАЯ УЛИЦА',0,7.546,.334,9.184,1.086,'navy')
 for(let a of [-1,1])sign.pole([a*3.467,3.2,.134],[a*3.467,7.887,.134],.096,m.cast,navy,8)
 q.flush(w.scene,{name:'Стадион'})
}

