import * as T from 'three'
import {PI,TAU,V,grid,mesh,group,oval,cyl,pipe,box,mat,rod,ring,pack,C} from './geo'
const {cos,sin,pow,abs}=Math
function turtle(o,{gold,milk,navy,graphite},{weave,profile,line}){
 const lime=weave('felt',0x66af68)
 const moss=weave('wool',0x318076)
 const sole=weave('wool',0xffd791)
 const eyes=mat(0x121f1d,.149,.106)
 const shell=[0x14736a,0x366932,0x159481,0x4d853c].map(c=>mat(c,.416,.052,{side:T.DoubleSide}))
 const trim=mat(0x93d786,.491,.024)
 profile(o,sole,[[1.01,-.014],[1.121,.064],[1.219,.221],[1.181,.323],[1.018,.451],[.416,.62],[.039,.662]],1.062)
 line(o,.087,1.128,.068,moss,1.055)
 line(o,.278,1.188,.044,sole,1.065)
 const face=group(null,0,.367,-1.139)
 const eye=[]
 oval(face,0,.025,-.185,.438,.364,.416,lime,29)
 oval(face,0,-.071,-.22,.413,.264,.431,sole,22)
 oval(face,0,.068,-.258,.424,.255,.423,lime,24)
 pipe(face,[[-.215,-.077,-.611],[-.116,-.111,-.642],[0,-.12,-.656],[.146,-.107,-.628],[.205,-.074,-.615]],.018,navy,12,5)
 for(let s of [-1,1]){
  oval(face,s*.077,.057,-.671,.015,.022,.021,navy,8)
  const a=group(null,s*.291,.121,-.488)
  a.rotation.y=-s*.647
  oval(a,0,0,.018,.137,.157,.081,sole,13)
  oval(a,0,0,-.038,.106,.112,.061,eyes,18)
  oval(a,.035,.038,-.086,.034,.034,.016,milk,9)
  pack(a);eye.push(a)
  for(let j=0;j<3;j++)oval(face,s*.387,.097,.025-.108*j,.044,.036,.048,moss,8)
 }
 const quads=[]
 for(let s of [-1,1])for(let n=0;n<2;n++){
  const wing=group(null,s*.993,.216,n?.732:-.499)
  wing.rotation.order='YXZ'
  const root=group(wing)
  root.rotation.y=s*(n?-.086:.349)
  const q=(u,v)=>{
   const w=u*TAU
   const radius=sin(v*PI)**.54*(1.269-.671*v)
   return [s*(n?.629:1.021)*v,.086*radius*cos(w)+.147*v*v,.302*radius*sin(w)+(n?.438:-.116)*v*v]
  }
  mesh(root,grid(14,11,q),lime)
  for(let j=0;j<4;j++)oval(root,s*(n?.131:.191)*(j+1),.093+.008*j,0,.049,.043,.086,moss,8).rotation.z=s*.172
  pack(wing);quads.push([wing,s,n])
 }
 oval(o,0,.326,.047,1.133,.714,1.231,moss,32)
 const scute=(a,r,y)=>[sin(a)*r*1.149,.319+.757*cos(r*PI*.461)+y,cos(a)*r*1.281+.047]
 for(const [k,count,lo,hi]of [[0,5,.021,.366],[1,8,.367,.754],[2,14,.755,1.011]]){
  for(let i=0;i<count;i++){
   const palette=shell[(i+2*k)%4]
   const panel=(u,v)=>{
    const a=TAU*(i+u+.268*k+.093*sin(PI*v))/count
    const r=lo+(hi-lo)*v+.031*cos(TAU*u)*(.351+abs(v-.5))
    return scute(a,r,.067*sin(PI*u)*sin(PI*v))
   }
   mesh(o,grid(7,7,panel),palette)
   for(let j of [0,1])pipe(o,Array.from({length:8},(_,x)=>j?panel(0,x/7):panel(x/7,0)),.014,trim,7,5)
  }
 }
 pack(face)
 return ()=>{
  o.add(face,...quads.map(q=>q[0]));face.add(...eye)
  let t=0,flap=0
  o.userData.tick=(dt,air,walk)=>{
   t+=dt
   flap=T.MathUtils.damp(flap,air?1:walk?.44:.054,4,dt)
   face.rotation.set(-.247*flap+.082*sin(t*2.7),.136*sin(t*2.39),.104*cos(t*2.79))
   face.position.y=.349+.061*flap
   for(let el of eye)el.scale.y=sin(t*1.76+sin(t*.673))>.997?.096:1
   for(let [wing,s,n]of quads)wing.rotation.z=s*(-.036+(.053+.427*flap)*sin(t*8.116-n*1.464))
  }
 }
}
function painter(o,{milk,navy,gold,graphite,tan},{weave,profile,line}){
 const ink=weave('felt',0x391e35),wine=weave('felt',0xa41f44)
 const wood=mat(0xcc8042,.443,.081),dabs=[0xfdcb25,0xf24843,0x4768be,0x89dc8d,0xc96aeb,0xfffcdd].map(c=>mat(c,.24,.057))
 profile(o,ink,[[1.02,-.057],[1.081,-.016],[1.107,.127],[1.083,.287],[.871,.387],[.01,.537]],1.049)
 const tilt=group(o,-.179,.191,.041)
 tilt.rotation.z=.104
 profile(tilt,wine,[[.711,-.059],[1.263,.043],[1.363,.161],[1.389,.27],[1.327,.371],[1.171,.489],[.854,.618],[.394,.706],[.053,.717],[.001,.711]],1.019)
 line(tilt,.242,1.389,.027,ink,1.019)
 pipe(tilt,[[0,.641,0],[.007,.815,.018],[-.062,.93,.068]],.067,wine)
 const palette=group(tilt,-.378,.247,-1.308)
 palette.rotation.set(.113,.276,.322,'YXZ')
 oval(palette,0,.031,0,.422,.249,.048,wood,23)
 oval(palette,.287,-.061,-.028,.079,.047,.028,ink,9)
 for(let i=0;i<6;i++){
  const a=.814*i-.562
  oval(palette,-.026-.306*cos(a),.024+.164*sin(a),-.061,.058,.049,.033,dabs[i],11)
 }
 const brush=group(o,.872,.423,-.697)
 brush.rotation.set(-.064,-.451,-.416,'YXZ')
 cyl(brush,0,.277,0,.062,1.156,navy,12,.028)
 cyl(brush,0,.886,0,.074,.236,gold,13,.065)
 cyl(brush,0,1.007,0,.087,.033,milk)
 oval(brush,0,1.166,0,.12,.19,.107,tan,18)
 oval(brush,0,1.309,0,.094,.133,.079,dabs[3],16).rotation.z=-.106
 for(let k=0;k<8;k++){
  const phi=k*TAU/8
  const p=[.08*cos(phi),1.286,.077*sin(phi)]
  rod(brush,p,[.048,1.506,.008],.029,dabs[3],8,.007)
 }
 for(let i=0;i<12;i++){
  let a=TAU*i/12
  const dot=oval(tilt,1.313*sin(a),.345+.053*sin(a*7),1.347*cos(a),.036+.022*cos(23*a),.046,.058,dabs[(i*5)%6],10)
  dot.rotation.y=a
 }
}
function seal(o,{gold,milk,navy,graphite},{weave,line,profile}){
 const fur=weave('felt',0xb7c9cf),ice=weave('wool',0xf3f4ea),pink=weave('felt',0xffac91)
 const mask=mat(0x0a141e,.198,.087),nose=mat(0x203441,.358,.078)
 profile(o,fur,[[1.01,-.037],[1.092,.029],[1.147,.207],[1.137,.422],[1.072,.692],[.942,.917],[.728,1.049],[.402,1.152],[0,1.167]],1.078,56)
 line(o,.052,1.091,.081,ice,1.089)
 const snout=group(o,0,.382,-1.139)
 for(let s of [-1,1]){
  oval(snout,.16*s,0,0,.246,.199,.158,ice,22)
  oval(snout,.118*s,.153,-.163,.101,.078,.072,nose,16).rotation.z=s*.661
  for(let j=0;j<3;j++){
   const a=j-1
   oval(snout,.247*s,a*.064,-.148,.021,.021,.023,graphite,8)
   pipe(snout,[[s*.239,a*.066,-.156],[s*.551,.013+.106*a,-.182],[s*.871,.081+.176*a,-.164]],.011,milk,10,5)
  }
  const lens=group(o,s*.568,.654,-.919)
  lens.rotation.y=-s*.517
  lens.rotation.x=.279
  oval(lens,0,0,0,.14,.181,.094,navy,18)
  oval(lens,0,.007,-.026,.127,.146,.094,mask,21)
  oval(lens,.028,.052,-.109,.047,.051,.039,milk,13)
  oval(lens,-.057,-.041,-.11,.019,.02,.018,milk,9)
  oval(lens,.214*s,-.202,-.054,.191,.091,.053,pink,16)
  const fin=group(o,.881*s,.376,.406)
  fin.rotation.z=s*-.547;fin.rotation.y=s*-.406
  oval(fin,.322*s,-.064,0,.535,.174,.304,fur,21)
  for(let j=-1;j<2;j++)oval(fin,s*.69,-.071,j*.151,.212,.123,.123,fur,12)
  for(let k=0;k<6;k++){
   let a=(k+.117)*.478
   oval(o,s*1.103*cos(a),.475+.151*sin(a*5),1.174*sin(a),.06,.041,.046,navy,10)
  }
 }
 oval(snout,0,.074,-.184,.121,.092,.063,nose,12)
 oval(snout,0,-.184,-.047,.082,.071,.047,pink,12)
 const cap=group(o,-.38,1.031,.057)
 cap.rotation.z=.327
 const blue=weave('wool',0x25519c)
 profile(cap,ice,[[.537,0],[.572,.041],[.581,.176],[.631,.315],[.569,.371],[.434,.421],[0,.422]],1.031)
 line(cap,.068,.556,.046,blue,1.042)
 line(cap,.223,.604,.027,blue,1.042)
 ring(cap,0,.274,-.593,.093,.027,gold,18)
}
export function atelier(o,n,pal,tools){
 if(n===24)return turtle(o,pal,tools)
 if(n===25)return painter(o,pal,tools)
 if(n===26)return seal(o,pal,tools)
 if(n===27)return sleepy(o,pal,tools)
 if(n===28)return diver(o,pal,tools)
 if(n===29)return acrobat(o,pal,tools)
}

