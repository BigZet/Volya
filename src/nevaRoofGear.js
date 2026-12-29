import * as T from 'three'
import {C,PI,TAU,flat,mat,rng} from './geo'
import {tile} from './details'
import {scenery} from './worldProps'
import {buildings,shapeOf} from './nevaPlan'
import {Panorama,coords,district} from './nevaMesh'
import {centred,scuff} from './nevaSigns'

const lead=0x575f5e,zinc=0x9ca39e,steel=0x394345,ink=0x282c2f
// width, height, depth, X and Z offsets in unscaled local model coordinates.
// Feet sit on the support, including dishes whose masts overhang the base.
const spec={
 Hatch:[1.26,.53,1.26,0,.006],Exhaust:[1.16,.97,1.18,0,0],
 Vent:[1.82,.28,.827,0,0],Satellite:[1.152,.198,1.29,0,0],
 Lift:[3.252,3.02,2.79,0,0],HVAC:[3.266,1.50,2.201,0,-.147],
 Tube:[4.294,.332,.436,0,0],Condenser:[2.767,1.184,1.694,0,-.474],
 Tubes:[3.293,.807,.292,.038,.179],RoofSign:[10.2,.096,2.811,0,-1.129],
 Sprout:[1.897,.466,.864,.095,0],Tomato:[.644,.662,.619,0,0],
 Concrete:[1.964,.67,.97,0,0],Alley:[3.44,.283,.66,0,.311],
 GreatPot:[.538,.387,.534,0,0],Aspidistra:[.376,.311,.366,0,0],
 CafeChair:[.437,.468,.421,0,0],Marble:[.571,.752,.572,0,0],
 Cafe:[.611,.751,.61,0,0],Sunshade:[.071,2.039,.071,0,0],
 Louver:[1.116,.644,.181,0,.101],Bench:[1.796,.451,.578,0,0],
 HatchBox:[1,1,1,0,0]
}
function coverMap(){
 const map=tile('neva/roof/soft',(c,W)=>{
  let grad=c.createRadialGradient(256,256,0,256,256,256)
  grad.addColorStop(0,'rgba(17,22,30,.771)')
  grad.addColorStop(.41,'rgba(17,22,30,.493)')
  grad.addColorStop(.721,'rgba(19,21,30,.221)')
  grad.addColorStop(1,'rgba(17,19,30,0)')
  c.fillStyle=grad;c.fillRect(0,0,W,W)
 },512)
 return flat(0xffffff,{map,transparent:true,depthWrite:false,vertexColors:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2})
}
function rotatedBounds(w,x,y,z,a,width,height,depth,dx=0,dz=0){
 const c=Math.cos(a),s=Math.sin(a)
 const X=x+c*dx+s*dz,Z=z-s*dx+c*dz
 const u=width*Math.abs(c)+depth*Math.abs(s),v=width*Math.abs(s)+depth*Math.abs(c)
 if(height>.001)w.hit(X,y+height*.5,Z,u,height,v)
 return [X,Z,u,v]
}
export function rooftopProps(w,m){
 const pools={},surface=coverMap(),shade=new Panorama()
 function shadow(x,y,z,width,depth,angle=0){
  const p=shade.cloneAt(x,z,angle)
  p.floor(0,y+.009,0,width,depth,surface,0xffffff,coords())
 }
 function asset(name,x,y,z,angle=0,scale=1,color=0xffffff,collision=true,ao=true){
  const [dx,dy,dz,u,v]=spec[name]||spec.HatchBox
  const [sx,sy,sz]=Array.isArray(scale)?scale:[scale,scale,scale]
  ;(pools[name]??=[]).push({x,y,z,ry:angle,sx,sy,sz,color})
  const width=dx*sx,depth=dz*sz,height=dy*sy
  if(collision)rotatedBounds(w,x,y,z,angle,width,height,depth,u*sx,v*sz)
  const p=new Panorama().cloneAt(x,z,angle)
  const [xx,,zz]=p.point(u*sx,y,v*sz)
  if(ao){
   shadow(xx,y,zz,width*1.691+.23,depth*1.661+.27,angle)
   if(width*depth>1.722)shadow(xx,y+.003,zz,width*2.479+.383,depth*2.631+.44,angle)
  }
  if(name==='HVAC'||name==='Condenser'||name==='Hatch'||name==='Lift'){
   const a=p.point((u-dx*.419)*sx,y+height+.003,v*sz),b=p.point((u+dx*.419)*sx,y+height+.003,v*sz)
   w.perch(a,b,name==='Lift'?'Крыша лифтовой':'Вентиляция')
  }
  if(name==='Satellite'){
   rotatedBounds(w,x,y,z,angle,.75*sx,1.12*sy,.653*sz,0,-.161*sz)
  }
  if(name==='Vent'){
   for(let j=-1;j<=1;j++)rotatedBounds(w,x,y,z,angle,.26*sx,(j===0?1.42:j===1?2.244:1.887)*sy,.254*sz,j*.56*sx)
  }
  if(name==='Tubes')rotatedBounds(w,x,y,z,angle,.213*sx,2.322*sy,.226*sz,1.588*sx,.17*sz)
  return p
 }
 function done(){
  shade.flush(w.scene,{name:'Контактные тени на крышах',cast:false,receive:false,w,distance:82})
  for(let [id,sites] of Object.entries(pools)){
   const plant=['Sprout','Tomato','GreatPot','Alley','Aspidistra'].includes(id)
   const reach=id==='RoofSign'?218:plant?49:['Lift','HVAC','Condenser','Vent','Exhaust','Satellite','Sunshade'].includes(id)?149:74
   scenery(w,id,sites,{distance:reach,wind:plant?.025:0,tag:'На плоских крышах'})
  }
 }
 return {asset,shadow,done}
}
function rails(w,m,q,x,y,z,a,span){
 let p=q.cloneAt(x,z,a)
 const count=Math.max(2,Math.ceil(span/1.71))
 for(let j=0;j<=count;j++){
  const u=span*(j/count-.5)
  p.box(u,y+.479,0,.039,.958,.039,m.cast,steel)
  p.box(u,y+.038,0,.168,.076,.14,m.sheet,lead)
 }
 p.pole([-span*.5,y+.929,0],[span*.5,y+.929,0],.028,m.cast,zinc,6)
 p.pole([-span*.5,y+.526,0],[span*.5,y+.526,0],.016,m.cast,steel,5)
 w.perch(p.point(-span*.46,y+.956),p.point(span*.46,y+.956),'Перила кровли')
}
function airHandler(w,m,q,kit,h,i){
 const {l,r,b,f,h:y,width:d,depth:t,cx,cz,kind}=h
 const [a,b0]=[l+2.437,b+2.13]
 const paint=[0xe4e0d3,0xc1c6bd,0xd4ceb9,0xc9d0d7][i%4]
 kit.asset('Lift',a,y,b0,0,1,paint)
 kit.asset('Hatch',r-1.787,y,f-1.584,PI*.5,.946,0xb7c7c0)
 if(d>11&&t>8.84){
  kit.asset('HVAC',r-2.614,y,b+3.081,PI*.5,1,paint)
  kit.asset('Exhaust',a-.843,y,cz+.88,.341,1.209,paint)
  kit.asset('Exhaust',a+1.143,y,cz+.88,.541,1.104,paint)
  kit.asset('Vent',r-1.147,y,cz+.638,PI/2,.973,paint)
  const len=d-6.67
  for(let k=0;k<2;k++){
   const x=cx-.117
   const dx=len*.5
   let z=f-2.41+.519*k
   q.pole([x-dx,y+.276,z],[x+dx,y+.276,z],.118,m.sheet,k?lead:0x834230,9)
   for(let j=0;j<Math.ceil(len/1.678);j++){
    const u=x-dx+(j+.5)*len/Math.ceil(len/1.678)
    q.box(u,y+.104,z,.176,.209,.355,m.trim,0x8c8780)
    q.pole([u-.041,y+.276,z],[u+.041,y+.276,z],.146,m.sheet,steel,9)
   }
   for(let s of [-1,1]){
    q.pole([x+dx*s,y+.276,z],[x+dx*s,y,z],.116,m.sheet,k?lead:0x784636,9)
   }
   w.perch([x-dx,y+.403,z],[x+dx,y+.403,z],'Труба')
  }
  w.hit(cx-.117,y+.196,f-2.15,len,.392,.772)
  kit.shadow(cx-.117,y,f-2.15,len*1.413,1.672)
  if(t>13.6&&d>18.1){
   for(let k=0;k<2;k++)kit.asset('Condenser',cx-1.53+k*3.166,y,b+3.271,0,1,paint)
   kit.asset('Tube',cx,y,b+4.726,0,[1.931,.854,.871],0xbecaca)
  }
 }
 rails(w,m,q,cx,y,b+.138,0,d-.814)
 rails(w,m,q,l+.138,y,cz,PI*.5,t-.861)
}
function foodGarden(w,m,q,kit,h,index){
 const {l,b,r,f,h:y,cx,cz,width,depth}=h
 const e=new Panorama()
 const size=1+(index%3)*.061
 const home=Math.abs(cx-21.1395)<.055&&Math.abs(cz-81.6145)<.065
 for(let j=0;j<(home?1:2);j++){
  for(let i=0;i<3;i++){
   const x=l+2.092+i*2.148,z=b+1.882+j*2.516
   if(x>r-2.937||z>f-4.117)continue
   kit.asset('Sprout',x,y+.011,z,0,.968,0xffffff)
   if(i===0||j===1)kit.asset('Tomato',x-.246,y+.486,z,1.724,.789,0xfff2d5,false,false)
  }
 }
 if(!home)kit.asset('Alley',r-1.448,y,cz,-PI*.5,1)
 kit.asset('Satellite',r-1.732,y,b+1.837,.784,1.301)
 kit.asset('Hatch',l+(home?.761:1.73),y,f-1.345,-PI*.5)
 if(width>10.221)kit.asset('Bench',cx,y,f-1.693,PI,.982,0xd89860)
 kit.asset('Aspidistra',home?r-.884:cx+1.811,y,f-1.463,.692,size)
 rails(w,m,q,cx,y,f-.169,0,width-.842)
 rails(w,m,q,r-.169,y,cz,PI*.5,depth-.76)
}
function frameAd(w,m,q,kit,x,y,z,ry,k=0,size=.851){
 const labels=[
  ['СЕВЕРНЫЙ ВЕТЕР','ЧАЙНАЯ У МАЯКА','пн — вс    8:00 — 23:00','#315447','#cd6950'],
  ['БЕЛЫЕ НОЧИ','ПРОГУЛКИ ПО НЕВЕ','Причал № 6    •    До развода мостов','#25485b','#b54c42'],
  ['ПЕТРОГРАДСКАЯ','ЛЬНЯНАЯ МАНУФАКТУРА','Фабричная лавка    •    с 1906 года','#8c493f','#345a60']
 ][k]
 const map=tile('neva/sky-ad-'+k,(c,W,H)=>{
  c.fillStyle=labels[3];c.fillRect(0,0,W,H)
  c.strokeStyle='#e5d4ac';c.lineWidth=7;c.strokeRect(26,24,W-52,H-48)
  c.fillStyle=labels[4];c.fillRect(W*.251,H*.127,W*.498,H*.171)
  centred(c,labels[1],W*.5,H*.215,W*.428,H*.092,'#fff1c5','Arial','bold',true)
  centred(c,labels[0],W*.5,H*.523,W*.863,H*.273,'#fff4db','Georgia','bold',true)
  centred(c,labels[2],W*.5,H*.791,W*.542,H*.112,'#fce2b6','Georgia','normal')
  for(let s of [-1,1]){
   const px=W*.5+s*W*.351
   c.beginPath();c.arc(px,H*.797,H*.037,0,TAU);c.fillStyle='#cca252';c.fill()
   c.fillRect(px-W*.047,H*.797,W*.094,2)
  }
  scuff(c,W,H,317*k+155,.176)
 },1536,452)
 const card=mat(0xffffff,.643,.096,{map,vertexColors:true,emissiveMap:map,emissive:0xffe4b3,emissiveIntensity:.141})
 const p=q.cloneAt(x,z,ry)
 kit.asset('RoofSign',x,y,z,ry,size)
 p.plane(0,y+3.5*size,.018,9.913*size,2.919*size,card,0xffffff,coords())
 p.cloneAt(0,0,PI).plane(0,y+3.5*size,.036,9.913*size,2.919*size,m.sheet,0x555f61)
 rotatedBounds(w,x,y+2.01*size,z,ry,10.151*size,3.049*size,.193*size)
 w.perch(p.point(-4.86*size,y+5.079*size),p.point(4.86*size,y+5.079*size),'Рекламный щит')
 for(let j=-2;j<=2;j++){
  const a=j*2.181*size
  p.pole([a,y+4.987*size,0],[a,y+5.061*size,.554*size],.027,m.cast,steel,5)
  p.box(a,y+5.021*size,.522*size,.471,.099,.196,m.sheet,steel)
  p.box(a,y+4.972*size,.526*size,.427,.034,.157,m.trim,0xf1ce8d)
 }
}
function aerial(w,m,q,x,y,z,a,high=4.043){
 const p=q.cloneAt(x,z,a)
 const top=y+high
 p.pole([0,y-.37,0],[0,top,0],.041,m.cast,lead,7,.022)
 for(let r of [.27,.662,.929])p.pole([0,top-r,0],[0,top-r-.072,0],.047,m.cast,ink,6)
 p.pole([0,top-.119,-.371],[0,top-.119,1.631],.018,m.sheet,zinc,5)
 for(let k=0;k<10;k++){
  const z0=k*.182-.271,r=.687-.0273*k
  p.pole([-r,top-.096,z0],[r,top-.096,z0],.011,m.sheet,zinc,4)
 }
 p.pole([0,top-.128,-.358],[0,top+.31,-.523],.013,m.cast,lead,4)
 p.pole([0,top-.128,-.358],[0,top-.556,-.523],.013,m.cast,lead,4)
 for(let s of [-1,1])p.pole([-.69,top-.101+s*.384,-.519],[.678,top-.101+s*.384,-.519],.012,m.sheet,zinc,4)
 w.perch(p.point(-.66,top-.082,-.271),p.point(.66,top-.082,-.271),'Телевизионная антенна')
 w.perch(p.point(.016,top-.078,.151),p.point(.016,top-.078,1.56),'Телевизионная антенна')
 w.hit(x,(y+top)*.5,z,.068,high,.069)
}
export function roofGear(w,m,kit){
 const q=new Panorama(),detailed=new Map()
 const next=rng(396)
 for(let [i,entry] of buildings.entries()){
  const h=shapeOf(entry)
  const {l,r,b,f,kind,h:base,width,depth,roof,cx,cz}=h
  if(roof==='flat'){
   if(['works','factory'].includes(kind))airHandler(w,m,q,kit,h,i)
   else if(kind==='homes')foodGarden(w,m,q,kit,h,i)
   else if(kind==='palace'){
    kit.asset('Vent',l+2.159,base,b+2.781,PI*.5,.774,0xbebcb2)
    kit.asset('Hatch',r-2.037,base,f-2.646,0,.933)
    kit.asset('Satellite',l+2.831,base,f-2.211,1.436,1.217)
    kit.asset('Tubes',cx,base,b+1.738,0,1.189,0xb8b9ad)
    for(let j of [-1,0,1]){
     q.box(cx+j*1.541,base+.248,b+1.936,.183,.496,.31,m.cast,steel)
     q.box(cx+j*1.541,base+.071,b+1.936,.431,.142,.47,m.stone,0x999790)
    }
    rails(w,m,q,cx,base,b+.224,0,width-.776)
   }else if(kind==='tailor'){
    kit.asset('Vent',l+1.371,base,b+2.047,PI*.5,1.148,0xc6c6ab)
    kit.asset('Hatch',r-3.091,base,b+2.412,.0,1)
   }
  }else if(i%4===1||i%5===2){
   const maxRise=Math.min(roof==='mansard'?3.791:3.113,(Math.min(width,depth)*.5+.03)*(roof==='mansard'?.672:.484))
   const p=district(detailed,cx,cz,67)
   const offset=width>depth?Math.min(1.811,(width-depth)*.113):0
   aerial(w,m,p,cx+offset,base+maxRise,cz,next()*TAU,2.981+next()*2.771)
  }
 }
 frameAd(w,m,q,kit,62.82,12.861,.783,-PI*.5,0,.741)
 frameAd(w,m,q,kit,112.339,13.671,29.099,0,2,.879)
 frameAd(w,m,q,kit,-.879,15.64,86.239,0,1,.719)
 q.flush(w.scene,{name:'Оборудование на крышах'})
 for(let p of detailed.values())p.flush(w.scene,{name:'Антенны',w,distance:96,cast:false})
}
export {rails as roofRails}
