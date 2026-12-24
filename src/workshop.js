import * as T from 'three'
import {toolbench} from './toolbench'
import {spine} from './bookPress'
import {scenery} from './worldProps'
import {print} from './interiorLight'
import {showMap} from './nevaArchive'
import {brunoNotice} from './bruno'
import {ao,block,box,C,canvasTex,cyl,flat,glow,grid,group,imageTex,label,lathe,mat,mesh,mix,oval,pack,PI,pipe,plane,ring,rng,rod,stitch,TAU,tex,textured,tint,V} from './geo'
import {sites,partIds} from './shared'
import {bolt,books,capsule,china,circ,cloth,curved,disk,ease,edging,finishes,grain,metal,nest,particles,profile,saturate,smooth,tapered,tile} from './details'
import {blade,broadPlant,ficus,flowers,palm,pot,trailing,twig} from './botany'

export function frame(g,m,x,y,z,width,height,source,yaw=0,crop=1,offset=[.5,.5],margin=.053,ink=m.nut){
 const art=group(g,x,y,z)
 art.rotation.y=yaw
 box(art,0,0,0,width,height,.035,0xe9dec9,.005,1)
 edging(art,0,0,.019,width+.023,height+.023,.064,.037,ink)
 edging(art,0,0,.037,width-.054,height-.054,.013,.006,m.antique)
 let geo=new T.PlaneGeometry(width-2*margin,height-2*margin)
 let uv=geo.attributes.uv
 let aw=(width-margin*2)/(height-margin*2)
 let ratio=source==='theatre'?1024/1424:source==='palms'?.799:source==='red'?1:source==='cover'||source.startsWith('voyage')?16/9:2
 const us=crop*Math.min(1,aw/ratio)
 const vs=crop*Math.min(1,ratio/aw)
 for(let i=0;i<uv.count;i++)uv.setXY(i,offset[0]+(uv.getX(i)-.5)*us,offset[1]+(uv.getY(i)-.5)*vs)
 let map=source==='theatre'?showMap():source==='palms'?print(source):imageTex('art/'+source+'.webp')
 mesh(art,geo,mat(0xffffff,.71,.013,{map,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.053}),0,0,.019)
 return art
}
function drawer(g,m,x,y,z,width,height,c=m.oak){
 const p=group(g,x,y,z)
 block(p,0,0,0,width,height,.057,c,1.63,.01)
 edging(p,0,0,.034,width-.082,height-.061,.014,.011,m.nut)
 for(let a of [-1,1])disk(p,a*.081,0,.06,.019,.057,m.antique,16)
 rod(p,[-.127,0,.085],[.127,0,.085],.011,m.brass,13)
}
function chest(w,m){
 const g=group(w.g,0,0,3.145)
 g.rotation.y=PI
 for(let x of [-.88,.88])for(let z of [-.705,.705]){
  tapered(g,x,.146,z,.111,.279,.113,.071,.071,m.nut,.011)
  box(g,x,.042,z,.084,.07,.089,m.antique,.009)
  ao(g,x,.001,z,.283,.264,.65)
 }
 block(g,0,.453,0,1.974,.537,1.614,m.oak,1.623,.021)
 block(g,0,.726,0,2.156,.079,1.863,m.cane,1.983,.018)
 block(g,0,.191,0,2.008,.066,1.668,m.nut,1.854,.014)
 for(let j of [-1,1])for(let i of [-1,1])drawer(g,m,j*.476,.448+i*.114,.821,.924,.219,m.cane)
 for(let a of [-1,1]){
  let p=group(g,.986*a,.45,0);p.rotation.y=a*PI*.5
  block(p,0,0,.002,1.417,.367,.027,m.nut,1.619,.006)
  for(let j=0;j<42;j++)box(p,.0327*(j-20.5),0,.027,.019,.35,.023,m.oak,.003,1)
  edging(p,0,0,.035,1.435,.366,.031,.024,m.oak)
 }
 ao(g,0,.001,0,3.566,2.727,.58)
 w.hit(0,.477,3.145,2.054,.585,1.734)
 w.hit(0,.726,3.145,2.156,.078,1.863)
}
function nestCabinet(w,m,b){
 const g=group(w.g,-2.585,0,4.071);g.rotation.y=PI
 for(let x of [-.843,.843])for(let z of [-.179,.179]){
  tapered(g,x,.115,z,.079,.23,.071,.049,.051,m.nut,.008)
  ao(g,x,.001,z,.201,.183,.71)
 }
 block(g,0,1.107,-.248,1.926,1.98,.033,m.nut,2.01,.005)
 for(let x of [-.944,0,.944])block(g,x,1.139,0,.056,1.979,.536,m.oak,1.958,.006)
 for(let i=0;i<6;i++){
  let y=.157+i*.386
  block(g,0,y,0,i===5?2.027:1.937,.054,i===5?.674:.532,i===5?m.cane:m.oak,1.679,.006)
 }
 const next=rng(947)
 const shades=[0x395e54,0x7f4929,0x4c4230,0x446251]
 for(let i=0;i<5;i++){
  for(let j of [-1,1]){
   let x=j*.47,y=.184+i*.386
   if(i===0||i===2&&j===1||i===4&&j===-1){
    const q=group(g,x,y,0)
    box(q,0,.144,.041,.824,.282,.404,cloth(shades[(i+(j===1?1:0))%4]),.019,1)
    box(q,0,.271,.042,.846,.058,.427,m.cane,.009)
    capsule(q,0,.131,.252,.141,.057,.013,.019,m.brass)
    capsule(q,0,.131,.261,.118,.041,.007,.014,m.iron)
   }else{
    const len=.598+next()*.24
    books(g,x-len*.5,y,.218,len,.303+next()*.026,next)
   }
  }
 }
 ao(g,0,0,0,2.931,1.375,.54)
 w.hit(-2.585,1.146,4.071,1.988,1.936,.631)
 const top=2.114
 let nestBase=group(w.g,-2.516,top,3.97)
 profile(nestBase,0,0,0,[[0,0],[.151,0],[.246,.067],[.256,.106],[.222,.112],[.184,.053],[0,.047]],m.nut,25)
 circ(nestBase,0,.104,0,.245,.013,m.cane,29)
 ao(nestBase,0,0,0,.721,.583,.65)
 let live=group(w.live,-2.517,top+.054,3.969)
 nest(live,0,0,0,.25,rng(881),49)
 pack(live)
 let twigs=Array.from({length:3},(_,i)=>{
  let line=group(w.live,-2.53,top+.109,3.944)
  line.rotation.y=i*1.93
  curved(line,[[-.211,0,.078],[-.137,-.015,.094],[.078,.003,.126],[.219,.025,.072]],v=>.012*(1-.72*v),b.dry,8,6)
  blade(line,b,[.151,.014,.103],.722,.082,.023,.241,.54,0x788f43,0,.7,1)
  return line
 })
 w.nest=live
 w.nestTwigs=twigs
 w.tick((t,dt,s)=>{
  live.visible=s.pairs.includes(1)
  twigs.forEach((o,i)=>o.visible=!live.visible&&s.twigs.length>i)
 })
 trailing(w.g,b,-3.214,top,4.036,.155,rng(759),0xc58139,6)
 let globe=group(w.g,-1.921,top,4.083)
 profile(globe,0,0,0,[[0,0],[.116,0],[.126,.017],[.084,.034],[.02,.043],[.014,.307],[0,.314]],m.nut,21)
 const ball=group(globe,0,.287,0)
 ball.rotation.z=.407
 oval(ball,0,0,0,.183,.183,.183,mat(0x4a8a8b,.49,.19,{map:grain('speckle')}),26)
 ring(ball,0,0,0,.207,.006,m.brass,33)
 for(let i=-3;i<=3;i++){
  let a=i*PI/8
  circ(ball,0,.183*Math.sin(a),0,.183*Math.cos(a),.0011,m.antique,24)
  let r=ring(ball,0,0,0,.183,.001,m.brass,24)
  r.rotation.y=a
 }
 for(let j=0;j<5;j++){
  let ang=next()*TAU,v=next()*.93-.57
  for(let k=0;k<24;k++){
   let h=ang+next()*.72-.32,phi=v+next()*.54-.23
   let o=oval(ball,.183*Math.cos(phi)*Math.sin(h),.183*Math.sin(phi),.183*Math.cos(phi)*Math.cos(h),.03,.022,.002,0xb2a56c,8)
   o.rotation.order='YXZ';o.rotation.set(-phi,h,0)
  }
 }
 disk(ball,0,.208,0,.011,.026,m.brass,12)
 frame(w.g,m,-2.491,2.623,4.406,1.266,.613,'forest',PI,.934,[.5,.543],.061)
}
function benchMat(g,m){
 const map=tile('wrenchplan',(c,w,h)=>{
  c.fillStyle='#173845';c.fillRect(0,0,w,h)
  c.lineWidth=1
  for(let i=0;i<=w;i+=16){
   c.strokeStyle=i%96===0?'#396d7b':'#275562'
   c.beginPath();c.moveTo(i,0);c.lineTo(i,h);c.moveTo(0,i);c.lineTo(w,i);c.stroke()
  }
  c.strokeStyle='#d2dfd8';c.lineWidth=2.3
  c.strokeRect(24,25,w-48,h-50)
  c.strokeRect(w-225,h-94,201,69)
  c.fillStyle='#cbded6';c.textAlign='left';c.font='bold 25px Arial'
  c.fillText('ГАЗОВЫЙ АРА',w-213,h-57)
  c.font='16px Arial';c.fillText('ЛИСТ   01        1 : 2',w-211,h-35)
  c.font='bold 21px Arial';c.fillText('КЛЮЧ РАЗВОДНОЙ',49,61)
  c.save();c.translate(178,196);c.rotate(-.246)
  const path=(points)=>{c.beginPath();for(let p of points)c.lineTo(...p);c.closePath();c.stroke()}
  path([[0,0],[45,-47],[189,-45],[317,-6],[547,31],[549,61],[277,46],[137,2],[76,-17],[63,-4]])
  path([[-36,38],[77,39],[126,2],[202,32],[207,76],[82,62],[37,77],[-18,70]])
  path([[68,41],[181,87],[262,159],[469,219],[488,246],[294,217],[174,148],[60,88]])
  c.lineWidth=3
  c.beginPath();c.arc(182,64,22,0,TAU);c.stroke()
  for(let i=0;i<12;i++){
   c.strokeRect(223+8*i,48,5,17)
  }
  c.fillStyle='#fcba66';c.font='bold 27px Arial';c.fillText('01',502,21);c.fillText('02',-23,16);c.fillText('03',233,97)
  c.restore()
  c.lineWidth=1.4;c.strokeStyle='#85b1b5'
  for(let [x,y,dx,dy] of [[66,359,457,0],[728,79,0,268],[86,99,0,224]]){
   c.beginPath();c.moveTo(x,y);c.lineTo(x+dx,y+dy);c.stroke()
   for(let t of [0,1]){c.beginPath();c.moveTo(x+dx*t-6,y+dy*t-6);c.lineTo(x+dx*t+6,y+dy*t+6);c.stroke()}
  }
 },832,468)
 const planeMat=mat(0xffffff,.73,.07,{map})
 const p=plane(g,0,.929,.084,.834,.469,planeMat)
 p.rotation.order='YXZ';p.rotation.y=-.049;p.rotation.x=-PI/2
}
function workLamp(w,g,m){
 const arm=group(g,.541,.936,-.226)
 cyl(arm,0,.016,0,.081,.031,m.iron,20)
 for(let i of [-1,1]){
  rod(arm,[0,.032,i*.013],[.112,.391,i*.013],.009,m.iron,9)
  rod(arm,[.112,.391,i*.013],[-.151,.633,i*.013],.008,m.iron,9)
 }
 for(let [x,y] of [[0,.032],[.112,.391],[-.151,.633]]){
  disk(arm,x,y,0,.026,.057,m.brass,15)
  bolt(arm,x,y,.031,.012,m.gun)
 }
 let shade=group(arm,-.157,.631,0)
 shade.rotation.z=-.497
 profile(shade,0,0,0,[[.127,-.164],[.128,-.138],[.067,-.033],[.047,-.01],[.042,.03],[0,.032]],m.jade,23)
 circ(shade,0,-.162,0,.128,.006,m.brass,26)
 cyl(shade,0,-.141,0,.115,.004,m.shell,22)
 let bulb=mat(0xfff8e6,.36,.06,{emissive:0xffd58a,emissiveIntensity:1.68})
 oval(shade,0,-.126,0,.037,.065,.037,bulb,13)
 glow(shade,0,-.188,.021,.423,0xffc361,.43)
}
function workbench(w,m,b){
 const g=group(w.g,-4.925,0,2.718)
 g.rotation.y=PI/2
 const wood=textured('oak_veneer_01',0xcd9f70,.61,.73)
 block(g,0,.881,0,1.634,.086,.855,wood,1.432,.013)
 block(g,0,.777,.318,1.58,.128,.072,m.nut,1.341,.006)
 block(g,0,.296,0,1.468,.059,.674,wood,1.079,.006)
 for(let a of [-1,1])for(let j of [-1,1]){
  let x=.686*a,z=.309*j
  block(g,x,.441,z,.086,.848,.093,m.nut,1.416,.006)
  box(g,x,.105,z,.1,.192,.108,m.iron,.008)
  ao(g,x,.001,z,.24,.24,.61)
  w.hit(-4.925+z,.433,2.718-x,.097,.861,.097)
 }
 w.hit(-4.925,.861,2.718,.859,.126,1.637)
 w.hit(-4.925,.298,2.718,.678,.059,1.471)
 w.hit(-5.35,1.525,2.718,.134,1.103,1.472)
 for(let i=0;i<2;i++){
  let c=group(g,.29,.384+.17*i,.03)
  box(c,0,0,0,.613,.145,.393,i?m.gun:m.jade,.015)
  box(c,0,.049,0,.653,.048,.424,i?m.antique:m.jade,.009)
  for(let a of [-1,1])box(c,a*.209,.016,.213,.047,.072,.016,m.brass,.005)
 }
 books(g,-.601,.329,.201,.442,.263,rng(368))
 const peg=tile('pegboard',(c,w,h)=>{
  c.fillStyle='#75513b';c.fillRect(0,0,w,h)
  for(let x=12;x<w;x+=24)for(let y=12;y<h;y+=24){
   c.fillStyle='#bb8359';c.beginPath();c.arc(x,y+1,3.5,0,TAU);c.fill()
   c.fillStyle='#30221d';c.beginPath();c.arc(x,y,3.5,0,TAU);c.fill()
  }
 },504)
 block(g,0,1.571,-.429,1.453,.947,.058,mat(0xffffff,.81,.03,{map:peg}),.956,.009)
 edging(g,0,1.571,-.391,1.513,1.012,.062,.048,m.nut)
 toolbench(w,g,m)
 block(g,0,2.107,-.347,1.625,.048,.291,m.oak,1.288,.005)
 trailing(g,b,-.546,2.132,-.357,.111,rng(136),0xb77a50,4)
 for(let i=0;i<4;i++){
  let x=.175+i*.121
  cyl(g,x,2.228,-.326,.049,.189,[0x344e49,0x904938,0x996032,0xcaa77b][i],16)
  cyl(g,x,2.336,-.326,.036,.044,m.chrome,16)
  cyl(g,x,2.248,-.326,.05,.062,m.shell,16)
 }
 benchMat(g,m);workLamp(w,g,m)
 // Vice, open tool roll and bits beside the plan.
 scenery(w,'BenchVise',[[-4.698,.925,3.318,PI*.5,1.254]])
 w.contact(-4.698,.924,3.318,.423,.389,.86)
 w.contact(-4.698,.924,3.318,.227,.257,.83)
 scenery(w,'Measure',[[-5.061,.925,3.276,.411,1.263]])
 w.contact(-5.061,.925,3.276,.227,.266,.634)
 ao(g,0,.001,0,2.356,1.651,.43)
}
function fieldNotebook(w,m){
 const x=-4.792,y=1.613,z=3.824,a=2.429
 const g=group(w.g,x,y,z)
 g.rotation.y=a
 const foot=group(g,0,-.777,0)
 cyl(foot,0,0,0,.474,.074,m.oak,37)
 cyl(foot,0,-.043,0,.41,.037,m.nut,28)
 for(let i=0;i<3;i++){
  let yaw=i*TAU/3
  rod(foot,[.36*Math.sin(yaw),-.822,.36*Math.cos(yaw)],[.221*Math.sin(yaw),-.036,.221*Math.cos(yaw)],.024,m.nut,12,.041)
 }
 ao(foot,0,-.832,0,1.389,1.179,.57)
 w.hit(x,.832,z,.792,.091,.749)
 const stand=group(g,0,-.367,-.123)
 stand.rotation.x=-.109
 for(let s of [-1,1]){
  block(stand,.273*s,-.126,-.061,.038,.537,.044,m.nut,1.27,.008)
  rod(stand,[.273*s,.017,-.038],[.273*s,-.343,-.194],.017,m.oak,11)
 }
 const cork=mat(0x97643a,.87,.031,{map:grain('speckle')})
 block(stand,0,.091,0,.749,.529,.038,cork,.265,.012)
 edging(stand,0,.091,.017,.788,.572,.049,.027,m.cane)
 brunoNotice(stand,m,-.098,.119,.033).rotation.z=.047
 for(let [u,v,angle,src,offset] of [[.209,.218,-.104,'red',[.534,.451]],[.198,.019,.058,'forest',[.481,.583]]]){
  let card=group(stand,u,v,v>0?.037:.06)
  card.rotation.z=angle
  let w=src==='red'?.163:.213,h=src==='red'?.189:.146
  box(card,0,0,0,w,h,.005,0xfaefd6)
  const geo=new T.PlaneGeometry(w-.014,h-.027),uv=geo.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,offset[0]+(uv.getX(i)-.5)*.641,offset[1]+(uv.getY(i)-.5)*.734)
  mesh(card,geo,mat(0xffffff,.684,0,{map:imageTex('art/'+src+'.webp')}),0,.008,.003)
  disk(card,0,h*.5-.021,.011,.012,.016,m.antique,14)
  oval(card,0,h*.5-.021,.023,.012,.012,.011,v<0?m.jade:0xc44429,11)
 }
 const lens=group(foot,-.128,.039,.189)
 lens.rotation.y=-.23
 box(lens,0,.071,0,.207,.132,.084,m.iron,.017,1)
 for(let y of [.021,.13])box(lens,0,y,0,.21,.021,.091,m.chrome,.008,1)
 box(lens,0,.151,.009,.094,.05,.052,m.gun,.01,1)
 for(let [d,r,col] of [[.062,.058,m.gun],[.08,.061,m.chrome],[.103,.058,m.iron],[.122,.047,m.chrome],[.131,.041,m.ink]])disk(lens,0,.072,d,r,.022,col,19)
 disk(lens,.071,.154,.016,.016,.049,m.iron,13)
 cyl(lens,-.076,.149,0,.019,.019,m.chrome,14)
 pipe(lens,[[-.104,.121,0],[-.137,.007,.061],[-.038,.006,.153],[.117,.014,.086],[.099,.123,.02]],.005,m.nut,16,5)
 ao(foot,-.124,.04,.21,.397,.27,.667)
 w.hit(x-.088,1.282,z+.098,.497,.801,.179)
}
function wrenchPart(g,m,i,red){
 if(i===0){
  capsule(g,0,0,0,.302,.058,.026,.017,red)
  capsule(g,.019,-.003,.011,.237,.029,.007,.01,0x8d1e13)
  ring(g,.128,0,.014,.011,.003,m.gun,13)
  for(let j=0;j<8;j++)box(g,.081-j*.019,-.025,.013,.006,.018,.006,m.gun)
  disk(g,-.123,0,.014,.012,.006,m.chrome,17)
 }else if(i===1){
  ring(g,0,0,0,.036,.017,m.brass,26)
  disk(g,0,0,0,.035,.019,m.chrome,24)
  disk(g,0,0,.013,.016,.011,m.iron,20)
  for(let j=0;j<14;j++){
   let t=TAU*j/14
   box(g,.049*Math.cos(t),.049*Math.sin(t),0,.033,.015,.024,m.antique,.002,1).rotation.z=t
  }
 }else{
  let shape=new T.Shape()
  const points=[[.078,-.04],[.06,.031],[-.041,.081],[-.098,.027],[-.088,-.001],[-.04,.03],[.006,.021],[.016,-.036],[-.061,-.038],[-.086,-.011],[-.101,-.033],[-.062,-.083],[-.014,-.077]]
  points.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));shape.closePath()
  let geo=new T.ExtrudeGeometry(shape,{depth:.029,bevelSegments:1,bevelSize:.002,bevelThickness:.002})
  mesh(g,geo,m.chrome,0,0,-.014)
  for(let i=0;i<6;i++)box(g,-.049+i*.009,-.033,.001,.006,.014,.034,m.iron,.001,1)
  disk(g,.047,-.013,.019,.016,.01,m.gun,20)
 }
}
function parts(w,m,b){
 let red=mat(0xb52617,.45,.32,{map:grain('speckle')})
 for(let i=0;i<3;i++){
  let id=partIds[i],[x,y,z]=sites[id].pos
  const g=group(w.live,x,[.992,.606,1.99][i],z)
  let part=group(g);part.rotation.order='YXZ';part.rotation.y=[.633,.693,PI+.346][i];part.rotation.x=-PI/2
  wrenchPart(part,m,i,red);pack(part)
  let light=glow(g,0,.064,0,.286,0xffc754,.47)
  let dot=glow(g,0,.09,0,.049,0xffe399,.92)
  let shadow=ao(g,0,-.017,0,[.45,.214,.253][i],[.158,.221,.249][i],.51)
  shadow.rotation.z=part.rotation.y
  ;(w.pickups??={})[id]=part
  w.tick((t,dt,s)=>{
   g.visible=!s.parts.includes(id)&&!s.freight?.[id]
   let f=.5+.5*Math.cos(t*3.07+i)
   light.material.opacity=.22+.24*f
   dot.position.set(.017*Math.cos(2.3*t+i),.051+.05*f,.018*Math.sin(1.7*t))
   dot.material.opacity=.36+.58*f
  })
 }
 let item=group(w.live,-4.891,.962,2.716)
 item.rotation.order='YXZ';item.rotation.x=-PI/2;item.rotation.y=-1.792
 for(let i=0;i<3;i++){
  const section=group(item,[.119,.043,-.089][i],[0,-.018,.014][i],i===1?.033:0)
  wrenchPart(section,m,i,red)
 }
 pack(item);w.tick((t,dt,s)=>item.visible=s.secret)
 for(let i=0;i<3;i++){
  let id=sites['twig'+i],pos=id.pos.slice()
  pos[1]=[1.113,.015,1.018][i]
  twig(w,{id:id.id,pos},b)
 }
}
function foyer(w,m,b){
 const g=w.g
 let shelf=group(g,1.723,0,4.116);shelf.rotation.y=PI
 for(let h of [.478,1.937]){
  block(shelf,0,h,0,.866,.064,.637,m.cane,1.11,.011)
  for(let a of [-1,1]){
   rod(shelf,[.319*a,h-.289,-.303],[.319*a,h-.027,.206],.012,m.iron,9)
   box(shelf,.319*a,h-.151,-.31,.042,.307,.031,m.iron,.004)
  }
  w.hit(1.723,h,4.116,.866,.064,.634)
 }
 books(shelf,-.378,.517,.208,.312,.183,rng(647))
 for(let i=0;i<2;i++){
  const x=-.213+i*.044,h=.271-i*.033
  box(shelf,x,1.972+h*.5,-.008,.037,h,.205,i?0x344352:0x6b342e)
  spine(shelf,x,1.972+h*.5,.095,.042,h,20+i)
 }
 const cactus=group(shelf,.267,.515,.066)
 const soil=pot(cactus,0,0,0,.101,.161,0xbf682f)
 oval(cactus,0,soil+.062,0,.055,.139,.041,0x477022,13)
 oval(cactus,.046,soil+.143,.007,.052,.082,.035,0x689844,12).rotation.z=-.71
 oval(cactus,-.045,soil+.106,.015,.045,.079,.03,0x738b43,12).rotation.z=.47
 for(let a of [-1,1]){
  let q=group(shelf,a*.308,1.972,-.038)
  cyl(q,.009,.037,0,.062,.077,m.nut,18)
  cyl(q,0,.112,0,.067,.069,m.gun,18)
  circ(q,0,.147,0,.063,.004,m.brass,18)
 }
 block(shelf,0,1.519,-.287,.819,.183,.046,m.oak,1.241,.011)
 for(let i of [-1,0,1]){
  let hook=group(shelf,i*.264,1.515,-.264)
  disk(hook,0,0,.006,.037,.011,m.gun,17)
  pipe(hook,[[0,0,.01],[0,-.042,.067],[0,-.02,.103],[0,.012,.112]],.008,m.brass,11,7)
  oval(hook,0,.014,.111,.011,.011,.011,m.brass,10)
 }
 const ringKeys=group(shelf,.261,1.469,-.163)
 ring(ringKeys,0,0,0,.044,.004,m.chrome,22)
 for(let i of [-1,1]){let k=group(ringKeys,0,-.046,0);k.rotation.z=.347*i
  disk(k,0,-.017,0,.017,.006,m.gun,10)
  box(k,0,-.059,0,.009,.083,.005,m.brass)
  for(let j=0;j<3;j++)box(k,.006,-.087+j*.007,0,.011,.005,.004,m.brass)
 }
 // Folding sun hat on the wall.
 const hat=group(shelf,-.261,1.293,-.179)
 hat.rotation.x=PI*.472
 oval(hat,0,0,0,.184,.018,.18,m.cane,25)
 profile(hat,0,0,0,[[.117,0],[.114,.059],[.091,.104],[.064,.113],[0,.116]],m.cane,24)
 cyl(hat,0,.037,0,.116,.038,m.jade,23,.118)
 frame(g,m,1.721,2.627,4.41,.749,.759,'red',PI,.95,[.5,.5],.084)
 // Low bench and pots by the entry door.
 block(g,4.662,.493,4.061,1.156,.082,.573,m.cane,1.39,.014)
 block(g,4.662,.178,4.061,1.043,.036,.491,m.oak,1.41,.005)
 for(let x of [4.19,5.14])for(let z of [3.849,4.277])rod(g,[x,.021,z],[x,.461,z],.024,m.gun,11)
 ao(g,4.664,.001,4.064,1.891,1.01,.55)
 w.hit(4.662,.347,4.061,1.154,.379,.573)
 broadPlant(g,b,4.962,.534,4.051,1.83,.236,rng(817),1,19,{quality:1,potColor:0x945131})
 let throwRug=cloth(0xb55d31)
 let footmat=box(g,3.217,.009,3.983,1.472,.018,.826,throwRug,.007,1)
 for(let a of [-1,1]){
  box(g,3.217,.018,3.983+a*.334,1.378,.002,.019,0xf8c875)
  box(g,3.217+.679*a,.018,3.983,.019,.002,.682,0xf8c875)
 }
 frame(g,m,7.518,1.475,3.473,1.074,1.253,'palms',-PI*.5,1,[.5,.5],.067,m.cane)
 frame(g,m,5.412,1.458,1.61,.829,.709,'voyage1',-PI*.5,.627,[.227,.602],.083,m.cane)
}
function wallDetails(w,m,b){
 const g=w.g
 frame(g,m,-5.424,1.768,-2.711,.846,1.121,'theatre',PI*.5,1,[.5,.5],.079,m.cane)
 frame(g,m,-5.424,2.569,2.632,1.284,.643,'voyage2',PI*.5,.973,[.5,.491],.071)
 const p=group(g,-5.392,2.55,-.963);p.rotation.y=PI/2
 block(p,0,.002,0,2.363,.047,.277,m.cane,1.89,.005)
 books(p,-.892,.024,.116,.329,.276,rng(941))
 trailing(p,b,.957,.032,-.014,.139,rng(165),0xc3713e,5)
 for(let i=0;i<2;i++){
  let q=group(p,-.41+.226*i,.029,.052)
  profile(q,0,0,0,[[0,0],[.068,0],[.091,.129],[.078,.224],[.042,.272],[.039,.331],[.036,.341],[.034,.326],[.026,.152],[0,.141]],i?m.jade:m.porcelain,21)
 }
 let clock=group(p,.299,.227,.089)
 disk(clock,0,0,0,.196,.079,m.nut,38)
 disk(clock,0,0,.041,.169,.007,0xf2e4c7,38)
 ring(clock,0,0,.042,.184,.012,m.brass)
 for(let i=0;i<12;i++){
  let t=i*TAU/12
  box(clock,.146*Math.sin(t),.146*Math.cos(t),.047,.006,i%3?.013:.026,.004,m.iron).rotation.z=-t
 }
 let axes={}
 for(let [name,len,width] of [['hour',.082,.012],['minute',.116,.008],['second',.135,.004]]){
  let p=group(w.live,-5.243,2.777,-1.262)
  p.rotation.y=PI/2
  let hand=group(p)
  box(hand,0,len*.441,.002,len*.01+width,len*1.13,.004,name==='second'?0xbb3d24:m.iron)
  axes[name]=hand
 }
 disk(clock,0,0,.071,.013,.025,m.brass,14)
 w.tick((t,dt,s,pos,now)=>{
  let date=new Date(now),m=date.getMinutes(),h=date.getHours(),sec=date.getSeconds()
  axes.second.rotation.z=-TAU*sec/60
  axes.minute.rotation.z=-TAU*(m+sec/60)/60
  axes.hour.rotation.z=-TAU*(h+m/60)/12
 })
 w.hit(-5.367,2.552,-.963,.266,.049,2.368)
}
export function workshop(w,m,b){
 let old=w.g
 w.g=w.chunk()
 chest(w,m)
 nestCabinet(w,m,b)
 workbench(w,m,b)
 fieldNotebook(w,m)
 parts(w,m,b)
 foyer(w,m,b)
 wallDetails(w,m,b)
 pack(w.g)
 w.g=old
}