function sleepy(o,{gold,milk,navy},{weave,profile,line}){
 const copper=weave('straw',0xbf7234),rope=weave('wool',0xf3b754)
 profile(o,copper,[[.961,-.08],[1.176,.192],[1.212,.34],[1.208,.416],[1.121,.537],[.601,.416],[0,.25]],1.061,44)
 for(let row=0;row<5;row++){
  const pts=[]
  for(let i=0;i<60;i++){
   const h=i*TAU/60,r=1.008+.237*sin(.659*row)+.042*sin(16*h+PI*row)
   pts.push([r*cos(h),.117*row+.038*sin(6*h+row),r*1.065*sin(h)])
  }
  pipe(o,pts,.072,row%2?copper:rope,80,5,true)
 }
 line(o,.512,1.148,.069,rope,1.07)
 const cover=weave('wool',0x69afa1),leaves=weave('felt',0x6ba950)
 oval(o,.32,.567,.115,.718,.425,.664,cover,26)
 for(let k=0;k<4;k++){
  const a=.43*k
  oval(o,1.074*cos(a),.525+.117*k,-1.082*sin(a),.379,.103,.207,leaves,15).rotation.z=.892
 }
 const baby=group(null,-.306,.832,-.43)
 const down=weave('wool',0xffd675),beak=mat(0xff912b,.467)
 baby.rotation.x=-.174;baby.rotation.y=.379
 oval(baby,0,0,0,.638,.561,.652,down,31)
 oval(baby,0,-.093,-.206,.528,.424,.486,milk,29)
 for(let i=-1;i<2;i++)oval(baby,.096*i,.456+.037*i,.052,.082,.326,.079,down,13).rotation.x=.913+i*.241
 for(let d of [-1,1]){
  const face=group(baby,.31*d,.052,-.569)
  face.rotation.y=-.463*d
  pipe(face,[[-.128,.012,0],[-.069,-.041,-.015],[.011,-.062,-.018],[.101,-.024,-.006],[.129,.006,0]],.022,navy,14,7)
  oval(face,.05*d,-.136,0,.109,.054,.021,0xff916c,14)
 }
 oval(baby,0,-.149,-.657,.138,.084,.162,beak,16)
 oval(baby,0,-.192,-.655,.089,.057,.091,0xda7627,12)
 const bubbles=[]
 for(let i=0;i<3;i++)bubbles.push(oval(null,0,0,0,1,1,1,mat(0xfff0cc,.238,.052,{transparent:true,opacity:.63,depthWrite:false}),10))
 pack(baby)
 return ()=>{
  o.add(baby,...bubbles)
  let t=0
  o.userData.tick=(dt,air)=>{
   t+=dt
   baby.position.y=.844+.039*sin(3.43*t)
   baby.rotation.set(-.177+.073*sin(t*3.47),.407+.053*sin(t*2.087),.142+.036*sin(t*1.179))
   for(let i=0;i<3;i++){
    const u=(t*.473+i/3)%1
    bubbles[i].scale.setScalar(.077*(air?.31:1)*sin(u*PI))
    bubbles[i].position.set(-.633-u*.301+.102*sin(u*8.52),.806+u*.823,-1.147+u*.372)
   }
  }
 }
}

