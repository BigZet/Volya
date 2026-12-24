import * as T from 'three'
import {depot} from './escapeMouseArt'
import {office} from './escapePostRules.js'
import {TAU,PI,V,mat,flat,group,box,block,plane,cyl,rod,ring,pipe,mesh,grid,label,pack,glow,canvasTex,tex,imageTex} from './geo'
import {routeNames,code,dirs,openSide,ahead,col,rowOf,span,gateOf} from './escapeShaftRules.js'
import {series,random32} from './escapeRules.js'

export const size=2.52,height=1.92,radius=size/2
export const center=i=>V(col(i)*size,0,rowOf(i)*size)
const half=PI/2
const R=radius,H=height
const neg=[-1,1]
function plateTexture(floor){
 return tex(floor?'v17Floor':'v17Wall',()=>canvasTex(1024,1024,(c,w,h)=>{
  const rng=random32(16211+Number(floor)),gray=(a,n)=>'rgba('+n+','+(n+5)+','+(n+7)+','+a+')'
  const base=c.createLinearGradient(0,0,w*.38,h)
  for(const [p,k]of [[0,71],[.23,154],[.42,172],[.65,138],[.86,113],[1,51]])base.addColorStop(p,gray(1,k))
  c.fillStyle=base;c.fillRect(0,0,w,h)
  for(let i=0;i<29000;i++){
   const x=rng()*w,y=rng()*h,r=1+rng()**3*8
   c.fillStyle=gray(rng()*.11,rng()<.5?25:240)
   c.beginPath();c.moveTo(x-r,y)
   for(let j=0;j<5;j++)c.lineTo(x+Math.cos(j*1.16)*r,y+Math.sin(j*1.16)*r)
   c.fill()
  }
  c.globalCompositeOperation='overlay'
  for(let i=0;i<7000;i++){
   const x=rng()*w,y=rng()*h
   c.fillStyle=gray(.04+rng()*.21,rng()<.37?10:230)
   c.fillRect(x,y,12+rng()*300,.2+rng()*.83)
  }
  c.globalCompositeOperation='source-over'
  for(let i=0;i<2800;i++){
   const x=rng()*w,y=rng()*h,len=rng()**4*150+5
   c.strokeStyle=rng()>.45?'#ecf0ef22':'#33221225';c.lineWidth=rng()*1.3
   c.beginPath();c.moveTo(x,y);c.lineTo(x+len,y+(rng()-.5)*len);c.stroke()
  }
  // Painted brush streaks, embossed seam shadows and scattered flecks.
  if(floor){
   for(let i of [78,946]){
    c.fillStyle='#101014a1';c.fillRect(i,0,7,h)
    c.fillStyle='#c2d4da88';c.fillRect(i,0,2,h)
   }
   c.globalAlpha=.62
   for(let y=2;y<h;y+=18)for(let x=21;x<w;x+=16){
    c.fillStyle='#b2b5ae';c.fillRect(x,y,9,5)
    c.fillStyle='#232525';c.fillRect(x,y-1,9,4)
   }
   c.globalAlpha=1
  }else{
   for(let i of neg){
    c.save();c.translate(w/2,h/2);c.rotate(Math.PI*.25*i)
    const seam=c.createLinearGradient(0,-38,0,38)
    for(const [p,a]of [[0,'#0d171e00'],[.475,'#0e1a2357'],[.52,'#f1ffff60'],[1,'#faffff00']])seam.addColorStop(p,a)
    c.fillStyle=seam;c.fillRect(-w,-38,2*w,76)
    c.restore()
   }
  }
  for(let i=0;i<4;i++){
   c.save();c.translate(w/2,h/2);c.rotate(half*i);c.translate(-w/2,-h/2)
   const shade=c.createLinearGradient(0,0,0,100)
   for(const [p,a]of [[0,'#040909e8'],[.3,'#211c1aa7'],[.58,'#12151758'],[1,'#060a0b00']])shade.addColorStop(p,a)
   c.fillStyle=shade;c.fillRect(0,0,w,100)
   for(let j=0;j<105;j++){
    const x=rng()*w,y=12+rng()*36,r=2+rng()**4*24
    const weak=c.createRadialGradient(x,y,0,x,y,r)
    weak.addColorStop(0,'#673319be');weak.addColorStop(.5,'#7e401f54');weak.addColorStop(1,'#562c1100')
    c.fillStyle=weak;c.fillRect(x-r,y-r,r*2,r*2)
    c.fillStyle='#6e351e59';c.fillRect(x,y,r*.11,rng()*r*4)
   }
   for(let j=0;j<9;j++){
    const x=95+j*104,y=47
    c.fillStyle='#212122aa';c.beginPath();c.arc(x,y,6,0,TAU);c.fill()
    c.fillStyle='#a1aaaa';c.beginPath();c.arc(x+1,y-2,4,0,TAU);c.fill()
    c.fillStyle='#303334';c.fillRect(x-2,y-2,6,2)
   }
   c.restore()
  }
  const px=c.getImageData(0,0,w,h)
  for(let i=0;i<px.data.length;i+=4){
   const v=(rng()+rng()-1)*37
   px.data[i]+=v;px.data[i+1]+=v;px.data[i+2]+=v
  }
  c.putImageData(px,0,0)
 }))
}
function warningTexture(){
 return tex('v17Stripe',()=>canvasTex(1024,80,(c,w,h)=>{
  c.fillStyle='#bd7c1b';c.fillRect(0,0,w,h)
  c.fillStyle='#211f1d'
  for(let i=-100;i<w;i+=115){
   c.beginPath();c.moveTo(i,0);c.lineTo(i+58,0);c.lineTo(i+128,h);c.lineTo(i+70,h);c.fill()
  }
  const rand=random32(81)
  for(let i=0;i<1000;i++){
   c.fillStyle=rand()>.6?'#04070599':'#e2a448aa'
   c.fillRect(rand()*w,rand()*h,2+rand()**3*21,.35+rand()*2.15)
  }
 }))
}
function enamel(name,color,amount=.5){
 const paint=tex(name,()=>canvasTex(512,512,(c,w,h)=>{
  const rnd=random32(921)
  c.fillStyle=color;c.fillRect(0,0,w,h)
  for(let k=0;k<41000;k++){
   c.fillStyle=rnd()<.5?'#fefad513':'#17121216'
   c.fillRect(rnd()*w,rnd()*h,rnd()**4*8+.4,rnd()*2+.2)
  }
  for(let k=0;k<950;k++){
   const edge=k%4,ex=rnd()<.59?rnd()**4*.27:rnd()
   const x=edge===0?ex:edge===1?1-ex:rnd(),y=edge===2?ex:edge===3?1-ex:rnd()
   const r=.2+rnd()**7*4.9*amount
   c.fillStyle='#5837228f';c.fillRect(x*w-r*.6,y*h-r*.8,r*2,r*1.91)
   c.fillStyle='#33302baf';c.fillRect(x*w,y*h,r*1.4,r*.83)
   c.fillStyle='#e3d7b96c';c.fillRect(x*w,y*h+r,r,.72)
  }
  for(let k=0;k<350;k++){
   const x=rnd()*w,y=rnd()*h,r=rnd()**4*51+3
   c.strokeStyle=rnd()<.5?'#ffeece37':'#3c2c1e40'
   c.lineWidth=.4+rnd()*.74;c.beginPath();c.moveTo(x,y);c.lineTo(x+r,y-r*rnd()*.77);c.stroke()
  }
 }))
 return mat(0xffffff,.53,.35,{map:paint,normalMap:imageTex('textures/rusty_metal_sheetN.webp',true),normalScale:new T.Vector2(.12,.12)})
}
function palette(){
 const normal=imageTex('textures/rusty_metal_sheetN.webp',true)
 const finish=(color,rough,metal,map,strength)=>mat(color,rough,metal,{map,normalMap:normal,normalScale:new T.Vector2(strength,strength)})
 return {
  iron:finish(0xaebabc,.55,.32,plateTexture(false),.29),
  floor:finish(0xaeb8bd,.48,.36,plateTexture(true),.45),
  stripe:finish(0xffebcb,.68,.16,warningTexture(),.29),
  bronze:mat(0xb37c3c,.4,.55),tube:mat(0x343d3c,.59,.36),red:mat(0x964023,.64,.26),
  frame:mat(0x50595a,.57,.38),rust:mat(0x64422d,.68,.23),
  black:mat(0x0c141a,.78,.13),wire:mat(0x232522,.79,.08),
  steel:mat(0xb0bab6,.38,.58),polish:mat(0x92a0a0,.27,.66),
  lamp:flat(0xffe6ad,{toneMapped:false}),cool:flat(0x94ebff,{toneMapped:false}),
  orange:flat(0xffb239,{toneMapped:false}),green:flat(0x72ef9f,{toneMapped:false}),
  dim:flat(0x31291e),danger:flat(0xff4a1a,{toneMapped:false})
 }
}
function cap(g,x,y,z,r,m){
 const screw=cyl(g,x,y,z,r,.013,m,6);screw.rotation.x=half
}
function panel(g,m,w,h,x=0,y=0,z=0){
 const points=grid(12,12,(u,v)=>{
  const dist=Math.min(Math.abs(u-v),Math.abs(u+v-1))
  return [(u-.5)*w,(v-.5)*h,Math.max(0,.018-dist*.21)-.048*Math.min(u,1-u,v,1-v)]
 })
 mesh(g,points,m,x,y,z)
}
function corner(m){
 const g=group()
 box(g,0,H*.5,0,.125,H,.125,m.frame)
 box(g,0,H*.5,0,.09,H,.153,m.steel)
 box(g,0,H*.5,0,.153,H,.09,m.steel)
 for(let y of [.11,H-.13])box(g,0,y,0,.195,.09,.195,m.tube)
 return pack(g)
}
function roomTile(m){
 const g=group()
 const ground=plane(g,0,-.001,0,size,size,m.floor)
 ground.rotation.x=-half
 const roof=plane(g,0,H+.002,0,size+.014,size+.014,m.iron)
 roof.rotation.x=half
 const trim=corner(m)
 for(let x of neg)for(let z of neg){
  const t=trim.clone()
  t.position.set(x*(R-.07),0,z*(R-.07));g.add(t)
 }
 return pack(g)
}
function wallTile(m){
 const g=group()
 panel(g,m.iron,size+.01,H+.02,0,H*.5,-.011)
 box(g,0,H-.095,.008,size,.19,.133,m.frame)
 box(g,0,.083,.025,size,.17,.105,m.tube)
 box(g,0,.164,.065,size,.012,.035,m.steel)
 box(g,0,.035,.06,size,.039,.072,m.frame)
 for(let x of neg){
  box(g,x*(R-.054),H*.5,.036,.104,H,.107,m.frame)
  for(let y of [.22,.4,1.5,1.7])cap(g,x*(R-.065),y,.097,.0175,m.steel)
 }
 for(const x of [-.83,-.45,0,.45,.83]){
  cap(g,x,H-.102,.079,.024,m.tube)
  cap(g,x,.088,.083,.016,m.polish)
 }
 return pack(g)
}
function passage(m){
 const g=group()
 box(g,0,H-.036,0,size,.081,.125,m.frame)
 box(g,0,H-.083,0,size,.021,.154,m.tube)
 box(g,0,.012,0,size,.027,.101,m.polish)
 box(g,0,.023,0,size,.011,.026,m.tube)
 for(let x of neg){
  box(g,x*1.124,H-.16,0,.231,.088,.122,m.frame).rotation.z=x*.79
  box(g,x*1.16,.06,0,.119,.057,.142,m.frame).rotation.z=-x*.79
 }
 return pack(g)
}
function trunk(m){
 const g=group()
 for(let x of [-.786,-.718,-.65]){
  rod(g,[x,H-.123,-R],[x,H-.123,R],.029,x===-.65?m.bronze:m.wire,9)
 }
 rod(g,[.724,H-.14,-R],[.724,H-.14,R],.072,m.tube,12)
 rod(g,[.871,H-.13,-R],[.871,H-.13,R],.05,m.red,12)
 const wire=[[-.28,H-.069,-R],[-.256,H-.059,-.67],[-.208,H-.16,.15],[-.28,H-.061,.74],[-.28,H-.069,R]]
 pipe(g,wire,.014,m.wire,15,6)
 for(let z of [-.71,.72]){
  box(g,-.715,H-.13,z,.257,.078,.03,m.frame)
  box(g,-.715,H-.07,z,.031,.141,.031,m.tube)
  rod(g,[.724,H-.14,z],[.724,H-.14,z+.047],.081,m.steel,12)
  box(g,.804,H-.125,z,.36,.069,.042,m.frame)
 }
 return pack(g)
}
function workLight(m,warm){
 const g=group()
 box(g,0,H-.06,0,.17,.085,.78,m.tube)
 box(g,0,H-.096,0,.142,.046,.707,m.steel)
 rod(g,[0,H-.119,-.34],[0,H-.119,.34],.044,warm?m.lamp:m.cool,12)
 for(let k of neg)box(g,0,H-.119,.325*k,.156,.103,.037,m.frame)
 const lamp=glow(g,0,H-.151,0,2,warm?0xffbd69:0x74dbff,.25)
 lamp.scale.x*=2.31;lamp.scale.y*=.36
 return pack(g)
}
function cellCode(g,i,dir,m){
 const sign=group(g)
 sign.rotation.y=-half*dir
 const f=label(sign,code(i),-.666,1.231,-R+.082,.364,.182,'#142c2b','#e0d6b2','900',128)
 f.material.toneMapped=false
 box(sign,-.666,1.231,-R+.066,.399,.215,.027,m.steel)
 if((i+17)%7===1)label(sign,'ВЕНТИЛЯЦИЯ   17',-.479,1,-R+.081,.747,.069,'#6a241d','#e7dcb9','700',256)
}
function lamp(g,m,x,y,r=.035){
 const n=group(g,x,y,0)
 const base=cyl(n,0,0,.014,r+.011,.031,m.black,18)
 base.rotation.x=half
 const light=cyl(n,0,0,.032,r,.012,m.lamp,18)
 light.rotation.x=half
 light.userData.dynamic=true
 const halo=glow(n,0,0,.057,.31,0xffbe50,.44)
 return {light,halo}
}
function decorate(g,m,i,d,warm){
 if(d===undefined)return
 const p=group(g);p.rotation.y=-half*d
 const outlet=group(p,.702,.77,-R+.064)
 box(outlet,0,0,0,.263,.33,.085,m.frame)
 box(outlet,0,0,.042,.246,.313,.023,m.tube)
 for(let i=0;i<6;i++){
  box(outlet,0,.081-i*.035,.056,.18,.015,.02,m.black)
  box(outlet,0,.087-i*.035,.068,.18,.005,.011,m.steel)
 }
 rod(outlet,[0,.135,-.004],[0,H-.895,-.004],.028,m.red,9)
 box(outlet,0,.514,.003,.092,.033,.058,m.frame)
 const glowItem=lamp(outlet,m,.068,.12,.014)
 glowItem.light.material=warm?m.orange:m.cool;glowItem.halo.scale.setScalar(.23)
 pack(outlet)
}


