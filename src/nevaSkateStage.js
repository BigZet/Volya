import * as T from 'three'
import {V,PI,TAU,grid,canvasTex,tex,mat,rng,mesh,group,rod,box,pack} from './geo'
import {WALK,rampLift} from './nevaPlan'
import {Panorama,coords} from './nevaMesh'
import {artist} from './avenue'
import {acts,beat,boardIds,lanes,stageAt,flightMs} from './nevaSkateRules'
const {abs,atan2,min,max,sin,cos,hypot}=Math
const teal='#47cdd5',gold='#ffbb47',light='#fff3c9',navy='#14303c',red='#cb4e35'
const black=0x1d3136,brass=0xc49b54,steel=0x577474,cream=0xe6dbab
const colors=[0xe76337,0x269da2]
const clip=(v,l=0,h=1)=>max(l,min(h,v))
const region=(x,y,w,h)=>coords(x/2048,1-(y+h)/1024,w/2048,h/1024)
const lanesUV=region(1,1,2046,424),badgeUV=region(1,444,576,576)
const spareUV=region(588,445,570,570),courseUV=region(1169,435,872,185)
const panelUV=region(1169,624,870,211),sideUV=region(1169,842,868,178)
function swallow(c,x,y,scale,color){
 c.save();c.translate(x,y);c.scale(scale,scale)
 c.fillStyle=color;c.beginPath();c.moveTo(-92,34)
 c.quadraticCurveTo(-56,16,-38,-9)
 c.bezierCurveTo(-52,-43,-69,-60,-107,-80)
 c.quadraticCurveTo(-17,-72,19,-29)
 c.quadraticCurveTo(54,-54,108,-43)
 c.quadraticCurveTo(68,-36,53,-16)
 c.lineTo(81,-11);c.quadraticCurveTo(96,-10,101,2)
 c.lineTo(118,7);c.lineTo(98,12)
 c.bezierCurveTo(80,34,32,12,-2,31)
 c.quadraticCurveTo(-44,66,-89,77)
 c.lineTo(-42,30);c.closePath();c.fill()
 c.restore()
}
function marks(){
 const map=tex('ramp-duet-chalk',()=>canvasTex(2048,1024,(c,W,H)=>{
  const random=rng(311614)
  c.textAlign='center';c.textBaseline='middle'
  const word=(x,y,val,width,px,color,font='Arial')=>{
   c.font='italic 900 '+px+'px '+font;c.fillStyle=color;c.fillText(val,x,y,width)
  }
  const line=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
  const ring=(x,y,r,w,color)=>{
   c.strokeStyle=color;c.lineWidth=w
   c.beginPath();c.arc(x,y,r,0,TAU);c.stroke()
  }
  for(const i of [0,1]){
   const y=108+210*i,v=i?red:'#167d89'
   line(0,y-87,2048,7,v);line(0,y+81,2048,7,v)
   line(0,y-76,2048,2,light);line(0,y+74,2048,2,light)
   for(let j=0;j<20;j++){
    if(j===9||j===10)continue
    line(j*106+1,y-3,36,6,light)
   }
   for(const s of [-1,1]){
    c.save();c.translate(1024,y);c.scale(s,1)
    for(let k=0;k<3;k++){
     const x=721+k*76
     c.fillStyle=k===2?light:v
     c.beginPath();c.moveTo(x,-58);c.lineTo(x+31,-58)
     c.lineTo(x+72,0);c.lineTo(x+31,58)
     c.lineTo(x,58);c.lineTo(x+42,0);c.closePath();c.fill()
    }
    for(let j=0;j<6;j++){
     line(969+9*j,-73,5,146,j%2?light:v)
    }
    c.restore()
   }
   line(971,y-75,106,150,v)
   ring(1024,y,47,3,light)
   word(1024,y+3,i?'01':'02',70,51,light)
  }
  // Worn enamel medallion. The flying swallow runs across the grain.
  c.save();c.translate(289,732)
  ring(0,0,265,14,navy);ring(0,0,245,6,navy)
  c.fillStyle=navy;c.beginPath();c.arc(0,0,232,0,TAU);c.fill()
  ring(0,0,217,5,light)
  c.save();c.beginPath();c.arc(0,0,214,0,TAU);c.clip()
  for(let i=0;i<5;i++){
   c.strokeStyle=i===1?teal:i===2?gold:red;c.lineWidth=13
   c.beginPath();c.moveTo(-234,18*i+3);c.quadraticCurveTo(-93,i*15+4,-33,1);c.stroke()
  }
  c.restore()
  c.rotate(-.166);swallow(c,1,-17,1.52,light)
  word(0,-153,'НЕВА',181,44,gold)
  word(0,138,'ШКОЛА СКЕЙТА',282,34,light)
  word(0,178,'1 9 8 7',128,26,teal)
  c.restore()
  ring(873,728,257,25,light);ring(873,728,208,11,red)
  for(let j=0;j<24;j++){
   const a=j*PI/12
   c.save();c.translate(873+216*cos(a),728+216*sin(a));c.rotate(a)
   line(0,-3,18,6,navy);c.restore()
  }
  c.fillStyle=red;c.beginPath();c.arc(873,728,191,0,TAU);c.fill()
  word(873,650,'ПРОКАТ',276,54,light)
  word(873,803,'НЕВА',215,56,light)
  line(1170,436,870,179,'#193d45')
  line(1170,440,870,9,'#66cfba')
  line(1170,602,870,9,gold)
  swallow(c,1291,533,.773,light)
  word(1701,504,'ВОЛНА  •  НЕВА',519,60,light)
  word(1701,568,'ПАРНЫЙ ПРОКАТ',521,44,gold)
  line(1170,626,868,207,red)
  line(1181,639,844,180,light)
  word(1600,699,'ПТИЧЬЯ ЛИГА',741,97,navy)
  word(1600,780,'С К Е Й Т - П А Р К',496,39,red)
  line(1170,844,867,173,navy)
  word(1611,899,'01    НЕВА    /    02    ВОЛНА',782,47,light)
  word(1611,965,'ПЕРЕД ВЫЛЕТОМ ОТТОЛКНИСЬ!',732,39,gold)
  for(let j=0;j<42168;j++){
   const x=random()*2048,y=random()*1024
   c.clearRect(x,y,.81+random()*3.2,.51+random()*2.2)
  }
 }))
 const paint=mat(0xffffff,.776,.02,{map,vertexColors:true,alphaTest:.351,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2})
 paint.userData.shadow=false
 return paint
}
function diagram(w,q,m,banner,lights){
 q.floor(-31,WALK+.012,19.5,20.391,4.234,banner,0xffffff,lanesUV)
 q.floor(-31,WALK+.015,29.52,4.772,4.772,banner,0xffffff,badgeUV)
 q.floor(-31,WALK+.014,25,1.838,1.838,banner,0xffffff,spareUV)
 for(const s of [-1,1]){
  const rail=q.cloneAt(-31,19.5,s>0?0:PI)
  rail.floor(11.873,WALK+.023,10*s,.11,4.845,m.paint,brass)
  for(const i of [0,1]){
   const z=lanes[i]-19.5
   for(let j=0;j<29;j++){
    const u=j/29,v=(j+1)/29
    const a=10.2+4*u,b=10.2+4*v
    const lo=WALK+.024+rampLift(u),hi=WALK+.024+rampLift(v)
    // Tapered lines follow the actual curved surface rather than a decal
    // hovering on the slope, so the tyres appear planted at bird height.
    const inset=1.018
    for(const dir of [-1,1]){
     const edge=s*z+dir*inset
     rail.quad(m.paint,colors[i],
      rail.point(a,lo,edge+.038),rail.point(b,hi,edge+.038),
      rail.point(b,hi,edge-.038),rail.point(a,lo,edge-.038))
    }
    if(j===24||j===26||j===28){
     rail.quad(m.paint,j===26?cream:colors[i],
      rail.point(a,lo,s*z+.917),rail.point(b,hi,s*z+.917),
      rail.point(b,hi,s*z-.917),rail.point(a,lo,s*z-.917))
    }
   }
   const strip=s*z
   rail.floor(9.547,WALK+.019,strip,.179,1.556,m.paint,black)
   for(let k=-4;k<=4;k++)rail.floor(9.547,WALK+.022,strip+k*.167,.094,.112,lights[i],0xffffff)
  }
  const frame=q.cloneAt(-31+s*5.49,16.638)
  frame.box(0,3.664,0,6.37,.602,.062,m.sheet,black)
  for(let j=-1;j<=1;j++){
   frame.plane(2.093*j,3.665,.041,2.025,.491,banner,0xffffff,j===0?courseUV:j===s?panelUV:sideUV)
   for(let e of [-1,1])frame.box(j*2.091+e*1.044,3.669,0,.043,.604,.102,m.cast,steel)
  }
  w.hit(-31+s*5.49,3.664,16.638,6.37,.602,.062)
 }
}
function timingBoard(w,q,m,banner,sun){
 const root=group(w.live,-31,6.357,16.141),f=q.cloneAt(-31,16.141)
 const width=5.978,height=1.429
 for(const side of [-1,1]){
  const x=side*2.194
  f.box(x,3.287,0,.673,.213,.623,m.fresh,0xa7a29a)
  f.box(x,3.429,0,.534,.068,.422,m.sheet,black)
  f.box(x,5.193,0,.148,3.457,.197,m.cast,steel)
  for(const s of [-1,1]){
   f.box(x+s*.141,5.21,0,.064,3.52,.234,m.sheet,black)
   f.box(x+s*.193,3.476,.112,.049,.043,.049,m.cast,brass)
   f.box(x+s*.193,3.476,-.112,.049,.043,.049,m.cast,brass)
  }
  for(let i=0;i<6;i++)f.box(x,3.564+i*.501,0,.338,.073,.237,m.sheet,steel)
  const rail=x+side*.917
  f.box(rail,6.33,0,.109,1.713,.44,m.cast,black)
  for(let i=0;i<3;i++)f.box(rail,5.806+i*.529,.237,.066,.358,.023,sun,0xffffff)
  w.hit(-31+x,4.451,16.141,.343,2.498,.263)
 }
 f.box(0,6.361,0,width+.177,height+.152,.37,m.cast,black)
 f.box(0,6.378,.172,width+.085,height+.047,.058,m.sheet,steel)
 f.box(0,5.474,.018,4.214,.172,.347,m.cast,steel)
 f.box(0,5.463,.193,3.411,.038,.045,m.sheet,brass)
 f.box(0,7.212,.031,6.585,.067,.632,m.sheet,black)
 f.box(0,7.169,.325,6.513,.16,.058,m.cast,steel)
 f.box(0,7.124,.341,6.472,.026,.057,m.cast,brass)
 const rear=q.cloneAt(-31,16.141,PI)
 rear.plane(0,6.368,.193,5.591,1.197,banner,0xffffff,courseUV)
 w.hit(-31,6.355,16.141,6.272,1.715,.437)
 w.perch(f.point(-3.168,7.246,0),f.point(3.168,7.246,0),'Табло у рампы')
 const map=canvasTex(852,206,()=>{}),c=map.image.getContext('2d')
 const board=new T.MeshBasicMaterial({map,toneMapped:false})
 mesh(root,new T.PlaneGeometry(width,height),board,0,.017,.213)
 root.name='Результаты парного проката'
 let old=''
 function draw(sk,q,k,now){
  const b=sk&&beat(sk,now)
  const seq=b?b.prelude?'go'+Math.ceil(-b.t*.001):b.i+' '+b.inAir+' '+b.final:''
  const hash=sk?seq+' '+sk.score+' '+sk.pairs+' '+sk.marks.length:'idle'
  if(old===hash)return
  old=hash
  c.fillStyle='#0b242a';c.fillRect(0,0,852,206)
  c.textAlign='center';c.textBaseline='middle'
  const word=(x,y,n,width,text,color)=>{
   c.font='900 '+n+'px Arial';c.fillStyle=color;c.fillText(text,x,y,width)
  }
  if(!sk){
   swallow(c,87,96,.624,gold)
   word(476,80,67,677,'ЛАСТОЧКА И ТЕНЬ',light)
   word(474,151,31,622,'ШКОЛА ПАРНОГО КАТАНИЯ',teal)
   c.fillStyle='#fea949';c.fillRect(32,34,6,138)
  }else if(!sk.start||b.prelude){
   word(426,75,47,762,!sk.start?'НУЖНА ВТОРАЯ ДОСКА':'ДО СТАРТА   '+Math.ceil(-b.t*.001),light)
   word(426,148,34,689,'01   НЕВА             02   ВОЛНА',teal)
  }else{
   const next=b.final?'ФИНИШ':b.inAir?'ВЫЛЕТ':'РАЗГОН'
   word(127,52,32,218,next,gold)
   word(127,128,64,218,(b.i+1)+' / 6',light)
   for(const [i,t] of [q,k].entries()){
    const y=61+i*89
    word(320,y,34,162,i?'ВОЛНА':'НЕВА',i?teal:gold)
    for(let j=0;j<acts;j++){
     const mark=t?.sk?.marks[j]
     c.fillStyle=mark===3?'#5ad497':mark===2?gold:mark===1?teal:mark===0?'#d3553e':'#254449'
     c.fillRect(411+j*37,y-19,28,38)
    }
    word(742,y,44,154,String(t?.sk?.score||0),light)
   }
  }
  c.fillStyle='#0d17193d'
  for(let y=2;y<206;y+=4)c.fillRect(0,y,852,1)
  for(let x=2;x<852;x+=4)c.fillRect(x,0,1,206)
  map.needsUpdate=true
 }
 draw()
 return {root,draw}
}
function benches(w,q,m,banner){
 for(const side of [-1,1]){
  const x=-31+side*6.272
  const p=q.cloneAt(x,15.891)
  p.box(0,3.294,0,5.499,.178,1.163,m.cast,black)
  for(let j=-2;j<=2;j++)p.box(0,3.431,j*.219,5.591,.114,.211,m.wood,j%2?0xa35e36:0x9a5635)
  for(let j=-1;j<=1;j++)p.box(j*2.587,3.425,.581,.067,.124,.116,m.cast,steel)
  w.hit(x,3.341,15.891,5.588,.286,1.119)
  const bench=p.cloneAt(side*1.323,-.237)
  for(let leg of [-1,1]){
   const a=.926*leg
   bench.box(a,3.712,0,.079,.455,.543,m.cast,steel)
   bench.box(a,4.153,-.265,.079,.668,.079,m.cast,steel)
  }
  for(let j=-1;j<=1;j++){
   bench.box(0,3.949,j*.172,2.431,.079,.152,m.wood,0xb86e38)
   bench.box(0,4.241+j*.161,-.277,2.431,.139,.081,m.wood,0xa76339)
  }
  w.hit(x+side*1.323,3.958,15.67,2.435,.095,.559)
  w.perch(bench.point(-1.183,4.471,-.277),bench.point(1.183,4.471,-.277),'Скамья у дорожки')
  bench.plane(0,4.255,-.232,1.932,.374,banner,0xffffff,side>0?panelUV:courseUV)
  // Two-ended free standing competition lights.
  const lamp=p.cloneAt(side*3.427,.161)
  lamp.box(0,3.311,0,.442,.222,.571,m.fresh,steel)
  lamp.pole([0,3.397,0],[0,6.658,0],.083,m.cast,steel,8,.056)
  lamp.box(0,6.328,0,1.076,.558,.242,m.cast,black)
  lamp.box(0,6.677,.093,1.176,.059,.443,m.cast,black)
  lamp.box(0,6.11,.019,1.183,.041,.333,m.cast,steel)
  w.hit(x+side*3.427,4.92,16.052,.174,3.447,.174)
  w.perch(lamp.point(-.54,6.709,.081),lamp.point(.54,6.709,.081),'Прожектор')
 }
}
function gallery(w){
 const spectators=[0,1].map(i=>{
  const x=i?-25.861:-36.126,z=15.985
  return {x,z,pose:artist(w,i?'skater':'coach',[x,3.493,z],i?-.226:.226),weight:0,yaw:0,pitch:0}
 })
 return (player,t,dt,duo,target,cheer)=>{
  for(let i=0;i<2;i++){
   const a=spectators[i]
   if(!player){a.pose.hide();continue}
   const x=target.x-a.x,z=target.z-a.z
   const goal=clip(atan2(x,max(.01,z))+(i?.226:-.226),-1.144,1.144)
   const pitch=clip(atan2(target.y-4.756,hypot(x,z)),-.716,.592)
   const weight=duo?.316+.687*cheer:.052
   const u=1-Math.exp(-dt*7.31)
   a.weight+=(weight-a.weight)*u;a.yaw+=(goal-a.yaw)*u;a.pitch+=(pitch-a.pitch)*u
   const clap=sin((i?17.22:15.046)*t+1.4)
   const wgt=a.weight
   const y=1.147+(i?.111*clap+.486:.184)*wgt
   const hand=.049+.158*(1+clap)
   const reach=.321+.084*wgt
   const lean=abs(clap)*wgt
   a.pose(t,player,{
    yaw:a.yaw,pitch:a.pitch,turn:a.yaw*.226,
    lean:.074+.062*wgt,knee:.057*lean,
    left:[hand,y,reach,wgt],right:[-hand,y+.019,reach,wgt]
   })
  }
 }
}
function pennant(w,side){
 const baseX=-31+side*6.298
 const knot=[baseX,5.553,15.393]
 const pole=group(w.live,...knot)
 rod(pole,[0,-2.059,0],[0,.417,0],.021,steel,7)
 rod(pole,[0,.352,0],[0,.478,0],.037,brass,9)
 pack(pole)
 const map=tex('neva pennant '+side,()=>canvasTex(377,240,(c,W,H)=>{
  c.fillStyle=side>0?'#1f8995':'#bd4736';c.fillRect(0,0,W,H)
  c.fillStyle=gold;c.fillRect(0,13,W,7);c.fillRect(0,H-20,W,7)
  swallow(c,173,116,1.263,light)
 }))
 const sheet=grid(15,9,(u,v)=>[u,.67*v,0])
 const cloth=mat(0xffffff,.893,0,{map,side:T.DoubleSide})
 const bit=mesh(pole,sheet,cloth)
 const pos=sheet.attributes.position
 bit.castShadow=false
 return (close,t,weight)=>{
  pole.visible=close
  if(!close)return
  for(let j=0;j<10;j++)for(let i=0;i<16;i++){
   const u=i/15,v=j/9
   const wave=sin(9*u-6.144*t+1.352*v)
   pos.setXYZ(16*j+i,u*side*(.942+.034*wave),
    -.347+.733*v-u*u*(.086+.059*sin(t*5.13-u*3.34)),
    u*(.141+.092*wave+.061*weight*sin(11*t-i*.152)))
  }
  pos.needsUpdate=true;sheet.computeVertexNormals()
 }
}
function streamer(w,i){
 // A short strip of cloth traces the arc of a successful lift for both
 // the riders and spectators. No per-frame geometry allocation.
 const geo=grid(23,1,(u,v)=>({p:[0,0,0],c:[.39+.61*u,.39+.61*u,.39+.61*u]}))
 const mat=new T.MeshBasicMaterial({color:i?0x61e5e9:0xffae5b,side:T.DoubleSide,transparent:true,opacity:.811,vertexColors:true,depthWrite:false})
 const ribbon=mesh(w.live,geo,mat)
 ribbon.visible=false;ribbon.frustumCulled=false
 const history=Array.from({length:24},()=>V())
 const a=geo.attributes.position
 let count=0,last=0
 return (q,now,show)=>{
  if(!q||!show||!q.sk?.start){
   ribbon.visible=false;count=0;return
  }
  const b=beat(q.sk,now)
  if(q.pumped!==b.i||!b.inAir){
   ribbon.visible=false;count=0;return
  }
  if(now-last>15){
   const p=history.shift()
   p.set(q.x-.311*sin(q.yaw),q.y+.056,q.z+(i?-.167:.167))
   history.push(p);count=min(24,count+1);last=now
  }
  if(count<3)return
  ribbon.visible=true
  mat.opacity=.776*clip(-b.until/149)*clip((flightMs+b.until)/209)
  for(let j=0;j<24;j++){
   const t=j/23,h=history[max(j,24-count)]
   const width=.043*t
   const dx=.051*sin(now*.0089-t*8.616)*(1-t)
   a.setXYZ(j,h.x+dx-width,h.y+.05*t,h.z+width)
   a.setXYZ(j+24,h.x+dx+width,h.y+.05*t,h.z-width)
  }
  a.needsUpdate=true
 }
}
export function skatingSchool(w,m){
 const q=new Panorama()
 const banner=marks()
 const sun=mat(0xffecc8,.403,.043,{emissive:0xffdb9c,emissiveIntensity:.546,vertexColors:true})
 const lights=colors.map(value=>mat(0xfff9d3,.45,0,{emissive:value,emissiveIntensity:.85,vertexColors:true}))
 diagram(w,q,m,banner,lights)
 benches(w,q,m,banner)
 const score=timingBoard(w,q,m,banner,sun)
 for(const s of [-1,1]){
  const x=-31+s*9.699
  for(let i=-1;i<=1;i++)for(let j of [-1,1]){
   const base=[x+i*.326,6.356+j*.139,16.188]
   q.pole(base,[base[0],base[1]-.061,base[2]+.066],.109,sun,0xffffff,8,.087,true)
  }
 }
 q.flush(w.live,{name:'Школа парного катания',w,distance:76})
 const clap=gallery(w),fly=[pennant(w,-1),pennant(w,1)],tails=[streamer(w,0),streamer(w,1)]
 let ovation=0,idle=false
 return {
  salute(t){ovation=t},
  frame(fleet,mine,now,dt,g){
   const p=g.flight.p,x=p.x+31,z=p.z-19.5
   const d2=x*x+z*z+(p.y-5)**2,t=g.t,cheer=clip(1-(now-ovation)/1791)
   if(d2>87*87){
    if(!idle){
     idle=true;score.root.visible=false;clap(null)
     for(let i=0;i<2;i++){fly[i](false);tails[i](null)}
    }
    return
   }
   idle=false
   const a=fleet[boardIds[0]],b=fleet[boardIds[1]]
   const target=a?.sk?a:b?.sk?b:mine?.kind==='deck'?mine:a?.owner?a:b?.owner?b:null
   const sk=target?.sk
   const state=sk?beat(sk,now):null
   score.root.visible=true
   score.draw(sk,a,b,now)
   const following=d2<39*39
   const phase=sk?.start?clip(1-abs(state.until-498)/458):0
   sun.emissiveIntensity=.569+.571*cheer+1.212*(w.night||0)
   for(let i=0;i<2;i++){
    fly[i](d2<59*59,t,cheer)
    tails[i](i?b:a,now,following)
    lights[i].emissiveIntensity=.512+3.281*phase+cheer*.516
   }
   if(!following){clap(null);return}
   clap(p,t,dt,!!target,target||p,max(cheer,state?.inAir?.73:0))
  }
 }
}