function diver(o,{gold,milk,navy,graphite},{weave,profile,line}){
 const copper=mat(0xc87839,.348,.57),lead=mat(0x334646,.45,.617),bolt=mat(0xe4c49b,.321,.573)
 const lens=mat(0x207889,.182,.404,{emissive:0x155274,emissiveIntensity:.546})
 const rim=weave('felt',0x1e4b54)
 profile(o,copper,[[.962,-.051],[1.191,-.015],[1.221,.133],[1.061,.207],[1.074,.503],[1.028,.821],[.932,1.016],[.781,1.189],[.461,1.344],[.027,1.42]],1.036,52)
 line(o,.127,1.179,.081,lead,1.035)
 line(o,.21,1.06,.048,bolt,1.035)
 line(o,.039,1.213,.054,rim,1.035)
 for(let i=0;i<18;i++){
  const a=i*TAU/18
  oval(o,1.226*cos(a),.138,1.26*sin(a),.058,.061,.061,bolt,9)
 }
 for(const i of [-1,0,1]){
  const b=group(o,0,.686,0)
  b.rotation.y=i*1.217
  const p=group(b,0,0,-.975)
  p.rotation.x=.242
  if(i)p.scale.setScalar(.743)
  for(const [z,r,h,m] of [[.092,.523,.228,lead],[-.061,.498,.128,copper],[-.139,.409,.039,navy],[-.157,.393,.029,lens]]){
   cyl(p,0,0,z,r,h,m,28).rotation.x=.5*PI
  }
  ring(p,0,0,-.174,.386,.033,gold)
  for(let j=0;j<10;j++)oval(p,.456*cos(TAU*j/10),.456*sin(TAU*j/10),-.122,.026,.026,.038,bolt,8)
  for(let d of [-1,1]){
   const u=.169*d
   rod(p,[u,-.329,-.18],[u,.329,-.18],.016,bolt,8)
   rod(p,[-.339,u,-.176],[.339,u,-.176],.016,bolt,8)
  }
  oval(p,.071,.228,-.184,.057,.061,.016,milk,11)
  oval(p,-.022,.293,-.184,.029,.03,.017,milk,10)
 }
 const hose=group(o,.451,1.049,.463)
 hose.rotation.z=-.42
 cyl(hose,0,.145,0,.194,.204,lead)
 cyl(hose,0,.326,0,.116,.221,copper)
 cyl(hose,0,.438,0,.184,.073,gold)
 for(let i=0;i<4;i++)pipe(o,[[.746,.481,.677],[1.171,.492,.893],[1.154,.95,.749],[.62,1.284,.411]].map(([x,y,z])=>[x,y,z+i*.035]),.043,lead,11,6)
 const bubbles=[0,1,2].map(()=>oval(null,0,0,0,1,1,1,mat(0xaaeeff,.095,.089,{transparent:true,opacity:.61,depthWrite:false}),10))
 return ()=>{
  o.add(...bubbles)
  let t=0
  o.userData.tick=(dt,air)=>{
   t+=dt*(air?1.547:.823)
   for(let i=0;i<bubbles.length;i++){
    const u=(t*.49+i/3)%1
    bubbles[i].scale.setScalar(.095*sin(u*PI))
    bubbles[i].position.set(.653+u*.415+.093*sin(u*7.9),1.467+u*.992,.42+.45*u)
   }
  }
 }
}

