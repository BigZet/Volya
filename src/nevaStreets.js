import {scenery} from './worldProps'
import * as T from 'three'
import {ao,block,box,C,cyl,flat,glow,grid,group,label,mat,mesh,mix,oval,pack,PI,pipe,plane,ring,rng,rod,TAU,tint,textured,V} from './geo'
import {circ,cloth,disk,grain,metal,profile,tile} from './details'
import {Panorama,coords,district} from './nevaMesh'
import {WALK,ROAD,busLane,inBuilding,wet,heightAt} from './nevaPlan'
import {rail} from './nevaGround'
import {centred,enamel,mounted,scuff} from './nevaSigns'

const spruce=0x34534b,iron=0x283739,copper=0xca9351,ochre=0xe8a849,black=0x273032,dry=0xe9dfc6
function lamps(m){
 const lantern=m.lantern=mat(0xffffff,.196,.214,{vertexColors:true,emissive:0xffbd62,emissiveIntensity:.738})
 lantern.userData.shadow=false
}
function gaslight(p,m,x,y,z,k){
 ;(m.lanterns??=[]).push(p.point(x,y+.451*k,z))
 // Six sided old oil lantern. A small pagoda cap sheds rain off the glass.
 p.pole([x,y,z],[x,y+.117*k,z],.168*k,m.cast,iron,6,.251*k,true)
 p.pole([x,y+.118*k,z],[x,y+.784*k,z],.216*k,m.lantern,0xffe8b5,6,.315*k)
 p.pole([x,y+.773*k,z],[x,y+.873*k,z],.374*k,m.cast,spruce,6,.377*k,true)
 p.pole([x,y+.857*k,z],[x,y+1.148*k,z],.362*k,m.cast,iron,6,.065*k,true)
 p.pole([x,y+1.14*k,z],[x,y+1.283*k,z],.067*k,m.cast,copper,6,.024*k,true)
 for(let i=0;i<6;i++){
  let v=TAU*i/6,dx=.218*k*Math.cos(v),dz=.218*k*Math.sin(v)
  p.pole([x+dx,y+.09*k,z+dz],[x+1.492*dx,y+.782*k,z+1.492*dz],.017*k,m.cast,iron,4)
 }
}
function standard(w,q,m,x,z,angle=0,double=false,tall=false){
 if(inBuilding(x,z,.17)||heightAt(x,z)<WALK-.007||wet(x,z)||busLane(x,z,1.715))return
 const p=q.cloneAt(x,z,angle)
 const base=WALK,h=tall?9.671:7.386
 p.box(0,base+.157,0,.433,.314,.433,m.stone,0xb9b5ad)
 p.pole([0,base+.278,0],[0,base+.578,0],.212,m.cast,iron,8,.206,true)
 p.pole([0,base+.517,0],[0,base+1.313,0],.169,m.cast,spruce,8,.13)
 p.pole([0,base+1.227,0],[0,h+.337,0],.091,m.cast,iron,8,.057,true)
 for(let y of [base+.591,base+1.279,h-.274,h+.013]){
  const r=y<base+1.414?.161:.097
  p.pole([0,y-.048,0],[0,y+.038,0],r,m.cast,y>h-.3?copper:iron,8,r,true)
 }
 w.hit(x,(h+base)*.5,z,.177,h-base,.177)
 for(let side of double?[-1,1]:[1]){
  const span=side*(double?.959:1.083)
  const u=span
  p.pole([0,h,0],[u,h,0],.051,m.cast,iron,7)
  p.pole([0,h-.63,0],[u*.41,h-.107,0],.032,m.cast,iron,5)
  p.pole([u*.41,h-.107,0],[u,h,0],.029,m.cast,iron,5)
  gaslight(p,m,u,h+.03,0,double?.774:.884)
  w.perch(p.point(side*.131,h+.052),p.point(u-side*.172,h+.052),'Кронштейн фонаря')
 }
 if(double)gaslight(p,m,0,h+.297,0,.951)
 else p.pole([0,h+.188,0],[0,h+.596,0],.082,m.cast,copper,8,.013,true)
}
function wire(w,q,m,a,b,sag,segments=7,r=.017,label='Провод'){
 let previous
 for(let i=0;i<=segments;i++){
  const u=i/segments
  const pt=[mix(a[0],b[0],u),mix(a[1],b[1],u)-4*u*(1-u)*sag,mix(a[2],b[2],u)]
  if(previous){
   q.pole(previous,pt,r,m.cast,0x272c2d,5)
   if(label&&i>=2&&i<segments&&i%2===0&&Math.hypot(pt[0]-previous[0],pt[2]-previous[2])>.768){
    w.perch([previous[0],previous[1]+r,previous[2]],[pt[0],pt[1]+r,pt[2]],label)
   }
  }
  previous=pt
 }
}
const overhead=[
 [true,-10.5,[-59.847,-44.123,-30.719,-15.616,-.511,14.729,31.813,47.687,61.317,78.715,93.182]],
 [true,32.5,[-59.911,-44.698,-29.761,-14.318,1.723,16.332,30.711,46.872,62.149,77.374,93.781]],
 [false,-36.25,[-43.181,-28.363,-14.781,1.861,17.067,26.574,39.253]],
 [false,55.25,[-77.721,-61.337,-44.22,-27.241,-16.421,.739,17.736,26.259,39.527]]
]
function transit(w,q,m){
 for(let [ns,line,values] of overhead){
  for(let j=0;j<values.length;j++){
   let u=values[j]
   const x=ns?line:u,z=ns?u:line
   const yaw=ns?0:-PI*.5
   const p=q.cloneAt(x,z,yaw)
   const at=(a,y)=>p.point(a,y)
   let edge=4.159
   for(let sign of [-1,1]){
    const [cx,,cz]=at(sign*edge,3.2)
    const inRoad=busLane(cx,cz,1.994)||heightAt(cx,cz)!==WALK
    if(!inRoad&& !inBuilding(cx,cz,.161)){
     p.pole([sign*edge,WALK,0],[sign*edge,11.149,0],.087,m.cast,iron,8,.054,true)
     p.pole([sign*edge,WALK,0],[sign*edge,4.467,0],.126,m.cast,0x545d58,7,.108)
     p.pole([sign*edge,10.777,0],[sign*edge,10.918,0],.123,m.cast,0xb2a47b,7,.123,true)
     w.hit(cx,7.133,cz,.169,7.866,.169)
    }else{
     // Leave a gap at the junction rather than hang a fitting in the air.
     edge=-1
     break
    }
   }
   if(edge<0)continue
   wire(w,q,m,at(-edge,10.848),at(edge,10.848),.483,8,.014,'Поперечная растяжка')
   for(let a of [-1,1]){
    p.pole([a*1.542,10.416,0],[a*1.542,10.117,0],.024,m.cast,iron,5)
    p.box(a*1.542,10.339,0,.109,.128,.078,m.trim,0xbab19d)
   }
  }
  // Contact wires sit well above the roof of a moving bus. Two insulated
  // cable drops carry a small street light across the centre between tracks.
  for(let i=1;i<values.length;i++){
   let a=values[i-1],b=values[i]
   for(let offset of [-1.542,1.542]){
    const u=ns?[line+offset,10.165,a]:[a,10.165,line+offset]
    const v=ns?[line+offset,10.165,b]:[b,10.165,line+offset]
    wire(w,q,m,u,v,.278,8,.015,'Контактный провод')
   }
  }
 }
}
function lampsAndWires(w,q,m){
 const list=[
  [-14.399,-29.62,0],[-6.284,-21.653,PI],[-14.419,-14.221,0],[-6.488,-5.871,PI],[-14.412,5.981,0],
  [-14.632,15.692,0],[-6.367,23.834,PI],[-14.749,32.697,0],[-6.259,40.329,PI],[-14.571,47.616,0],
  [28.164,-30.058,0],[36.447,-22.152,PI],[28.118,-13.94,0],[36.489,-2.599,PI],
  [27.992,6.746,0],[36.494,16.378,PI],[28.37,26.577,0],[36.554,36.166,PI],[27.978,46.811,0],
  [-39.511,-40.481,-PI/2],[-21.283,-40.412,-PI/2],[-2.069,-40.342,-PI/2],[10.293,-40.454,-PI/2],[21.942,-40.623,-PI/2],
  [-42.791,59.479,PI/2],[-26.713,59.624,PI/2],[-15.562,59.616,PI/2],[4.238,59.678,PI/2],[21.259,59.548,PI/2]
 ]
 for(let [x,z,a] of list)standard(w,q,m,x,z,a,false,true)
 for(let [x,z] of [[5.354,.311],[23.284,8.106],[-66.38,17.383],[-60.436,5.72],[-27.221,-24],[-16.052,23.779],[13.711,31.869],
  [-70.311,-19.959],[-61.843,-19.982],[-49.993,-55.793],[-80.971,-55.803],[72.586,42.127],[65.747,17.13],[4.962,-117.01],
  [23.114,-116.372],[-4.484,-116.07],[22.626,13.27]])standard(w,q,m,x,z,0,true)
 for(let i=0;i<13;i++){
  const z=-59.83+i*12.871
  if(![2,5,9,10].includes(i))standard(w,q,m,41.191,z,PI*.5,true)
  if(i>=6&&![9,11].includes(i))standard(w,q,m,58.838,z-2.51,PI*.5,true)
  const x=-108.771+i*17.063
  standard(w,q,m,x,-66.966,0,true)
  standard(w,q,m,x+.721,-104.189,0,true)
 }
 transit(w,q,m)
 // Alley lines carry the wash between two courtyard buildings. The empty
 // centre is reserved for the resident cats and for a low pass through the arch.
 for(let i=0;i<3;i++){
  let z=1.411+i*7.397
  wire(w,q,m,[-72.647,12.342,z],[-57.844,12.047,z+1.223],1.314,11,.014,'Бельевая верёвка')
 }
}
function bench(w,q,m,x,z,yaw,items){
 const p=q.cloneAt(x,z,yaw)
 const h=heightAt(x,z)
 const colors=[0xe8b581,0xfed4a7,0xe5ad7a,0xfbf4e9,0xe2c797]
 items.push({x,y:h+.003,z,ry:yaw,sx:1.03,sy:1.028,sz:.982,color:colors[items.length%5]})
 let a=p.point(-.917,0,-.279),b=p.point(.917,0,.242)
 w.hit(x,h+.231,z,Math.abs(a[0]-b[0]),.462,Math.abs(a[2]-b[2]))
 w.perch(p.point(-.871,h+.922,-.278),p.point(.871,h+.922,-.278),'Спинка скамейки')
 for(let sign of [-1,1])for(let rear of [-1,1]){
  let [u,,v]=p.point(sign*.742,0,rear*.296)
  w.darkenStreet(u,v,.229,.239,.611)
 }
}
function trash(w,q,m,x,z,items){
 const h=heightAt(x,z)
 items.push({x,y:h,z,ry:items.length*PI*.5,sx:.847,sy:.724,sz:.844})
 w.hit(x,h+.362,z,.449,.724,.448)
}
function furniture(w,q,m){
 const seats=[],bins=[]
 for(let [x,z,a=0] of [
  [-1.51,4.881,1],[6.417,2.51,-1],[2.324,-5.617,0],[11.3,8.764,2],[19.692,8.773,2],
  [2.431,12.634,2],[9.847,11.448,2],[2.42,36.31,1],[14.697,44.771,2],
  [-53.211,-20.16,2],[-77.822,-20.561,2],[-60.221,15.116,-1],[-71.299,3.881,1],
  [-17.423,-17.815,-1],[-26.128,-17.181,1],[-27.812,44.565,2],[-35.26,44.577,2],
  [40.632,15.266,-1],[40.664,30.64,-1],[59.397,39.272,1],[71.213,33.45,-1],
  [-9.814,-66.586,2],[8.771,-66.597,2],[16.778,-105.186,0],[-23.749,-105.287,0]
 ])bench(w,q,m,x,z,a*PI/2,seats)
 for(let [x,z] of [[-.963,6.428],[7.017,4.031],[12.907,8.618],[-4.983,12.248],
  [-16.218,-16.427],[40.561,13.846],[59.389,37.427],[-25.64,44.493],
  [72.812,33.417],[-54.693,-20.317],[-71.54,7.384],[39.189,-47.346]])trash(w,q,m,x,z,bins)
 scenery(w,'Bench',seats,{distance:82,tag:'Скамейки'})
 scenery(w,'Litter',bins,{distance:59,tag:'Урны'})
}
function streetName(w,q,m){
 // A shared atlas keeps every hand-lettered address on the same draw call.
 const entries=[
  ['Почтамтская','улица',17,-4.472,7.961,16.141,-1],['Почтамтская','улица',16,-14.763,8.082,2.996,1],
  ['Почтамтская','улица',19,-4.478,7.585,43.466,-1],['Почтамтская','улица',11,-4.521,7.534,-9.944,-1],
  ['Почтамтская','улица',12,-15.571,7.482,-27.817,1],['Университетская','улица',3,-16.612,8.441,-41.218,0],
  ['Университетская','улица',8,-2.716,7.536,-31.118,2],['Университетская','улица',12,24.167,8.193,-31.889,2],
  ['Крюкова канала','набережная',2,26.134,7.521,-43.027,1],['Крюкова канала','набережная',4,26.56,7.972,-29.781,1],
  ['Крюкова канала','набережная',8,26.446,7.57,16.197,1],['Крюкова канала','набережная',12,26.47,7.58,43.507,1],
  ['Крюкова канала','набережная',13,60.701,7.701,5.181,-1],['Крюкова канала','набережная',15,60.367,7.591,63.141,-1],
  ['Спортивная','улица',1,-26.448,7.643,60.917,2],['Спортивная','улица',5,-2.143,7.572,60.943,2],
  ['Спортивная','улица',7,23.933,7.57,60.943,2],['Спортивная','улица',9,62.695,7.57,61.079,2],
  ['Спортивная','улица',6,24.015,7.603,50.315,0],['Птичий','переулок',4,1.878,7.633,14.533,2],
  ['Птичий','переулок',8,23.611,7.613,14.068,2],['Птичий','переулок',1,-16.995,7.984,4.627,0],
  ['Кошачий','переулок',1,-48.981,7.631,6.392,1],['Кошачий','переулок',3,-48.981,7.632,13.196,1],
  ['Портовая','улица',7,79.901,7.896,17.628,-1],['Портовая','улица',6,89.533,7.643,7.367,0],
  ['Университетская','улица',1,-42.147,7.493,-41.211,0],['Университетская','улица',9,24.012,7.642,-41.204,0]
 ]
 const map=tile('neva/cityaddresses',(c,W,H)=>{
  for(let [i,[name,kind,num]] of entries.entries()){
   let x=i%4*512,y=Math.floor(i/4)*128
   c.save();c.translate(x,y)
   c.fillStyle='#153a53';c.fillRect(0,0,512,128)
   c.strokeStyle='#dfedf2';c.lineWidth=3;c.strokeRect(6,6,500,116)
   c.beginPath();c.moveTo(403,7);c.lineTo(403,121);c.stroke()
   centred(c,name,207,50,372,47,'#f8f3e6','Georgia')
   centred(c,kind,205,93,321,31,'#ecf1ed','Georgia','normal')
   centred(c,String(num),453,67,86,73,'#f0ede3','Arial')
   c.restore()
  }
 },2048,1024)
 const surface=mat(0xffffff,.48,.176,{map,vertexColors:true})
 surface.userData.shadow=false
 entries.forEach(([,kind,num,x,y,z,rot],i)=>{
  const p=q.cloneAt(x,z,rot*PI/2)
  p.box(0,y,.114,1.953,.522,.246,m.cast,iron,31)
  p.plane(0,y,.242,1.947,.493,surface,0xffffff,coords((i%4+.007)*.25,(7-Math.floor(i/4)+.018)*.125,.247,.12))
 })
}
export function streets(w,m){
 const lights=new Panorama(),q=new Panorama()
 lamps(m)
 lampsAndWires(w,lights,m)
 streetName(w,q,m)
 furniture(w,q,m)
 lights.flush(w.scene,{name:'Чугунные фонари и провода'})
 q.flush(w.scene,{name:'Таблички улиц и скамейки'})
}
