import * as T from 'three'
import {V,PI,TAU,grid,mesh,group,mat,oval,cyl,pipe,box,rod,ring,pack,plane,block,label,lathe,glow} from './geo'
import {centerOf,west,east,wing,depth,ceiling,left,right,halls,MX,MY,MZ,stand,middleDoor,doorHalf,doorHeight,worldAt,dialAt} from './museumPlan'
import {museumFinishes,plaque} from './museumFinish'
import {guardRoom} from './museumGuard'
import {prismRoom} from './prismArt'
import {clockRoom} from './museumClock'
import {shaft,sconce,crystal,gilded,monument} from './museumDecor'

const {cos,sin,abs,max,min}=Math
const span=2.276,portalHeight=3.716,outer=4.368
const lx=[west,-wing,wing],rx=[-wing,wing,east]
function threshold(o,m,hit,perch){
 const g=group(o,0,0,depth)
 const pale=mat(0xe9d7b6,.755),patina=mat(0x28594e,.662)
 for(let s of [-1,1]){
  const width=wing-span
  block(g,s*(span+width*.5),2.16,-.095,width,4.412,.191,m.white,2.911)
  for(let j=0;j<9;j++){
   const h=.456
   for(let i=0;i<2;i++){
    const len=(width-.016)/2
    box(g,s*(span+(i+.5)*len),.331+j*.466,.04,len-.014,h,.107,j%2?pale:m.marble,.016,1)
   }
  }
  block(g,s*(span+width*.5),.179,.093,width,.443,.383,m.granite,1.746,.028)
  const x=s*2.731
  block(g,x,2.182,.23,.69,4.382,.385,m.granite,2.846,.066)
  for(let y of [.23,.493,3.546,3.878])box(g,x,y,.245,.796,y===.23?.552:.127,.617,m.marble,.041,1)
  for(let j=-1;j<2;j++)box(g,x+.143*j,2,.459,.048,2.784,.05,m.brass)
  hit(x,2.176,depth+.194,.781,4.352,.623)
  const poster=group(g,s*5.34,0,.118)
  block(poster,0,2.161,0,2.721,2.931,.148,m.oak,1.817,.063)
  box(poster,0,2.163,.086,2.539,2.748,.061,s<0?m.ruby:m.blue,.064,1)
  for(let y of [.9,3.447])box(poster,0,y,.119,2.46,.038,.057,m.gilt)
  for(let a of [-1,1])box(poster,1.18*a,2.132,.119,.047,2.531,.057,m.gilt)
  const tint=s<0?'#6f2230':'#163556'
  plaque(poster,s<0?'К А Р А У Л':'П Р И З М Ы',0,1.496,.136,2.123,.832,tint,'#ffd991',s<0?'КРЫЛО I   ·   СОВЫ':'КРЫЛО II   ·   СВЕТ')
  const crest=group(poster,0,2.569,.121)
  ring(crest,0,0,.048,.526,.025,m.gilt,48)
  for(let i=0;i<18;i++){
   const a=TAU*i/18
   rod(crest,[sin(a)*.578,cos(a)*.578,.064],[sin(a)*.69,cos(a)*.69,.062],.017,m.brass,5)
  }
  if(s<0){
   const gem=mesh(crest,new T.OctahedronGeometry(.388,0),mat(0xd52f4a,.177,.09,{emissive:0xa41422,emissiveIntensity:.371}))
   gem.scale.set(.678,1.061,.511);gem.rotation.y=.677
  }else{
   const tri=mesh(crest,new T.IcosahedronGeometry(.346,0),mat(0x31b3b8,.167,.379))
   tri.scale.y=1.214;tri.rotation.y=.483
  }
  sconce(g,m,3.627*s,2.79,.215)
  glow(g,3.627*s,3.04,.571,1.487,0xffbb5c,.48)
  // Two heavy oak doors folded against the entrance soffit.
  const door=group(g,s*2.25,0,-.106)
  door.rotation.y=-PI/2*s
  block(door,1.007,1.762,.043,2.061,3.549,.146,m.oak,2.7,.041)
  for(let y of [.632,2.239]){
   const h=y===.632?.88:1.877
   box(door,1,y,.125,1.739,h,.101,patina,.071,2)
   for(let u of [-1,1]){
    box(door,1,y+u*(h*.5-.036),.183,1.618,.034,.024,m.gilt)
    box(door,1+u*.802,y,.184,.034,h-.065,.025,m.gilt)
   }
  }
  rod(door,[1.923,1.057,.211],[1.923,1.564,.211],.037,m.gilt)
  hit(s*2.247,1.754,depth+.845,.198,3.508,2.064)
 }
 block(g,0,portalHeight+(outer-portalHeight)*.5,-.05,span*2,outer-portalHeight,.366,m.white,2.35)
 box(g,0,3.769,.283,6.21,.463,.66,patina,.056,1)
 box(g,0,4.297,.231,6.891,.136,1.082,m.marble,.037,1)
 box(g,0,4.161,.171,6.517,.134,.899,m.brass,.036,1)
 plaque(g,'М У З Е Й    М Е Х А Н И К И',0,3.822,.626,5.416,.579,'#173e37','#f4dd97')
 for(let j=0;j<5;j++){
  const q=group(g,(j-2)*.936,0,.41)
  box(q,0,3.43,0,.794,.21,.376,m.brass,.081,2)
  oval(q,0,3.334,0,.23,.047,.124,m.warm,10)
 }
 hit(0,3.808,depth+.297,6.289,.563,.697)
 perch([-2.811,4.369,depth+.665],[2.811,4.369,depth+.665],'Козырёк музея')
 block(g,0,-.054,.191,4.603,.101,1.846,m.granite,1.118,.017)
 hit(0,-.061,depth+.232,4.46,.106,1.867)
 pack(o)
}
// Local X runs along a wall, local Z points into the room.
function wall(g,m,x,z,yaw,length,hall,kind='',open=undefined){
 const o=group(g,x,0,z)
 o.rotation.y=yaw
 const face=m.walls[hall],cap=ceiling,half=length/2
 const fill=(a,b)=>{
  const w=b-a,t=(a+b)*.5
  if(w<.021)return
  block(o,t,cap/2,-.134,w,cap,.279,face,2.706)
  block(o,t,.456,.021,w,.921,.076,m.oak,1.684)
  for(let [y,h,d,mat] of [[.113,.216,.202,m.lining],[.233,.061,.161,m.brass],[.879,.137,.188,m.lining],[.964,.075,.209,m.gilt],[1.044,.074,.148,m.lining]]){
    box(o,t,y,d*.408,w,h,d,mat)
  }
  const n=max(1,Math.round(w/(kind==='outside'?3.366:3.819))),space=w/n
  for(let i=0;i<n;i++){
   const u=a+(i+.5)*space
   // Raised wooden wainscot rails.
   box(o,u,.531,.074,space*.874,.459,.123,m.lining)
   block(o,u,.53,.127,space*.827,.406,.054,m.oak,1.673)
   const pad=space*.446
   for(let k of [-1,1])box(o,u+pad*k,7.757,.024,.038,13.188,.056,m.brass)
   for(let y of [1.207,7.439,8.314,14.285])box(o,u,y,.024,pad*2,.044,.052,m.brass)
   if(kind==='outside'&&space>2.161){
    for(let k=0;k<2;k++){
     const y=k?11.254:4.346,h=k?4.575:4.817,ww=min(2.237,space*.621)
     block(o,u,y,.073,ww+.381,h+.371,.144,m.white,2.111)
     box(o,u,y,.154,ww+.09,h+.077,.157,m.lining)
     plane(o,u,y,.237,ww,h,m.glass)
     box(o,u,y,.28,.041,h,.06,m.brass)
     for(let j of [-1,0,1])box(o,u,y+j*h*.247,.28,ww,.038,.06,m.lining)
     box(o,u,y-h*.5-.143,.19,ww+.478,.156,.483,m.marble)
    }
   }else if(space>.981){
    for(const y of [3.647,11.027]){
     const crest=group(o,u,y,.095)
     const r=min(.367,.215*space)
     ring(crest,0,0,.016,r,.029,m.brass,26)
     for(let k=0;k<7;k++){
      const a=TAU*k/7
      oval(crest,sin(a)*r*.456,cos(a)*r*.456,.052,r*.101,r*.331,.024,m.brass,6).rotation.z=-a
     }
    }
   }
   if((i%2===0||n<=3)&&i<n-1)sconce(o,m,u+space*.48,2.614,.12)
  }
 }
 if(!open)fill(-half,half)
 else{
  const {center,edge,h,title,ink,sub}=open
  fill(-half,center-edge);fill(center+edge,half)
  block(o,center,(cap+h)*.5,-.134,edge*2,cap-h,.276,face,2.71)
  for(let s of [-1,1]){
   const k=center+s*(edge+.115)
   block(o,k,h*.5,.135,.312,h,.412,m.white,1.841)
   box(o,k,h*.5,.357,.041,h,.043,m.gilt)
   for(let y of [.194,h-.23])box(o,k,y,.16,.461,.383,.53,m.marble,.038,1)
   sconce(o,m,center+s*(edge+.593),2.647,.122)
  }
  for(const [dy,w,th,material] of [[.087,.563,.181,m.marble],[.209,.674,.082,m.brass],[.647,.486,.822,m.lining],[1.086,.764,.074,m.gilt],[1.212,.912,.211,m.marble]]){
   box(o,center,h+dy,.206,edge*2+w,th,.572,material)
  }
  plaque(o,title,center,h+.65,.523,edge*2+.197,.86,ink,'#ffe3a2',sub)
 }
 for(let [y,h,d,m0] of [[7.578,.137,.298,m.brass],[7.898,.531,.183,m.white],[8.206,.071,.357,m.gilt],[14.508,.19,.365,m.brass],[14.887,.586,.513,m.white],[15.239,.109,.734,m.gilt],[16.106,1.572,.949,m.marble],[16.913,.511,1.413,m.white]]){
  box(o,0,y,d*.452,length,h,d,m0)
 }
 const n=Math.round(length/.373)
 for(let j=0;j<n;j++){
  const xx=length*((j+.5)/n-.5)
  box(o,xx,15.683,.522,.218,.441,.179,m.brass)
 }
}
function room(q,i){
 const {w,m,o,hit,perch}=q
 const x=centerOf[i],a=lx[i],b=rx[i],width=b-a
 const d=depth-.456,dx=.368
 const start=a+dx,end=b-dx,len=end-start
 // Each hall has its own veneer, inlaid border and ceiling hue.
 block(o,x,-.054,0,width-.026,.108,depth*2-.106,m.floor,2.534)
 for(let n=0;n<3;n++){
  let t=[.386,.457,.541][n],color=n===1?m.brass:m.lining,weight=n===1?.108:.028
  for(let u of [-1,1]){
   box(o,x,.003,d*u-u*t,len-t*2,.007,weight,color)
   box(o,x+u*(len*.5-t),.003,0,weight,.007,2*(d-t),color)
  }
 }
 plane(o,x,.011,i===1?.938:-.514,i===1?10.24:9.728,i===1?10.24:9.728,m.mosaic).rotation.x=-PI/2
 block(o,x,ceiling+.042,0,width+.046,.113,2*depth,m.ceiling[i],3.02)
 if(i===1){
  for(let k of [-1,1]){
   const mark=k<0?'К А Р А У Л':'П Р И З М Ы'
   wall(o,m,k*(wing-dx),0,-k*PI/2,d*2,1,'inner',{center:k*middleDoor,edge:doorHalf,h:doorHeight,title:mark,sub:k<0?'КРЫЛО I    ·    ТРИ РУБИНА':'КРЫЛО II    ·    ТРИ ЦВЕТА',ink:k<0?'#7b2c2d':'#193d5e'})
  }
  wall(o,m,0,d,PI,len,1,'inner',{center:0,edge:span,h:portalHeight,title:'К   Н А Б Е Р Е Ж Н О Й',ink:'#1a413c'})
 }else{
  const k=i===0?-1:1
  wall(o,m,k*(wing+dx),0,k*PI/2,d*2,i,'inner',{center:-k*middleDoor,edge:doorHalf,h:doorHeight,title:'К   Ч А С А М',ink:'#1c463b',sub:'ЗАЛ ЗОЛОТОЙ КУКУШКИ'})
  wall(o,m,k<0?start:end,0,-k*PI/2,d*2,i,'outside')
  wall(o,m,x,d,PI,len,i,'outside')
 }
 wall(o,m,x,-d,0,len,i,'outside')
 if(i===1){
  for(const u of [-1,1])for(let z of [-8.379,.073,9.239]){
   shaft(o,m,u*5.623,z,.436,15.524)
   hit(u*5.623,7.742,z,1.027,15.484,1.027)
   const y=14.686
   perch([u*5.623-.537,y,z+.545],[u*5.623+.537,y,z+.545],'Капитель колонны')
  }
 }
 const lanternY=i===1?11.739:13.104
 crystal(o,m,x,lanternY,i===1?2.36:-.213,i===1?1.341:1)
 if(i===1)perch([-1.179,11.134,3.945],[1.179,11.134,3.945],'Люстра')
 hit(x,lanternY+.136,i===1?2.36:-.213,.917,2.723,1.067)
 pack(o);gilded(o)
}
function collision(hit){
 const h=ceiling+.147
 hit((west+east)/2,-.084,0,east-west,.168,depth*2-.056)
 hit((west+east)/2,ceiling+.079,0,east-west,.18,2*depth)
 for(let x of [west+.137,east-.137])hit(x,h/2,0,.339,h,2*depth)
 for(let x of [-wing,wing]){
  const front=middleDoor+doorHalf,back=middleDoor-doorHalf
  hit(x,h/2,(back-depth)*.5,.493,h,depth+back)
  hit(x,h/2,(depth+front)*.5,.493,h,depth-front)
  hit(x,(h+doorHeight)*.5,middleDoor,.493,h-doorHeight,doorHalf*2+.064)
 }
 hit((west+east)/2,h/2,-depth+.127,east-west,h,.386)
 hit((west-span)/2,h/2,depth-.119,-west-span,h,.394)
 hit((east+span)/2,h/2,depth-.119,east-span,h,.394)
 hit(0,(h+portalHeight)*.5,depth-.121,span*2,h-portalHeight,.397)
}
export function museumHall(w){
 const m=museumFinishes()
 const hit=(x,y,z,dx,dy,dz)=>w.hit(x+MX,y+MY,z+MZ,dx,dy,dz)
 const perch=(a,b,title)=>w.perch(worldAt(a),worldAt(b),title)
 const facade=w.chunk(MX,MY,MZ)
 threshold(facade,m,hit,perch)
 collision(hit)
 const rooms=centerOf.map((x,i)=>{
  const o=w.chunk(MX,MY,MZ)
  const section={o,w,m,hit,perch}
  room(section,i)
  return o
 })
 const museum=w.museum={m,rooms,facade,hit,perch}
 guardRoom(museum)
 prismRoom(museum)
 clockRoom(museum)
 w.tick((t,dt,s,p,now)=>{
  const x=p.x-MX,z=p.z-MZ,h=p.y-MY
  const visit=abs(x)<56&&z>-depth-11&&z<58&&h<31
  const inside=h<ceiling+.73&&x>west-.31&&x<east+.31&&z>-depth-.48&&z<=depth+.68
  const portal=visit&&z>depth-.56&&z<49&&abs(x)<13+z*.44&&h<11.38
  facade.visible=inside||z>depth-12.65
  rooms[1].visible=inside||portal
  for(let i of [0,2]){
   rooms[i].visible=inside&&(i===0?x<wing:x> -wing)||portal&&z<depth+7
  }
  museum.inside=inside
  museum.guards(t,dt,now,s.museum,museum.watch)
  museum.prisms(dt,s.museum)
  museum.clock(t,dt,now,s.museum)
 })
 return museum
}
