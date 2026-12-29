import * as T from 'three'
import {V,C,ao,block,box,canvasTex,cyl,dispose,flat,glow,grid,group,imageTex,mat,mesh,oval,pack,pipe,plane,ring,rng,rod,TAU,tex,textured} from './geo'
import {guardCat} from './worldActors'
import {hushRing,hushPull} from './partyHush.js'
import {clamp} from './partyTracks.js'
import {lineBetween,lerpScalar} from './partyCabinet'

const brass=0xd6994d,ink=0x143635,teal=0x20605b,ivory=0xffedc1,black=0x241d1c
const hinge=(g,x,y,z,r,d,col,n=28)=>{
 const q=cyl(g,x,y,z,r,d,col,n);q.rotation.x=Math.PI*.5;return q
}
const source=(x,y,r,d=0)=>[x+Math.sin(d)*r,y+Math.cos(d)*r]
const gold=()=>mat(0xe4a454,.335,.47)
function faceClock(root,x,y,z,size){
 const parent=group(root,x,y,z)
 parent.scale.setScalar(size)
 const edge=gold()
 const t=tex('paw-case-dial',()=>canvasTex(512,512,c=>{
  c.translate(256,256)
  let faded=c.createRadialGradient(-78,-62,0,0,0,249)
  faded.addColorStop(0,'#fffae4');faded.addColorStop(.85,'#d7c19a');faded.addColorStop(.97,'#b88851');faded.addColorStop(1,'#291d14')
  c.fillStyle=faded;c.beginPath();c.arc(0,0,256,0,TAU);c.fill()
  c.strokeStyle='#682e11';c.fillStyle='#372522';c.lineWidth=2
  for(const r of [78,84,150,223,227]){c.beginPath();c.arc(0,0,r,0,TAU);c.stroke()}
  c.textAlign='center';c.textBaseline='middle'
  for(let i=0;i<60;i++){
   c.save();c.rotate(i*TAU/60)
   c.fillRect(-1.5,-219,i%5?2.1:4.7,i%5?8:17)
   if(!(i%5)){c.font='bold 43px Georgia';c.fillText(String(i?i/5:12),0,-180)}
   c.restore()
  }
  c.font='bold 21px Georgia';c.fillText('ПЕТЕРБУРГ',0,-110)
  c.font='italic 23px Georgia';c.fillText('1892',0,114)
  const random=rng(733)
  for(let k=0;k<1750;k++){c.fillStyle='rgba(102,57,21,'+(random()*.25)+')';c.fillRect(random()*512-256,random()*512-256,1,1+random()*3)}
 }))
 hinge(parent,0,0,0,1.08,.12,ink,52)
 plane(parent,0,0,.065,2,2,mat(0xffffff,.64,.04,{map:t}))
 for(const [r,th,color]of [[1,.084,edge],[.944,.016,brass],[1.118,.015,brass]])ring(parent,0,0,.112,r,th,color,54)
 for(const [length,ang]of [[.804,1.321],[.554,-.58]]){
  const needle=group(parent,0,0,.132)
  box(needle,0,length*.375,0,.027,length*1.25,.019,black)
  ring(needle,0,length*.72,.012,.057,.019,black,13)
  needle.rotation.z=ang
 }
 hinge(parent,0,0,.151,.059,.059,edge,18)
}
export function cog(parent,x,y,z,r,count,color=gold()){
 const wheel=group(parent,x,y,z),gear=group(wheel)
 ring(gear,0,0,0,r*.872,r*.078,color,count*2)
 ring(gear,0,0,.003,r*.76,r*.034,color,count*2)
 hinge(gear,0,0,.003,r*.255,r*.12,color,18)
 hinge(gear,0,0,.023,r*.113,r*.09,black,18)
 for(let i=0;i<count;i++){
  const t=TAU*i/count
  const p=source(0,0,r*.93,t)
  const tooth=box(gear,...p,0,2.52*r/count,r*.167,.142*r,color)
  tooth.rotation.z=-t
 }
 for(let i=0;i<5;i++){
  const t=TAU*i/5
  rod(gear,[0,0,0],[...source(0,0,r*.85,t),0],r*.064,color,6)
 }
 pack(gear)
 return wheel
}
function surroundings(scene){
 const g=group(scene),rand=rng(462)
 const wallpaper=mat(0x567871,.83,0,{map:tex('paw-studio-wall',()=>canvasTex(128,192,(c,w,h)=>{
  c.fillStyle='#617d73';c.fillRect(0,0,w,h)
  c.strokeStyle='#adab77';c.lineWidth=2
  for(let [x,y]of [[64,96],[0,0],[128,0],[0,192],[128,192]]){
   c.beginPath();c.moveTo(x,y-87);c.lineTo(x+56,y);c.lineTo(x,y+87);c.lineTo(x-56,y);c.closePath();c.stroke()
   c.save();c.translate(x,y)
   for(let i=0;i<8;i++){
    c.rotate(Math.PI*.25)
    c.beginPath();c.ellipse(0,17,5,14,0,0,TAU);c.stroke()
   }
   c.restore()
  }
 }))})
 wallpaper.map.repeat.set(18,6);wallpaper.map.wrapS=wallpaper.map.wrapT=T.RepeatWrapping
 const veneer=textured('oak_veneer_01',0x835237,.64,.36),edge=gold()
 plane(g,0,1.14,-4.06,15,7,wallpaper)
 // A recessed, mullioned window uses the panorama from the apartment.
 const windowFrame=group(g,0,1.05,-3.69)
 const blue=mat(0xfde5c8,.77,0,{map:imageTex('art/escape-sky.webp'),emissive:0x20323b})
 plane(windowFrame,0,.49,-.115,5.08,3.98,blue)
 for(let i=-3;i<=3;i++){
  box(windowFrame,i*.812,.48,0,(Math.abs(i)===3?.147:.043),4.21,.1,veneer)
  box(windowFrame,i*.812+.024,.48,.043,.012,4.16,.031,0xc3a777)
 }
 for(let y of [-1.322,-.31,1.206,2.34])box(windowFrame,0,y,.048,5,.066,.132,veneer)
 for(const side of [-1,1]){
  const rack=group(g,side*3.24,.123,-2.254)
  const hues=[0x72442d,0x863b2c,0x393e3e,0x5d6654,0x5c2722,0x243b3d]
  for(let j=0;j<4;j++){
   const h=j*.774
   box(rack,0,h,-.285,1.94,.075,.772,veneer)
   let x=-.865
   for(let i=0;i<12&&x<.834;i++){
    const width=.121+rand()*.096,height=.382+rand()*.303
    const spine=group(rack,x,h+.038,-.152+rand()*.078)
    box(spine,0,height*.5,0,width-.004,height,.312,hues[Math.floor(rand()*hues.length)])
    for(const k of [.066,.107,.722,.831])box(spine,0,height*k,.156,width*.938,.007,.008,edge)
    box(spine,0,height*.65,.156,width*.73,.036,.009,0xc49561)
    x+=width
   }
  }
  for(const i of [-1,1])box(rack,i*.94,1.2,-.26,.081,3.3,.677,veneer)
  const drape=grid(49,16,(u,v)=>[side*(1.635+.894*u+Math.sin(v*Math.PI)*.421),-.77+v*4.64,-3.17+.115*Math.sin(u*29+.172*v)])
  const fabric=textured('fabric_pattern_07',0x743420,.91,.33);fabric.side=T.DoubleSide
  mesh(g,drape,fabric)
 }
 box(g,0,-.279,-1.96,12,.475,4.212,veneer)
 box(g,0,-.927,-1.281,12,.62,5.04,veneer)
 pack(g)
}
function shelf(scene){
 const fixed=group(scene),foreground=group(scene)
 const edge=gold(),walnut=textured('wood_table_001',0xaa7546,.65,.31)
 const painted=textured('oak_veneer_01',0x225051,.54,.39)
 const decor=mat(0x56372a,.76,.12)
 const enamel=mat(0x173b38,.52,.16)
 const width=5.29
 for(let k=0;k<4;k++)block(fixed,0,-.052,-.602+k*.302,width,.104,.301,walnut,1.39)
 box(fixed,0,-.163,.336,width,.359,.116,painted)
 box(fixed,0,-.064,.401,width,.054,.044,walnut)
 box(fixed,0,-.091,.405,width,.016,.018,edge)
 box(fixed,0,-.259,.396,width,.026,.057,edge)
 for(let i=-3;i<=3;i++){
  box(fixed,i*.723,-.177,.412,.693,.14,.039,decor)
  box(fixed,i*.723,-.177,.432,.661,.119,.026,walnut)
  box(fixed,i*.723,-.177,.451,.224,.069,.021,edge)
  box(fixed,i*.723,-.177,.463,.17,.041,.002,0xb4844d)
  hinge(fixed,i*.723,-.177,.462,.027,.054,edge,18)
  for(let s of [-1,1])hinge(fixed,i*.723+s*.099,-.177,.465,.007,.006,black,7)
 }
 for(let s of [-1,1]){
  block(fixed,s*2.35,.93,-.19,.288,2.46,1.12,painted,.52)
  block(fixed,s*2.27,.93,.346,.204,2.46,.102,walnut,.78)
  box(fixed,s*2.182,.94,.398,.024,2.18,.023,edge)
  box(fixed,s*2.198,.94,.398,.011,2.18,.024,edge)
  for(let k=0;k<23;k++){
   let x=s*2.235,y=.058+.077*k
   box(fixed,x,y,.399,k%4===0?.077:.039,.005,.009,edge)
  }
  faceClock(fixed,s*2.355,1.528,.422,.33)
  for(let i=0;i<3;i++){
   const x=s*(2.265+.107*i),y=.405+.127*i
   const gear=cog(foreground,x,y,.42,.089+.036*i,13,edge)
   gear.rotation.z=.173*i
  }
  for(let k=0;k<3;k++){
   const x=s*(1.75+.128*k)
   rod(fixed,[x,1.835,-.437],[x,1.308+.09*k,-.437],.004,edge,6)
   cyl(fixed,x,1.232+.09*k,-.437,.032,.18,edge,12)
   oval(fixed,x,1.143+.09*k,-.437,.033,.016,.033,edge,11)
  }
 }
 block(fixed,0,1.989,0,width,.19,.936,painted,.82)
 box(fixed,0,1.899,.406,width,.094,.227,walnut)
 box(fixed,0,1.844,.419,width,.019,.121,edge)
 box(fixed,0,1.808,.072,width,.031,.067,enamel)
 for(let i=-16;i<=16;i++)hinge(fixed,i*.143,1.907,.523,.012,.01,edge,7)
 box(fixed,0,.049,-.469,width,.099,.063,walnut)
 box(fixed,0,.098,-.435,width,.018,.021,edge)
 // Sheltered nests have overhanging folded copper roofs.
 for(const s of [-1,1]){
  const x=s*1.963
  const canopy=group(fixed,x,0,-.113)
  box(canopy,0,.24,-.26,.53,.49,.037,enamel)
  box(canopy,s*.238,.21,.019,.055,.423,.498,painted)
  const roof=box(canopy,0,.433,.049,.62,.053,.752,teal)
  roof.rotation.x=.104
  rod(canopy,[-.302,.393,.419],[.302,.393,.419],.012,edge)
  for(let i=-4;i<=4;i++)hinge(canopy,i*.067,.375,.421,.036,.033,i%2?0x187064:0x218879,16)
  const lamp=s===1?0x83ffbd:0xf9d89a
  box(canopy,0,.349,-.047,.451,.014,.025,flat(lamp))
  glow(canopy,0,.275,-.115,.612,lamp,.34)
  for(const side of [-1,1]){
   const y=.246
   if(s===1)rod(canopy,[.176,y,.055],[.115,y+.04*side,.055],.008,lamp)
  }
  ao(canopy,0,.001,0,.72,.624,.58)
  box(canopy,0,.009,.46,.535,.011,.041,flat(s===1?0x73f8ba:0xa7cec5))
 }
 pack(fixed)
 return foreground
}
function track(stage,node,gate){
 const fixed=group(node),edge=gold()
 const walnut=textured('wood_table_001',0x926039,.54,.31)
 const patina=mat(teal,.52,.37)
 const x=gate.x
 const shutter=group(node,x,0,-.113)
 // A slim tambour door is suspended from a pair of steel tapes.
 for(const z of [-.224,.23]){
  for(let j=0;j<3;j++){
   const blade=block(shutter,(j-1)*.056,.932,z,.053,1.849,.034,j===1?patina:walnut,.29)
   if(j===1)box(shutter,0,.926,z+.018,.009,1.836,.009,edge)
  }
  for(let i=0;i<10;i++){
   const y=.081+i*.192
   box(shutter,0,y,z,.189,.021,.051,edge)
   for(const s of [-1,1])hinge(shutter,.069*s,y,z+.03,.008,.01,0x876441,7)
  }
 }
 box(shutter,0,.032,0,.18,.064,.502,patina)
 box(shutter,0,.064,.009,.192,.021,.511,edge)
 ao(fixed,x,.002,.006,.44,.72,.45)
 pack(shutter)
 const beam=flat(0xffc763)
 box(fixed,x,.008,.003,.022,.013,.687,beam)
 box(fixed,x,1.777,-.093,.372,.16,.769,patina)
 box(fixed,x,1.71,.283,.397,.034,.064,edge)
 const wheel=cog(node,x,1.71,.335,.164,18)
 const lamp=glow(node,x,1.698,.417,.54,0xffd685,.43)
 const rings=[]
 for(const side of [-1,1]){
  const q=hushRing(stage,gate.i,side,0),paw=q.paw
  const ringBase=group(node),tonic=flat(paw?0xff5348:side===1?0x83e0d1:0xffc642)
  const metal=mat(paw?0xd43531:side===1?0x3e9b86:0xd99218,.32,.49)
  if(paw){
   hinge(ringBase,0,0,0,.109,.047,metal,38)
   hinge(ringBase,0,0,.028,.082,.021,0x8e2918,34)
   oval(ringBase,0,-.021,.045,.045,.031,.012,ivory,14)
   for(const t of [-1.04,-.34,.34,1.04])oval(ringBase,.06*Math.sin(t),.066*Math.cos(t)-.012,.045,.012,.016,.008,ivory,10)
  }else{
   ring(ringBase,0,0,0,.075,.015,metal,28)
   ring(ringBase,0,0,.009,.073,.006,tonic,31)
   hinge(ringBase,0,.092,0,.023,.04,edge,12)
  }
  const flare=glow(ringBase,0,0,-.016,paw?.451:.3,paw?0xff5d39:side===1?0x78eec7:0xffbf36,.5)
  const cord=cyl(node,0,0,0,.0055,1,edge,7)
  const latch=cyl(node,0,0,0,.009,1,metal,8)
  const bead=oval(node,0,0,0,.022,.022,.022,tonic,12)
  const g=group(fixed,q.x,.01,.318)
  const high=side===-1?gate.high:gate.right
  if(high>0){
   const b=group(fixed,x+side*.495,high,-.002)
   box(b,0,-.037,0,.792,.064,.388,walnut)
   box(b,0,-.047,.199,.809,.014,.02,edge)
   for(let gap of [-.30,.30]){
    rod(b,[gap,-.074,.133],[gap,-.254,-.176],.014,edge)
    hinge(b,gap,-.026,.196,.011,.012,edge,8)
   }
  }
  if(!paw){
   for(let j=1;j<=4;j++){
    const xx=j*side*.108,yy=high+.003
    for(let k of [-1,1])rod(g,[xx-.028*side,yy,.13+.022*k],[xx,yy,.13],.005,edge,6)
   }
  }else{
   cyl(g,0,high,-.311,.121,.011,metal,36)
   ring(g,0,high+.006,-.311,.105,.005,tonic,34).rotation.x=Math.PI*.5
  }
  rings.push({side,ringBase,flare,cord,latch,bead,paw})
 }
 pack(fixed)
 return {x,shutter,wheel,beam,lamp,rings,lift:0}
}