function acrobat(o,{gold,milk,navy},{weave,profile,line}){
 const plum=weave('wool',0x793850),velvet=weave('felt',0xac3945)
 const trim=weave('felt',0xffb959),teal=weave('wool',0x16877e)
 profile(o,plum,[[.943,-.053],[1.098,.023],[1.157,.266],[1.163,.347],[1.126,.396],[.466,.423],[0,.447]],1.061,44)
 line(o,.374,1.151,.053,trim,1.061)
 line(o,.054,1.117,.027,gold,1.067)
 for(let j=0;j<20;j++){
  const p=group(o,1.129*sin(j*PI/10),.199,-1.206*cos(j*PI/10))
  p.rotation.y=-j*PI/10
  box(p,0,0,0,.151,.151,.037,j%2?velvet:milk,.019,2).rotation.z=PI*.25
  if(j%2===0)oval(p,0,0,-.042,.046,.048,.027,gold,10)
 }
 const y=1.773
 for(const d of [-1,1]){
  const x=.912*d
  cyl(o,x,.522,0,.127,.244,gold,15,.089)
  rod(o,[x,.61,0],[x,y,0],.047,gold,13)
  for(let n=0;n<3;n++)cyl(o,x,1.331+n*.12,0,.063,.071,velvet,12)
  oval(o,x,y,0,.106,.106,.106,gold,15)
  oval(o,x,y+.073,0,.081,.17,.082,teal,14)
 }
 rod(o,[-.912,y,0],[.912,y,0],.046,gold,13)
 const ac=group(null,0,y,0)
 const bird=group(ac,0,-.512,0)
 bird.rotation.y=.371
 const ink=mat(0x121b19,.263),bill=mat(0xf79c29,.37)
 oval(bird,0,0,0,.351,.348,.375,teal,21)
 oval(bird,0,0,.432,.121,.092,.429,navy,14).rotation.x=.441
 oval(bird,0,-.161,-.175,.328,.277,.386,trim,19)
 oval(bird,0,-.334,-.331,.346,.347,.35,velvet,23)
 for(const d of [-1,1]){
  ring(ac,.166*d,-.027,0,.079,.031,bill,16).rotation.y=PI/2
  rod(ac,[.166*d,-.041,0],[.153*d,-.276,0],.049,bill,10)
  oval(bird,.304*d,-.003,.131,.126,.26,.359,navy,16).rotation.x=.34
  const p=group(bird,.196*d,-.344,-.581)
  p.rotation.y=-.576*d
  oval(p,0,0,0,.141,.129,.054,milk,18)
  oval(p,-.04*d,0,-.041,.056,.067,.033,ink,16)
  oval(p,-.035*d,.024,-.075,.022,.021,.011,milk,10)
 }
 oval(bird,0,-.299,-.68,.125,.129,.155,bill,18)
 oval(bird,0,-.185,-.672,.095,.086,.099,ink,15)
 pack(ac)
 return ()=>{
  o.add(ac)
  let t=0,spinning=false,target=0
  o.userData.tick=(dt,air,walk)=>{
   t+=dt
   if(air&&!spinning){spinning=true;target-=TAU}
   if(!air)spinning=false
   ac.rotation.x=T.MathUtils.damp(ac.rotation.x,target+.348*sin(5.129*t)*(air?.87:walk?1.483:.554),4.661,dt)
   ac.rotation.z=.072*sin(4.128*t+.7)
  }
 }
}