function fanBlades(g,m){
 const rotor=group(g,0,H*.5,0)
 const cover=enamel('v17Blade','#a9b6b3')
 const tipPaint=enamel('v17Tip','#c86332')
 cover.side=tipPaint.side=T.DoubleSide
 for(let j=0;j<8;j++){
  const geo=grid(7,8,(u,v)=>{
   const r=.121+v*(.677-.037*(Math.abs(u-.5)*2)**8),a=TAU*j/8+u*(.86-.317*v)+v*.21
   return [Math.cos(a)*r,Math.sin(a)*r,.147*(u-.5)*(.59+v)+.033*Math.sin(u*PI)]
  })
  mesh(rotor,geo,cover)
  const tip=grid(7,1,(u,v)=>{
   const r=.794+v*.045-.037*(Math.abs(u-.5)*2)**8,a=TAU*j/8+u*.543+.21
   return [Math.cos(a)*r,Math.sin(a)*r,.2337*(u-.5)+.033*Math.sin(u*PI)]
  })
  mesh(rotor,tip,tipPaint)
 }
 const axle=cyl(rotor,0,0,0,.177,.274,m.frame,26)
 axle.rotation.x=half
 for(let k of neg){
  cyl(rotor,0,0,.144*k,.157,.027,m.frame,26).rotation.x=half
  ring(rotor,0,0,.155*k,.147,.011,m.black,29)
  for(let i=0;i<6;i++)cap(rotor,Math.sin(i*TAU/6)*.112,Math.cos(i*TAU/6)*.112,.16*k,.015,m.steel)
  cyl(rotor,0,0,.165*k,.048,.023,m.steel,9).rotation.x=half
 }
 return pack(rotor)
}
function fanModel(g,k,m){
 const shell=group(g)
 for(let i of neg){
  box(shell,i*.991,H*.5,0,.343,H,.181,m.frame)
  box(shell,i*1.051,H*.5,0,.047,H,.249,m.tube)
  box(shell,0,H*.5+i*.87,0,1.741,.14,.18,m.frame)
  for(let y of [.161,.372,.589,1.308,1.612,1.772]){
   for(let z of neg)cap(shell,i*.956,y,.097*z,.022,m.polish)
  }
 }
 const shellHole=new T.Shape()
 shellHole.moveTo(-.912,-.919);shellHole.lineTo(.912,-.919);shellHole.lineTo(.912,.919);shellHole.lineTo(-.912,.919);shellHole.lineTo(-.912,-.919)
 const hole=new T.Path();hole.absarc(0,0,.857,0,TAU,true);shellHole.holes.push(hole)
 mesh(shell,new T.ExtrudeGeometry(shellHole,{depth:.112,curveSegments:32,bevelEnabled:false}),m.frame,0,H*.5,-.056)
 ring(shell,0,H*.5,0,.871,.067,m.tube,42)
 for(let j of neg)ring(shell,0,H*.5,.056*j,.847,.011,m.steel,44)
 const rotor=fanBlades(g,m)
 pack(shell)
 const lamps=[]
 for(let z of neg){
  const n=group(g)
  if(z<0)n.rotation.y=PI
  plane(n,0,H-.103,.099,1.54,.14,m.stripe)
  plane(n,0,.103,.099,1.54,.14,m.stripe)
  const sign=label(n,'ТЯГА  ·  '+(k+1),0,H-.103,.101,.53,.146,'#172324','#ffe098','800',192)
  sign.material.toneMapped=false
  for(let i of neg){
   const cap=group(n,i*.956,1.025,.128)
   box(cap,0,0,0,.181,.312,.102,m.tube,.018)
   const f=lamp(group(cap,0,0,.051),m,0,0,.06)
   f.halo.scale.setScalar(.56)
   lamps.push(f)
  }
 }
 return {rotor,lamps}
}
function gateWall(parent,maze,i,m){
 const g=group(parent)
 g.rotation.y=-half*maze.door[i]
 const y=.898
 const e=group(g,0,y,-R+.109)
 const exit=i===3,name=routeNames[i].toUpperCase()
 const casing=exit?enamel('v17Gate','#3b7c60',1):enamel('v17Pressure','#974026',1.45)
 box(e,0,0,.018,1.16,.867,.159,m.black,.056,2)
 box(e,0,0,.083,1.113,.844,.096,casing,.038,2)
 for(let i of neg){
  const duct=[[-.48*i,.26,.003],[-.655*i,.261,.017],[-.742*i,.428,.023],[-.742*i,H-y-.1,.023]]
  pipe(e,duct,.035,m.frame,20,10)
  rod(e,[-i*.33,-.251,.003],[-i*.33,-y+.114,.003],.047,m.tube,11)
  for(let y of [.523,.866])box(e,-i*.742,y,.009,.125,.049,.087,m.steel)
  for(let yy of [-.34,.352])cap(e,i*.49,yy,.133,.018,m.steel)
 }
 const title=label(e,exit?'ВЫХОД  НА  КРЫШУ':(i+1)+'    /    '+name,0,.274,.138,.841,.139,'#1c2a27','#ffe2a3','900',320)
 title.material=flat(0xebdcc2,{map:title.material.map})
 const bulbs=[]
 if(!exit){
  box(e,0,.022,.142,.915,.262,.048,m.black,.023)
  for(let k=0;k<6;k++){
   const digits=label(e,String(k+1),(k-2.5)*.145,-.059,.169,.088,.061,'#0f191b','#d4cbc1','800',48)
   digits.material=flat(0xded0bc,{map:digits.material.map})
  }
  for(let j=0;j<6;j++)bulbs.push(lamp(group(e,0,0,.166),m,(j-2.5)*.145,.062,.046))
 }else{
  box(e,0,.023,.147,.876,.248,.046,m.black,.014)
  label(e,'↑   САНКТ-ПЕТЕРБУРГ',0,.029,.174,.757,.178,'#1f534c','#fffde5','900',320)
 }
 if(!exit)box(e,0,-.296,.13,.835,.068,.017,m.tube)
 const hub=group(e,0,-.246,.209)
 cyl(hub,0,0,0,.048,.109,m.frame,24).rotation.x=half
 ring(hub,0,0,.036,.125,.018,m.red)
 for(let j=0;j<3;j++){
  const a=j*TAU/3
  rod(hub,[0,0,.032],[Math.cos(a)*.12,Math.sin(a)*.12,.032],.011,m.red,10)
 }
 cap(hub,0,0,.066,.034,m.black)
 const status=lamp(group(e,0,0,.146),m,.342,-.243,.03)
 pack(e)
 return {bulbs,status}
}
export function createTiles(scene,maze,seed){
 const m=palette(),rnd=random32(seed^142517),cells=[],fans=[],boards=[],station=office(seed)
 const templates=[roomTile(m),wallTile(m),passage(m),workLight(m,true),workLight(m,false),trunk(m)]
 for(let i=0;i<maze.grid.length;i++){
  const tile=group(scene);cells.push(tile);tile.position.copy(center(i))
  tile.add(templates[0].clone())
  const solid=[],open=[],goal=maze.goals.indexOf(i)
  for(let d of dirs){
   if(openSide(maze,i,d))open.push(d)
   else solid.push(d)
  }
  const direction=open.includes(0)&&open.includes(2)?0:open.includes(1)&&open.includes(3)?1:open[0]%2
  const bundle=templates[5].clone();bundle.rotation.y=direction*half;tile.add(bundle)
  const warm=(rowOf(i)/3+col(i)/4)%2>=1
  if(goal>=0||open.length>2||(i%3===0&&rnd()<.74)){
   const l=templates[warm?3:4].clone()
   l.rotation.y=direction*half;tile.add(l)
  }
  const bare=solid.filter(k=>(goal<0||maze.door[goal]!==k)&&(station.cell!==i||station.door!==k))
  if(bare.length)cellCode(tile,i,bare[0],m)
  if(goal>=0)boards[goal]=gateWall(tile,maze,goal,m)
  if(goal<0&&i%3===1)decorate(tile,m,i,bare.at(-1),warm)
  for(let k of dirs){
   const adjacent=ahead(i,k)
   const connected=open.includes(k)
   if(connected&&adjacent<i)continue
   const frame=group(tile);frame.rotation.y=-half*k
   const wall=group(frame,0,0,-R)
   const fan=connected?gateOf(maze,i,adjacent):-1
   if(fan>=0)fans[fan]=fanModel(wall,fan,m)
   else wall.add(templates[connected?2:1].clone())
  }
 }
 const mouse=depot(cells[station.cell],seed,R)
 scene.traverse(o=>{if(o.isMesh)o.receiveShadow=o.castShadow=false})
 function setLight(item,type){
  if(item.last===type)return
  item.last=type
  item.light.material=m[type]
  item.halo.visible=type!=='dim'
  item.halo.material.color.setHex(type==='green'?0x6af7ac:type==='danger'?0xff3714:0xffcc61)
 }
 function toggle(ready){
  boards.forEach(({bulbs,status},i)=>{
   setLight(status,i<ready?'green':i===ready?'orange':'danger')
   bulbs.forEach((b,j)=>setLight(b,maze.boards[i].target>>j&1?'orange':'dim'))
  })
 }
 function crop(cell,last=cell){
  const show=new Set()
  for(let root of new Set([cell,last])){
   function reveal(idx,level,avoid=-1,prev=-1){
    show.add(idx)
    if(level<=0)return
    for(let d=0;d<4;d++){
     if(!openSide(maze,idx,d)||d===avoid)continue
     const next=ahead(idx,d)
     reveal(next,level-1,(d+2)%4,d)
     if(level!==1)continue
     let n=next
     for(let k=0;k<7&&openSide(maze,n,d);k++)show.add(n=ahead(n,d))
    }
   }
   reveal(root,3)
  }
  for(let i=0;i<cells.length;i++)cells[i].visible=show.has(i)
 }
 function rotate(k,speed,clear,dt){
  const {rotor,lamps}=fans[k]
  rotor.rotation.z-=dt*(clear?.38:12.37)
  rotor.position.y=Math.max(H*.5,Math.min(H*1.04+.92,rotor.position.y+(clear?9.6:-6.3)*dt))
  rotor.visible=rotor.position.y<H+.881
  for(let lamp of lamps)setLight(lamp,clear?'green':'danger')
 }
 return {rotate,crop,toggle,mouse}
}
