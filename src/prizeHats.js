import * as T from 'three'
import {atelier} from './atelier'
import {PI,TAU,grid,mesh,group,oval,cyl,pipe,box,mat,rod,ring,pack,C} from './geo'
const {cos,sin,pow}=Math

function propeller(o,{gold,milk,navy},tools){
 const {weave,line,peak,profile}=tools
 const blue=weave('felt',0x12768d),sand=weave('felt',0xffda73)
 const panel=[weave('felt',0xeb6341),blue,sand,blue]
 for(let i=0;i<8;i++){
  const pane=(u,v)=>{
   const a=(i-.5+u)*TAU/8,phi=v*1.52
   const x=1.061*cos(phi)*(1+.018*sin(PI*u)*sin(PI*v))
   return [sin(a)*x,.092+.921*sin(phi),cos(a)*x*1.05]
  }
  mesh(o,grid(9,13,pane),panel[i%4])
  pipe(o,Array.from({length:11},(_,k)=>pane(0,k/10)),.016,milk,15,5)
 }
 peak(o,blue,milk)
 profile(o,blue,[[1.048,-.008],[1.095,.035],[1.088,.171],[1.059,.234]],1.061)
 line(o,.181,1.08,.023,sand,1.06)
 // A brass badge shaped like the koi caught over the Neva.
 const pin=group(o,0,.427,-1.061)
 pin.rotation.x=.355
 oval(pin,0,0,0,.23,.141,.04,gold,16)
 for(const i of [-1,1])oval(pin,-.204,.059*i,0,.13,.057,.032,gold,14).rotation.z=i*-.52
 oval(pin,.121,.043,-.038,.033,.031,.018,navy,10)
 cyl(o,0,1.043,0,.134,.101,gold,22,.097)
 cyl(o,0,1.207,0,.034,.283,navy,14)
 const blade=group(null,0,1.329,0)
 const enamel=mat(0xffffff,.39,.093,{vertexColors:true,side:T.DoubleSide})
 for(let s of [-1,1]){
  const root=group(blade)
  root.rotation.y=s===1?0:PI
  const p=(u,v)=>{
   const r=.036+u*.88
   const width=.067+.148*sin(u**1.84*PI)**.7
   return {p:[r,(v-.5)*(.196-.19*u),-.266*u*u+width*(2*v-1)],c:C(u>.897?0xf9cf63:u>.798?0xfff7dc:0xdd3a25)}
  }
  mesh(root,grid(22,5,p),enamel)
  for(const v of [0,1])pipe(root,Array.from({length:12},(_,i)=>p(i/11,v).p),.013,gold,13,5)
 }
 pack(blade)
 oval(o,0,1.359,0,.135,.105,.134,gold,20)
 cyl(o,0,1.457,0,.048,.045,navy,6)
 // Add the packed rotor after batching all stationary parts of the cap.
 return ()=>{
  o.add(blade)
  let spin=0
  o.userData.tick=(dt,air,walk)=>{
   spin+=((air?19.9:walk?4.7:1.04)-spin)*(1-Math.exp(-dt*2.85))
   blade.rotation.y=(blade.rotation.y+dt*spin)%TAU
  }
 }
}
function spoonTiara(o,{gold,milk,navy},tools){
 const {weave,profile,line}=tools
 const berry=weave('felt',0x96183d),silver=mat(0xe0edf3,.22,.71,{side:T.DoubleSide})
 const cream=weave('felt',0xffe6c1),red=mat(0xd90720,.21,.057)
 profile(o,berry,[[.996,-.051],[1.069,.082],[1.047,.31],[.92,.599],[.56,.752],[.001,.804]],1.053)
 line(o,.009,1.027,.073,gold,1.069)
 line(o,.236,1.068,.036,gold,1.056)
 for(let i=0;i<12;i++){
  const q=group(o)
  q.rotation.y=TAU*i/12
  const spoon=group(q,0,.167,1.078)
  spoon.rotation.x=.166
  spoon.rotation.z=i%2?.076:-.046
  const h=i%2?.829:1.095
  oval(spoon,0,.045,-.019,.096,.157,.056,silver,12)
  rod(spoon,[0,.02,0],[0,h-.196,0],.047,silver,10,.037)
  if(i%3===2){
   box(spoon,0,h-.096,0,.323,.224,.056,silver,.028,2)
   for(let j=0;j<4;j++)rod(spoon,[(j-1.5)*.084,h-.04,0],[(j-1.5)*.088,h+.281,.047],.022,silver,8,.012)
  }else{
   mesh(spoon,grid(21,8,(u,v)=>{
    const a=TAU*u,t=v*.984+.016
    return [sin(a)*t*.191*(1+.179*t*cos(a)),h+t*cos(a)*.292,(t**2-1)*.106]
   }),silver)
   ring(spoon,0,h,0,.191,.018,gold,24).scale.y=1.53
  }
  oval(q,0,.294,1.222,.063,.071,.047,i%2?milk:red,14)
  oval(q,.178,.427,1.007,.19,.132,.087,cream,12)
 }
 // Cherry on a swirl of cream, above the silverware.
 const pts=[]
 for(let i=0;i<=37;i++){
  const u=i/37,a=4.5*PI*u,r=.485-.46*u
  pts.push([r*sin(a),.795+.342*u,r*cos(a)])
 }
 pipe(o,pts,.113,milk,54,10)
 oval(o,0,1.243,0,.249,.219,.248,red,20)
 pipe(o,[[0,1.418,0],[.13,1.679,.01],[.32,1.72,.058]],.029,0x443020,13,6)
 oval(o,.239,1.581,.026,.186,.062,.1,0x529e40,12).rotation.z=-.42
}
function redSails(o,{milk,navy,gold},{profile,weave,line}){
 const wood=mat(0x543322,.62,.06),teal=weave('felt',0x163454)
 const hull=mat(0x702c1d,.52,.05,{side:T.DoubleSide})
 const sky=mat(0xf0302a,.55,.07,{side:T.DoubleSide,vertexColors:true})
 profile(o,teal,[[1.048,-.07],[1.075,.07],[1.063,.31],[.969,.475],[.755,.612],[.3,.695],[.015,.702]],1.07)
 for(let i=0;i<2;i++)line(o,.164*i,1.083,.042,gold,1.069)
 for(let s=0;s<3;s++)pipe(o,Array.from({length:49},(_,j)=>{
  const a=TAU*j/48,r=1.023-.015*s
  return [r*sin(a),.31+.054*s+.036*cos(a*9+1.36),1.064*r*cos(a)]
 }),.032,s===1?0x48bece:milk,110,5)
 const deck=group(o,0,.481,0)
 deck.rotation.y=.51
 for(let side of [-1,1]){
  const planks=(u,v)=>{
   const x=(u-.5)*(1.57+.57*v)
   return [x,.038+.315*v+.23*pow((u-.5)*2,4),side*(.097+.223*v)*sin(u*PI)**.63]
  }
  mesh(deck,grid(26,6,planks),hull)
  pipe(deck,Array.from({length:17},(_,j)=>planks(j/16,1)),.03,gold,23,6)
  for(let i=0;i<6;i++)oval(deck,...planks(.195+.121*i,.602),.041,.039,.037,milk,9)
 }
 const show=(a,b,r,m)=>rod(deck,a,b,r,m,8)
 show([-.842,.46,0],[-1.28,.762,0],.021,wood)
 for(let i=0;i<2;i++){
  const x=i?.293:-.445,h=i?1.57:1.393
  show([x,.137,0],[x,h,0],.032,wood)
  for(let j=0;j<2;j++){
   const y=h-.19-j*.486,s=j?.74:.554
   show([x-s*.53,y,0],[x+s*.53,y,0],.025,gold)
   mesh(deck,grid(12,9,(u,v)=>{
    const billow=sin(v*PI),wide=sin(u*PI)
    return {p:[x+(u-.5)*s*(1+.12*v)-.062*billow,y-.476*v+.063*wide*v,-.125*billow-.069*wide],c:C(u===0||u===1||v===0?0xff7357:0xf91c28)}
   }),sky)
  }
  oval(deck,x,h,0,.053,.051,.052,gold,10)
  mesh(deck,grid(9,3,(u,v)=>[x+.488*u,h-v*.169*(1-u*.865)-.041+.01*cos(u*TAU),.043*sin(TAU*u)]),milk)
 }
 for(let sign of [-1,1]){
  const x=sign===1?.293:-.445,h=sign===1?1.48:1.278
  show([x,h,.04],[sign*.936,.563,.073],.013,milk)
 }
}
export function prizeHat(o,n,pal,tools){
 if(n>=24)return atelier(o,n,pal,tools)
 if(n===21)return windingKey(o,pal,tools)
 if(n===22)return conductor(o,pal,tools)
 if(n===23)return bandstand(o,pal,tools)
 if(n===20)return redSails(o,pal,tools)
 if(n===18)return propeller(o,pal,tools)
 if(n===19)return spoonTiara(o,pal,tools)
}