function yarn(){
 const ball=group(null),red=mat(0xbb3b2c,.89)
 const peach=mat(0xf3784e,.9)
 const seed=rng(391)
 for(let i=0;i<15;i++){
  const arc=ring(ball,0,0,0,.131+seed()*.02,.006,i%3===0?red:peach,23)
  arc.rotation.set(seed()*2.9,seed()*.52,seed()*3.14)
  arc.scale.y=.82
 }
 pipe(ball,[[.09,-.05,0],[.11,-.119,-.02],[.13,-.126,.066],[.17,-.119,.031],[.196,-.126,.043]],.006,peach,12,5)
 pack(ball)
 return ball
}
function watchful(stage){
 const body=group(stage.scene)
 const events={},ticks=[]
 const w={live:body,pending:[],cleanup:[],on(k,cb){events[k]=cb},tick(cb){ticks.push(cb)}}
 guardCat(w,0,0,0)
 body.scale.setScalar(3.53)
 body.rotation.y=1.44
 body.position.set(.9,-.382,-1.34)
 // The token paw is attached to the target, rather than to the wall:
 // a mouse-sized, moving silhouette telegraphs the exact point of impact.
 const warning=group(stage.scene),shade=flat(0xff5634,{transparent:true,opacity:.18,depthWrite:false,side:T.DoubleSide})
 const pulse=flat(0xffb965,{transparent:true,opacity:.9,depthWrite:false})
 mesh(warning,new T.CircleGeometry(.379,62),shade)
 ring(warning,0,0,.007,.38,.008,pulse,58)
 const sweep=ring(warning,0,0,.019,.372,.012,pulse,48)
 for(let i=0;i<12;i++){
  const a=TAU*i/12
  rod(warning,[...source(0,0,.371,a),0],[...source(0,0,.401,a),0],.006,pulse,6)
 }
 const flare=glow(warning,0,0,-.214,1.3,0xff8052,.43)
 const cut=group(stage.scene)
 for(let i=-1;i<=1;i++){
  const trail=mesh(cut,grid(13,1,(u,v)=>[i*.1+u*.284,-.423*u-.07*i*i,(v-.5)*Math.sin(u*Math.PI)*.032]),flat(0xffead1,{side:T.DoubleSide}))
  trail.rotation.x=Math.PI*.20
 }
 let turn=0,aim=.77,angle=0
 return {
  pivot:body,
  attack(){events.cat?.()},
  update(cat,now,dt){
   const t=stage.g.t,watch=cat.phase==='watch',hit=cat.phase==='paw'
   const rise=watch?clamp((now-cat.at)/(cat.due-cat.at)):0
   const impact=hit?clamp((now-cat.at)/410):0
   const pounce=hit?Math.sin(impact*Math.PI):0
   const target=watch||hit?cat.x:1.168*Math.sin(t*.59+.63)
   const higher=watch||hit?cat.y:.21*Math.sin(t*.773)
   const displacement=watch?Math.sin(rise*Math.PI)*.133:0
   aim=lerpScalar(aim,clamp(target,-1.72,1.72),watch?4.44:1.48,dt)
   angle=lerpScalar(angle,clamp((target-aim)*.47,-.38,.38),7,dt)
   turn=lerpScalar(turn,watch?higher*.33:0,7,dt)
   body.position.set(aim,-.052+.017*Math.sin(t*1.05)+turn*.12-displacement-.24*pounce,-1.48+.241*rise+.56*pounce)
   body.rotation.y=1.035+angle*.84-.242*aim
   body.rotation.x=.021*Math.cos(t*2.7)+.042*rise+.216*pounce
   for(const fn of ticks)fn(t,dt,{distracted:0},V(-.61+.28*angle,.12+.17*turn,.063),now)
   if(w.catRig){
    const {head,tail}=w.catRig
   const gaze=clamp((target-aim)*.33,-.36,.31)-.036
    head.rotation.y=gaze+.034*Math.sin(t*3.1)
    head.rotation.z=.049*Math.sin(t*1.83)-.12*rise
    head.rotation.x=(watch?clamp((.36-higher)*.4,-.23,.38):.073)+.078*pounce
   tail.rotation.z=.28*Math.cos(t*2.37)
   }
   warning.visible=watch||hit
   if(warning.visible){
    warning.position.set(cat.x,cat.y+.133,.173)
    warning.scale.set(1,1.135,1)
    pulse.color.setHex(rise>.65||hit?0xff5425:0xffbf55)
    pulse.opacity=hit?.53:1
    shade.opacity=hit?.28:.12+.08*rise+.035*Math.sin(t*18)
    const radius=1-rise*.82
    sweep.scale.setScalar(radius)
    flare.material.opacity=.13+rise*.36+pounce*.245
   }
   cut.visible=hit
   if(hit){cut.scale.setScalar(.85+pounce*.14);cut.position.set(cat.x-.11+.22*impact,cat.y+.552-.291*impact,.326)}
  },
  destroy(){w.disposed=true;for(let cb of w.cleanup)cb()}
 }
}
export class HushSet{
 constructor(stage){
  this.stage=stage
  surroundings(stage.scene)
  this.wheels=shelf(stage.scene)
  this.cat=watchful(stage)
  this.yarn=stage.m.a.members.map(u=>{const b=yarn();b.visible=false;stage.scene.add(b);return b})
  this.regroup()
 }
 regroup(){
  const {stage:v}=this,m=v.m
  if(this.board)dispose(this.board)
  const board=this.board=group(v.scene)
  this.gates=v.layout.doors.map(g=>track(v.layout,board,g))
  if(this.gates.length>1){
   const edge=gold(),green=mat(0x349b76,.44,.28)
   box(board,0,.401,0,.431,.046,.638,green)
   rod(board,[-.213,.377,.303],[.213,.377,.303],.009,edge)
   box(board,0,.009,.311,.339,.011,.036,flat(0x81dca2))
   glow(board,0,.282,0,.566,0x78fab9,.32)
   for(let s of [-1,1])rod(board,[s*.18,.4,-.251],[s*.18,1.817,-.251],.005,edge)
  }
 }
 update(now,dt){
  const v=this.stage,{m,g,layout}=v,d=m.a.data
  for(let i=0;i<this.wheels.children.length;i++)this.wheels.children[i].rotation.z=g.t*(i%2?.13:-.11)
  this.cat.update(d.cat,now,dt)
  for(const [i,bank]of this.gates.entries()){
   const q=d.doors[i]
   const lift=v.gates[i]?.[0]??q.lift
   bank.lift=lerpScalar(bank.lift,lift,27,dt)
   const tug=v.gates[i]?.[1]??q.tug
   bank.shutter.position.y=bank.lift
   bank.wheel.rotation.z=-bank.lift*3.7-tug*1.21
   const raised=bank.lift>.284,nearly=raised&&q.until-now<936
   const color=nearly?0xff4b2b:raised?0x64ffad:0xffbe53
   bank.lamp.material.color.setHex(color)
   bank.lamp.material.opacity=nearly?.53+Math.sin(g.t*24)*.39:.55
   bank.beam.color.setHex(color)
   for(const p of bank.rings){
    const handle=hushRing(layout,i,p.side,now-d.start)
    const grip=v.bodies.find(b=>b.id===q.held&&b.grip?.side===p.side)
    let x=handle.x,y=handle.y+.169,z=.072
    let x2=bank.x+p.side*.099
    if(grip){
     x=grip.body.position.x-p.side*.113
     y=grip.body.position.y+grip.height*.797
     z=grip.body.position.z+.021
    }
    const show=!raised||q.until-now<559
    p.ringBase.visible=p.cord.visible=p.bead.visible=p.latch.visible=show
    if(!show)continue
    p.ringBase.position.set(x,y,z)
    p.ringBase.rotation.z=grip?p.side*.42:.087*Math.sin(g.t*2.93+i)
    p.flare.material.opacity=(p.paw?.55:.41)+Math.sin(g.t*4.83)*.119
    const tail=x+(x2-x)*.47,above=y+.083
    p.bead.position.set(tail,above,z)
    lineBetween(p.latch,x,y+.085,z,x2,above,z)
    lineBetween(p.cord,x2,above,z,x2,1.682,.062)
   }
  }
  for(const p of v.bodies){
   const mbr=m.a.members[p.i],yarn=this.yarn[p.i]
   yarn.visible=!!(p.body.visible&&mbr.knots)
   if(yarn.visible){
    yarn.position.copy(p.body.position)
    yarn.position.y+=.123
    yarn.rotation.y=1.53*g.t;yarn.rotation.x=.132*Math.sin(g.t*7)
   }
  }
 }
 destroy(){this.cat.destroy()}
}
