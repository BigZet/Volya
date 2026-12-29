// Low passenger launches. Their roofs fit under all three spans of the Neva
// bridges, including the feather clearance of a bird riding on top.
import * as T from 'three'
import {group,mat,PI,rng,TAU} from './geo'
import {tile} from './details'
import {coords,Panorama} from './nevaMesh'
import {boatAt,ferries} from './nevaRoutes'
import {centred,scuff} from './nevaSigns'
import {launchEffects} from './nevaWake'
import {passenger} from './avenue'
import {attachSteamer} from './nevaSteamer'

const cream=0xe8e4d7,navy=0x213952,gold=0xe0b472,trim=0x24343a
const colors=[0x19405d,0x317071,0x2e5244,0xb24532,0x254457,0x26777c,0xb44429,0x304553]
const moored={name:'Окунь',width:1.854,length:4.38,deck:1.918}
function launchAtlas(){
 const canvas=tile('river/fleet',(c,W,H)=>{
  const r=rng(53171)
  c.fillStyle='#e7e5d8';c.fillRect(0,0,W,H)
  for(const [i,f] of [...ferries,moored].entries()){
   const x=i%2*512,y=(i>>1)*96
   c.fillStyle='#244057';c.fillRect(x,y,512,96)
   c.fillStyle='#d4b47f';c.fillRect(x,82+y,512,4)
   centred(c,f.name.toUpperCase(),x+256,y+44,451,51,'#fff2d4','Georgia','bold',true)
  }
  for(let i=0;i<8;i++){
   const x=i%4*256,y=384+(i>>2)*256
   c.save()
   c.translate(x,y)
   c.beginPath();c.rect(0,0,256,256);c.clip()
   const glass=c.createLinearGradient(0,0,0,256)
   glass.addColorStop(0,'#2b434d');glass.addColorStop(.33,'#74909b')
   glass.addColorStop(.46,'#425962');glass.addColorStop(.9,'#10232a')
   c.fillStyle=glass;c.fillRect(0,0,256,256)
   for(let j=0;j<6;j++){
    let u=48*j
    c.fillStyle='rgba(16,42,51,.29)'
    c.fillRect(u,78+r()*51,47,160)
    c.fillStyle='rgba(242,218,164,.25)'
    for(let k=0;k<4;k++)c.fillRect(u+7+k*9,130,5,11)
   }
   for(let j=0;j<2;j++){
    let u=r()*173+48,v=112+r()*58
    c.fillStyle='#192932'
    c.beginPath();c.arc(u,v,21+r()*8,0,TAU);c.fill()
    c.beginPath();c.ellipse(u+7,v+77,48,52,0,0,TAU);c.fill()
   }
   c.strokeStyle='rgba(190,212,222,.124)';c.lineWidth=25
   c.beginPath();c.moveTo(174,0);c.lineTo(42,260);c.stroke()
   c.fillStyle='#172733';c.fillRect(0,224,256,32)
   c.restore()
  }
  scuff(c,W,H,393,.092)
 },1024,1024)
 const material=mat(0xffffff,.278,.197,{map:canvas,vertexColors:true})
 material.userData.shadow=false
 return material
}
function hull(p,m,f,color){
 const r=f.width*.5+.128
 // Sections run from stern to stem. Keel, bevel, antifouling boot,
 // painted clinkers, rub rail and coaming each have their own contour.
 const rows=[[-3.877,.854,-.843],[-3.576,.913,-.886],[-2.664,1,-.921],[1.757,1,-.921],[2.533,.93,-.876],[3.183,.791,-.801],[3.818,.473,-.672],[4.181,.231,-.598],[4.43,.006,-.56]]
 const layers=[[-2.061,.453,trim],[-1.718,.769,0x742c23],[-1.523,.873,color],[-1.392,.921,cream],[-1.35,.935,color],[-1.017,.982,trim],[-.983,1,trim],[-.894,.983,gold],[-.843,.981,cream]]
 for(let side of [-1,1]){
  let path=null
  for(let [x,b,top] of rows){
   const strip=layers.map(([h,k])=>p.point(x+(h+2)*Math.max(0,x-2.72)*.087,
     h+(h+2.061)/1.218*(top+.843),side*b*r*k))
   const crown=strip.at(-1)
   strip.push([crown[0],crown[1],0])
   if(path){
    for(let j=0;j<strip.length-1;j++){
     const face=[path[j],strip[j],strip[j+1],path[j+1]]
     if(side<0)face.reverse()
     p.quad(j===strip.length-2?m.wood:m.sheet,layers[j][2],...face)
    }
   }else{
    for(let j=0;j<strip.length-2;j++){
     const face=[strip[j],strip[j].slice(),strip[j+1].slice(),strip[j+1]]
     face[1][2]=0;face[2][2]=0
     if(side>0)face.reverse()
     p.quad(m.sheet,layers[j][2],...face)
    }
   }
   path=strip
  }
  for(let j=0;j<=6;j++){
   const x=j*.838-3.648,z=side*r*.928
   p.pole([x,-.916,z],[x,-.557,z],.016,m.cast,cream,5)
   if(j>0)p.pole([x-.847,-.557,z],[x+.014,-.557,z],.021,m.cast,cream,5)
  }
  let rail=[1.38,-.557,side*r*.928]
  for(let [x,b,top] of rows.slice(4)){
   let z=b*r*side*.893
   let pos=[x+.103,top+.345,z]
   p.pole([x+.104,top,z],pos,.021,m.cast,cream,5)
   p.pole(rail,pos,.024,m.cast,cream,5)
   rail=pos
  }
  for(let x of [-3.143,-1.444,1.371]){
   const z=(x< -3?r*.937:r)*side
   p.pole([x,-.567,z],[x,-.934,z+side*.063],.011,m.cast,0xd2b77b,4)
   p.pole([x,-1.37,z+side*.087],[x,-.953,z+side*.074],.092,m.sheet,0xe2e0c6,7,.092,true)
   p.pole([x,-1.451,z+side*.088],[x,-1.351,z+side*.087],.032,m.sheet,navy,7,.092,true)
   p.pole([x,-.964,z+side*.074],[x,-.911,z+side*.072],.092,m.sheet,navy,7,.031,true)
  }
 }
}
function launch(p,m,f,id,far){
 const roof=f.length,r=f.width*.5,col=colors[id]
 hull(p,m,f,col)
 far.box(0,-.459,0,roof-.45,.892,f.width-.092,m.sheet,cream)
 p.box(0,-.082,0,roof-.076,.142,f.width-.036,m.sheet,col)
 p.box(0,-.033,0,roof,.066,f.width,m.sheet,cream)
 for(let i=-4;i<=4;i++)p.box(0,.003,i*r*.198,roof-.341,.006,.024,m.sheet,0xb5b6ac,8)
 for(let side of [-1,1]){
  const q=p.cloneAt(0,side*(r-.042),side<0?PI:0)
  const count=6,span=roof-.492
  for(let i=0;i<count;i++){
   const u=(i+.5)/count-.5,n=(i+id+(side<0?3:0))%8
   const pane=far.cloneAt(0,side*(r-.042),side<0?PI:0)
   pane.plane(u*span,-.411,.008,span/count-.079,.486,m.cabin,0xffffff,coords(n%4*.25+.006,1-(2.5+(n>>2))*.25+.006,.238,.238))
   q.box(u*span,-.674,.027,span/count-.035,.024,.054,m.cast,col,15)
  }
  q.box(0,-.786,.011,span+.143,.178,.07,m.sheet,col)
  q.plane(0,-.784,.048,1.385,.173,m.cabin,0xffffff,coords(id%2*.5+.003,1-((id>>1)+1)*96/1024+.002,.494,.09))
  const ends=p.cloneAt(side*(roof*.5-.223),0,side*PI*.5)
  for(let k of [-1,1]){
   const pane=far.cloneAt(side*(roof*.5-.223),0,side*PI*.5)
   pane.plane(k*r*.411,-.427,.009,r*.737,.519,m.cabin,0xffffff,coords(.261,.137,.229,.226))
   ends.box(k*r*.411,-.699,.012,r*.795,.027,.032,m.sheet,trim)
  }
  ends.box(0,-.782,.027,1.117,.136,.053,m.sheet,navy)
  ends.plane(0,-.781,.056,1.113,.128,m.cabin,0xffffff,coords(id%2*.5+.003,1-((id>>1)+1)*96/1024+.002,.494,.09))
 }
 // Rolled canvas, mooring cleats, bow lantern and aft signal flag.
 p.pole([3.049,-.791,0],[3.049,-.422,0],.059,m.cast,navy,6)
 p.pole([3.049,-.432,0],[3.049,-.324,0],.094,m.sheet,cream,8,.091,true)
 p.pole([3.049,-.322,0],[3.049,-.282,0],.098,m.cast,gold,8,.067,true)
 const flag=id===0?.518:0
 p.pole([-3.681,-.87,flag],[-3.873,.032,flag],.018,m.cast,gold,7)
 if(id!==0){
  p.box(-3.141,-.757,0,.591,.203,1.634,m.wood,0xd1a976)
  p.box(-3.321,-.534,0,.146,.311,1.65,m.wood,col)
 }
 p.pole([2.79,-.857,-.487],[2.79,-.851,.497],.071,m.sheet,0xb99a69,8,.07,true)
}
function cleat(p,m,x,y,z){
 p.box(x,y+.008,z,.167,.017,.089,m.cast,navy)
 for(let sign of [-1,1]){
  p.pole([x+sign*.044,y+.006,z],[x+sign*.041,y+.044,z],.019,m.cast,trim,7)
  p.pole([x+sign*.027,y+.036,z],[x+sign*.096,y+.068,z],.019,m.cast,gold,7,.011,true)
 }
 p.pole([x-.051,y+.044,z],[x+.051,y+.044,z],.017,m.cast,gold,7)
}
function lifeRing(p,m,x,y,z,scale=1){
 const pt=(j,r)=>[x+r*scale*Math.sin(j*TAU/32),y+r*scale*Math.cos(j*TAU/32),z]
 for(let j=0;j<32;j++){
  const white=j%8<2
  p.pole(pt(j,.221),pt(j+1,.221),.047*scale,m.trim,white?0xfef1de:0xd94722,8)
  p.pole(pt(j,.284),pt(j+1,.284),.006*scale,m.trim,0xe8c890,4)
  if(j%8===1)p.pole(pt(j,.178),pt(j,.289),.012*scale,m.trim,cream,6)
 }
}
function interior(p,m,f,id){
 const r=f.width/2,span=f.length-.492,w=span/6,color=colors[id]
 p.box(0,-.806,0,span+.039,.251,f.width-.083,m.trim,cream)
 p.box(0,-.124,0,span+.076,.027,f.width-.066,m.wood,0x985e3a)
 for(let side of [-1,1]){
  const q=p.cloneAt(0,side*(r-.05),side<0?PI:0)
  for(let j=0;j<=6;j++){
   const x=(j-3)*w
   q.box(x,-.425,0,.069,.582,.068,m.trim,cream)
   q.box(x,-.425,.036,.014,.581,.009,m.cast,gold)
   if(j===0)continue
   q.plane(x-w*.5,-.419,.012,w-.069,.559,m.portGlass,0xa7c8db)
   q.box(x-w*.5,-.18,.014,w-.067,.018,.024,m.sheet,color)
   q.box(x-w*.5,-.26,.014,w-.067,.014,.031,m.sheet,navy)
  }
  const ends=p.cloneAt(side*(f.length*.5-.223),0,side*PI*.5)
  for(let j=-1;j<=1;j++){
   ends.box(j*(r-.057),-.423,0,.057,.56,.05,m.wood,cream)
  }
  ends.plane(0,-.426,0,(r-.052)*2,.554,m.portGlass,0xb7d3de)
  ends.box(0,-.211,.009,(r-.054)*2,.029,.041,m.sheet,color)
  for(const z of [.029,.297,.556]){
   for(let j=-3;j<=3;j++)q.pole([j*.398-.116,-.073,-z],[j*.398+.116,-.073,-z],.008,m.trim,0xe5e6db,5)
  }
  // Rubber bump rail, paired mooring bitts and stitched life belts.
  q.pole([-span/2,-.719,.103],[span/2,-.719,.103],.016,m.sheet,navy,8)
  const stern=p.cloneAt(0,side*(r+.048),side<0?PI:0)
  lifeRing(stern,m,-2.678*side,-.656,.032,.751)
  cleat(p,m,2.7,-.836,side*.682)
  cleat(p,m,-3.572,-.886,side*.729)
  // Flush grip rails around the clear central roof.
  const edge=r-.061
  for(let z of [edge,edge-.047]){
   q.pole([-span/2,.016,z-edge],[span/2,.016,z-edge],.013,m.sheet,color,7,.013,true)
  }
  for(let j=0;j<8;j++){
   const x=-span/2+j*span/7
   q.pole([x,.005,-.033],[x,.026,-.033],.014,m.cast,gold,7,.011,true)
  }
  const lamp=side>0?0x39916f:0xa92321
  q.box(.395*span*side,-.13,.061,.159,.059,.074,m.trim,lamp)
 }
 for(let sign of [-1,1])for(let x of [-1.57,-.776,.044,.822,1.596]){
  const z=sign*.438
  p.box(x-.103,-.708,z,.086,.328,.473,m.trim,0x9a4827)
  p.box(x-.083,-.578,z,.085,.081,.485,m.trim,0xc37845)
  p.pole([x-.171,-.631,z-.224],[x-.171,-.631,z+.224],.014,m.cast,gold,7)
 }
 const helm=span*.5-.12
 p.box(helm,-.674,.341,.174,.181,.517,m.wood,navy)
 p.pole([helm,-.692,.342],[helm-.167,-.627,.342],.032,m.cast,trim,8)
 const handle=j=>[helm-.187+.057*Math.cos(j*TAU/18),-.622+.139*Math.cos(j*TAU/18),.342+.144*Math.sin(j*TAU/18)]
 for(let j=0;j<18;j++){
  p.pole(handle(j),handle(j+1),.012,m.wood,0xa36638,5)
  if(j%6===1)p.pole([helm-.164,-.627,.342],handle(j),.014,m.cast,gold,4)
 }
 // Bird-scale fittings. Both escape hatches are flush with the roof.
 for(const x of [-1.361,1.361]){
  p.box(x,.007,0,.572,.008,.639,m.cast,navy)
  p.box(x,.013,0,.543,.009,.614,m.sheet,0xb0c3c5)
  p.box(x,.02,0,.497,.008,.563,m.sheet,cream)
  for(let i=0;i<9;i++){
   p.box(x+(i-4)*.048,.026,0,.017,.006,.374,m.cast,0x51626a)
  }
  for(const z of [-.241,.241])p.pole([x-.211,.031,z],[x+.211,.031,z],.012,m.cast,navy,7)
 }
 const rope=(j)=>{
  const t=j/51,a=t*4.77*TAU
  return [2.993+(.176-.117*t)*Math.sin(a),-.733,.498+(.176-.117*t)*Math.cos(a)]
 }
 for(let j=0;j<51;j++)p.pole(rope(j),rope(j+1),.01,m.trim,0xc49252,6)
}
function occupants(w,m,launches){
 // Only two lanes can overlap. Reuse two small animated saloons for the
 // nearest boats and keep distant glazing in the original silhouette atlas.
 const groups=Array.from({length:2},(_,i)=>{
  const obj=group(w.live)
  obj.rotation.y=-PI/2;obj.visible=false
  const seats=[
   passenger(w,obj,3,[.342,-.986,-1.491],true),
   passenger(w,obj,1+i,[-.438,-.972,-.931]),
   passenger(w,obj,4-i,[.439,-.992,-.166]),
   passenger(w,obj,2+i,[-.438,-.968,.657]),
   passenger(w,obj,6-i,[.438,-.981,1.446])
  ]
  return {obj,seats}
 })
 w.tick((t,dt,s,p,now)=>{
  for(const g of groups)g.obj.visible=false
  for(const boat of launches){
   const {obj,far,near}=boat
   const close=obj.visible&&obj.position.distanceToSquared(p)<(w.quality===0?13:22)**2
   far.visible=!close;near.visible=close
  }
  for(const boat of launches){
   if(!boat.near.visible)continue
   const obj=boat.obj
   const crew=groups.find(g=>g.obj.parent===obj)||groups.find(g=>!g.owner?.near.visible)
   if(!crew)continue
   crew.owner=boat
   if(crew.obj.parent!==obj)obj.add(crew.obj)
   crew.obj.visible=true
   const dist=obj.position.distanceTo(p)
   const dir=Math.sign(boat.speed)
   const sense=dist<6.45?{
    side:dir*(p.z-obj.position.z),ahead:dir*(p.x-obj.position.x),up:p.y-obj.position.y+.344
   }:null
   for(let i=0;i<crew.seats.length;i++)crew.seats[i](dist,now,0,boat.ax,boat.bank,false,0,i===0?null:sense)
  }
 })
}
export function boats(w,m){
 m.cabin=launchAtlas()
 m.portGlass=mat(0xe4f6ff,.136,.289,{vertexColors:true,transparent:true,opacity:.239,depthWrite:false,side:T.DoubleSide})
 m.portGlass.forceSinglePass=true
 const effects=launchEffects(w)
 w.boats=ferries.map((f,id)=>{
  const q=new Panorama(),low=new Panorama(),detail=new Panorama()
  launch(q,m,f,id,low)
  const obj=q.flush(w.live,{name:'Катер «'+f.name+'»',cast:false})
  interior(detail,m,f,id)
  const far=low.flush(obj,{cast:false}),near=detail.flush(obj,{cast:false})
  const wake=effects(obj,f)
  let entry={...f,obj,far,near}
  const steam=id===0?attachSteamer(w,q,m,entry):null
  if(steam)q.flush(obj,{name:'Колёсный пароход',cast:false})
  w.tick((t,dt,s,p,now)=>{
   const [x,y,z,tilt,roll]=boatAt(id,now)
   obj.position.set(x,y,z)
   obj.rotation.set(-roll,f.speed<0?PI:0,tilt,'YXZ')
   entry.deck=y;entry.ax=tilt*24;entry.bank=roll
   const d=obj.position.distanceTo(p)
   obj.visible=d<214
   steam?.(t,dt,d,x,y,z,now)
   wake(x,z,d)
  })
  return entry
 })
 occupants(w,m,w.boats)
 const q=new Panorama()
 launch(q,m,moored,7,q)
 const fixed=q.flush(w.scene,{name:'Рейдовый катер у причала'})
 effects(fixed,null)
 fixed.position.set(53.101,moored.deck,36.165)
 w.hit(53.101,1.051,36.165,moored.length,2*moored.deck-2.102,moored.width)
 w.hit(53.286,.541,36.165,7.771,.921,1.93)
 w.perch([51.187,moored.deck,36.165],[55.123,moored.deck,36.165],'Крыша катера')
 const shore=new Panorama()
 for(let x of [51.731,54.688]){
  shore.pole([x,1.102,35.164],[x-.191,2.296,34.636],.023,m.sheet,0xcbb180,5)
  shore.pole([x-.191,2.232,34.636],[x-.191,2.429,34.636],.068,m.cast,trim,8,.054)
  shore.pole([x-.191,2.418,34.636],[x-.191,2.46,34.636],.09,m.cast,trim,8,.092,true)
 }
 shore.flush(w.scene,{name:'Швартовы'})
}