function windingKey(o,{gold,milk,navy,graphite},{weave,profile,line}){
 const malachite=weave('felt',0x163f3d)
 const bronze=mat(0xb7672c,.32,.641),teal=mat(0x108076,.173,.162)
 profile(o,malachite,[[1.026,-.074],[1.146,.053],[1.15,.168],[1.034,.444],[.926,.543],[.815,.603],[.397,.709],[.021,.734]],1.061,44)
 line(o,.075,1.151,.053,bronze,1.057)
 line(o,.183,1.143,.029,gold,1.059)
 line(o,.429,1.036,.025,gold,1.065)
 for(let i=1;i<19;i++){
  const a=i*TAU/20
  oval(o,1.096*sin(a),.313,1.156*cos(a),.035,.035,.035,gold,8)
 }
 const watch=group(o,0,.378,-1.15)
 watch.rotation.x=.248
 oval(watch,0,.029,0,.347,.344,.079,bronze,24)
 oval(watch,0,.029,-.05,.293,.289,.065,milk,24)
 ring(watch,0,.029,-.086,.295,.042,gold,36)
 for(let j=0;j<12;j++){
  const a=j*TAU/12
  box(watch,.229*sin(a),.029+.229*cos(a),-.103,.018,j%3===0?.077:.047,.022,navy).rotation.z=-a
 }
 rod(watch,[0,.029,-.142],[.111,.189,-.144],.016,graphite,8)
 rod(watch,[0,.029,-.141],[-.117,.089,-.141],.021,graphite,8)
 oval(watch,0,.029,-.151,.041,.041,.025,teal,7)
 cyl(o,0,.741,0,.459,.171,bronze,28,.527)
 cyl(o,0,.824,0,.391,.108,navy,28)
 cyl(o,0,.912,0,.32,.109,gold,26,.354)
 for(let j=0;j<16;j++){
  const a=j*TAU/16
  box(o,.472*sin(a),.746,.472*cos(a),.097,.153,.211,gold,.024,1).rotation.y=a
 }
 const spindle=group(null,0,.928,0)
 cyl(spindle,0,.291,0,.103,.524,bronze,18,.131)
 for(let y of [.123,.393,.481])cyl(spindle,0,y,0,.155,.069,gold,18)
 for(let k of [-1,1]){
  const bow=ring(spindle,.372*k,.821,0,.37,.109,gold,41)
  bow.scale.y=.94
  oval(spindle,.678*k,.663,0,.091,.092,.127,teal,15)
 }
 oval(spindle,0,.775,0,.148,.258,.139,bronze)
 oval(spindle,0,1.038,0,.117,.134,.104,gold,13)
 pack(spindle)
 return ()=>{
  o.add(spindle)
  spindle.rotation.y=.48
  let k=0
  o.userData.tick=(dt,air,walk)=>{
   k=(k+dt*(air?2.396:walk?1.58:.731))%20
   spindle.rotation.y=.48-(Math.floor(k)+T.MathUtils.smoothstep(k%1,.21,.76))*PI*.1
  }
 }
}
function conductor(o,{gold,milk,navy,graphite},{profile,peak,line,weave}){
 const marine=weave('felt',0x172b45),scarlet=weave('felt',0xb22733)
 const lacquer=mat(0x1b1716,.256,.208,{side:T.DoubleSide})
 profile(o,marine,[[.99,-.076],[1.093,.025],[1.092,.349],[1.262,.681],[1.294,.763],[1.274,.848],[.951,.927],[.378,.96],[.001,.977]],1.078,56)
 profile(o,scarlet,[[1.093,.13],[1.102,.215],[1.107,.306]],1.083,54)
 line(o,.799,1.297,.03,scarlet,1.072)
 line(o,.339,1.107,.021,gold,1.079)
 peak(o,lacquer,gold)
 for(const i of [0,1]){
  pipe(o,Array.from({length:31},(_,j)=>{
   const a=(j/15-1)*1.62
   return [sin(a)*1.11,.187-.085*cos(a)+i*.052,-1.204*cos(a)]
  }),.026,gold,30,6)
 }
 for(const i of [-1,1]){
  oval(o,1.098*i,.211,0,.048,.123,.123,gold,16)
  for(let k=0;k<3;k++){
   const feather=oval(o,i*(.448-.057*k),.633-.086*k,-1.198+.036*k,.346-.071*k,.048,.057,gold,14)
   feather.rotation.set(0,i*-.419,i*.138)
  }
 }
 // The enamel badge depicts a tiny tin of smoked sprats with its lid ajar.
 const badge=group(o,0,.568,-1.318);badge.rotation.x=-.329
 box(badge,0,0,0,.591,.405,.086,gold,.099,3)
 box(badge,0,0,-.041,.51,.334,.059,navy,.073,3)
 for(let j=-1;j<2;j++){
  const q=group(badge,j*.148,.008,-.081)
  q.rotation.z=-.42
  oval(q,0,.021,0,.042,.101,.034,milk,10)
  const tail=cyl(q,0,-.097,0,.012,.07,gold,4,.068)
  tail.rotation.y=PI/4
  oval(q,.008,.075,-.029,.014,.014,.014,graphite,6)
 }
 rod(badge,[-.25,.211,.024],[.269,.211,.024],.036,gold,10)
}
function bandstand(o,{milk,navy,gold},{profile,weave,line}){
 const ice=weave('wool',0xf3efe4),blue=mat(0x1675b6,.292,.173,{side:T.DoubleSide})
 const red=mat(0xd52b3c,.301,.106,{side:T.DoubleSide})
 profile(o,ice,[[1.012,-.066],[1.113,-.008],[1.126,.196],[1.073,.46],[.96,.586],[.77,.748],[.55,.833],[.168,.912],[0,.917]],1.086,48)
 profile(o,blue,[[1.119,.043],[1.142,.177],[1.122,.317]],1.082)
 line(o,.065,1.132,.021,red,1.083)
 line(o,.316,1.115,.026,milk,1.085)
 const visor=mat(0x103052,.141,.46,{side:T.DoubleSide})
 const form=(k,j,u,v)=>{
  const t=u*(1-.137*j)
  const y=.207+.123*j+.18*t+.786*t*t
  return [k*(.976+.226*t+.397*sin(2*t)-.147*j*sin(t*2)),y-v*(.187+.142*sin(t*PI))*(1-t*t),-.273+.157*j+1.577*t+.123*v]
 }
 for(let k of [-1,1]){
  const disk=group(o,1.027*k,.195,-.139)
  oval(disk,0,.027,0,.155,.354,.363,navy,18)
  oval(disk,k*.048,.045,0,.155,.304,.306,blue,16)
  oval(disk,k*.119,.052,-.007,.115,.187,.178,gold,14)
  for(let j=0;j<4;j++){
   const film=(u,v)=>form(k,j,u,v)
   mesh(o,grid(18,5,film),[red,milk,blue,milk][j])
   pipe(o,Array.from({length:17},(_,i)=>film(i/16,0)),.019,j===0?red:milk,17,5)
  }
 }
 const front=(u,v)=>{
  const a=(u*2-1)*1.004
  const rim=1.179-.157*(v-.5)**2
  return [sin(a)*rim,.207+.512*v+.062*cos(a)-.064*cos(a*4)*v,-1.092*cos(a)*rim+.198*v*v]
 }
 mesh(o,grid(24,7,front),visor)
 for(const v of [0,1])pipe(o,Array.from({length:27},(_,j)=>front(j/26,v)),.032,milk,26,6)
 for(let i=0;i<2;i++){
  const shine=mat(0x559fc8,.093,.37)
  pipe(o,Array.from({length:10},(_,j)=>front(.256+i*.376+j/86,.797)),.031,shine,11,6)
 }
}
