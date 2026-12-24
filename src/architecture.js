import * as T from 'three'
import {ao,block,box,C,canvasTex,cyl,flat,glow,grid,group,imageTex,label,lathe,mat,mesh,mix,oval,pack,PI,pipe,plane,ring,rng,rod,stitch,TAU,tex,textured,tint,V} from './geo'
import {cage,current,sites} from './shared'
import {bolt,books,capsule,china,circ,cloth,curved,disk,ease,edging,finishes,grain,metal,particles,profile,saturate,smooth,tapered,tile} from './details'
import {blade,broadPlant,ficus,flowers,palm,pot,trailing} from './botany'
import {courier} from './worldActors'
import {terrace} from './terrace'
import {vista} from './vista'

export function shell(w,m){
 const g=w.g
 const floor=textured('herringbone_parquet',0xfff0dd,.467,.61)
 const plaster=textured('plastered_wall_02',0xfff3e6,.83,.53)
 const sage=textured('plastered_wall_02',0x477c74,.86,.43)
 const sand=textured('plastered_wall_02',0xffebcc,.86,.63)
 const trim=mat(0xefe4d0,.52,.03,{map:grain('silk')})
 const base=mat(0xe9d8b9,.56,.025,{map:grain('silk')})
 const deep=mat(0x193f3c,.52,.07,{map:grain('silk')})
 block(g,0,-.09,0,11.2,.18,9.2,floor,3.26)
 block(g,0,3.52,0,11.2,.14,9.2,plaster,3.8)
 // The two side partitions and their portals are built in wingShell.
 // Leave a real portal to the hallway, so the courier can be seen in depth.
 for(let [l,r] of [[-5.5,2.59],[3.81,5.5]])block(g,(l+r)*.5,1.725,4.57,r-l,3.45,.14,sage,3.42)
 block(g,3.2,2.92,4.57,1.22,1.06,.14,sage,3.42)
 block(g,0,.39,-4.57,11.2,.78,.14,plaster,3.62)
 block(g,0,3.31,-4.57,11.2,.28,.14,plaster,3.62)
 for(let [a,b] of [[-5.5,-3.54],[1.61,2.43],[4.27,5.5]])block(g,(a+b)/2,1.975,-4.57,b-a,2.39,.14,plaster,3.62)
 // Cornice shadows and stepped skirting.
 for(let a of [-1,1]){
  for(let [height,depth,y] of [[.107,.044,3.358],[.053,.081,3.398],[.037,.123,3.431],[.023,.058,3.314],[.013,.033,3.274]]){
   box(g,a*(5.502-depth*.5),y,0,depth,height,9,trim)
   box(g,0,y,a*(4.501-depth*.5),11,height,depth,trim)
  }
  for(let [h,d,y] of [[.14,.027,.07],[.03,.036,.116],[.024,.044,.015],[.012,.018,.151]]){
   for(let [l,r] of (a<0?[[-4.5,.665],[1.895,4.5]]:[[-4.5,2.125],[3.825,4.5]]))box(g,a*(5.5-d*.5),y,(l+r)*.5,d,h,r-l,base)
   if(a<0)box(g,0,y,-4.5+d*.5,11,h,d,base)
   else for(let [l,r] of [[-5.5,2.51],[3.895,5.5]])box(g,(l+r)*.5,y,4.5-d*.5,r-l,h,d,base)
  }
 }
 // The west wall has a painted wainscot below the shelves.
 for(let [l,r] of [[-4.48,.671],[1.889,4.48]]){
  block(g,-5.484,.479,(l+r)*.5,.025,.802,r-l,deep,1.9)
  for(let y of [.171,.837,.914])box(g,-5.454,y,(l+r)*.5,.045,.049,r-l,deep,.004,1)
  block(g,-5.438,.89,(l+r)*.5,.085,.039,r-l,m.oak,1.33,.004)
 }
 for(let j=-5;j<=5;j++)if(j<=0||j>=3)box(g,-5.453,.493,j*.799,.034,.737,.057,deep,.005,1)
 // Ceiling beams complement the two room bays.
 for(let x of [-3.31,3.31]){
  block(g,x,3.387,0,.198,.132,8.938,m.oak,2.15,.013)
  for(let a of [-1,1])block(g,x,3.391,a*4.27,.201,.133,.181,m.gun,1,.005)
 }
 w.hit(-3.31,3.387,0,.198,.132,8.936)
 w.hit(3.31,3.387,0,.198,.132,8.936)
}
function darkGlass(){
 const map=tile('smudges',(c,w,h)=>{
  c.fillStyle='#eff4f0';c.fillRect(0,0,w,h)
  let next=rng(34)
  for(let i=0;i<390;i++){
   c.fillStyle='rgba(120,138,131,'+next()*.11+')';c.fillRect(next()*w,next()*h,next()*3,next()*125)
  }
 })
 let m=mat(0x89acc5,.064,.5,{transparent:true,opacity:.079,envMapIntensity:1.19,map,side:T.DoubleSide,depthWrite:false})
 return m
}
function crook(g,m,x,y,z,side=1){
 let h=group(g,x,y,z)
 h.rotation.z=side===1?0:PI
 capsule(h,0,0,0,.075,.196,.014,.03,m.gun)
 capsule(h,0,0,.008,.057,.183,.014,.026,m.brass)
 for(let a of [-1,1])bolt(h,0,.072*a,.016,.0082,m.iron)
 disk(h,0,0,.023,.022,.034,m.brass,28)
 pipe(h,[[0,0,.025],[0,0,.078],[.018,0,.097],[.114,-.007,.099],[.166,-.01,.081]],.0132,m.brass,16,14)
 oval(h,.166,-.011,.081,.014,.014,.014,m.brass,14)
 return h
}
export function brassHandle(w,m){
 const g=group(w.live,2.751,.881,-.25)
 g.rotation.order='YXZ';g.rotation.x=-PI*.5;g.rotation.y=.41
 crook(g,m,-.087,0,0)
 const gl=glow(g,0,.02,.098,.31,0xffda83,.41)
 pack(g)
 ;(w.pickups??={}).handle=g
 w.tick((t,dt,s)=>{g.visible=!s.handle&&!s.freight?.handle;gl.material.opacity=.29+.23*Math.sin(t*3.8)})
}
function fabricCurtain(w,x,wid,left,material){
 const g=group(w.g,x,0,-4.195)
 const h=3.171,s=left?1:-1
 const sample=(u,v)=>{
  let y=.043+v*h
  let fold=u*TAU*7.5+.34*Math.sin(v*6.7+u*5)
  let pinch=Math.exp(-(((v-.416)*5.46)**2))
  let width=wid*(1-.65*pinch+.27*(1-v)**2)
  let dx=s*((u-.5)*width-.13*pinch+.137*(1-v)**3)
  let dz=(.063+.033*(1-v))*Math.sin(fold)+.017*Math.cos(u*11+v*5)+.036*pinch
  let falling=.009*Math.sin(fold+.75)+.024*u*u
  return [dx,y+falling,dz]
 }
 const m=material.clone()
 m.side=T.DoubleSide;m.vertexColors=true
 mesh(g,grid(73,33,(u,v)=>{
  const p=sample(u,v)
  let c=tint(0x948371,0xfff1de,(.49+.49*Math.sin(u*TAU*7.5+.34*Math.sin(v*6.7+u*5))))
  return {p,uv:[u*.75,v*2.6],c}
 },!left),m)
 for(let j=0;j<8;j++){
  let p=sample((j+.5)/8,1)
  ring(g,p[0],3.246,0,.039,.0065,w.deco.brass,16).rotation.y=PI*.5
 }
 const k=group(g,-s*.108,1.367,.013)
 const loop=ring(k,0,0,0,.154,.016,w.deco.antique,36)
 loop.rotation.x=PI/2;loop.scale.set(1.08,.73,1.1)
 for(let side of [1,-1]){
  pipe(k,[[0,0,.098],[.095*s,-.05,.092],[.127*s,-.168,.087],[.116*s,-.269+.05*side,.064+side*.017]],.006,0xb98743,8,6)
  cyl(k,.116*s,-.332+.05*side,.064+side*.017,.027,.121,0xbf8242,12,.012)
  circ(k,.116*s,-.275+.05*side,.064+side*.017,.014,.005,w.deco.brass,14)
 }
 for(let u of [.024,.967]){
  let ps=Array.from({length:17},(_,i)=>sample(u,i/16))
  for(let pt of ps)pt[2]+=.003
  pipe(g,ps,.0045,0xce9848,27,5)
 }
}
export function voile(g,x,width,y,z,h,m,n=9){
 const material=m.clone()
 material.side=T.DoubleSide;material.transparent=true;material.depthWrite=false;material.opacity=.53
 let sheet=mesh(g,grid(n*8,21,(u,v)=>{
  let t=TAU*u*n+.34*Math.sin(v*4+u*5)
  return [x+(u-.5)*width+.057*Math.sin(v*3),y+v*h+.021*Math.cos(t*.5),z+.033*Math.sin(t)+.018*Math.cos(v*7)]
 }),material)
 sheet.castShadow=false
}
function panel(w,m,s){
 const g=group(w.g,...sites.panel.pos);g.position.z=-4.445
 const graphite=mat(0x263d40,.41,.47)
 let housing=box(g,0,0,0,.422,.481,.103,m.shell,.031,2)
 capsule(g,0,0,.055,.386,.43,.014,.024,graphite)
 label(g,'ВЕТЕР   •   09',0,.177,.064,.23,.038,'#192729','#dfeacc','bold',256)
 for(let a of [-1,1])for(let b of [-1,1])bolt(g,.173*a,.185*b,.065,.008,m.chrome,a*b)
 let cells=[]
 let powered=mat(0x80ce9f,.33,.19,{emissive:0x67ff9b,emissiveIntensity:.85})
 let idle=mat(0xe8ab49,.39,.46,{emissive:0xeaa135,emissiveIntensity:.12})
 let pin=disk(w.live,g.position.x+.14,g.position.y+.175,g.position.z+.066,.009,.004,idle,16)
 for(let i=0;i<9;i++){
  const x=(i%3-1)*.099,y=(1-Math.floor(i/3))*.099-.023
  box(g,x,y,.066,.092,.092,.018,0x45575b,.007,1)
  let tile=group(w.live,g.position.x+x,g.position.y+y,g.position.z+.076)
  let root=group(tile),bars=[]
  for(let d=0;d<4;d++){
   // Number of ports depends only on the tile type, its connections turn together.
   let a=d*PI/2
   if(!(s.tiles[i]&(1<<d)))continue
   let o=box(root,.022*Math.sin(a),.022*Math.cos(a),.001,.011,.052,.004,idle,.001,1)
   o.rotation.z=-a;bars.push(o)
  }
  bars.push(disk(root,0,0,.002,.011,.004,idle,20))
  cells.push({root,bars,mask:s.tiles[i],ang:0})
 }
 let last=-1
 w.tick((t,dt,s)=>{
  const code=s.tiles.join(',')
  if(last!==code){
   const {live}=current(s.tiles)
   for(let i=0;i<9;i++){
    let tile=cells[i]
    for(let j=0;j<4&&tile.mask!==s.tiles[i];j++){
     tile.mask=((tile.mask<<1)|(tile.mask>>3))&15
     tile.ang-=PI*.5
    }
    for(let o of tile.bars)o.material=live.has(i)?powered:idle
   }
   pin.material=s.power?powered:idle
   last=code
  }
  for(let c of cells)c.root.rotation.z=ease(c.root.rotation.z,c.ang,16,dt)
 })
 const cover=group(w.g,g.position.x+.242,g.position.y,-4.384)
 cover.rotation.y=-1.31
 box(cover,.192,0,0,.385,.436,.018,m.shell,.009,1)
 box(cover,.192,0,.012,.327,.352,.008,0xc8c9be,.004,1)
 for(let i=0;i<7;i++)box(cover,.192,-.101+i*.029,.017,.215,.009,.002,0x8a918a,.0006)
}
export function windows(w,m,b,s){
 const g=w.g,cream=mat(0xeee5d3,.43,.09,{map:grain('silk')}),shade=mat(0x596658,.56,.28)
 const glass=darkGlass()
 for(let [l,r,frames] of [[-3.54,1.61,3],[2.43,4.27,2]]){
  const x=(l+r)*.5,width=r-l
  for(let n of [0,1]){
   edging(g,x,1.975,-4.535+n*.058,width+.089*n,2.39+.089*n,.083,n?.027:.064,n?m.cane:cream)
  }
  block(g,x,.794,-4.413,width+.203,.062,.403,m.cane,1.58,.011)
  block(g,x,.746,-4.452,width+.104,.041,.203,cream,1,.006)
  w.hit(x,.794,-4.413,width+.203,.062,.403)
  if(frames===3){
   block(g,.62,.794,-4.064,1.48,.062,.296,m.cane,1.58,.011)
   w.hit(.62,.794,-4.064,1.48,.062,.296)
   for(let dx of [-.526,.526]){
    block(g,.62+dx,.674,-4.417,.051,.172,.109,m.oak,1.12,.007)
    rod(g,[.62+dx,.614,-4.41],[.62+dx,.768,-3.974],.014,m.antique,13)
   }
   block(g,.62,.778,-3.918,1.447,.007,.006,m.antique,1.02,.001)
  }
  let span=(width-.081)/frames
  for(let i=0;i<frames;i++){
   const special=frames===3&&i===2
   const x0=l+.041+i*span,origin=x0+span
   let frame=group(special?w.live:g,origin,1.975,-4.513)
   edging(frame,-span*.5,0,0,span-.006,2.272,.081,.058,cream)
   edging(frame,-span*.5,0,-.018,span-.12,2.151,.026,.016,shade)
   let pane=plane(frame,-span*.5,0,-.012,span-.136,2.14,glass)
   pane.castShadow=false
   box(frame,-span*.5,.743,.003,span-.103,.033,.057,cream,.004,1)
   if(!special){
    box(g,origin,1.975,-4.473,.027,2.295,.046,cream,.005,1)
   }else{
    for(let a of [-1,1]){
     cyl(frame,-.004,a*.823,-.035,.024,.131,m.brass,16)
     disk(frame,-.041,a*.823,.036,.007,.026,m.brass,12)
    }
    block(frame,-span+.072,-.31,.046,.102,.243,.024,m.nut,1.12,.009)
    disk(frame,-span+.072,-.31,.062,.023,.013,m.iron,32)
    let handle=group(w.live),grip=crook(handle,m,0,0,0)
    frame.add(handle);handle.position.set(-span+.072,-.31,.071)
    pack(grip)
    let lamp=cyl(frame,-.168,-1.074,.053,.018,.032,m.iron,16)
    let led=oval(frame,-.168,-1.058,.054,.015,.012,.015,mat(0x76d481,.37,.10,{emissive:0x62ea71,emissiveIntensity:.82}),12)
    let fx=glow(frame,-.168,-1.045,.084,.11,0x9dfd65,.61)
    // The entire sash rotates out beyond the balcony.
    let q=s.window?1:0
    w.tick((t,dt,s)=>{
     handle.visible=s.handle
     grip.rotation.z=s.window?-.08:-PI*.5
     led.visible=fx.visible=s.power
     q=ease(q,s.window?1:0,4.95,dt)
     frame.rotation.y=-1.357*q
    })
   }
  }
 }
 rod(g,[-3.893,3.248,-4.193],[1.963,3.248,-4.193],.019,m.gun,18)
 for(let x of [-3.88,1.959]){
  oval(g,x,3.248,-4.193,.047,.041,.041,m.brass,18)
  rod(g,[x,3.248,-4.427],[x,3.248,-4.196],.014,m.gun,12)
 }
 const dye=cloth(0xbf8145,.51)
 fabricCurtain(w,-3.342,.763,true,dye)
 fabricCurtain(w,1.546,.424,false,dye)
 const linen=cloth(0xfff4dc,.36)
 voile(g,-3.135,.76,.082,-4.317,3.118,linen,7)
 voile(g,1.491,.372,.082,-4.334,3.118,linen,6)
 panel(w,m,s)
 // Wooden blind on the smaller kitchen window.
 box(g,3.35,3.082,-4.35,1.988,.109,.133,cream,.008)
 for(let j=0;j<12;j++){
  let f=j/12
  let q=block(g,3.35,3.012-.043*j,-4.34,1.899,.011,.069,m.oak,1.27,.003)
  q.rotation.x=.43+f*.24
 }
 for(let x of [2.716,3.968]){
  rod(g,[x,3.077,-4.308],[x,2.504,-4.308],.006,cream,8)
  rod(g,[x,3.077,-4.386],[x,2.504,-4.386],.006,cream,8)
 }
 pipe(g,[[4.262,3.008,-4.316],[4.259,2.525,-4.34],[4.249,2.069,-4.306],[4.224,2.521,-4.302],[4.215,3.008,-4.306]],.0031,m.brass,29,5)
 oval(g,4.249,2.068,-4.306,.015,.032,.015,m.brass,12)
 w.room('outside',()=>balcony(w,m,b))
 // The controller closes the last opening until the latch is released.
 // All other windows, including those in the new rooms, remain solid.
 const wall=(l,r,y,z,h,d)=>w.hit((l+r)/2,y,z,r-l,h,d)
 wall(-5.56,-.08,1.725,-4.562,3.45,.124)
 wall(1.42,5.56,1.725,-4.562,3.45,.124)
 wall(-.08,1.42,.4125,-4.562,.825,.124)
 wall(-.08,1.42,3.28,-4.562,.34,.124)
 wall(-11.9,-5.56,1.725,-5.39,3.45,1.78)
 wall(5.56,16.59,1.725,-5.39,3.45,1.78)
 // The outward-opening leaf rests against the eastern side of the gallery.
 for(let i=0;i<6;i++){
  const t=(i+.5)/6
  w.hit(1.57-.357*t,1.975,-4.513-1.651*t,.123,2.272,.283)
 }
}
function balcony(w,m,b){
 const g=w.chunk()
 const stucco=textured('plastered_wall_02',0xf6c892,.81,.52)
 block(g,0,-.091,-5.427,11.6,.142,2.18,m.gun,2.1)
 block(g,0,.164,-6.347,11.5,.328,.16,stucco,1.61,.006)
 for(let i=-43;i<=43;i++){
  const x=i*.134
  rod(g,[x,.283,-6.35],[x,1.115,-6.35],i%5?.009:.027,m.iron,7)
 }
 for(let y of [.348,.989,1.102])rod(g,[-5.741,y,-6.35],[5.741,y,-6.35],y>1?.026:.011,m.iron,11)
 block(g,0,1.124,-6.35,11.36,.042,.085,m.nut,2.21,.01)
 for(let [x,r] of [[-1.453,.712],[3.922,.864]]){
  for(let u of [x-r*.82,x+r*.82])pipe(g,[[u,.891,-6.35],[u,1.193,-6.35],[u,1.229,-5.921],[u,1.303,-5.85]],.013,m.gun,9,6)
  rod(g,[x-r,1.313,-5.85],[x+r,1.313,-5.85],.025,m.cane,17)
  w.perch([x-r,1.338,-5.85],[x+r,1.338,-5.85],'Жёрдочка балкона')
 }
 for(let x of [-5.667,5.667]){
  block(g,x,.164,-5.412,.158,.328,1.914,stucco,1.61,.006)
  block(g,x,1.124,-5.41,.085,.042,1.942,m.nut,2.21,.01)
  for(let j=0;j<=14;j++)rod(g,[x,.283,-4.512-.131*j],[x,1.115,-4.512-.131*j],j%7?.009:.025,m.iron,7)
  for(let y of [.348,.989,1.102])rod(g,[x,y,-4.516],[x,y,-6.35],y>1?.026:.011,m.iron,11)
 }
 terrace(w,g,m)
 pack(g)
 vista(w)
}
function fan(w,m){
 const x=-1.472,z=-.335,y=3.016
 const g=group(w.g,x,y,z)
 const live=group(w.live,x,y,z)
 profile(g,0,0,0,[[.026,0],[.094,.046],[.092,.085],[.074,.104],[.014,.115],[.014,.344],[.071,.38],[.084,.418],[.078,.438],[0,.438]],m.gun,26)
 for(let t of [.041,.083,.366])circ(g,0,t,0,t>.2?.048:.096,.004,m.brass,20)
 for(let i=0;i<4;i++){
  const k=group(live)
  k.rotation.y=i*PI*.5
  const blade=group(k,.65,.038,0);blade.rotation.x=.134
  let plank=capsule(blade,0,0,0,1.065,.191,.016,.063,m.oak,5)
  plank.rotation.x=PI*.5
  box(k,.114,.033,0,.167,.015,.073,m.antique,.006,1)
  for(let a of [-1,1])cyl(k,.167,.021,a*.018,.006,.021,m.gun,10)
 }
 cyl(live,0,.026,0,.141,.053,m.gun,28)
 profile(live,0,0,0,[[0,-.046],[.071,-.035],[.121,-.012],[.153,.005],[.144,.044],[.112,.063],[0,.063]],m.iron,28)
 circ(live,0,0,0,.147,.004,m.brass,28)
 pack(live)
 const light=mat(0xffe8c3,.43,.01,{emissive:0xffcb75,emissiveIntensity:.07})
 oval(g,0,-.041,0,.089,.045,.089,light,22)
 const shine=glow(g,0,-.091,0,.84,0xffd98d,.29)
 let q=0
 w.hit(x,y+.016,z,.346,.226,.346)
 w.tick((t,dt,s)=>{
  q=ease(q,s.lights?1:0,6,dt)
  live.rotation.y=t*.606
  light.emissiveIntensity=.046+q*3.1
  shine.material.opacity=q*.41
 })
}
function shade(w,m,x,y,z,r){
 let g=group(w.g,x,y,z)
 const n=3.45-y
 const shade=mat(0xdfac6b,.68,.08,{map:grain('silk'),side:T.DoubleSide})
 rod(g,[0,.064,0],[0,n,0],.0055,0x253237,7)
 cyl(g,0,n-.021,0,.077,.043,m.gun,22,.089)
 cyl(g,0,.117,0,.047,.245,m.brass,18)
 const base=[[.84,-.47],[1,-.25],[.99,.16],[.84,.47],[.53,.73],[.11,.78]]
 for(let i=0;i<28;i++){
  let ang=i*TAU/28
  let ps=base.map(([x,y],j)=>[Math.cos(ang+.072*j)*r*x,y*r,Math.sin(ang+.072*j)*r*x])
  pipe(g,ps,r*.013,shade,7,4)
 }
 const curve=new T.CatmullRomCurve3(base.map(([x,y])=>V(x,y,0)))
 for(let j=0;j<20;j++){
  let p=curve.getPoint(j/19)
  circ(g,0,p.y*r,0,p.x*r,r*(j%4?.012:.025),shade,24)
 }
 const bulb=mat(0xffe6bc,.39,.03,{emissive:0xffc269,emissiveIntensity:.22})
 oval(g,0,-.023,0,r*.296,r*.39,r*.296,bulb,16)
 let light=glow(g,0,-.046,0,r*3.32,0xffb963,.1)
 w.tick((t,dt,s)=>{
  light.material.opacity=ease(light.material.opacity,s.lights?.6:.06,5,dt)
  bulb.emissiveIntensity=.14+light.material.opacity*7
 })
 w.hit(x,y+.04,z,1.58*r,1.12*r,1.58*r)
}
export function fixtures(w,m){
 fan(w,m)
 shade(w,m,2.796,2.489,.121,.339)
 shade(w,m,3.144,2.784,-.461,.219)
 const g=group(w.g,2.205,1.354,4.448)
 g.rotation.y=PI
 box(g,0,0,0,.152,.248,.041,m.shell,.014)
 box(g,0,0,.021,.107,.147,.011,m.gun,.007)
 let rocker=box(w.live,2.205,1.354,4.415,.089,.128,.024,m.cane,.009)
 for(let a of [-1,1])bolt(g,0,a*.099,.021,.009,m.gun)
 let light1=new T.PointLight(0xffbc6d,0,7.5,1.56),light2=new T.PointLight(0xffcc85,0,6,1.7)
 light1.position.set(2.83,2.247,.01);light2.position.set(-1.473,2.82,-.343)
 w.scene.add(light1,light2)
 let f=0
 w.tick((t,dt,s)=>{
  f=ease(f,s.lights?1:0,8,dt)
  rocker.rotation.x=.15-f*.3
  light1.intensity=.45+f*4.37;light2.intensity=.284+f*3.27
 })
 particles(w,{origin:[-.53,1.47,-.830],size:[7.76,2.91,6.82],count:222,radius:.018,speed:.048,movement:.24,alpha:.35})
}
function postcard(w,m,s){
 const g=group(w.g,4.046,1.618,4.41);g.rotation.y=PI;g.rotation.z=-.051
 block(g,0,0,0,.366,.262,.033,m.oak,.46,.007)
 let paper=box(g,0,0,.019,.336,.218,.008,0xf3e4be,.002)
 let card=group(g,0,0,.023)
 let heading=label(card,'PAR  AVION',.035,.062,.002,.184,.042,'#ecddbd','#8c5133','bold',294)
 label(card,'КВАРТИРА    '+s.address.join(''),.023,.009,.002,.224,.056,'#ecddbd','#2a4845','bold',368)
 for(let j=0;j<3;j++)box(card,.03,-.038-j*.014,.003,.193,.002,.001,0x7d745c)
 let stamp=plane(card,-.114,.058,.003,.063,.068,mat(0xffffff,.82,.02,{map:imageTex('art/forest.webp')}))
 for(let i=0;i<2;i++){
  ring(card,-.091,.048,.004,.038+i*.006,.0009,0x563727,24)
 }
 for(let i=0;i<13;i++){
  let x=-.154+i*.025
  box(card,x,.099,.002,.013,.006,.003,i%2?0x90443b:0x315556)
  box(card,x,-.099,.002,.013,.006,.003,i%2?0x90443b:0x315556)
 }
 disk(g,0,.107,.029,.013,.012,m.gun,16)
 oval(g,0,.107,.038,.014,.014,.018,0xb54e27,12)
}
function deliveryBag(w,m){
 let g=group(w.live,3.064,0,3.471)
 g.rotation.y=PI-.126
 const canvas=cloth(0xea8c2d,.47),tape=cloth(0x224444),ink=0x293f3e
 const h=.556,W=.655,D=.533
 let bag=group(g)
 box(bag,0,.052,0,W,.085,D,tape,.032)
 box(bag,0,.095,0,W-.071,.043,D-.068,0x293737,.019)
 for(let a of [-1,1]){
  box(bag,a*(W-.055)*.5,.312,0,.055,.508,D,canvas,.022,2)
  box(bag,0,.311,a*(D-.048)*.5,W-.082,.515,.05,canvas,.021)
  for(let d of [-1,1])box(bag,a*(W-.064)*.5,.316,d*(D-.032)*.5,.049,.519,.041,tape,.012)
  box(bag,a*(W-.043)*.5,.142,.009,.059,.039,D-.054,tape,.012)
  box(bag,a*(W-.097)*.5,.324,0,.029,.472,D-.041,0x465654,.012)
  box(bag,0,.327,a*(D-.096)*.5,W-.078,.468,.031,0x445654,.013)
  box(bag,a*.21,.317,D*.5,.039,.531,.012,tape,.004)
  box(bag,a*.121,.572,-.247,.069,.031,.075,tape,.013)
  pipe(bag,[[a*W*.5,.441,-.137],[a*(W*.5+.033),.387,-.066],[a*(W*.5+.04),.387,.095],[a*W*.5,.441,.141]],.015,tape,11,7)
 }
 const carrier=group(bag,0,0,D*.5)
 capsule(carrier,0,.357,.007,.341,.149,.013,.046,tape,6)
 label(carrier,'Ю Г',0,.356,.015,.229,.094,'#224444','#ffe7af','bold',360)
 for(let i=0;i<2;i++)box(carrier,0,.138+i*.024,.006,W-.025,.012,.012,i?0xf6df98:tape,.004)
 let lid=group(g,0,.572,-D*.5)
 box(lid,0,0,D*.5,W+.023,.064,D+.024,canvas,.027)
 box(lid,0,-.033,D*.5,W-.051,.011,D-.047,0x5c6662,.006)
 box(lid,0,-.041,D*.5,W-.133,.009,D-.127,0x949c91,.004)
 for(let a of [-1,1])box(lid,a*(W-.078)*.5,-.019,D*.5,.044,.056,D+.019,tape,.009)
 box(lid,0,-.033,D,.582,.039,.046,tape,.012)
 for(let i=0;i<2;i++){
  box(lid,0,.029,D*.5+(i?1:-1)*.118,.512,.021,.027,tape,.009)
 }
 ao(g,0,0,0,1.224,.938,.74)
 pack(bag);pack(lid)
 let open=0
 w.tick((t,dt,s,pos,now)=>{
  g.visible=!!s.delivery&&now>=s.delivery
  if(!g.visible)return
  const target=s.depart&&s.route==='Сумка курьера'?0:1
  open=ease(open,target,5.22,dt)
  g.position.y=Math.abs(Math.sin((now-s.delivery)*.012))*Math.exp(-(now-s.delivery)*.004)*.073
  lid.rotation.x=-open*1.726
 })
}
export function entry(w,m,s){
 let g=group(w.g,3.2,0,4.5)
 const face=mat(0x285c56,.48,.07,{map:grain('silk')})
 for(let a of [-1,1]){
  block(g,.642*a,1.219,-.036,.118,2.441,.111,m.cane,1.82,.008)
  block(g,.598*a,1.211,-.081,.044,2.413,.058,m.oak,1.36,.006)
 }
 block(g,0,2.414,-.044,1.403,.134,.136,m.cane,1.46,.006)
 block(g,0,2.374,-.092,1.233,.043,.058,m.oak,1.31,.005)
 box(g,0,.008,0,1.305,.018,.122,m.antique,.006,1)
 const hinge=group(w.live,3.781,.014,4.526)
 const door=group(hinge,-.581,0,0)
 box(door,0,1.176,0,1.159,2.351,.079,face,.008,1)
 for(let a of [-1,1]){
  for(let [y,h] of [[.42,.593],[1.486,1.434]]){
   edging(door,a*.26,y,-.055,.468,h,.043,.027,m.gun)
   edging(door,a*.26,y,-.064,.427,h-.044,.032,.016,m.cane)
   box(door,a*.26,y,-.049,.396,h-.067,.035,face,.011)
  }
 }
 for(let y of [.28,1.189,2.076])cyl(door,.577,y,-.019,.021,.159,m.brass,15)
 let handle=group(door,-.46,.988,-.098);handle.rotation.y=PI
 crook(handle,m,0,0,0,-1)
 disk(door,0,1.648,-.045,.028,.031,m.brass)
 disk(door,0,1.648,-.066,.011,.014,m.iron)
 pack(door)
 let hall=group(w.g,3.2,0,4.608)
 block(hall,0,-.036,1.44,5.5,.072,3.1,m.cane,1.22)
 const plaster=textured('plastered_wall_02',0xbba989,.85,.36)
 block(hall,0,1.719,2.926,5.58,3.45,.138,plaster,1.87)
 for(let a of [-1,1])block(hall,a*2.73,1.72,1.44,.096,3.44,3.1,plaster,1.87)
 block(hall,0,3.43,1.46,5.5,.112,3.15,plaster,2.53)
 block(hall,-.711,1.162,2.831,1.08,2.324,.104,m.nut,1.31)
 edging(hall,-.711,1.193,2.741,1.231,2.422,.119,.079,m.oak)
 box(hall,0,.072,2.857,5.55,.145,.21,m.oak)
 let light=mat(0xffcd7a,.31,.04,{emissive:0xffc37a,emissiveIntensity:2.14})
 oval(hall,.354,1.921,2.777,.116,.156,.083,light,16)
 glow(hall,.354,1.921,2.604,.918,0xffb24d,.52)
 const man=group(w.live,3.23,0,5.262)
 man.rotation.y=PI+.128
 courier(w,man)
 ao(man,0,.001,0,.855,.657,.67)
 let q=0
 w.tick((t,dt,s,pos,now)=>{
  const delivery=s.delivery!==0&&now>=s.delivery-940
  man.visible=delivery
  q=ease(q,delivery?1:0,3.76,dt)
  hinge.rotation.y=q*1.431
 })
 postcard(w,m,s)
 deliveryBag(w,m)
}
