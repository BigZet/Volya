import * as T from 'three'
import {V,PI,TAU,group,rod,pipe,box,oval,mat,flat,tint,ring,grid,mesh,lathe,cyl,ao,plane,glow,pack,textured,tex,canvasTex,rng} from './geo'
import {stuff,fabricColors,swivel} from './roostRules'
const {cos,sin,pow}=Math
const flax=0xefd399,honey=0xcd953e,ivory=0xffefcf,ash=0x583228,iron=0x253438,ink=0x121e22,aqua=0x508487
const seeds=[0xe9a64a,0x765741,0x483a30,0xeddabd,0xb87133]
const metal=col=>mat(col,.332,.548)
const knit=col=>textured('fabric_pattern_07',col,.878,.51)
const braid=(g,y,r,b,m,n=28)=>{const a=ring(g,0,y,0,r,b,m,n);a.rotation.x=PI*.5;return a}
const rect=(w,z,y,r=.021)=>[[-w+r,y,-z],[w-r,y,-z],[w,y,-z+r],[w,y,z-r],[w-r,y,z],[-w+r,y,z],[-w,y,z-r],[-w,y,-z+r]]
function thread(g,w,z,y,m,r=.006){
 const pts=rect(w,z,y)
 for(let i=0;i<8;i++)rod(g,pts[i],pts[(i+1)%8],r,m,5)
}
export function rosetteCarpet(k){
 return tex('artel/rosette/'+k,()=>canvasTex(768,768,(c,w,h)=>{
  const random=rng(652),color='#'+fabricColors[k].toString(16).padStart(6,'0')
  const gold='#f5cb78',sky='#769893',milk='#f5dfb8',red='#aa3b30',iron='#122f38',contrast=k===5?red:milk
  c.fillStyle=color;c.fillRect(0,0,w,h)
  function star(x,y,r,f,n=8){
   c.fillStyle=f;c.beginPath()
   for(let i=0;i<n*2;i++){
    const a=PI*i/n,m=i%2?r*.62:r
    c.lineTo(x+m*cos(a),y+m*sin(a))
   }
   c.fill()
  }
  function leaf(x,y,r,a,f){
   c.save();c.translate(x,y);c.rotate(a)
   c.fillStyle=f;c.beginPath()
   c.moveTo(0,0);c.bezierCurveTo(.12*r,-.31*r,.73*r,-.17*r,r,0);c.bezierCurveTo(.64*r,.21*r,.3*r,.21*r,0,0);c.fill()
   c.strokeStyle='#4034259c';c.lineWidth=1.6;c.beginPath();c.moveTo(.07*r,0);c.lineTo(.79*r,-.01*r);c.stroke();c.restore()
  }
  for(const [d,b,f] of [[4,7,iron],[14,6,contrast],[40,36,'#163945'],[65,4,gold],[71,4,iron],[82,5,contrast],[88,3,iron]]){
   c.strokeStyle=f;c.lineWidth=b;c.strokeRect(d,d,w-2*d,h-2*d)
  }
  c.translate(w*.5,h*.5)
  for(let i=0;i<4;i++){
   for(let j=0;j<20;j++){
    star(-344+j*34.4,344,15,j%2?milk:red,4)
    star(-344+j*34.4,344,6,j%2?sky:gold,4)
   }
   c.fillStyle=iron
   c.beginPath();c.moveTo(0,-267);c.lineTo(120,-120);c.lineTo(-120,-120);c.fill()
   c.fillStyle=contrast;c.beginPath();c.moveTo(0,-250);c.lineTo(93,-124);c.lineTo(-93,-124);c.fill()
   star(0,-203,33,red,6);star(0,-203,19,gold,6)
   for(let s of [-1,1]){
    for(let i=0;i<4;i++){
     leaf(s*(59+i*46),-250+i*17,42,s*1.04+PI*.5,sky)
     star(s*(89+i*45),-268+i*12,11,contrast,4)
    }
   }
   for(let i=0;i<9;i++){
    const a=TAU*i/9
    leaf(222+20*cos(a),-222+20*sin(a),44,a,milk)
   }
   star(222,-222,32,iron);star(222,-222,24,red);star(222,-222,12,gold)
   c.rotate(PI*.5)
  }
  for(const [r,f] of [[237,iron],[220,gold],[209,red],[184,milk],[161,iron]])star(0,0,r,f)
  for(let i=0;i<16;i++){
   leaf(39,0,i%2?61:97,0,i%2?red:gold)
   c.rotate(PI/8)
  }
  star(0,0,45,milk);star(0,0,34,color);star(0,0,19,gold)
  for(let j=0;j<768;j+=2){
   c.fillStyle=j%4?'#5c322229':'#ffce821a';c.fillRect(-384,j-384,768,1)
  }
  for(let i=0;i<3.6e4;i++){
   c.fillStyle=random()>.5?'#120c0817':'#ffc78d1b'
   c.fillRect(random()*w-w*.5,random()*h-h*.5,1.9,.61+random()*1.97)
  }
 }))
}
function loomRug(g,col){
 const fabric=knit(0xffffff)
 fabric.map=rosetteCarpet(col)
 box(g,0,.009,0,1.197,.013,1.164,fabricColors[col])
 plane(g,0,.0165,0,1.197,1.164,fabric).rotation.x=-PI*.5
 for(let side of [-1,1])for(let i=-43;i<=43;i++){
  const x=i*.0136
  rod(g,[x,.009,side*.579],[x+.009*sin(2*i+side),.006,side*(.622+.008*sin(i))],.0058,i%5?flax:ivory,4,.0033)
 }
}
function wicker(g,dye,bulbs){
 const colors=[flax,0xa76832,0xc1894e,0xd19965,0xeeaa5f]
 for(let j=0;j<8;j++){
  const path=[]
  for(let i=0;i<62;i++){
   const a=TAU*i/62,r=.204+.009*j+.007*cos(15*a+j*PI)
   path.push([cos(a)*r,.018+j*.017+.002*cos(a*8),sin(a)*r])
  }
  pipe(g,path,.0096,colors[j%5],88,5,true)
 }
 for(let i=0;i<30;i++){
  const a=TAU*i/30
  rod(g,[cos(a)*.194,0,sin(a)*.194],[cos(a)*.277,.145,sin(a)*.277],.0078,colors[(i+1)%4],6)
 }
 braid(g,.145,.27,.016,honey,40)
 oval(g,0,.064,0,.254,.059,.251,dye)
 braid(g,.103,.188,.009,flax)
 for(let i=0;i<6;i++)oval(g,.184*cos(i*PI/3),.105,.184*sin(i*PI/3),.012,.008,.01,ivory,8)
}
function basin(g,live,dye,wide){
 const brass=metal(0xbd8944),b=group(g)
 const z=wide?.23:.16
 b.scale.x=wide?2:1
 if(wide)for(const d of [-1,1])for(const j of [-1,1])oval(b,.151*d,.031,.13*j,.028,.032,.029,brass,10)
 const y=wide?.065:0
 lathe(b,0,y,0,[[.001,.009],[.199,.009],[.244,.022],[.281,.094],[.292,.157],[.278,.16],[.27,.114],[.242,.068],[.201,.039],[0,.039]],wide?dye:brass,40)
 braid(b,y+.16,.286,.012,wide?brass:flax)
 cyl(b,0,y+.074,0,.251,.032,0x236260,36)
 const surf=tub(live,wide,y+.145)
 if(!wide)return surf
 const duck=group(live,.418,z-.024,.077)
 duck.rotation.y=-.584
 oval(duck,0,.022,0,.061,.041,.046,0xffbd25)
 oval(duck,-.023,.074,0,.037,.038,.036,0xffc635)
 oval(duck,-.061,.066,0,.029,.009,.023,0xd76423,12)
 for(let side of [-1,1])oval(duck,-.043,.082,.026*side,.0058,.007,.006,ink,9)
 oval(duck,.048,.045,0,.026,.008,.019,0xf9ac16,10).rotation.z=.62
 return (t,now,q,birds)=>{surf(t,now,q,birds);duck.rotation.z=.1*sin(t*4.3);duck.position.x=.421+.036*sin(t*2.11);duck.rotation.y=-.514+.52*sin(t*2.97)}
}
function swing(g,live,dye,sway){
 const brass=metal(0xf1ba56),h=sway?.928:.512
 for(const sign of [-1,1]){
  const x=sign*.538
  box(g,x,.024,0,.087,.048,.551,ash,.012,1)
  for(const a of [-1,1]){
   rod(g,[x,.04,.235*a],[x,h,0],.026,dye,12,.022)
   oval(g,x,.055,.235*a,.028,.029,.028,brass,9)
  }
  rod(g,[x,h*.48,-.112],[x,h*.48,.112],.016,flax)
  if(!sway)for(let i=0;i<4;i++){
   const m=i*.234+.121
   rod(g,[x-.043,h*m,.23*(1-m)],[x+.043,h*m,.23*(1-m)],.017,flax)
  }
  oval(g,x,h+.037,0,.03,.055,.03,brass)
 }
 rod(g,[-.59,h,0],[.59,h,0],sway?.027:.021,flax)
 if(!sway){
  for(let i=0;i<9;i++){
   const m=i*.105-.42
   const y=.256-.097*cos(m*3.59)
   rod(g,[m,y,-.149],[m,y,.149],.034,i%2?dye:flax,9)
  }
  for(let side of [-1,1])pipe(g,[[-.55,.29,.118*side],[-.231,.149,.118*side],[0,.127,.118*side],[.231,.149,.118*side],[.55,.29,.118*side]],.011,honey,17)
  return
 }
 const seat=group(live,0,h,0)
 for(let side of [-1,1]){
  for(let j=0;j<2;j++)rod(seat,[.442*side+.006*j,0,0],[.442*side+.006*j,-.574,0],.0075,j?flax:honey,8)
  ring(seat,.445*side,0,0,.037,.01,brass,15).rotation.y=PI*.5
  for(let j=0;j<4;j++)oval(seat,.445*side,-.053-.053*j,0,.029,.026,.029,j%2?honey:dye,10)
 }
 rod(seat,[-.481,-.58,0],[.481,-.58,0],.021,0xdaa462,15)
 pack(seat)
 return (t,now)=>{seat.rotation.x=-swivel(now)}
}
function teacup(g,x,z,col){
 const b=group(g,x,.414,z)
 braid(b,.007,.108,.006,col)
 cyl(b,0,.006,0,.087,.01,ivory,23,.103)
 lathe(b,0,.014,0,[[0,0],[.043,0],[.061,.044],[.069,.093],[.061,.093],[.046,.01],[0,.01]],ivory,22)
 cyl(b,0,.088,0,.061,.003,0x732f14)
 braid(b,.096,.067,.004,col)
 braid(b,.055,.058,.003,col)
 ring(b,.066,.061,0,.032,.008,ivory,16)
}
function teaTable(g,dye){
 const brass=metal(honey)
 lathe(g,0,0,0,[[.001,0],[.244,.013],[.245,.04],[.221,.067],[.093,.092],[.06,.153],[.09,.21],[.057,.256],[.096,.314],[.211,.368],[.001,.373]],dye)
 for(const [h,r] of [[.043,.233],[.132,.072],[.221,.083],[.315,.096]])braid(g,h,r,.01,brass)
 cyl(g,0,.366,0,.525,.057,ash,48,.543)
 cyl(g,0,.401,0,.552,.021,textured('wood_table_001',0xe8c898),48)
 braid(g,.403,.544,.009,brass,48)
 for(let x=-1;x<2;x++)for(let z=-1;z<2;z++){
  box(g,x*.126,.4169,z*.126,.123,.009,.123,(x+z)%2?ivory:flax)
 }
 for(let i=0;i<5;i++){
  let b=group(g,.126*(i%3-1),.429,i<3?-.126:i===3?.126:0)
  const r=i%2?.055:.035,col=i%2?0xa7312f:aqua
  cyl(b,0,0,0,r,.014,col,16);braid(b,.008,r*.826,.005,col,16)
  for(let side of [-1,1])oval(b,side*r*.22,.007,0,r*.117,.0011,r*.117,iron,8)
 }
 teacup(g,-.363,.062,0xa5251d);teacup(g,.363,-.075,aqua)
 const b=group(g,0,.413,-.359)
 lathe(b,0,0,0,[[0,0],[.069,0],[.094,.035],[.109,.112],[.071,.153],[.065,.169],[0,.175]],ivory)
 braid(b,.152,.073,.006,dye)
 braid(b,.071,.104,.007,dye)
 oval(b,0,.177,0,.078,.018,.078,dye);oval(b,0,.203,0,.024,.021,.024,brass)
 pipe(b,[[.078,.049,0],[.121,.072,0],[.137,.119,0],[.187,.174,0]],.02,ivory)
 ring(b,-.098,.097,0,.051,.011,ivory,20)
}
function couch(g,dye,style,k){
 const foot=metal(0xbd8b42),width=style===4?.501:1.101,a=style===10,w=width*.5
 for(const sign of [-1,1])for(const side of [-1,1]){
  const x=(w-.047)*sign,z=side*.19
  if(!a){
   rod(g,[x,.098,z],[x+.013*sign,.011,z+.018*side],.024,ash,10,.014)
   oval(g,x+.013*sign,.014,z+.018*side,.019,.016,.019,foot,10)
  }
 }
 const y=a?.09:style===13?.192:.151
 box(g,0,y-.037,0,width+.026,.101,.493,a?ivory:ash,.038,2)
 box(g,0,y+.016,0,width,.106,.484,dye,.047,2)
 thread(g,w,.241,y+.017,flax,.004)
 for(let i=0;i<(a?6:3);i++)for(let j of [-1,1]){
  const x=(i-(a?2.5:1))*width/(a?6:3)
  oval(g,x,y+.067,.102*j,.012,.002,.013,flax,8)
 }
 if(a){
  for(const d of [-1,1]){
   const b=group(g,d*.419,.16,-.026)
   b.rotation.z=d*.18;b.rotation.y=-d*.168
   box(b,0,0,0,.196,.081,.343,knit(k===5?0x995549:ivory),.04,3)
   thread(b,.098,.171,0,k===5?flax:dye,.0027)
  }
  return
 }
 const back=group(g,0,y+.169,-.219)
 back.rotation.x=-.113
 box(back,0,0,0,width+.008,.361,.114,style===13?ash:dye,.05,2)
 box(back,0,.003,.049,width-.052,.308,.085,dye,.042,2)
 for(let i=0;i<(style===4?3:6);i++)for(let j of [-1,1]){
  const x=(i-(style===4?1:2.5))*width/(style===4?3.9:6.8)
  oval(back,x,.063*j,.094,.011,.0046,.006,foot,8)
 }
 if(style===4){
  for(let d of [-1,1]){
   box(g,d*.229,y+.107,.027,.077,.139,.349,dye,.039,2)
   oval(g,d*.23,y+.163,.186,.039,.037,.039,foot,12)
  }
 }else{
  for(const d of [-1,1]){
   box(g,d*.371,.166,.251,.086,.073,.023,foot,.008,1)
   box(g,d*.371,.166,.265,.022,.03,.009,iron)
   const pad=group(g,d*.446,.329,0)
   pad.rotation.z=-d*.12
   cyl(pad,0,0,0,.064,.371,knit(0xe4c997),16).rotation.x=.5*PI
   oval(pad,0,0,.187,.024,.024,.015,foot,12)
  }
  pipe(g,[[-.098,.124,.251],[-.086,.126,.301],[.086,.126,.301],[.098,.124,.251]],.014,ash,9)
 }
}
function meal(g,dye){
 lathe(g,0,0,0,[[0,0],[.165,0],[.184,.031],[.165,.046],[.059,.063],[.05,.094],[.196,.128],[.278,.206],[.249,.207],[.188,.147],[0,.109]],dye)
 braid(g,.207,.261,.015,flax)
 oval(g,0,.179,0,.237,.045,.243,0x985e31)
 const random=rng(311)
 for(let j=0;j<78;j++){
  const m=random(),r=Math.sqrt(m)*.23,a=random()*TAU
  const p=oval(g,r*cos(a),.223-m*.018,r*sin(a),.011,.0081,.021,seeds[j%5],7)
  p.rotation.y=a+j;p.rotation.x=random()*.491
 }
}
function shade(g,live,dye){
 const dark=metal(iron),brass=metal(honey)
 lathe(g,0,0,0,[[0,.003],[.165,.003],[.165,.024],[.063,.041],[.029,.073],[.013,.11],[.012,.56]],dark)
 for(const h of [.11,.424,.486])oval(g,0,h,0,.024,.035,.024,brass)
 const paper=dye
 paper.side=T.DoubleSide
 cyl(g,0,.589,0,.217,.229,paper,30,.138,true)
 for(let i=0;i<32;i++){
  const a=TAU*i/32
  rod(g,[cos(a)*.215,.472,sin(a)*.215],[cos(a)*.139,.707,sin(a)*.139],.0035,flax,6)
  rod(g,[cos(a)*.215,.472,sin(a)*.215],[cos(a)*.216,.412+.013*sin(9*a),sin(a)*.216],.009,flax,6,.003)
 }
 braid(g,.705,.141,.008,brass);braid(g,.469,.217,.009,brass)
 const ball=flat(0xffe1ad)
 oval(live,0,.528,0,.071,.089,.071,ball)
 const halo=glow(live,0,.515,0,1.43,0xffd791,.451)
 return (t,now,q)=>{live.visible=q.on;paper.emissive.setHex(q.on?0x9c6632:0);halo.material.opacity=.39+.057*sin(t*3)}
}
function plants(g,live,dye,k){
 lathe(g,0,0,0,[[0,0],[.154,0],[.202,.193],[.218,.198],[.219,.242],[.184,.246],[.168,.211],[0,.21]],dye)
 cyl(g,0,.219,0,.194,.013,ash)
 for(let y of [.044,.113,.202])braid(g,y,.154+y*.256,.007,flax)
 const stems=[]
 for(let i=0;i<7;i++){
  const a=i*2.39,x=(.136+.072*sin(a))*cos(a),z=.2*sin(a),y=.37+.17*cos(a*7)**2
  pipe(g,[[x*.266,.217,z*.47],[x*.527,.356,z*.769],[x,y,z]],.006,0x31743a,8,6)
  for(const side of [-1,1]){
   const leaf=oval(g,x*.572+side*.046,y*.83,z*.711,.059,.012,.026,i%2?0x5c852d:0x36662c,11)
   leaf.rotation.z=side*.63
  }
  const b=group(live,x,y,z)
  b.rotation.x=.446*cos(a);b.rotation.z=-.2*sin(a)
  for(let j=0;j<6;j++){
   const h=j*PI/3
   const petal=oval(b,.041*sin(h),0,.041*cos(h),.022,.013,.046,[0xecbe76,0xdc634d,ivory][i%3],10)
   petal.rotation.y=h
  }
  oval(b,0,.012,0,.024,.017,.024,0xef8e33,10)
  pack(b);stems.push(b)
 }
 return (t,now,q)=>{
  const phase=Math.min(1,Math.max(0,(now-(q.at||0))/892))
  for(let i=0;i<7;i++){
   const b=stems[i],v=Math.min(1,Math.max(0,phase*1.529-.09*i)),f=q.at?1-v*v*(3-2*v):0
   const u=.216+.845*(1-f)*(q.at?1:.14)
   b.scale.set(u,.446+.601*u,u);b.rotation.y=t*.295+i*.81
  }
 }
}
function broadsheet(g,dye){
 const brass=metal(honey)
 box(g,0,.246,-.175,.491,.462,.056,ash)
 for(let side of [-1,1]){
  box(g,.241*side,.231,0,.032,.462,.368,dye,.012,2)
  box(g,0,.24+side*.215,0,.547,.047,.438,ash,.016,2)
 }
 box(g,0,.228,0,.472,.022,.35,ash)
 for(let j=0;j<9;j++){
  const x=-.187+j*.046,h=.109+.057*cos(.93*j)**2
  box(g,x,.24+h*.5,-.016,.043,h,.236,[0x872b1e,0x8c612b,0x115748,0x1d3946][j%4])
  box(g,x,.261,.103,.044,.003,.002,brass)
 }
 for(let i=0;i<4;i++){
  const b=group(g,-.051,.077+i*.031,.018)
  b.rotation.y=.048*sin(i*7)
  box(b,0,0,0,.316,.025,.286,ivory)
  box(b,-.151,0,0,.024,.028,.29,iron)
 }
 const paper=tex('artel/news',()=>canvasTex(512,392,(c,w,h)=>{
  c.fillStyle='#ffebc1';c.fillRect(0,0,w,h)
  c.fillStyle='#292022';c.textAlign='center';c.font='bold 54px Georgia'
  c.fillText('Вечерняя Нева',w/2,58,443);c.fillRect(23,69,w-46,3)
  c.font='900 29px Arial';c.fillText('Кто съел кильку?',w/2,111)
  c.fillStyle='#724a2b';c.fillRect(25,139,145,128)
  c.fillStyle='#fae8b3';c.beginPath();c.ellipse(111,202,45,19,-.4,0,TAU);c.fill()
  c.beginPath();c.moveTo(81,215);c.lineTo(42,210);c.lineTo(64,244);c.fill()
  for(let i=0;i<3;i++)for(let j=i===0?13:0;j<21;j++){
   c.fillStyle='#53432c';c.fillRect(25+i*159,138+j*11,j%6?139:99,3)
  }
 }))
 const b=group(g,.027,.492,.027);b.rotation.y=-.14
 box(b,0,0,0,.39,.018,.306,ivory)
 plane(b,0,.01,0,.39,.306,mat(ivory,.814,0,{map:paper})).rotation.x=-PI*.5
}
function telescope(g,dye){
 const brass=metal(0xd29544),grey=metal(iron)
 for(let i=0;i<3;i++){
  const a=i*TAU/3+.21
  rod(g,[cos(a)*.249,.008,sin(a)*.249],[0,.371,0],.014,ash,9,.028)
 }
 cyl(g,0,.37,0,.071,.066,grey,16)
 rod(g,[0,.36,0],[0,.465,0],.021,brass)
 const b=group(g,0,.46,0)
 b.rotation.x=.433;b.rotation.y=.42
 for(const [z,r,h,m] of [[-.08,.078,.319,brass],[.131,.057,.118,dye],[.213,.034,.064,brass],[.254,.046,.026,grey],[-.253,.091,.077,grey],[-.289,.083,.012,0x4ab4c0],[-.203,.082,.021,ash]]){
  cyl(b,0,0,z,r,h,m,24).rotation.x=PI*.5
 }
 oval(b,-.017,.034,-.298,.009,.021,.005,ivory,9)
}
function carousel(g,live,dye){
 const metalwork=metal(0xd99f46)
 lathe(g,0,0,0,[[0,0],[.192,.002],[.193,.032],[.141,.053],[.068,.064],[.043,.164],[.014,.281],[.012,.603]],dye)
 braid(g,.032,.186,.009,metalwork)
 const b=group(live,0,.585,0)
 cyl(b,0,0,0,.181,.074,dye,16,.037)
 for(let j=0;j<5;j++){
  const a=j*TAU/5,x=.202*cos(a),z=.202*sin(a),y=-.171-.105*sin(a*4)
  rod(b,[0,0,0],[x,0,z],.007,metalwork,6)
  rod(b,[x,0,z],[x,y,z],.0028,ash,5)
  const gull=group(b,x,y,z)
  gull.rotation.y=-a;gull.rotation.z=.318
  for(let d of [-1,1]){
   rod(gull,[0,0,0],[d*.039,.023,.004],.021,ivory,4,.015)
   rod(gull,[d*.039,.023,.004],[d*.089,.013,.035],.016,ivory,4,.003)
  }
  oval(gull,0,0,0,.021,.024,.051,ivory,9)
  oval(gull,0,.016,-.036,.022,.023,.022,ivory,9)
  rod(gull,[0,.014,-.047],[0,.015,-.085],.012,0xe3aa38,5,.002)
 }
 pack(b)
 return (t,now,q)=>{const a=q.at?Math.max(0,(now-q.at)*.001):23;b.rotation.y=t*.372-18*Math.exp(-a*.31);b.rotation.x=.042*sin(t*2.7)}
}
export function furniture(parent,q){
 const obj=group(parent),fixed=group(obj),live=group(obj),info=stuff[q.t],dye=knit(fabricColors[q.c])
 const shadeZ=q.t===10||q.t===13||q.t===14?.841:.719
 let animate
 switch(q.t){
  case 0:wicker(fixed,dye);break
  case 1:case 14:animate=basin(fixed,live,dye,q.t===14);break
  case 2:case 7:animate=swing(fixed,live,dye,q.t===2);break
  case 3:teaTable(fixed,dye);break
  case 4:case 10:case 13:couch(fixed,dye,q.t,q.c);break
  case 5:meal(fixed,dye);break
  case 6:animate=shade(fixed,live,dye);break
  case 8:animate=plants(fixed,live,dye,q.c);break
  case 9:broadsheet(fixed,dye);break
  case 11:telescope(fixed,dye);break
  case 12:animate=carousel(fixed,live,dye);break
  case 15:loomRug(fixed,q.c);break
 }
 if(q.t!==15)ao(fixed,0,.004,0,.828*info.w,shadeZ*info.h,.81)
 pack(fixed)
 return {obj,animate,type:q.t,style:q.c}
}

