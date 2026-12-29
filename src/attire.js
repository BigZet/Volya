import * as T from 'three'
import {prizeHat} from './prizeHats'
import {V,PI,TAU,rng,mat,flat,group,grid,mesh,oval,rod,pipe,box,cyl,ring,lathe,tex,canvasTex,pack,dispose} from './geo'

const {sin,cos,pow,abs,max,min,sqrt}=Math
const mix=(a,b,t)=>a+(b-a)*t

function weave(kind,base){
 const map=tex('fabric-'+kind,()=>{
  const t=canvasTex(256,256,(c,w)=>{
   c.fillStyle='#ddd9d0';c.fillRect(0,0,w,w)
   const r=rng(44)
   switch(kind){
   case 'straw':
    for(let i=-1;i<33;i++)for(let j=-1;j<33;j++){
     c.lineWidth=4.7;c.lineCap='square'
     c.strokeStyle=r()>.5?'#a79a77':'#c2aa7f'
     let x=i*8+((j%2)*4),y=j*8
     c.beginPath();c.moveTo(x,y);c.lineTo(x+7,y+5);c.stroke()
     c.strokeStyle='#f8f0cd';c.lineWidth=1.2;c.stroke()
     c.strokeStyle='#756952';c.beginPath();c.moveTo(x,y-1.2);c.lineTo(x+7,y+3.7);c.stroke()
    }
    break
   case 'wool':
    for(let i=-1;i<17;i++)for(let j=-1;j<17;j++){
     let x=i*16+8,y=j*16
     c.lineJoin='round';c.lineCap='round'
     c.beginPath();c.moveTo(x-5,y+1);c.lineTo(x,y+10);c.lineTo(x+5,y+1)
     c.lineWidth=9;c.strokeStyle='#807979';c.stroke()
     c.lineWidth=6.8;c.strokeStyle='#c8c4bf';c.stroke()
     c.lineWidth=2.2;c.strokeStyle='#fcfbf8';c.stroke()
    }
    break
   case 'felt':
    for(let x=0;x<258;x+=2){c.fillStyle='#b8b7b3';c.fillRect(x,0,1,256)}
    break
   }
   for(let i=0;i<8800;i++){
    const x=r()*256,y=r()*256
    c.fillStyle=r()>.43?'#302024':'#fff';c.globalAlpha=r()*.154
    c.fillRect(x,y,1+r()*1.6,1+r()*1.1)
   }
  })
  t.wrapS=t.wrapT=T.RepeatWrapping
  t.repeat.set(kind==='wool'?4:kind==='straw'?6:3,kind==='wool'?1.34:kind==='straw'?2:1)
  return t
 })
 return mat(base,.88,.016,{map,bumpMap:map,bumpScale:kind==='wool'?.012:kind==='straw'?.008:.003,side:T.DoubleSide})
}
function line(o,y,r,d,m,s=1){
 let t=ring(o,0,y,0,r,d,m,62);t.rotation.x=PI/2;t.scale.y=s;return t
}
function profile(o,m,p,d=1,n=56){
 const t=lathe(o,0,0,0,p,m,n)
 t.scale.z=d
 return t
}
function curve(o,pts,r,m,n=24){return pipe(o,pts,r,m,n,7)}
function peak(o,m,trim){
 const peak=(u,v)=>{
  let a=(u*2-1)*1.29
  const w=(1-v)*.927+v*(1.179+.477*cos(.97*a)**2)
  return [sin(a)*w,.068-.134*sin(a)**2-.09*v,-cos(a)*1.1*w]
 }
 mesh(o,grid(44,8,peak),m)
 const edge=[]
 for(let i=0;i<=24;i++)edge.push(peak(i/24,1))
 curve(o,edge,.029,trim,34)
}
function feather(o,x,y,z,width,h,color,tip,lean){
 const arc=t=>[x-sin(t*2.71)*.15,y+t*h,z+t*lean]
 const f=mat(color,.76,.08,{side:T.DoubleSide,vertexColors:true})
 mesh(o,grid(10,20,(u,t)=>{
  let a=u*2-1
  const p=arc(t),w=pow(max(.0001,sin(PI*t)),.65)*width
  p[0]+=a*w;p[1]+=.085*w*abs(a);p[2]+=.53*a*w+.142*w*abs(a)
  const c=new T.Color(0xffffff).lerp(new T.Color(tip),t*t)
  return {p,c}
 }),f)
 curve(o,Array.from({length:9},(_,i)=>arc(i/8)),.009,mat(0xffe6a5,.68))
}
function daisy(o,x,y,z,pal){
 let g=group(o,x,y,z)
 g.rotation.z=.244
 for(let i=0;i<8;i++){
  let a=i*TAU/8
  oval(g,.132*sin(a),.132*cos(a),0,.062,.122,.042,pal.milk,12).rotation.z=-a
 }
 oval(g,0,0,-.043,.114,.114,.068,pal.yellow,16)
}
function wings(o,y,z,{gold,navy}){
 const g=group(o,0,y,z)
 for(let k of [-1,1]){
  for(let i=0;i<3;i++){
   let a=group(g,k*(.264-i*.045),.042-i*.071,i*.019)
   a.rotation.z=k*(.21+i*.03);box(a,0,0,0,.32-i*.086,.055,.035,gold,.023,1)
  }
 }
 oval(g,0,0,-.023,.156,.156,.037,gold,22)
 oval(g,0,0,-.046,.102,.102,.03,navy,20)
 oval(g,0,0,-.064,.048,.048,.031,gold,14)
}
function sailor(o,{gold,navy,milk},mail){
 const cover=weave('felt',mail?0x49638f:0xfffcef)
 const visor=mat(0x26190f,.375,.11,{side:T.DoubleSide})
 profile(o,navy,[[.97,-.048],[1.028,-.007],[1.022,.358],[1.04,.391]],1.082)
 const p=profile(o,cover,[[.956,.278],[1.08,.31],[1.224,.392],[1.292,.562],[1.26,.685],[1.15,.75],[.89,.806],[.44,.84],[.01,.848]],1.05)
 p.rotation.x=.092
 line(o,.318,1.072,.041,gold,1.05)
 line(o,.578,1.28,.022,mail?gold:milk,1.049).rotation.x+=.092
 peak(o,visor,navy)
 for(let k of [-1,1])oval(o,k*1.012,.194,-.157,.055,.102,.102,gold,18)
 let band=[]
 for(let i=-16;i<=16;i++){
  const a=i*.086
  band.push([1.026*sin(a),.179-.084*cos(a),-1.15*cos(a)])
 }
 curve(o,band,.036,gold,42)
 if(mail)wings(o,.539,-1.359,{gold,navy})
 else{
  oval(o,0,.553,-1.321,.289,.308,.059,navy,22)
  const seal=ring(o,0,.553,-1.362,.26,.017,gold,30);seal.rotation.x=-.1
  ring(o,0,.695,-1.39,.043,.018,gold,16)
  rod(o,[0,.665,-1.395],[0,.408,-1.395],.024,gold,10)
  rod(o,[-.104,.61,-1.395],[.104,.61,-1.395],.02,gold,10)
  curve(o,[[-.16,.533,-1.395],[0,.41,-1.395],[.16,.533,-1.395]],.026,gold)
 }
}
function beanie(o,{milk}){
 const yarn=weave('wool',0xef3c27)
 const red=mat(0xb1291f,.93)
 profile(o,yarn,[[.99,.03],[1.044,.124],[1.064,.386],[1.024,.64],[.916,.873],[.77,1.017],[.536,1.119],[.23,1.17],[.002,1.223]],1.064)
 profile(o,yarn,[[1.008,.026],[1.113,-.014],[1.162,.083],[1.148,.286],[1.113,.357],[1.026,.381]],1.06)
 line(o,.081,1.155,.03,red,1.06)
 const tag=group(o,-.437,.194,-1.149)
 tag.rotation.y=.371
 box(tag,0,0,0,.339,.245,.05,milk,.019)
 rod(tag,[0,.092,-.034],[0,-.092,-.034],.017,red,9)
 for(let i=0;i<2;i++)rod(tag,[-.081,.041-i*.083,-.034],[.081,-.041+i*.083,-.034],.017,red,9)
 const tuft=group(o,0,1.367,.053)
 const r=rng(612)
 oval(tuft,0,0,0,.313,.319,.313,milk,21)
 for(let i=0;i<66;i++){
  const v=i/33-1,a=i*2.39996,R=.29+.023*r()
  oval(tuft,R*sqrt(1-v*v)*cos(a),R*v,R*sqrt(1-v*v)*sin(a),.057,.068,.059,milk,8)
 }
}
function boater(o,pal,awake=false){
 const straw=weave('straw',0xffcc7d)
 profile(o,straw,[[1.018,-.042],[1.082,.071],[.965,.607],[.895,.766],[.837,.831],[.72,.834],[.55,.718],[.02,.708]],1.084)
 const brim=(u,v)=>{
  let a=u*TAU,r=.984+v*.864
  return [r*sin(a),.04-v*.153+v**2*(.082*cos(2*a+1.61)+.083*sin(3*a)),r*cos(a)*1.046]
 }
 mesh(o,grid(80,14,brim),straw)
 for(let v of [.915,.972,1]){
  let line=[]
  for(let i=0;i<=80;i++)line.push(brim(i/80,v))
  curve(o,line,.019,pal.tan,90)
 }
 const ribbon=weave('felt',0x327d71)
 profile(o,ribbon,[[1.089,.04],[1.032,.332]],1.091)
 line(o,.289,1.049,.017,pal.gold,1.093)
 daisy(o,-.58,.249,-.97,pal)
}
function helmet(o,pal){
 const {yellow,milk,graphite}=pal
 let dome=mat(0xffad08,.324,.063,{side:T.DoubleSide})
 profile(o,dome,[[.988,-.024],[1.067,.119],[1.027,.483],[.944,.652],[.796,.802],[.647,.904],[.38,1.003],[.08,1.041],[.01,1.04]],1.119)
 profile(o,yellow,[[.967,.047],[1.26,-.097],[1.292,-.073],[1.26,-.012],[1.064,.147]],1.185)
 for(let i=-1;i<=1;i++){
  let a=[]
  for(let j=-9;j<=9;j++){
   let t=j*.1136
   a.push([i*.44,.15+cos(t)*(.93-abs(i)*.098),sin(t)*(1.135-abs(i)*.096)])
  }
  curve(o,a,i?.052:.095,dome)
 }
 const shield=group(o,0,.418,-1.143);shield.rotation.x=.279
 box(shield,0,0,0,.588,.347,.052,milk,.024)
 for(let i=-1;i<=1;i++)box(shield,i*.138,0,-.033,.065,.302,.017,graphite).rotation.z=-.438
}

