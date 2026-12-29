import * as T from 'three'
import {group,mesh,plane,cyl,pipe,rod,ring,box,mat,flat,oval,ao,glow,pack,tex,canvasTex,rng,V,PI,TAU} from './geo'
import {metal,cloth,china,grain,profile,circ,disk,bolt,edging} from './details'
import {mouth} from './cargo'
import {raidDock,bells,routes,bound,ease,flatGap,tinSigns,centerOf,jumpPoint,hoist,hookPose,carriage,basket,cargoPlace,parcelAt,dropPosition,lead,towYaw} from './raidRules.js'
import {decal,fishprint,labelText} from './raidMachine'
const {cos,sin}=Math
function thread(g,m,fabric){
 const spool=group(g,0,-.074,0)
 cyl(spool,0,0,0,.117,.102,fabric,31)
 for(let i=0;i<10;i++)circ(spool,0,-.044+i*.01,0,.118,.0048,fabric,36)
 for(let k of [-1,1]){
  cyl(spool,0,.053*k,0,.152,.014,m.timber,34)
  circ(spool,0,.055*k,0,.151,.0035,m.brass,36)
 }
 const stitch=group(spool,0,0,.116)
 stitch.rotation.z=.173
 box(stitch,0,0,0,.072,.077,.011,m.ivory,.004)
 for(let k=-2;k<=2;k++)box(stitch,k*.011,0,.006,.003,.055,.001,m.red)
 ao(spool,0,-.061,0,.479,.456,.571)
}
function luggage(g,m){
 const stack=group(g,0,-.37,0)
 for(let j=0;j<2;j++){
  const o=group(stack,.009*j,.089+j*.174,-.016*j)
  o.rotation.y=.126-j*.368
  const w=.585-j*.091,h=.161,d=.425-j*.051
  box(o,0,0,0,w,h,d,j===0?m.hide:m.shell,.029,3)
  for(let sign of [-1,1]){
   const x=sign*w*.299
   box(o,x,.002,0,.036,h+.014,d+.016,m.hide,.008,2)
   box(o,x,.019,d*.5+.011,.047,.061,.009,m.brass,.004,1)
   box(o,x,.023,d*.5+.017,.032,.045,.009,m.trim,.004,1)
   box(o,x,.018,d*.5+.022,.011,.036,.004,m.brass,.002,1)
   for(let z of [-1,1])box(o,sign*(w*.5-.026),.011,z*(d*.5-.025),.058,.123,.064,m.copper,.02,3)
  }
  pipe(o,[[-.067,.01,d*.5],[-.066,.017,d*.5+.023],[0,.016,d*.5+.055],[.066,.017,d*.5+.023],[.067,.01,d*.5]],.009,m.brass,15,7)
  const tag=group(o,-.088,-.003,d*.5+.007)
  tag.rotation.z=.143
  decal(tag,'case',labelText('НЕВА','#dbb48a','#633e24','БАГАЖ № 41',101),0,0,.004,.106,.074)
 }
 ao(stack,0,.001,0,1.016,.826,.638)
}
function colander(g,m,c){
 const bowl=group(g,0,-.028,0)
 profile(bowl,0,0,0,[[.001,-.031],[.105,-.023],[.154,.001],[.169,.024],[.162,.026],[.144,.012],[.001,.008]],m.ivory,32)
 circ(bowl,0,.024,0,.167,.0063,c,36)
 for(let i=0;i<11;i++){
  const t=i*TAU/11
  oval(bowl,.103*cos(t),-.017,.103*sin(t),.007,.005,.007,m.trim,8)
 }
 for(let s of [-1,1]){
  const h=ring(bowl,.166*s,.029,0,.031,.0048,m.brass,18)
  h.rotation.y=PI*.5
  pipe(bowl,[[.157*s,.01,-.032],[.174*s,.006,0],[.157*s,.01,.032]],.0054,m.iron,8,6)
 }
}
function base(g,m,i,k){
 const route=routes[i],pos=route.posts[k],kind=pos[3],top=group(g,...pos.slice(0,3))
 const face=group(top),c=mat(route.color,.39,.117)
 if(kind==='reel')thread(face,m,c)
 if(kind==='case')luggage(face,m)
 if(kind==='swing')colander(face,m,c)
 const r=kind==='reel'||kind==='swing'?.142:k===route.posts.length-1?.132:.125
 cyl(face,0,-.009,0,r,.017,c,36)
 circ(face,0,-.001,0,r*.903,.0034,m.brass,34)
 cyl(face,0,.001,0,r*.79,.004,m.trim,32)
 circ(face,0,.004,0,.087,.0019,m.brass,28)
 const letter=decal(face,'path-'+i+'-'+k,labelText((k+1)+'','#123431','#ffe09b','',372),0,.0036,0,.097,.097)
 letter.rotation.x=-PI*.5
 for(let y=0;y<8;y++){
  const t=TAU*y/8
  cyl(face,r*.913*cos(t),.002,r*.913*sin(t),.004,.003,m.ivory,8)
 }
 if(kind==='mat')ao(face,0,-.017,0,.397,.376,.463)
 const stays=[]
 if(kind==='swing')for(const s of [-1,1]){
  const q=[pos[0]+s*.166,3.396,pos[2]]
  const handle=group(g,...q)
  cyl(handle,0,0,0,.035,.038,m.brass,13,.04)
  ring(handle,0,-.029,0,.018,.004,m.iron,13)
  stays.push({s,q,cable:cyl(g,0,0,0,.0031,1,m.rope,6)})
 }
 const light=glow(top,0,.04,0,.277,route.color,.207)
 const halo=group(top)
 for(let j=0;j<4;j++){
  const o=ring(halo,0,.006,0,r+.017,.0048,flat(route.color),12,.984)
  o.rotation.x=PI*.5;o.rotation.z=PI*.5*j
 }
 const next=routes[i].posts[k+1]
 if(next)letter.rotation.z=Math.atan2(pos[0]-next[0],pos[2]-next[2])
 pack(face);pack(halo)
 return {top,light,halo,stays}
}
const up=V(0,1,0),diff=V()
export function lineBetween(o,a,b){
 diff.set(b[0]-a[0],b[1]-a[1],b[2]-a[2])
 o.position.set((a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5)
 o.scale.y=Math.max(.001,diff.length());o.quaternion.setFromUnitVectors(up,diff.normalize())
}
export function parkour(g,m){
 const root=group(g),paths=routes.map((r,i)=>{
  const area=group(root)
  const posts=r.posts.map((_,k)=>base(area,m,i,k))
  return {area,posts}
 })
 const trace=group(root),lights=Array.from({length:13},()=>oval(trace,0,0,0,.011,.011,.011,m.lamp,10))
 const circle=circ(trace,0,0,0,.082,.007,m.lamp,32)
 const actual=circ(trace,0,0,0,.169,.0043,m.ivory,30)
 trace.visible=false
 return {root,update(d,u,now,t,selected,j){
  root.visible=d.phase==='relay'
  if(!root.visible)return
  paths.forEach(({area,posts},i)=>{
   const available=d.items[i].mode==='post'
   area.visible=available
   if(!available)return
   const target=u?.route===i?u.at+1:selected===i?0:-1
   const active=d.tracks[i]
   posts.forEach(({top,light,halo,stays},k)=>{
    const q=centerOf(i,k,now,active)
    top.position.fromArray(q)
    halo.rotation.y=t*1.35;halo.visible=target===k||k===0
    light.material.opacity=k===target?.48+.18*sin(t*4.186):.138
    if(stays.length)for(const {q:fixed,cable,s} of stays)lineBetween(cable,fixed,[q[0]+s*.166,q[1]+.029,q[2]])
   })
  })
  trace.visible=!!(j&&u?.mount==='hop'&&!u.jump)
  if(trace.visible){
   for(let i=0;i<lights.length;i++){
    const dot=lights[i],progress=(i+1)/14
    dot.position.fromArray(jumpPoint(j,j.start+j.span*progress))
    dot.scale.setScalar(.011+.007*(.5+.5*cos(t*8.46-TAU*progress)))
    dot.material=j.good?m.lamp:m.yellow
   }
   circle.position.fromArray(j.to);circle.position.y+=.014;circle.material=j.good?m.lamp:m.hot
   actual.position.fromArray(j.target);actual.position.y+=.012
   actual.scale.setScalar(j.radius/.169)
  }
 }}
}
function contents(g,m,i){
 const o=group(g)
 if(i===0){
  const teeth=group(o)
  ring(teeth,0,0,0,.048,.009,m.brass,28)
  ring(teeth,0,0,0,.019,.008,m.copper,22)
  for(let k=0;k<16;k++){
   let t=k*PI/8
   box(teeth,.056*sin(t),.056*cos(t),0,.014,.017,.017,m.brass,.002,1).rotation.z=-t
   if(k%2===0)rod(teeth,[.021*sin(t),.021*cos(t),0],[.046*sin(t),.046*cos(t),0],.0042,m.brass,7)
  }
  disk(teeth,0,0,0,.011,.022,m.nickel,14)
 }
 if(i===1){
  const battery=group(o)
  cyl(battery,0,0,0,.026,.122,m.trim,24)
  cyl(battery,0,.031,0,.027,.059,m.copper,24)
  cyl(battery,0,.062,0,.025,.004,m.nickel,22)
  cyl(battery,0,.068,0,.012,.007,m.brass,20)
  circ(battery,0,-.058,0,.024,.002,m.nickel,18)
  for(const z of [-1,1]){
   box(battery,0,.038,z*.027,.018,.004,.001,m.ivory)
   box(battery,0,.038,z*.027,.004,.018,.001,m.ivory)
  }
  battery.rotation.z=.36
  decal(o,'battery',labelText('1.5','#202822','#f0f5da','',214),.008,-.021,.027,.034,.02).rotation.z=.36
 }
 if(i===2){
  ring(o,0,.044,0,.026,.007,m.brass,22)
  cyl(o,0,-.024,0,.008,.102,m.brass,14)
  for(let y of [.018,.006,-.043])cyl(o,0,y,0,.011,.006,m.copper,12)
  for(let y of [-.053,-.071])box(o,.01,y,0,.028,.011,.012,m.brass,.002)
 }
 return pack(o)
}
function canPaint(c,w,h,tone){
 c.fillStyle=tone;c.fillRect(0,0,w,h)
 for(let j of [16,28]){
  c.beginPath();c.arc(w/2,h/2,w/2-j,0,TAU)
  c.strokeStyle='#ffdc8a';c.lineWidth=7;c.stroke()
 }
 fishprint(c,244,268,1.273,'#fedb8e',tone)
 c.fillStyle='#ffedbb';c.textAlign='center';c.font='bold 59px Georgia';c.fillText('ШПРОТЫ',256,187)
 c.font='bold 28px Georgia';c.fillText('БАЛТИЙСКИЕ',256,369)
 c.font='bold 27px Arial';c.fillText('160 г',256,409)
}
export function tin(g,m,i=0){
 const o=group(g)
 const [name,icon,color,ink]=tinSigns[i%tinSigns.length]
 const paint=mat(ink,.32,.249)
 cyl(o,0,0,0,.074,.054,paint,36,.074)
 for(let side of [-1,1]){
  circ(o,0,side*.027,0,.074,.0037,m.brass,36)
  circ(o,0,side*.026,0,.065,.0019,m.nickel,36)
  circ(o,0,side*.021,0,.074,.0018,m.copper,36)
 }
 const tone='#'+ink.toString(16).padStart(6,'0')
 const map=tex('raid-tin-'+i,()=>canvasTex(512,512,(c,w,h)=>canPaint(c,w,h,tone)))
 const label=mesh(o,new T.CircleGeometry(.063,32),mat(0xffffff,.384,.162,{map}),0,.0276,0)
 label.rotation.x=-PI*.5
 const tab=group(o,0,.031,-.052)
 const pull=circ(tab,0,0,0,.012,.0024,m.nickel,20);pull.scale.y=1.27
 box(tab,0,0,-.01,.016,.004,.012,m.nickel,.0017)
 cyl(tab,0,.002,-.009,.003,.003,m.brass,10)
 return pack(o)
}

export function gantry(g,m){
 const root=group(g,...hoist),base=group(root)
 const {brass,nickel,ivory,trim,red,iron,tyre,shell,lamp,yellow,copper}=m
 box(base,0,.033,0,.43,.055,.423,trim,.014)
 box(base,0,.384,0,.372,.691,.365,shell,.017)
 box(base,0,.245,.178,.317,.342,.037,iron,.012,2)
 box(base,0,.245,.191,.287,.295,.021,trim,.009)
 edging(base,0,.245,.206,.307,.318,.017,.007,brass)
 for(let sign of [-1,1]){
  const side=group(base,.185*sign,.387,0)
  side.rotation.y=sign*PI*.5
  for(let i=0;i<8;i++)box(side,0,.021*i-.273,.006,.246,.01,.015,trim,.004,1)
  decal(side,'kitchen',labelText('СКЛАД','#efdaad','#3c402e','ОПЕЧАТАНО',95),0,.136,.004,.293,.156)
  box(base,.174*sign,.389,.166,.019,.631,.018,brass,.004,1)
 }
 disk(base,0,.231,.213,.071,.016,brass,24)
 disk(base,0,.231,.229,.056,.021,trim,22)
 const safe=group(root,0,.231,.244)
 ring(safe,0,0,0,.085,.0081,brass,32)
 for(let k=0;k<6;k++){
  const t=k*PI/3
  rod(safe,[0,0,0],[.09*sin(t),.09*cos(t),0],.0042,brass,6)
  oval(safe,.085*sin(t),.085*cos(t),0,.011,.011,.011,red,10)
 }
 disk(safe,0,0,.009,.019,.027,copper,17)
 pack(safe)
 decal(base,'freight',labelText('ВЕДОМОСТИ','#123b35','#ffdb87','',65),0,.449,.184,.284,.064)
 const desk=group(base,0,.613,.204)
 desk.rotation.x=-.324
 box(desk,0,0,0,.423,.244,.092,brass,.019,3)
 box(desk,0,.002,.036,.398,.224,.036,trim,.011)
 decal(desk,'brew',labelText('03','#112b28','#a6f1c1','КОНСЕРВЫ',133),-.084,.046,.054,.174,.094,true)
 for(let i=0;i<3;i++){
  const pod=group(desk,.038+i*.055,.051,.056)
  disk(pod,0,0,0,.025,.008,brass,14)
  disk(pod,0,0,.006,.021,.005,ivory,14)
  box(pod,0,.005,.009,.003,.021,.002,red).rotation.z=i*.581-.65
 }
 for(let i=0;i<8;i++)disk(desk,-.139+.04*i,-.044,.056,.015,.013,i<2?red:i<5?trim:ivory,12)
 for(let x of [-1,1])for(let y of [-1,1])bolt(desk,x*.186,y*.097,.056,.007,nickel)
 box(base,0,.793,0,.417,.105,.357,trim,.016)
 box(base,0,.856,0,.373,.027,.338,brass,.009)
 for(let sign of [-1,1]){
  cyl(base,.126*sign,1.297,0,.027,.86,shell,15)
  for(let i=0;i<5;i++){
   const k=i*.147+.886
   rod(base,[.126*sign,k,0],[0,k+.106,0],.012,red,7)
   cyl(base,.126*sign,k,0,.032,.018,nickel,14)
  }
 }
 cyl(base,0,1.271,0,.063,.831,brass,24)
 cyl(base,0,1.69,0,.153,.127,red,28)
 cyl(base,0,1.751,0,.16,.026,brass,28)
 box(base,.208,.967,0,.29,.04,.281,iron,.008)
 const trays=[]
 for(let k=0;k<3;k++){
  const o=tin(root,m,k)
  o.position.set(.248,1.026+k*.062,0);trays.push(o)
 }
 const fixed=group(base,-.071,.877,.231)
 fixed.rotation.y=-.248
 box(fixed,0,0,0,.576,.089,.129,brass,.016)
 decal(fixed,'bank-number',labelText('I      II     III     IV      V     VI','#153e36','#f6e1aa','',35),0,.003,.066,.551,.043)
 const wagon=tinSigns.map((_,i)=>tin(root,m,i))
 wagon.forEach(node=>node.scale.setScalar(.468))
 const rot=group(root,0,1.752,0),joint=group(rot)
 cyl(joint,0,.047,0,.118,.089,trim,24)
 box(joint,.172,.074,0,.277,.185,.217,shell,.012)
 box(joint,.298,.078,0,.053,.213,.238,trim,.009)
 for(let sign of [-1,1]){
  box(joint,.191,.11,.115*sign,.163,.046,.008,brass,.004,1)
  pipe(joint,[[.222,.064,.109*sign],[.06,.124,.103*sign],[-.103,.102,.069*sign],[-.181,.065,.022*sign]],.007,tyre,14,7)
 }
 cyl(joint,.235,.198,0,.034,.054,red,18)
 cyl(joint,.235,.213,0,.035,.02,yellow,18)
 const light=glow(joint,.235,.211,0,.266,0xff9451,.4)
 const boom=group(rot)
 box(boom,-.5,.047,0,1,.083,.086,shell,.009)
 for(let side of [-1,1]){
  box(boom,-.5,.086,side*.039,1,.009,.014,nickel)
  box(boom,-.5,.001,side*.043,1,.017,.014,brass)
  for(let i=0;i<14;i++)box(boom,-.057-i*.069,.045,.044*side,.019,.065,.003,i%2?red:ivory).rotation.z=.446
 }
 const trolley=group(rot),pulley=group(trolley)
 box(trolley,0,-.013,0,.162,.13,.142,red,.013)
 for(let sign of [-1,1]){
  disk(trolley,0,-.033,sign*.074,.05,.024,brass,19)
  disk(trolley,0,-.033,sign*.09,.027,.009,iron,14)
 }
 ring(pulley,0,-.095,0,.035,.009,iron,19)
 const ropes=[-1,1].map(()=>cyl(g,0,0,0,.0032,1,m.iron,8))
 const hook=group(g)
 cyl(hook,0,.063,0,.049,.043,shell,18,.039)
 circ(hook,0,.045,0,.048,.004,brass,20)
 cyl(hook,0,.036,0,.059,.009,nickel,20)
 ring(hook,0,.096,0,.019,.0039,brass,16)
 const aim=group(g)
 const cross=circ(aim,0,.006,0,.134,.009,m.yellow,31)
 for(let i=0;i<4;i++){
  const t=i*PI/2
  box(aim,.126*sin(t),.008,.126*cos(t),.009,.006,.087,m.ivory).rotation.y=t
 }
 const ray=cyl(g,0,0,0,.002,1,flat(0xffeb9a,{transparent:true,opacity:.614,depthWrite:false}),8)
 const shade=ao(base,0,.001,0,.871,.854,.656)
 const baseLine=ao(base,0,.0012,0,.561,.553,.633)
 pack(base);pack(joint);pack(boom);pack(trolley);pack(hook)
 let turn=0
 return {root,update(d,u,now,dt){
  root.visible=d.phase!=='lobby'&&d.phase!=='result'
  const c=d.hook,q=hookPose(c),r=carriage(c)
  const open=d.phase==='crane',hooked=d.items.some(o=>o.mode==='sling')
  const selector=dropPosition(c)
  const point=selector.to
  const on=flatGap(point,basket(d.ride))<(d.hard?.206:.274)
  rot.rotation.y=c.angle
  boom.scale.x=c.radius+.078
  trolley.position.x=-c.radius
  let k=0
  for(const rope of ropes){
   rope.visible=root.visible
   lineBetween(rope,[r[0],r[1],r[2]+(k++?.013:-.013)],[q[0],q[1]+.104,q[2]])
  }
  hook.visible=root.visible
  hook.position.fromArray(q)
  hook.rotation.set(-c.z*.913,c.angle,c.x*.813)
  ray.visible=aim.visible=!!(open&&hooked)
  if(aim.visible){
   point[1]=on?.251:.017
   lineBetween(ray,q,point);aim.position.fromArray(point)
   cross.material=on?m.lamp:m.yellow
   aim.rotation.y=now*.00182
  }
  const collected=item=>!item||item.mode==='stock'
  trays.forEach((tray,i)=>{tray.visible=collected(d.items[3+i])})
  light.material.opacity=open?.62+.241*sin(now*.006):.14
  const order=d.desk?.order||[0,1,2,3,4,5]
  wagon.forEach((node,i)=>{
   const at=order.indexOf(i)
   node.visible=at>=0
   if(!node.visible)return
   const x=(at-(order.length-1)*.5)*.074
   turn+=dt*.019
   node.position.x=ease(node.position.x,-.071+x*cos(-.248),11,dt)
   node.position.z=.231-x*sin(-.248)
   node.position.y=.942+.051*Math.abs(node.position.x+.071-x)
  })
  safe.rotation.z=ease(safe.rotation.z,open?PI*1.854:turn,6.11,dt)
 }}
}
export function cargoScene(g,m,game){
 const parcels=routes.map((_,i)=>contents(g,m,i))
 for(let i=0;i<3;i++)parcels.push(tin(g,m,i))
 const shadows=parcels.map(()=>ao(g,0,0,0,.278,.219,.46))
 const storage=[[-.034,.154,.048],[.047,.168,.069],[.04,.179,.023]]
 return {parcels,update(d,t,now){
  for(const [i,o]of parcels.entries()){
   const it=d.items[i],shadow=shadows[i]
   shadow.visible=false
   o.visible=!!it&&!['stock'].includes(it.mode)&&d.phase!=='lobby'&&d.phase!=='result'
   if(!o.visible)continue
   o.scale.setScalar(1)
   if(it.mode==='carried'){
    const actor=game.players.get(it.who)?.actor
    if(!actor){o.visible=false;continue}
    if(it.who===game.id&&!actor.obj.visible){
     const cam=game.cam
     const h=Math.tan(cam.fov*PI/360)
     o.position.set(.035,-h*.162+sin(t*3.667)*.002,-.239).applyQuaternion(cam.quaternion).add(cam.position)
     o.quaternion.copy(cam.quaternion);o.rotateX(i<3?.133:.66);o.rotateZ(-.725)
     o.scale.setScalar(i<3?.53:.662)
    }else{
     mouth(actor,o.position);actor.head.getWorldQuaternion(o.quaternion)
     o.rotateZ(-.908+.077*sin(t*4.129));o.rotateX(-.204*sin(t*3.133))
     o.translateY(-.037);o.translateZ(-.019)
     o.scale.setScalar(i<3?.799:.846)
    }
   }else if(it.mode==='sling'){
    o.position.fromArray(hookPose(d.hook));o.rotation.set(-d.hook.z*.913,d.hook.angle,d.hook.x*.813)
   }else if(it.mode==='flying'){
    const k=bound((now-it.shot.start)/it.shot.span)
    o.position.fromArray(parcelAt(it,now));o.rotation.set(it.shot.drop?.136*k:k*TAU,k*PI*.82,.156*sin(PI*k))
   }else if(it.mode==='stored'){
    const q=i<3?lead(d.ride.q,d.ride.yaw,...storage[i]):cargoPlace(d.ride,i)
    o.position.fromArray(q);o.rotation.set(i<3?PI*.5:0,(i<3?d.ride.yaw:towYaw(d.ride))+i*.67,0)
    if(i<3)o.scale.setScalar(.549)
   }else{
    const lost=it.mode==='lost'
    o.position.fromArray(it.q)
    o.rotation.set(lost&&i<3?PI*.5:0,lost?i*1.44:t*.727,0)
    if(!lost)o.position.y+=.016*sin(t*2.445+i)
    if(lost){shadow.visible=true;shadow.position.fromArray(it.q);shadow.position.y-=.034}
   }
  }
 }}
}