function tub(live,wide,y){
 const foam=new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  uniforms:{time:{value:0},wide:{value:wide?2:1},splash:{value:new T.Vector2()}},
  vertexShader:`
   varying vec2 uv0;
   void main(){
    uv0=uv*2.-1.;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   varying vec2 uv0;
   uniform float time;
   uniform float wide;
   uniform vec2 splash;
   float ring(vec2 p,float a){
    float d=length(p);
    return sin(29.*d-time*10.+a)*max(0.,1.43-d)*.066;
   }
   void main(){
    float rim=length(uv0);
    if(rim>.998) discard;
    vec2 p=uv0*vec2(wide,1.);
    float x=(wide-1.)*.875;
    vec2 a=p-vec2(-x,.181),b=p-vec2(x,.181);
    float dx=.022*sin(9.*p.y+time*1.41)+.016*cos(8.*p.x-time*2.)+.01*sin(4.*p.y+5.*p.x+time);
    float wake=splash.x*ring(a,0.)+splash.y*ring(b,1.3);
    vec2 uv=p+(dx+wake)*vec2(.38,1.12);
    float strip=abs(fract(uv.x*1.1+.314*uv.y-.1)-.5);
    float window=smoothstep(.327,.37,strip)*.137+smoothstep(.46,.473,strip)*.195;
    window*=smoothstep(-.4,.1,uv.y)*(1.-smoothstep(.842,.911,uv.y));
    float stripe=(1.-smoothstep(.101,.115,abs(uv.y+.461)))*smoothstep(.42,.91,abs(uv.x));
    float foam=smoothstep(.976,.99,rim)*.58+smoothstep(.039,.072,wake+dx)*.612;
    float shadow=splash.x*exp(-dot(a,a)*3.56)+splash.y*exp(-dot(b,b)*3.56);
    vec3 color=mix(vec3(.073,.463,.45),vec3(.017,.168,.188),rim*.872+shadow*.43);
    color+=vec3(.714,.914,.94)*(foam+window+.087*stripe+dx*2.51+wake*1.37);
    gl_FragColor=vec4(color,clamp(.65+window+.6*foam-shadow*.237,.408,.94));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 })
 const o=plane(live,0,y,0,.548*(wide?2:1),.548,foam)
 o.rotation.x=-PI*.5;o.renderOrder=2
 return (t,now,q,people=[])=>{
  foam.uniforms.time.value=t
  const p=foam.uniforms.splash.value
  p.multiplyScalar(.94)
  for(const bird of people){
   if(bird.item!==q.id)continue
   const elapsed=Math.max(0,now-bird.start-509)*.001%5.67
   const active=.41+.591*Math.max(0,Math.min(1,(4.211-elapsed)*1.47))
   p.setComponent(bird.slot,active)
  }
 }
}