function aviator(o,pal){
 const {gold,graphite}=pal
 const leather=mat(0x763921,.57,.081,{side:T.DoubleSide})
 const strap=mat(0x432110,.54,.093,{side:T.DoubleSide})
 const suede=weave('wool',0xffdd9e)
 profile(o,leather,[[1,.002],[1.049,.21],[1.032,.48],[.818,.786],[.537,.913],[.311,.956],[.013,.981]],1.06)
 profile(o,strap,[[1.057,.173],[1.079,.407]],1.09)
 line(o,.041,1.047,.064,suede,1.05)
 for(let k of [-1,1]){
  const ear=group(o,k*1.011,.071,.321)
  ear.rotation.x=-.21
  oval(ear,0,0,0,.147,.516,.351,leather)
  const pin=(x,r,m)=>rod(ear,[(x-.02)*k,-.09,.052],[x*k,-.09,.052],r,m,25)
  pin(.16,.242,strap);pin(.18,.205,gold);pin(.186,.153,graphite)
  const lens=group(o,k*.515,.386,-.997)
  lens.rotation.set(.247,-k*.38,-k*.088)
  oval(lens,0,0,.061,.517,.444,.151,strap)
  const m=mat(0x17768b,.14,.261,{emissive:0x073148})
  oval(lens,0,0,-.054,.414,.353,.127,m,22)
  ring(lens,0,0,-.103,.381,.046,gold,38).scale.x=1.144
  for(let i=1;i<=3;i++){
   let a=.17*i;oval(lens,cos(a)*.408,sin(a)*.366,-.139,.024,.024,.024,graphite,9)
  }
  const shine=flat(0xb7f3f3)
  curve(lens,[[-.047,.157,-.174],[.068,.148,-.173],[.18,.118,-.16]],.017,shine,12)
 }
 curve(o,[[-.098,.39,-1.231],[0,.431,-1.243],[.098,.39,-1.231]],.035,gold)
}
function pirate(o,pal){
 const {milk,gold,graphite}=pal
 const felt=weave('felt',0x2f2631)
 profile(o,felt,[[1,.015],[1.071,.356],[.994,.687],[.878,.935],[.632,1.103],[.22,1.139],[.02,1.15]],1.095)
 const band=weave('felt',0xcc302a)
 profile(o,band,[[1.07,-.024],[1.11,.29]],1.105)
 const brim=(u,v)=>{
  let a=u*TAU,pc=pow(.5+.5*cos(a*3),2.7),r=(1.011+v*(1.017*pc+1.005-.53*pc*pc)-v*v*(.817*(1-pc)))
  return [r*sin(a),.148-.539*v+v*v*(1.411-.95*pc),r*cos(a)*1.073]
 }
 mesh(o,grid(90,16,brim),felt)
 for(let v of [.971,1]){
  const edge=Array.from({length:97},(_,i)=>brim(i/96,v))
  curve(o,edge,v===1?.035:.016,gold,102)
 }
 const skull=group(o,0,.642,-1.565)
 skull.rotation.x=-.218
 oval(skull,0,.027,0,.268,.211,.091,milk)
 box(skull,0,-.115,-.013,.263,.139,.092,milk,.029)
 for(let k of [-1,1]){
  oval(skull,.104*k,.028,-.083,.071,.077,.026,graphite,15)
  rod(skull,[k*-.307,-.307,0],[k*.307,-.147,0],.033,milk,12)
  for(let h of [-.307,-.147])oval(skull,.305*k,h,0,.051,.049,.048,milk,10)
 }
 feather(o,-1.15,.471,-.17,.264,1.081,0xc83426,0xffd690,.81)
}
function duck(o,pal){
 const {yellow,graphite,milk}=pal
 line(o,.062,.947,.148,mat(0x56bdce,.292,.18),1.144)
 oval(o,0,.38,0,1.061,.562,1.092,yellow,30)
 oval(o,0,.942,-.414,.739,.72,.721,yellow,30)
 const orange=mat(0xec6220,.358,.056)
 oval(o,0,.786,-1.14,.466,.123,.35,orange)
 oval(o,0,.694,-1.096,.416,.093,.317,orange)
 for(let k of [-1,1]){
  oval(o,k*.363,1.126,-1.017,.085,.091,.082,graphite,18)
  oval(o,k*.369,1.159,-1.084,.026,.028,.017,milk,12)
  oval(o,k*.967,.445,.109,.254,.31,.745,yellow,18).rotation.x=-.268
  oval(o,k*.133,.907,-1.227,.042,.016,.079,mat(0x87381b),10)
 }
 oval(o,0,.529,.996,.258,.213,.39,yellow).rotation.x=-.476
}
function seedling(o,pal){
 const m=weave('straw',0xb27340)
 const leaf=mat(0x5e9e15,.64,.01,{side:T.DoubleSide})
 const vein=mat(0xa3d12e,.73,.03)
 profile(o,m,[[1.04,.048],[.939,.444],[.645,.702],[.319,.827],[.045,.86]],1.09)
 for(let i=0;i<4;i++)line(o,i*.088+.016,1.097-.033*i,.069,pal.tan,1.074)
 curve(o,[[0,.633,0],[.064,1.028,.016],[-.086,1.379,.104]],.066,leaf)
 for(let k of [-1,1]){
  const axis=t=>[t*1.06*k,1.15+.427*sin(t*PI*.803)+.131*t*t*k,-.056-.32*t*k]
  mesh(o,grid(13,34,(u,v)=>{
   let a=u*2-1,r=pow(max(.01,sin(PI*v)),.668)
   const p=axis(v);p[2]+=a*.369*r;p[1]+=.149*abs(a)*r-.106*a*r
   return p
  }),leaf)
  let points=Array.from({length:12},(_,i)=>axis(i/11))
  curve(o,points,.018,vein,20)
 }
}
function star(o,x,y,z,r,m){
 const shape=new T.Shape()
 for(let i=0;i<10;i++){
  let a=i*PI/5,R=r*(i%2?.45:1)
  shape[i?'lineTo':'moveTo'](sin(a)*R,cos(a)*R)
 }
 shape.closePath()
 return mesh(o,new T.ExtrudeGeometry(shape,{depth:.026,bevelEnabled:false}),m,x,y,z)
}
function wizard(o,pal){
 const felt=weave('felt',0x46348a)
 const {gold,navy}=pal
 const pt=(u,v)=>{
  let a=TAU*u,k=(1-v)**1.3
  return [1.097*k*sin(a)+v*v*.768,v*2.172+.05-.086*sin(a+v*6)*(1-v),1.21*k*cos(a)+v*.147]
 }
 mesh(o,grid(60,30,pt),felt)
 const brim=(u,v)=>[sin(u*TAU)*(1+v*.77),-.011+(.148*sin(u*TAU*2)+.066*cos(u*TAU*3))*v,cos(u*TAU)*(1+v*.88)]
 mesh(o,grid(68,10,brim),felt)
 curve(o,Array.from({length:61},(_,i)=>brim(i/60,1)),.024,gold,80)
 profile(o,navy,[[1.143,.061],[.979,.364]],1.09)
 line(o,.36,1.003,.03,gold,1.092)
 for(let i=0;i<14;i++){
  const u=i*.379,v=.236+(i%4)*.092
  let [x,y,z]=pt(u,v)
  const e=group(o,x,y,z)
  e.rotation.set(-.535,u*TAU,i,'YXZ')
  star(e,0,0,.01,.106+i%3*.03,gold)
 }
 oval(o,.752,2.225,.154,.129,.143,.133,gold)
}
function crown(o,pal){
 const {gold}=pal
 const velvet=weave('felt',0x912037)
 profile(o,velvet,[[.978,.085],[.949,.541],[.766,.844],[.277,.92],[.066,.913]],1.072)
 const shell=mat(0xffbc38,.3,.68,{side:T.DoubleSide})
 mesh(o,grid(112,7,(u,v)=>{
   let a=u*TAU,r=1.018+v*.216
   return [sin(a)*r,.027+v*(.476+.643*pow(1-abs(sin(a*4)),1.03)),cos(a)*r*1.056]
 }),shell)
 line(o,.09,1.04,.067,gold,1.061)
 line(o,.388,1.142,.036,gold,1.06)
 const gem=mat(0x179990,.14,.28)
 for(let i=0;i<8;i++){
  let a=i*TAU/8
  oval(o,sin(a)*1.237,1.15,cos(a)*1.311,.112,.109,.108,gold,17)
  let g=group(o,sin(a)*1.14,.652,cos(a)*1.197)
  g.rotation.y=a
  mesh(g,new T.OctahedronGeometry(.177),i%2?gem:mat(0xdc211e,.13,.205)).scale.set(.763,1.263,.663)
 }
}
function roundCap(g,m,trim){
 profile(g,m,[[.904,-.126],[1.019,-.128],[1.09,.059],[1.016,.387],[.868,.601],[.637,.752],[.317,.832],[.001,.851]],1.03)
 line(g,-.077,1.046,.073,trim||m,1.039)
}
function ears(o,p){
 const ink=weave('felt',0x454349),plush=weave('wool',0x807583),shell=weave('felt',0xf7988b)
 const iris=mat(0xbde794,.23,.19),dark=mat(0x101720,.197,.098)
 roundCap(o,ink,plush)
 for(let k of [-1,1]){
   const ear=group(o,.684*k,.393,-.019)
   ear.rotation.z=-k*.34
   oval(ear,0,.369,0,.443,.678,.294,ink,18)
   const side=(a,b)=>[
      (.313*(1-b**1.68)*sin(a*PI-PI*.5)-.025*b)*k,
      .169+.771*b+.065*sin(PI*a),
      -.3*sqrt(max(.002,1-((b*.745-.186)/.703)**2))+.098*(1-sin(PI*a))
   ]
   let q=mesh(ear,grid(15,14,side),shell)
   curve(ear,Array.from({length:19},(_,i)=>side(i/18,0)),.016,plush)
   const z=-.984
   oval(o,k*.398,.34,z,.139,.141,.041,iris,18)
   oval(o,k*.404,.344,z-.028,.056,.102,.023,dark,14)
   oval(o,k*.404-.034,.394,z-.05,.029,.032,.019,p.milk,10)
   for(let j=0;j<3;j++)curve(o,[[k*.49,.165-.059*j,-.953],[k*.714,.165-.082*j,-.839],[k*.931,.197-.118*j,-.598]],.0124,p.milk,9)
 }
 oval(o,0,.166,-1.081,.121,.076,.045,mat(0xf1a48b,.513),14)
 curve(o,[[-.189,.088,-1.067],[-.135,.058,-1.084],[0,.145,-1.09],[.135,.058,-1.084],[.189,.088,-1.067]],.019,dark)
}
function fishCap(o,p){
 const oil=weave('felt',0xfeb63f),rope=weave('straw',0xc99b57)
 profile(o,oil,[[1.493,-.328],[1.566,-.266],[1.257,-.024],[1.062,.058],[.958,.682],[.844,.776],[0,.811]],1.058)
 line(o,-.289,1.514,.043,p.tan,1.115)
 profile(o,p.navy,[[1.052,.122],[1.018,.302]],1.063)
 line(o,.116,1.059,.017,rope,1.078)
 line(o,.307,1.013,.013,p.milk,1.081)
 const badge=group(o,0,.4,-1.063)
 oval(badge,.073,0,0,.281,.118,.036,p.gold,17)
 const fin=cyl(badge,-.193,0,-.01,.158,.223,p.gold,3,0)
 fin.rotation.z=-PI/2;fin.scale.z=.23
 oval(badge,.212,.03,-.034,.028,.028,.017,p.navy,10)
 const bait=group(o,-.953,.361,-.349)
 bait.rotation.z=-.55
 oval(bait,0,.109,0,.092,.179,.092,0xe7412a,17)
 cyl(bait,0,.031,0,.087,.079,p.milk,14)
 cyl(bait,0,.209,0,.026,.359,p.graphite,9)
 line(bait,.043,.087,.007,p.gold)
 curve(bait,[[0,0,0],[0,-.169,0],[-.099,-.201,.011],[-.121,-.118,.067]],.016,p.gold)
}
function strawberry(o,p){
 const berry=weave('wool',0xff374b),dark=weave('felt',0xac2c4f),leaf=weave('felt',0x469246)
 roundCap(o,berry,dark)
 const r=rng(87)
 for(let j=0;j<4;j++){
    const y=.049+.183*j,d=[1.08,1.055,.998,.872][j]
    let n=[21,19,18,14][j]
    for(let i=0;i<n;i++){
      const a=TAU*(i+j*.437)/n
      let q=group(o,sin(a)*d,y+(r()-.5)*.053,cos(a)*d*1.032)
      q.rotation.y=a
      q.rotation.x=-j*.095
      oval(q,0,.001,-.003,.038,.073,.019,dark,9)
      oval(q,0,.004,.006,.026,.057,.016,p.milk,9)
    }
 }
 for(let i=0;i<7;i++){
   const q=group(o);q.rotation.y=TAU*i/7
   const form=(v,u)=>[(2*u-1)*.181*sin(v*PI),.884-.363*v*v-.062*abs(u-.5)*2+.041*sin(v*PI),.013+v]
   mesh(q,grid(17,5,form),leaf)
   curve(q,Array.from({length:9},(_,j)=>form(j/8,.5)),.016,0x69ac4b,9)
 }
 curve(o,[[0,.761,0],[-.054,1.141,.1],[-.23,1.171,.163]],.083,leaf)
 daisy(o,.272,.889,.017,p)
}
function fungus(o,p){
 const red=weave('felt',0xe3322d),lace=weave('felt',0xffeaba)
 profile(o,lace,[[.89,-.159],[1.046,-.124],[1.091,.153],[1.34,.1],[1.619,-.059],[1.669,-.031]],1)
 profile(o,red,[[1.65,-.053],[1.7,.042],[1.637,.231],[1.404,.507],[1.111,.74],[.716,.936],[.376,1.035],[.001,1.077]],1)
 line(o,.004,1.673,.04,lace)
 const random=rng(6)
 for(let j=0;j<4;j++)for(let i=0;i<[13,10,7,4][j];i++){
   let a=TAU*(i+.386*j)/[13,10,7,4][j],r=[1.603,1.343,.963,.453][j]
   let q=group(o,r*sin(a),[.275,.56,.821,1.02][j],r*cos(a))
   q.rotation.y=a
   const k=.115+random()*.086
   oval(q,0,0,0,k,.024,k*.91,p.milk,17).rotation.x=[.718,.594,.471,.293][j]
 }
 for(let j=0;j<32;j++){
   const q=group(o);q.rotation.y=TAU*j/32
   curve(q,[[0,.033,1.047],[0,.061,1.23],[0,-.083,1.611]],.014,p.milk,6)
 }
}
function frog(o,p){
 const moss=weave('wool',0x80de77),belly=weave('wool',0xceef88),obs=mat(0x231427,.174)
 roundCap(o,moss,belly)
 for(let k of [-1,1]){
  const q=group(o,k*.51,.695,-.417)
  oval(q,0,0,0,.403,.391,.389,moss,23)
  oval(q,0,.008,-.171,.31,.301,.31,p.milk,22)
  oval(q,-k*.028,0,-.359,.197,.207,.166,obs,25)
  oval(q,-k*.063,.069,-.515,.058,.058,.048,p.milk,15)
  oval(o,k*.597,.234,-.91,.137,.079,.033,mat(0xff9f79),15).rotation.y=-k*.585
  oval(o,k*.115,.351,-1.054,.024,.037,.018,obs,9)
 }
 curve(o,[[-.375,.252,-1.004],[-.127,.164,-1.091],[.14,.172,-1.089],[.393,.258,-1.011]],.031,obs)
}
function croissant(o,p){
 const cream=weave('felt',0xfffffb),blue=mat(0x35689a)
 profile(o,cream,[[.891,-.137],[1.053,-.136],[1.066,.591],[.916,.84],[.19,.97],[0,1.25]],1.013)
 line(o,-.043,1.057,.043,blue)
 for(let j=0;j<9;j++){
   let u=TAU*j/9
   oval(o,.754*sin(u),.768+.083*cos(j*2),.792*cos(u),.544,.538+(j%2)*.149,.51,cream,17)
 }
 oval(o,0,.951,.027,.779,.51,.808,cream,22)
 const mark=group(o,.011,.25,-1.063)
 for(let k of [-1,1])rod(mark,[-k*.202,-.129,0],[k*.191,.171,0],.022,p.gold,7)
 oval(mark,-.183,.168,-.027,.068,.098,.027,p.gold,12).rotation.z=.869
 ring(mark,.195,.167,-.014,.077,.017,p.gold,12)
}
export function modelHat(n){
 const o=group()
 const pal={
  gold:mat(0xffc655,.314,.706),
  navy:mat(0x132338,.522,.142,{side:T.DoubleSide}),
  milk:mat(0xfffadb,.611,.067),graphite:mat(0x221f26,.414,.051),
  yellow:mat(0xffb70e,.36,.076),tan:mat(0xd8a462,.72,.02)
 }
 switch(n){
  case 1:beanie(o,pal);break
  case 2:sailor(o,pal,true);break
  case 3:boater(o,pal);break
  case 4:helmet(o,pal);break
  case 5:duck(o,pal);break
  case 6:aviator(o,pal);break
  case 7:sailor(o,pal,false);break
  case 8:pirate(o,pal);break
  case 9:seedling(o,pal);break
  case 10:wizard(o,pal);break
  case 11:crown(o,pal);break
  case 12:ears(o,pal);break
  case 13:fishCap(o,pal);break
  case 14:strawberry(o,pal);break
  case 15:fungus(o,pal);break
  case 16:frog(o,pal);break
  case 17:croissant(o,pal);break
 }
 const animate=n>=18?prizeHat(o,n,pal,{weave,line,peak,profile}):null
 pack(o)
 animate?.()
 return o
}
const fit=[
 [.16,-.068,.063,-.005],
 [158,-12,123,.068],
 [217,-29,175,.052],
 [196,-48,146,.044],
 [178,-22,129,.029],
 [.097,-.061,.041,-.066]
]
export function wear(actor,n){
 if(!actor||actor.hatId===n)return
 actor.hatId=n
 if(actor.hat){dispose(actor.hat);actor.hat=null}
 if(actor.crest)actor.crest.visible=!n
 if(!n)return
 const b=actor.b
 const hat=actor.hat=modelHat(n)
 actor.head.add(hat)
 const [y,z,r,angle]=fit[b]
 hat.position.set(0,y+(n===3||n===10||n===13?r*(n===13?.104:.065):0),z)
 hat.scale.set(r,r*(b>=1&&b<=4?1.061:1),r*(b===0?1.064:b===5?1.164:1.104))
 hat.rotation.set(angle,0,n===1?.089:n===11?-.092:0)
}
