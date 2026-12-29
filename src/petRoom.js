import {meshFace} from './climbing'
import * as T from 'three'
import {ao,block,box,C,canvasTex,cyl,flat,glow,grid,group,imageTex,label,lathe,mat,mesh,mix,oval,pack,PI,pipe,plane,ring,rng,rod,stitch,TAU,tex,textured,tint,V} from './geo'
import {bolt,books,capsule,china,circ,cloth,curved,disk,ease,edging,finishes,grain,metal,particles,profile,saturate,smooth,tapered,tile} from './details'
import {blade,broadPlant,ficus,flowers,palm,pot,trailing} from './botany'
import {contact} from './wingShell'
import {caneFabric,canePanel,dyedCloth,carpet,folio,lampshade,plantPress} from './wingProps'
import {scenery} from './worldProps'
import {reefTank,schoolSpacing} from './aquatic'
import {catMedals,petDetails} from './homeTouch'
import {puff,throwPillow} from './lounge'
import {frame} from './workshop'

function sisal(){
 const map=tile('room/sisal',(c,w,h)=>{
  const next=rng(4774)
  let p=c.createImageData(w,h)
  for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++){
   const phase=(y/h*16+x/w)*TAU
   const fibres=11*Math.sin(x*TAU/6+phase*3)+7*Math.sin(x*TAU/17+phase*6)
   let y1=176+Math.cos(phase)*35+Math.sin(phase*2)*15+fibres+(next()-.5)*43
   if(next()>.997)y1-=78
   p.data[i++]=y1+17;p.data[i++]=y1-9;p.data[i++]=y1-51;p.data[i++]=255
  }
  c.putImageData(p,0,0)
 },408,384)
 return mat(0xffebcc,.859,.026,{map,bumpMap:map,bumpScale:.0012})
}
function post(g,w,m,x,z,top,base,r,rope){
 let h=top-base
 const geo=new T.CylinderGeometry(r,r,h,18,1)
 const uv=geo.attributes.uv
 for(let i=0;i<uv.count;i++)uv.setY(i,uv.getY(i)*h/.126)
 mesh(g,geo,rope,x,(top+base)*.5,z)
 for(let y of [top-.035,base+.035]){
  cyl(g,x,y,z,r+.003,.071,m.nut,19)
  circ(g,x,y,z,r+.003,.006,m.antique,17)
 }
 w.hit(x,(base+top)*.5,z,r*1.721,h,r*1.721)
 if(h>.499)for(const [nx,nz] of [[1,0],[0,1],[-1,0],[0,-1]]){
  ;(w.climbFaces??=[]).push(meshFace(x+r*nx,z+r*nz,nx,nz,.124,base+.021,top-.095,'Когтеточка','rope'))
 }
}
function pawPrint(g,x,y,z,r,col){
 let p=group(g,x,y,z)
 oval(p,0,-r*.273,0,r*.627,r*.42,.0064,col,13)
 oval(p,0,-r*.101,0,r*.43,r*.429,.0065,col,14)
 for(let sign of [-1,1]){
  oval(p,r*.263*sign,r*.495,0,r*.207,r*.351,.006,col,11).rotation.z=-sign*.128
  oval(p,r*.696*sign,r*.217,0,r*.195,r*.308,.006,col,11).rotation.z=-sign*.332
 }
}
function scratchingTree(w,g,m){
 const x=-9.86,z=2.8
 const felt=dyedCloth(0xd5b482,.913)
 const rope=sisal()
 const pine=m.cane,green=dyedCloth(0x587767,.892)
 function pad(u,v,h,r,d,col){
  let a=x+u,b=z+v
  block(g,a,h-.065,b,r,.058,d,pine,1.078,.027)
  box(g,a,h-.021,b,r+.012,.042,d+.012,col,.018,1)
  w.hit(a,h-.0465,b,r+.012,.093,d+.012)
 }
 pad(.101,.014,.11,1.483,1.172,green)
 pad(.492,-.083,.673,.701,.661,felt)
 pad(-.331,.073,1.283,.837,.772,green)
 pad(.207,.144,1.687,.739,.724,felt)
 pad(0,0,2.18,.858,.847,green)
 for(let [dx,dz,y,b,r] of [[.503,-.083,.631,.086,.071],[-.524,-.227,.752,.09,.068],[-.286,.257,.753,.09,.069],[-.553,.241,2.054,1.226,.057],[.143,.193,1.646,.099,.062],[.427,.312,1.618,.616,.047],[.069,.059,2.098,1.631,.071]]){
  post(g,w,m,x+dx,z+dz,y,b,r,rope)
 }
 // Brace the upper shelf and the covered hideaway.
 block(g,x-.269,2.058,z+.109,.668,.071,.146,m.oak,1.14,.013)
 rod(g,[x-.549,1.72,z+.231],[x-.302,2.047,z+.108],.026,m.nut,12)
 const hut=group(g,x-.329,.952,z+.069)
 hut.rotation.y=PI*.526
 const body=dyedCloth(0xba8c5c,.819,'stripe')
 box(hut,0,.014,-.276,.661,.477,.07,body,.022,1)
 for(let a of [-1,1])box(hut,.317*a,.014,0,.051,.485,.598,body,.02,1)
 box(hut,0,-.212,0,.682,.066,.632,felt,.026,1)
 let wall=new T.Shape();wall.moveTo(-.341,-.228);wall.lineTo(.341,-.228)
 wall.lineTo(.341,.243);wall.lineTo(-.341,.243);wall.lineTo(-.341,-.228)
 let hole=new T.Path()
 hole.absarc(0,-.012,.178,0,TAU,true);wall.holes.push(hole)
 let geo=new T.ExtrudeGeometry(wall,{depth:.026,bevelEnabled:true,bevelSegments:2,bevelSize:.004,bevelThickness:.005,curveSegments:18})
 mesh(hut,geo,body,0,0,.274)
 ring(hut,0,-.012,.305,.184,.016,green,36)
 pawPrint(hut,.244,.143,.303,.065,m.nut)
 puff(hut,0,-.137,0,.537,.092,.557,green,.47,0x514437)
 w.hit(x-.329,.966,z+.069,.608,.488,.675)
 contact(g,x,.015,z+.014,1.985,1.87,.691)
 const toy=group(w.live,x+.347,2.082,z-.284)
 rod(toy,[0,0,0],[0,-.562,0],.006,m.rattan,8)
 let bauble=group(toy,0,-.591,0)
 oval(bauble,0,0,0,.062,.058,.092,m.oak,16)
 for(let a of [-1,1]){
  oval(bauble,.033*a,.043,.027,.026,.008,.032,m.nut,10).rotation.z=.421*a
  oval(bauble,.031*a,.008,.064,.007,.007,.008,m.iron,10)
 }
 oval(bauble,0,-.008,.089,.014,.012,.014,0xb26e66,9)
 pipe(bauble,[[0,0,-.084],[0,-.067,-.12],[.043,-.113,-.132],[.071,-.109,-.16]],.004,m.cane,9,5)
 pack(toy)
 w.tick(t=>{
  toy.rotation.x=.147*Math.sin(t*2.79+.621)
  toy.rotation.z=.153*Math.cos(t*2.83)
  toy.rotation.y=.862*Math.cos(t*1.121)
 })
 // Stray strands where claws have torn the sisal apart.
 let next=rng(3713)
 for(let i=0;i<27;i++){
  let y=.233+next()*.311
  const t=(next()-.5)*2,s=.067*Math.sin(t),c=.067*Math.cos(t)
  let point=V(x+.503+c,y,z-.083+s)
  pipe(g,[point,point.clone().add(V(.017,.017,s*.32)),point.clone().add(V(.041,-next()*.041,s*.41))],.0015,0xd2ae78,4,3)
 }
}
function gangway(w,g,m){
 let p=group(g,-11.603,0,2.261)
 p.rotation.y=PI*.5
 const end=[-1.236,1.163]
 for(let i=0;i<2;i++){
  let x=end[i],y=1.911+i*.343
  block(p,x,y,.12,.789,.083,.511,m.oak,1.24,.024)
  for(let a of [-1,1]){
   rod(p,[x+a*.227,y-.239,-.107],[x+a*.227,y-.047,.298],.018,m.gun,9)
   box(p,x+a*.227,y-.117,-.114,.042,.251,.026,m.antique)
  }
  w.hit(-11.479,y,2.261-x,.497,.083,.781)
 }
 function point(f,depth=0){
  return [mix(end[0]+.283,end[1]-.283,f),1.899+.343*f-.35*Math.sin(f*PI),.121+depth]
 }
 for(let i=0;i<14;i++){
  let f=(i+.5)/14,[x,h,z]=point(f)
  let o=block(p,x,h,z,.113,.041,.389,i%3?m.cane:m.oak,.797,.009)
  o.rotation.z=Math.atan((.343-.35*PI*Math.cos(PI*f))/(end[1]-end[0]-.566))
  w.hit(-11.603+z,h,2.261-x,.388,.043,.131)
 }
 for(let a of [-1,1]){
  let line=Array.from({length:17},(_,i)=>point(i/16,a*.147))
  for(let q of line)q[1]-=.024
  pipe(p,line,.013,m.nut,27,6)
 }
 for(let i=0;i<3;i++){
  let x=.183+.383*i,y=.426+i*.421
  block(p,x,y,.128,.621,.076,.533,m.nut,1.13,.014)
  box(p,x,y+.047,.124,.569,.024,.495,dyedCloth(0x608a7f,.827),.011,1)
  cylinderSupports(x,y)
  w.hit(-11.478,y+.014,2.261-x,.526,.091,.628)
 }
 function cylinderSupports(x,y){
  for(let a of [-1,1]){
   rod(p,[x+.209*a,y-.039,.289],[x+.209*a,y-.21,-.121],.015,m.antique,9)
  }
 }
}
function catBed(w,g,m,x,z){
 const p=group(g,x,.011,z)
 p.rotation.y=-.432
 const plush=dyedCloth(0xb6694a,.941,'grid'),linen=dyedCloth(0xffedcc,.87)
 plush.side=T.DoubleSide
 const geo=stitch(grid(54,22,(u,v)=>{
  const a=TAU*u,t=TAU*v
  let d=.761-.242*Math.cos(a)
  let wrinkle=.014*Math.sin(a*22+.49*Math.sin(t))
  let r=.536+(.122+wrinkle)*Math.cos(t)
  return {p:[r*Math.sin(a),d*(.156+(.119+wrinkle)*Math.sin(t)),.812*r*Math.cos(a)],uv:[u*4.2,v*.88]}
 }),54,22)
 mesh(p,geo,plush)
 puff(p,0,.117,0,.922,.179,.682,linen,.884,0xd4b888)
 const tag=group(p,0,.085,.535)
 box(tag,0,0,0,.151,.071,.016,m.nut,.008,1)
 pawPrint(tag,0,0,.014,.027,m.brass)
 const y=group(p,-.157,.229,.017)
 y.rotation.set(.163,-.38,.15)
 puff(y,0,0,0,.456,.116,.296,dyedCloth(0x618878,.83,'stripe'),.622,0xdfd39f)
 contact(g,x,.015,z,1.753,1.539,.641)
 w.hit(x,.101,z,1.093,.202,.934)
}
function toys(g,m,x,z){
 const next=rng(391)
 for(let j=0;j<3;j++){
  let q=group(g,x+.248*j,.064,z+.267*Math.sin(j*2)),c=[0x51897e,0xbb815a,0x9c4632][j]
  oval(q,0,0,0,.049,.049,.049,c,14)
  for(let i=0;i<9;i++){
   let h=(next()-.5)*.062
   ring(q,0,h,0,Math.sqrt(.049**2-h*h),.0025,i%3?0xe4c7a1:c,13).rotation.set(next()*PI,next()*PI,next()*PI)
  }
  pipe(q,[[0,0,0],[.017,-.043,.083],[.054,-.046,.168],[.163,-.045,.193],[.247,-.045,.117],[.32,-.047,.114]],.003,c,11,4)
  contact(q,0,-.049,0,.186,.191,.564)
 }
}
function feeding(w,g,m){
 const x=-7.121,z=3.782
 const p=group(g,x,0,z)
 p.rotation.y=-.171
 box(p,0,.013,0,.859,.026,.413,dyedCloth(0x58746b,.93),.013,1)
 for(let sign of [-1,1]){
  let q=group(p,sign*.207,.025,0)
  let bowl=china(sign===1?0x689297:0xe5af77)
  profile(q,0,0,0,[[0,.012],[.163,.012],[.158,.038],[.138,.104],[.116,.119],[.107,.107],[.081,.028],[0,.021]],bowl,26)
  circ(q,0,.094,0,.138,.007,m.porcelain,23)
  circ(q,0,.111,0,.124,.005,m.nut,24)
  if(sign===1){
   cyl(q,0,.082,0,.104,.009,mat(0x66a59f,.13,.39),23)
  }else{
   let next=rng(449)
   cyl(q,0,.053,0,.102,.034,0x8b4c2c,21)
   for(let j=0;j<78;j++){
    let r=.095*Math.sqrt(next()),a=TAU*next(),h=.098-r*.229
    cyl(q,Math.sin(a)*r,h+next()*.014,Math.cos(a)*r,.011,.012,j%3?0x9f5a35:0xb98147,6).rotation.x=.55*next()
   }
   for(let j=0;j<13;j++){
    let a=next()*TAU,r=.212+.121*next()
    cyl(q,Math.sin(a)*r,-.014,Math.cos(a)*r,.011,.012,j%3?0x9f5a35:0xb98147,6)
   }
  }
  contact(q,0,.001,0,.463,.398,.768)
 }
 w.hit(x,.081,z,.812,.162,.379)
 // A tin with the lid peeled back and a handwritten food label.
 const tin=group(g,-6.485,.004,3.915);tin.rotation.y=-2.721
 cyl(tin,0,.069,0,.082,.132,m.chrome,27)
 cyl(tin,0,.068,0,.0825,.106,m.jade,26)
 circ(tin,0,.132,0,.082,.004,m.chrome,26)
 pawPrint(tin,0,.071,.081,.038,0xf2d48e)
 let lid=group(tin,0,.134,-.078);lid.rotation.x=-1.73
 cyl(lid,0,0,.079,.079,.004,m.chrome,27)
 ring(lid,0,.004,.126,.017,.004,m.iron,17).rotation.x=PI*.5
 contact(g,-6.485,.001,3.915,.261,.24,.67)
}
function tropicalFish(w,p,next,i){
 const body=group(p),tone=[0xe68939,0x81b8bd,0xebc461,0xba5537][i%4]
 const striped=i%4<2
 const color=mat(0xffffff,.482,.149,{side:T.DoubleSide,vertexColors:true,emissive:0x34494d,emissiveIntensity:.47})
 color.userData.skipBake=true
 let shade=tint(tone,0xf0eadf,.134)
 const geo=stitch(grid(14,24,(u,v)=>{
  const a=u*TAU,side=Math.sin(a),up=Math.cos(a),t=v
  const envelope=Math.pow(Math.max(0,Math.sin(t*PI)),.638)*(.727+.274*(1-t))*(.72+.28*Math.cos(t*PI))
  const h=.065*envelope+.011*t*t
  let x=.088-.17*t
  let c=shade.clone().lerp(C(up>0?0x4f4b2f:0xf6e5b7),Math.abs(up)*.312)
  if((striped&&Math.cos(v*PI*8+up*.441)>.249)||(i%4===2&&Math.abs(up)<.179))c.lerp(C(0x1e303d),.833)
  return {p:[x,h*up,.031*side*envelope],c}
 }),14,24)
 mesh(body,geo,color)
 const finCol=i%2===1?0xc4682c:0xe39d59
 for(let sign of [-1,1]){
  let fin=grid(6,4,(u,v)=>{
   const x=.062-u*.117-.036*v*u
   return {p:[x,sign*(.005+.018*Math.sin(u*PI)+.049*v*Math.sin(u*PI)),.002*Math.cos(u*TAU)],c:tint(tone,finCol,v)}
  })
  mesh(body,fin,color)
  const eye=oval(body,.057,.011,.021*sign,.009,.009,.003,0x202120,9)
  oval(body,.059,.014,.023*sign,.0022,.0022,.001,0xf2f9fc,7)
  let flap=oval(body,.012,-.017,.024*sign,.026,.01,.008,finCol,8)
  flap.rotation.z=.511;flap.rotation.y=.527*sign
 }
 const tail=group(p,-.079,0,0)
 mesh(tail,grid(10,7,(u,v)=>{
  const y=(u-.5)*2
  return {p:[-.056*v*(.74+.263*Math.abs(y)),y*(.011+.033*v),.006*Math.sin(v*PI)],c:tint(tone,finCol,v)}
 }),color)
 // Combine the skin and coloured fins rather than keeping individual draw calls.
 const skin=[]
 for(const o of body.children){
  if(o.material===color)continue
  let geom=o.geometry=o.geometry.clone()
  let n=geom.attributes.position.count,tint=Float32Array.from({length:n*3},(_,j)=>o.material.color.toArray()[j%3])
  geom.setAttribute('color',new T.BufferAttribute(tint,3))
  o.material=color
 }
 pack(body)
 const radius=.526+next()*.301,depth=.083+next()*.099,height=.164+.391*next(),phase=next()*TAU
 const velocity=.318+next()*.461,speed=(i%2===1?-1:1)*velocity
 const size=.587+.41*next()
 p.scale.set(size,size*.544,size*.668)
 w.school.push({node:p,scale:size,big:false,offset:.108})
 w.tick(t=>{
  let a=phase+t*speed
  p.position.set(radius*Math.cos(a),Math.max(.164,height)+.026*Math.sin(a*2.31),depth*Math.sin(a)*.743+.092)
  p.rotation.y=Math.atan2(-depth*Math.cos(a)*speed,-radius*Math.sin(a)*speed)
  p.rotation.z=.061*Math.sin(2.31*a)
  body.rotation.y=.111*Math.sin(t*8.94+phase)
  tail.rotation.y=.578*Math.sin(t*8.94+phase-.761)
 })
}
function aquarium(w,g,m,b){
 const x=-10.093,z=.572,y=.873
 const base=group(g,x,0,z),width=2.321,deep=.744,h=.813
 const next=rng(593)
 const panel=mat(0x183633,.416,.071,{map:grain('matte')})
 box(base,0,.412,-.034,width-.06,.717,deep-.073,panel,.027,1)
 block(base,0,y-.044,0,width,.088,deep,m.nut,1.792,.014)
 for(let i=-1;i<=1;i++){
  const door=group(base,.741*i,.424,deep*.5-.056)
  box(door,0,0,0,.721,.673,.057,m.jade,.013,1)
  edging(door,0,0,.039,.652,.618,.016,.013,m.deepwood)
  box(door,0,.213,.047,.124,.012,.026,m.brass,.005,1)
  disk(door,0,-.162,.038,.019,.011,m.gun,13)
 }
 for(let a of [-1,1])for(let sign of [-1,1])box(base,1.055*a,.049,.27*sign,.053,.099,.067,m.nut,.011,1)
 const tank=group(base,0,y,0)
 const back=tile('reef',(c,w,h)=>{
  const grad=c.createLinearGradient(0,0,0,h)
  grad.addColorStop(0,'#7ad8c4');grad.addColorStop(.09,'#3fa8ad');grad.addColorStop(.61,'#145467');grad.addColorStop(1,'#092e34')
  c.fillStyle=grad;c.fillRect(0,0,w,h)
  let next=rng(499)
  for(let i=0;i<130;i++){
   let x=next()*w,y=next()*.16*h,d=.041+next()*.06
   const fade=c.createLinearGradient(0,y,0,h*.87)
   fade.addColorStop(0,'rgba(184,238,218,'+d+')')
   fade.addColorStop(1,'rgba(44,175,137,0)')
   c.fillStyle=fade;c.beginPath();c.moveTo(x,y);c.lineTo(x+13+next()*13,y);c.lineTo(x-147,h);c.lineTo(x-194,h);c.fill()
  }
  for(let j=0;j<980;j++){
   let x=next()*w,y=next()*h
   c.fillStyle='rgba(207,241,224,'+(.159*next()+.083)+')';c.beginPath();c.arc(x,y,.43+next()*1.49,0,TAU);c.fill()
  }
 },766,284)
 plane(tank,0,h*.5,-.319,width-.068,h,flat(0xffffff,{map:back,toneMapped:false}))
 const glass=mat(0x52c3ba,.116,.22,{envMapIntensity:.947,opacity:.162,transparent:true,side:T.DoubleSide,depthWrite:false})
 glass.forceSinglePass=true
 for(let a of [-1,1]){
  box(tank,0,a<0?.032:h-.032,0,width,.064,deep,m.iron,.011,1)
  box(tank,0,a<0?.068:h-.068,.003,width-.008,.017,deep-.008,m.antique)
  plane(tank,a*1.13,.401,0,.684,.664,glass).rotation.y=a*PI/2
  for(let s of [-1,1])box(tank,a*1.132,.406,s*.344,.043,.706,.038,m.gun)
 }
 const panelGlass=plane(tank,0,h*.5,.349,width-.086,h-.117,glass)
 panelGlass.renderOrder=2
 const surface=box(tank,0,.742,0,width-.134,.01,deep-.103,mat(0x68c9c9,.181,.384))
 box(tank,0,.731,-.064,1.973,.009,.103,mat(0xa1f2e1,.41,.067,{emissive:0x63e6d8,emissiveIntensity:2.7}))
 const sand=textured('coast_sand_01',0xb6c4a2,.83,.461)
 const floor=block(tank,0,.072,0,width-.099,.064,deep-.067,sand,.571,.031)
 reefTank(w,tank,m,x,y,z,floor)
 for(let i=0;i<110;i++){
  let u=next()*2.076-1.034,v=next()*.558-.267,r=.012+next()*.047
  let c=[0x577875,0x6d7563,0xad9e77,0x8b8164][i%4]
  oval(tank,u,.102,v,r,r*.423,r*.761,c,7)
 }
 for(let [x,z,r] of [[-.539,-.173,.209],[.612,-.16,.258],[-.915,.013,.124],[.973,.019,.171]]){
  let stone=oval(tank,x,.117,z,r,r*.781,r*.558,textured('mossy_rock',0x83a59a,.793,.727),13)
  stone.rotation.z=(next()-.5)*.561
 }
 for(let i=0;i<16;i++){
  let x=next()*2.116-1.058,z=next()>.7?.219:-.263
  let r=z<0?.24+next()*.334:.049+next()*.078
  for(let j=0;j<6;j++){
   let a=next()*TAU
   blade(tank,b,[x,.103,z],a,r*(.718+.298*next()),r*.067,1.234+next()*.334,.65*next(),[0x96b85c,0x587e42,0x358d63,0x557d38][j%4],0,next(),0)
  }
 }
 const swimmers=group(w.live,x,y+.108,z)
 for(let i=0;i<4;i++)tropicalFish(w,group(swimmers),next,i)
 schoolSpacing(w)
 const bubbleMap=tile('room/bubbles',(c,w,h)=>{
  c.strokeStyle='rgba(167,242,241,.74)';c.lineWidth=2
  c.beginPath();c.arc(w*.5,h*.5,w*.396,0,TAU);c.stroke()
  c.fillStyle='rgba(240,255,255,.8)';c.beginPath();c.arc(w*.32,h*.27,w*.079,0,TAU);c.fill()
 },64)
 const bubbles=new T.BufferGeometry(),positions=new Float32Array(81*3)
 bubbles.setAttribute('position',new T.BufferAttribute(positions,3))
 const air=new T.Points(bubbles,new T.PointsMaterial({map:bubbleMap,size:.026,depthWrite:false,transparent:true,opacity:.871,blending:T.AdditiveBlending}))
 air.frustumCulled=false
 swimmers.add(air)
 w.tick(t=>{
  for(let i=0;i<81;i++){
   const u=(i*.3461+t*(.152+.026*(i%13)))%1
   positions[i*3]=(i%2?1:-1)*(.819+.037*Math.sin(u*11+i*4.521)+.017*Math.sin(i*8.71))
   positions[i*3+1]=u*.603
   positions[i*3+2]=.117+.055*Math.cos(i*1.992+u*4)
  }
  bubbles.attributes.position.needsUpdate=true
 })
 w.hit(x,(y+h)*.5,z,width,y+h,deep)
 contact(g,x,.001,z,3.163,1.365,.741)
 plantPress(g,m,x-.434,2.466,.032,.639,.836,0,2)
 plantPress(g,m,x+.424,2.466,.032,.639,.836,0,0)
 folio(g,m,x+.761,y+h+.003,z-.129,.819,.081,2)
 trailing(g,b,x-.876,y+h+.003,z-.07,.103,rng(816),0xc77d45,7)
}
function readingNook(w,g,m,b){
 // Low shelving and the trace of a displaced pot.
 const p=group(g,-6.044,0,3.061)
 p.rotation.y=-PI*.5
 for(let x of [-.964,0,.964])block(p,x,.521,0,.059,.941,.582,m.oak,1.144,.011)
 for(let h of [.117,.594,1.053])block(p,0,h,0,1.971,.057,.591,m.cane,1.783,.011)
 books(p,-.914,.149,.199,.839,.39,rng(99))
 books(p,.064,.626,.199,.756,.361,rng(801))
 const basket=caneFabric()
 for(let [x,y] of [[-.489,.637],[.476,.161]]){
  box(p,x,y+.153,.017,.752,.306,.455,basket,.033,1)
  box(p,x,y+.172,.244,.192,.058,.019,m.nut,.007,1)
  box(p,x,y+.172,.253,.107,.031,.014,m.gun,.004,1)
 }
 const next=rng(2834)
 flowers(p,b,-.541,1.083,-.039,.412,next,0xffbe43,0x4e8d88)
 for(let i=0;i<41;i++){
  let angle=TAU*next(),r=.177+.173*next()
  oval(p,-.531+r*Math.sin(angle),1.083,-.032+.524*r*Math.cos(angle),.004,.003,.005,0x613e2a,6)
 }
 folio(p,m,.418,1.083,.031,1.106,.057,3)
 frame(p,m,-.066,2.071,-.343,1.306,.893,'forest',0,.754,[.472,.531],.083,m.oak)
 w.hit(-6.044,.552,3.061,.607,1.057,1.989)
 contact(g,-6.044,.002,3.061,1.133,2.479,.693)
}
export function pets(w,m,b){
 const g=w.chunk()
 carpet(w,g,m,-9.309,2.447,3.847,2.694,0)
 scratchingTree(w,g,m)
 gangway(w,g,m)
 catBed(w,g,m,-8.352,3.216)
 toys(g,m,-8.863,1.783)
 feeding(w,g,m)
 aquarium(w,g,m,b)
 readingNook(w,g,m,b)
 petDetails(w,g,m)
 catMedals(g,m)
 scenery(w,'Aspidistra',[{x:-11.281,y:.001,z:4.024,ry:PI,sx:1.239,sy:1.721,sz:1.263}],{distance:27,tag:'Аспидистра'})
 broadPlant(g,b,-6.174,0,.413,1.392,.213,rng(923),1,15,{quality:1,potColor:0xf0d7a6})
 w.hit(-6.174,.171,.413,.416,.341,.423)
 contact(g,-6.174,.001,.413,.652,.654,.631)
 w.hit(-11.281,.196,4.024,.45,.398,.46)
 contact(g,-11.281,.001,4.024,.771,.672,.614)
 pack(g)
}
