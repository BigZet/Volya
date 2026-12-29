import * as T from 'three'
import {PI,TAU,box,mat,flat,plane,oval,cyl,pipe,pack,group,glow,rod,ring,tex,canvasTex,textured,block,mesh,grid,rng,ao} from './geo'
import {roomNames,den,designerAt} from './roostRules'
import {rosetteCarpet} from './roostFurniture'
const {cos,sin,abs}=Math
const flax=0xefd399,linen=0xffefcf,red=0xb7412a,green=0x135e58,blue=0x19404a,ebony=0x301c19,brass=0xc99041
const [cx,cy,cz]=den
const tag=(color,style)=>'#'+color.toString(16).padStart(6,'0')
function engraved(k){
 return tex('artel/house/'+k,()=>canvasTex(1248,230,(c,w,h)=>{
  const random=rng(1133)
  c.fillStyle='#153442';c.fillRect(0,0,w,h)
  c.strokeStyle='#e7c583';c.lineWidth=6;c.beginPath();c.roundRect(11,11,w-22,h-22,19);c.stroke()
  c.lineWidth=2;c.strokeStyle='#b59561';c.strokeRect(24,24,w-48,h-48)
  c.font='900 110px Georgia';c.fillStyle='#f9ebc2';c.textAlign='center'
  c.fillText(roomNames[k],w*.5,h*.798,w*.74)
  c.font='bold 27px Manrope,Arial';c.fillStyle='#ebad64';c.fillText('М А Н С А Р Д А    С Т А И',w*.5,66)
  for(const sign of [-1,1]){
   c.save();c.translate(w*.5-525*sign,h*.5);c.scale(sign,1)
   c.strokeStyle='#d5a159';c.lineWidth=3
   c.beginPath();c.moveTo(-26,61);c.quadraticCurveTo(-3,-8,49,-58);c.stroke()
   for(let j=0;j<4;j++)for(const d of [-1,1]){
    c.fillStyle=j%2?'#65ae99':'#96c699'
    c.beginPath();c.ellipse(-18+j*16+d*11,35-j*26,20,7,d*.872-.388,0,TAU);c.fill()
   }
   for(let j=0;j<3;j++){
    c.fillStyle=j===1?'#ebbc6a':'#d35738'
    c.beginPath();c.arc(-27+18*(j%2),-25-j*14,10,0,TAU);c.fill()
   }
   c.restore()
  }
  for(let i=0;i<8700;i++){c.fillStyle=random()>.6?'#ffecc00f':'#2d120c1c';c.fillRect(w*random(),h*random(),random()*3,random()*2)}
 }))
}
function passingClouds(){
 return tex('artel/wall',()=>canvasTex(1024,512,(c,w,h)=>{
  const random=rng(414)
  let sky=c.createLinearGradient(0,0,w*.38,h)
  sky.addColorStop(0,'#2b5b69');sky.addColorStop(.653,'#87afa7');sky.addColorStop(1,'#ffdea2')
  c.fillStyle=sky;c.fillRect(0,0,w,h)
  c.fillStyle='#edc579';c.beginPath();c.arc(716,177,106,0,TAU);c.fill()
  c.fillStyle='#fbe2a1';c.beginPath();c.arc(716,177,95,0,TAU);c.fill()
  for(let i=0;i<92;i++){
   c.fillStyle='#fff9d038';c.fillRect(random()*w,random()*235,11+random()*180,1+random()*6)
  }
  for(let k=0;k<2;k++){
   let x=0
   while(x<w){
    const y=232+k*66+random()*83,d=43+random()*129,b=333+35*k-y
    c.fillStyle=k===0?'#365967ad':'#254553';c.fillRect(x,y,d,b)
    c.beginPath();c.moveTo(x,y);c.lineTo(x+d*.18,y-25);c.lineTo(x+d*.84,y-25);c.lineTo(x+d,y);c.fill()
    if(random()>.88){
     c.fillRect(x+d*.52,y-63,18,53)
     c.beginPath();c.moveTo(x+d*.52-5,y-63);c.lineTo(x+d*.52+5,y-131);c.lineTo(x+d*.52+23,y-63);c.fill()
    }
    for(let i=9;i<d-6;i+=16)for(let j=y+8;j<y+b-9;j+=20){
     c.fillStyle=random()<.36?'#fecc73ad':'#142c32';c.fillRect(i+x,j,6,12)
    }
    x+=d-1
   }
  }
  c.fillStyle='#305567';c.fillRect(0,368,w,144)
  for(let i=0;i<781;i++){
   const x=random()*w
   c.fillStyle=abs(x-708)<72+random()*105?'#ffe28d9c':'#8fcdd540'
   c.fillRect(x,368+144*random(),8+random()*58,random()*4)
  }
  for(let [x,y,r] of [[189,99,44],[231,48,31],[291,120,54],[504,98,35],[562,146,69],[424,162,28],[353,83,25]]){
   c.fillStyle='#fff7d8';c.beginPath();c.moveTo(x-r,y-r*.243)
   c.quadraticCurveTo(x-r*.43,y-r*.414,x,y)
   c.quadraticCurveTo(x+r*.341,y-r*.39,x+r,y-r*.184)
   c.quadraticCurveTo(x+r*.33,y-r*.19,x,y+r*.25);c.closePath();c.fill()
  }
  for(let i=0;i<3e4;i++){
   c.fillStyle=random()>.39?'#23160c10':'#ebce8a1b'
   c.fillRect(random()*w,random()*h,random()*3,random()*1.7)
  }
 }))
}
function concert(g,bx,by,bz){
 const m=group(g,bx,by,bz)
 const gold=mat(0xe4b55c,.41,.631)
 box(m,0,0,0,2.284,1.261,.059,ebony)
 box(m,0,0,.033,2.236,1.199,.035,gold)
 box(m,0,0,.055,2.152,1.134,.028,0x793f2c)
 box(m,0,0,.071,2.079,1.086,.021,linen)
 plane(m,0,0,.084,1.94,.97,mat(0xffffff,.828,0,{map:passingClouds()}))
 for(let i=0;i<4;i++){
  const n=group(m,(i%2?1:-1)*1.088,(i<2?1:-1)*.579,.052)
  box(n,0,0,0,.079,.079,.024,gold).rotation.z=PI*.25
  oval(n,0,0,.031,.023,.023,.012,brass,9)
 }
}
function shelves(m,oak,gold,j){
 const random=rng(921+j)
 for(let row=0;row<3;row++){
  const y=.532+row*.524
  block(m,0,y,.102,1.197,.05,.255,oak,.812,.012)
  for(let d of [-1,1])rod(m,[.435*d,y-.141,0],[.435*d,y-.026,.217],.013,gold,9)
  let x=-.537
  for(let i=0;i<14&&x<.423;i++){
   if(i===2&&row%2===j){
    const p=group(m,x+.122,y+.03,.115)
    cyl(p,0,.054,0,.067,.11,green,15,.082)
    cyl(p,0,.11,0,.086,.016,brass,15)
    for(let k=0;k<9;k++){
     const a=TAU*k/9,b=group(p,0,.101,0)
     b.rotation.y=a
     oval(b,.055,.086,0,.027,.115+random()*.048,.008,k%2?0x416121:0x708934,9).rotation.z=-.66
    }
    x+=.214;continue
   }
   const w=.051+random()*.036,h=.237+random()*.155,col=[0x772c25,0x874329,0xba7c41,0x857a55,0x2a5457,0x216659,0xecc075][Math.floor(random()*7)]
   const b=group(m,x+.5*w,y+.032,.112)
   b.rotation.z=i===1||x>.354?-.138:0
   box(b,0,h*.5,0,w,h,.187,col,.005,1)
   box(b,0,h-.006,-.009,w*.79,.01,.154,linen)
   for(let k of [.093,.16,.814])box(b,0,h*k,.094,w*.84,.006,.003,gold)
   if(i%3)box(b,0,h*.536,.094,.024,.094,.003,flax)
   x+=w+.006
  }
 }
}
function cabinet(parent,gold,oak){
 const g=group(parent,designerAt[0]-cx,.0,designerAt[2]-cz)
 block(g,0,.275,0,1.064,.528,.723,oak,.722,.018)
 block(g,0,.538,0,1.15,.048,.78,oak,.913,.011)
 for(let j=0;j<3;j++)for(let d of [-1,1]){
  const b=group(g,d*.244,j*.143+.131,.373)
  box(b,0,0,0,.469,.129,.026,blue,.008,1)
  box(b,0,0,.015,.42,.09,.013,green,.005,1)
  box(b,0,.01,.025,.099,.063,.01,gold)
  box(b,0,.012,.033,.071,.036,.01,flax)
  oval(b,0,-.021,.038,.031,.016,.018,gold,9)
 }
 for(let j=0;j<6;j++){
  const p=group(g,.067+(j%3)*.174,.572,-.192+Math.floor(j/3)*.182)
  for(const h of [.006,.215])cyl(p,0,h,0,.088,.012,flax,16)
  const tone=textured('fabric_pattern_07',[red,blue,flax,green,0x8e578e,0xde8f23][j])
  cyl(p,0,.112,0,.077,.201,tone,19)
  for(let i=0;i<11;i++){
   const r=ring(p,0,.029+i*.016,0,.076,.003,tone,16);r.rotation.x=PI*.5+.116*cos(i*7)
  }
 }
 const b=group(g,-.224,.591,.003)
 b.rotation.y=.183
 box(b,0,0,0,.341,.037,.531,red,.014)
 box(b,0,.017,0,.319,.022,.493,linen)
 for(let j=0;j<8;j++){
  box(b,0,.029,-.158+j*.045,.241,.001,.005,ebony)
  ring(b,-.169,.007,.21-j*.06,.023,.004,brass,10)
 }
 const shade=group(g,-.436,.566,-.289)
 cyl(shade,0,.016,0,.079,.027,gold)
 rod(shade,[0,.02,0],[-.006,.442,.031],.014,gold)
 rod(shade,[-.006,.439,.031],[.105,.513,.271],.014,gold)
 cyl(shade,.121,.442,.292,.131,.147,0x1d6657,19,.041)
 oval(shade,.121,.368,.292,.057,.044,.057,flat(0xffe6ab),12)
 glow(shade,.121,.358,.292,.671,0xffd18c,.473)
}
function flagline(g,fromX,toX,y,z,h,n,lamps,bulb){
 const at=u=>[fromX+(toX-fromX)*u,y-h*4*u*(1-u),z+.036*sin(PI*u)]
 pipe(g,[at(0),at(.256),at(.5),at(.75),at(1)],.008,ebony,27,6)
 for(let i=1;i<n;i++){
  const a=i/n,[x,y,z]=at(a)
  if(i%2||h<.24){
   const b=group(g,x,y,z)
   const size=i%2?.054:.035
   cyl(b,0,-.032,0,size*.41,.064,ebony,8)
   oval(b,0,-.086,0,size*.71,size,size*.71,bulb,10)
   if(i%4===1)lamps.push(glow(b,0,-.089,.018,.557,0xffb655,.56))
  }else{
   const b=group(g,x,y,z)
   b.rotation.z=h*(8*a-4)/(toX-fromX);b.rotation.x=-.118
   const fabric=mat([green,0xce7d39,red,0x477785,flax][i%5],.812,0,{side:T.DoubleSide})
   mesh(b,grid(5,4,(u,v)=>[(u-.5)*.212*(1-v*.933),-.309*v,.037*sin(PI*u*2.09)*v+.02*v]),fabric)
  }
 }
}
export function roostTrim(w,base,roof,room,front){
 const dark=mat(0x463526,.587,.302),gold=mat(0xc49349,.45,.571),tin=textured('rusty_metal_sheet',0x467c78,.639,.351)
 const oak=textured('oak_veneer_01',0xd6ac7d,.736,.411),planks=textured('roof_planks',0xf3cb98,.851,.35),wall=textured('oak_veneer_01',0x5c887c,.822,.381)
 const lamps=[],bulb=flat(0xffdea1,{toneMapped:false})
 const hit=(x,y,z,w0,h,d)=>w.hit(cx+x,cy+y,cz+z,w0,h,d)
 const bar=(x,y,z,half,name)=>w.perch([cx+x-half,cy+y,cz+z],[cx+x+half,cy+y,cz+z],name)
 const forms=group(room)
 block(base,0,-.116,.61,7.976,.224,8.805,planks,2.51)
 block(base,0,-.053,-.119,7.579,.106,6.859,textured('herringbone_parquet',0xfbe1bd,.793,.37),1.964)
 hit(0,-.113,.61,7.979,.225,8.813)
 block(roof,0,2.763,-.036,8.244,.253,7.813,oak,2.37)
 block(roof,0,2.862,-.032,8.313,.054,7.89,tin,1.316)
 hit(0,2.765,-.032,8.313,.25,7.89)
 for(let i=-5;i<=5;i++)block(roof,i*.766,2.601,-.054,.133,.121,7.53,oak,1.711)
 for(let s of [-1,1]){
  for(let d of [-1,1]){
   const b=group(roof,s*4.033,2.635,d*3.786)
   box(b,0,0,0,.115,.191,.116,blue)
   oval(b,0,-.116,0,.064,.071,.066,gold)
  }
  block(roof,0,2.728,s*3.886,8.367,.245,.144,wall,1.773)
  block(roof,s*4.066,2.728,0,.174,.259,7.794,wall,1.81)
  for(let dh of [2.609,2.767,2.844]){
   box(roof,0,dh,s*3.951,8.361,.035,.04,flax)
   box(roof,s*4.157,dh,0,.036,.033,7.909,flax)
  }
  for(let d of [-1,1]){
   const x=s*3.739,z=d>0?3.221:-3.534
   block(room,x,1.336,z,.261,2.679,.276,oak,.983)
   block(room,x,.261,z,.343,.524,.363,wall,.712)
   box(room,x,.511,z,.354,.068,.37,flax)
   for(let i=0;i<4;i++)block(room,x,2.252+i*.098,z,.315+i*.096,.102,.323+i*.085,oak,1.211)
   hit(x,1.337,z,.271,2.674,.294)
  }
  block(room,s*3.811,.304,-.143,.15,.612,6.818,wall,1.75)
  block(room,s*3.804,2.465,-.143,.162,.52,6.812,wall,1.79)
  hit(s*3.811,.319,-.143,.16,.646,6.818)
  hit(s*3.811,2.465,-.143,.162,.52,6.812)
  for(const z of [-2.993,-.165,2.657]){
   const size=z===-.165?.776:.929
   block(room,s*3.811,1.406,z,.174,1.622,size,wall,1.76)
   hit(s*3.811,1.406,z,.174,1.622,size)
  }
  for(let z of [-1.537,1.197]){
   block(room,s*3.806,.618,z,.437,.079,2.173,oak,.874,.008)
   for(let m of [-1,1]){
    block(room,s*3.805,1.408,z+m*.987,.237,1.737,.113,oak,.96)
    box(room,s*3.799,1.408,z+m*.932,.263,1.674,.026,flax)
   }
   box(room,s*3.805,2.211,z,.251,.121,2.176,flax)
   w.perch([cx+s*3.796,cy+.661,cz+z-.806],[cx+s*3.796,cy+.661,cz+z+.806],'Подоконник')
   for(const side of [-1,1]){
    const b=group(forms,s*3.609,1.323,z+side*.977)
    const curtain=mat(0xdfb66f,.921,0,{side:T.DoubleSide})
    mesh(b,grid(18,16,(u,v)=>[.089*cos(u*PI*7+.72*v),1.003-1.602*v+.027*sin(u*15)*v,-side*(u-.21)*(.522-.313*sin(v*PI*.991))]),curtain)
    rod(b,[-.098,.023,.13*side],[-.11,.023,-side*.195],.026,red)
   }
  }
  block(room,s*3.671,.081,-.167,.165,.161,6.727,oak,1.142)
  block(front,s*2.711,1.342,3.226,1.997,2.68,.183,wall,1.799)
  hit(s*2.711,1.342,3.226,1.997,2.68,.183)
  for(let j=0;j<9;j++)box(front,s*(1.73+.24*j),1.341,3.328,.018,2.688,.036,blue)
  for(let j=0;j<6;j++)box(front,s*2.731,.273+j*.34,3.347,2.109,.021,.061,j%3?green:flax)
  block(front,s*1.72,1.337,3.231,.152,2.694,.291,oak,1.561)
  box(front,s*1.607,1.351,3.241,.057,2.711,.337,flax)
  block(front,s*1.947,2.219,3.24,.232,1.297,.213,oak,.811).rotation.z=s*.824
  block(front,s*2.007,.449,3.207,.466,.892,.318,wall,.731)
  const circle=group(front,s*2.749,1.397,3.395)
  cyl(circle,0,0,0,.602,.062,blue,44).rotation.x=.5*PI
  ring(circle,0,0,.037,.553,.036,gold,41)
  for(let i=0;i<12;i++){
   const a=TAU*i/12
   const petal=oval(circle,.331*cos(a),.331*sin(a),.058,.173,.059,.053,i%2?red:flax,12)
   petal.rotation.z=a
  }
  oval(circle,0,0,.077,.142,.142,.059,gold,18)
  for(let d of [-1,1]){
   const x=2.767*s+.674*d
   cyl(base,x,.304,4.637,.051,.618,green)
   oval(base,x,.663,4.637,.061,.084,.061,gold)
   rod(base,[x,.051,4.479],[x,.396,4.637],.027,flax)
  }
  rod(base,[s*2.766-.775,.561,4.637],[s*2.766+.775,.561,4.637],.034,oak,16)
  hit(s*2.766,.316,4.637,1.491,.527,.081)
  bar(s*2.766,.597,4.637,.593,'Балкон мансарды')
  for(let j=0;j<8;j++)rod(base,[s*2.77-.512+.146*j,.03,4.637],[s*2.77-.512+.146*j,.539,4.637],.011,gold,6)
 }
 block(front,0,2.433,3.23,3.552,.516,.207,wall,1.293)
 hit(0,2.433,3.23,3.552,.516,.203)
 box(front,0,2.471,3.459,3.636,.701,.143,gold,.021)
 const nameplate=plane(front,0,2.471,3.535,3.574,.666,mat(0xffffff,.61,0,{map:engraved(0)}))
 block(room,0,1.343,-3.583,7.673,2.715,.194,wall,1.792)
 hit(0,1.343,-3.583,7.677,2.715,.195)
 block(room,0,.148,-3.428,7.558,.292,.129,oak,1.997)
 block(room,0,.837,-3.426,7.585,.067,.124,oak,1.11)
 for(let i=0;i<32;i++)box(room,-3.59+i*.231,.551,-3.48,.016,.487,.024,blue)
 for(let s of [-1,1]){
  for(let x of [1.681,3.446]){
   block(room,x*s,1.331,-3.44,.144,2.669,.127,oak,1.148)
   box(room,x*s,1.421,-3.369,.036,2.311,.018,flax)
  }
  shelves(group(forms,2.557*s,0,-3.437),oak,gold,s>0?1:0)
  hit(2.557*s,.794,-3.373,1.191,1.629,.302)
  ao(forms,2.607*s,0,-3.145,2.261,.859,.687)
 }
 concert(forms,0,1.441,-3.452)
 block(room,0,.672,-3.269,2.331,.066,.173,oak,.866,.007)
 hit(0,.672,-3.269,2.331,.066,.173)
 bar(0,.706,-3.269,1.016,'У картины')
 cabinet(forms,gold,oak)
 hit(2.943,.283,2.13,1.156,.558,.782)
 flagline(roof,-3.717,3.717,2.617,3.79,.356,24,lamps,bulb)
 flagline(roof,-3.511,3.511,2.519,-2.671,.23,13,lamps,bulb)
 flagline(roof,-3.511,3.511,2.519,.487,.247,16,lamps,bulb)
 const rugMat=textured('fabric_pattern_07',0xffffff,.931,.354)
 rugMat.map=rosetteCarpet(0)
 const welcome=plane(base,0,.002,2.27,2.486,1.444,rugMat)
 welcome.rotation.x=-PI*.5
 box(base,0,-.016,2.27,2.508,.031,1.469,0xba8047)
 const lights=[0xb4452b,0xffe498,0x99ecff]
 let name=0,rug=0
 forms.removeFromParent()
 pack(base);pack(room);pack(front);pack(roof);pack(forms)
 room.add(forms)
 return function(t,s,near){
  if(name!==s.name){name=s.name;nameplate.material.map=engraved(name)}
  if(rug!==s.rug){rug=s.rug;rugMat.map=rosetteCarpet(rug)}
  forms.visible=near
  bulb.color.setHex(lights[s.light])
  for(let i=0;i<lamps.length;i++){
   const o=lamps[i];o.visible=near
   if(near){
    o.material.color.setHex(lights[s.light]);o.material.opacity=.53+.114*sin(t*2.1+2.436*i)
   }
  }
 }
}
