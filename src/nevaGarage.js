import * as T from 'three'
import {PI,TAU,V,mat,tex,canvasTex,rng,group,rod,grid,mesh} from './geo'
import {Panorama,coords} from './nevaMesh'
import {school,posts} from './nevaCabSchool'
import {artist} from './avenue'

const {sin,cos,hypot,atan2,abs,min,max}=Math
const black=0x202c2f,deep=0x161a1c,yellow=0xf5ae34,red=0xb33928,cream=0xeedda9,white=0xe8edeb
const sage=0x52736d,chrome=0xadbabe,blue=0x418cbd
const tile=i=>coords(.002,.75-.25*i,.996,.246)

function print(){
 const map=tex('cab-dispatch',()=>canvasTex(1536,1024,(c,W,H)=>{
  const random=rng(2861)
  c.textAlign='center';c.textBaseline='middle'
  const ink='#112e32',honey='#ffb920',ivory='#ffeac7'
  const word=(x,y,n,width,font,text,color)=>{
   c.font='900 '+n+'px '+font
   c.fillStyle=color;c.fillText(text,x,y,width)
  }
  const chess=(x,y,n,m,w)=>{
   for(let i=0;i<n;i++)for(let j=0;j<m;j++)if((i+j)%2===0)c.fillRect(x+w*i,y+w*j,w+.64,w+.64)
  }
  c.fillStyle=honey;c.fillRect(0,0,W,256)
  c.fillStyle=ink
  chess(14,32,4,3,64);chess(1266,32,4,3,64)
  word(768,123,164,959,'Arial','ТАКСИ  •  СТАЯ',ink)
  c.fillStyle=ink;c.fillRect(0,256,W,256)
  word(768,367,151,1457,'Arial','АВТОДРОМ   № 8',honey)
  word(768,468,49,1336,'Arial','К Л У Б    Ф И Г У Р Н О Г О    В О Ж Д Е Н И Я',ivory)
  c.fillStyle=ivory;c.fillRect(0,512,W,256)
  word(768,579,72,1482,'Georgia','На крышу  Z    •    Ключ  E    •    Повтори свист',ink)
  word(768,688,66,1444,'Arial','ДРИФТ   X + A / D      •      ВОСЬМЁРКА   ←   30 м','#a83a25')
  c.fillStyle='#bc412d';c.fillRect(0,768,W,256)
  c.fillStyle=ivory;chess(16,816,5,3,54);chess(1250,816,5,3,54)
  word(768,892,126,906,'Arial','ВОСЬМЁРКА',ivory)
  for(let i=0;i<29374;i++){
   c.fillStyle=i%2?'#ffffff19':'#51352714'
   c.fillRect(random()*W,random()*H,.42+random()*5,random()*3.77)
  }
 }))
 return mat(0xfff8de,.468,.192,{map,emissive:0xffe6be,emissiveMap:map,emissiveIntensity:.286,vertexColors:true})
}
function cabShelter(w,p,m,sign,bulb){
 const x=-72.027,z=89.024
 const q=p.cloneAt(x,z)
 q.box(0,3.257,0,4.474,.102,1.638,m.stone,0x939d98)
 w.hit(x,3.252,z,4.474,.104,1.638)
 for(const i of [-1,1]){
  const t=q.cloneAt(i*2.091,0,i*PI/2)
  for(let j of [-1,1]){
   t.pole([j*.634,3.272,0],[j*.634,5.712,0],.066,m.cast,black,8)
   t.pole([j*.634,3.282,0],[j*.634,3.472,0],.122,m.cast,chrome,9,.106,true)
  }
  t.box(0,5.632,0,1.615,.196,.146,m.cast,sage)
  for(let y of [3.47,3.542,4.144,4.182])t.box(0,y,0,1.342,.037,.046,m.cast,black)
  for(let j=-4;j<=4;j++)t.box(j*.134,3.852,0,.019,.618,.022,m.cast,black)
  w.hit(x+i*2.091,4.477,z,.169,2.447,1.481)
 }
 q.box(0,4.562,-.669,4.156,2.34,.097,m.wood,sage)
 for(let j=-12;j<=12;j++){
  const col=j%3?0x436659:0x537765
  q.box(j*.156,4.586,-.598,.147,2.159,.062,m.wood,col)
 }
 w.hit(x,4.537,z-.661,4.151,2.341,.158)
 q.box(0,4.901,-.512,3.891,.809,.193,m.cast,black)
 q.plane(0,4.901,-.398,3.791,.677,sign,white,tile(2))
 q.box(0,5.685,-.042,4.674,.107,1.908,m.cast,black)
 q.box(0,5.75,-.042,4.722,.052,1.94,m.cast,yellow)
 for(let j=-10;j<=10;j++)q.box(j*.218,5.785,-.056,.036,.067,1.923,m.cast,chrome)
 q.box(0,5.908,.831,4.577,.769,.228,m.cast,black)
 q.plane(0,5.914,.965,4.473,.689,sign,white,tile(0))
 for(let i=0;i<2;i++)q.box((i-.5)*2.144,5.612,.366,1.698,.066,.171,bulb,white)
 w.hit(x,5.736,z-.024,4.675,.191,1.91)
 w.hit(x,5.961,z+.83,4.577,.663,.226)
 w.perch([x-2.27,6.304,z+.831],[x+2.27,6.304,z+.831],'Таксомоторная остановка')
 const seat=q.cloneAt(.462,-.178)
 for(let i of [-1,1]){
  const u=i*1.126
  seat.pole([u,3.314,.25],[u,3.846,-.178],.056,m.cast,black)
  seat.pole([u,3.314,-.217],[u,3.754,.283],.052,m.cast,black)
  seat.pole([u,3.734,-.245],[u,4.241,-.32],.039,m.cast,black)
  seat.box(u,3.818,.045,.089,.092,.553,m.cast,black)
 }
 for(let j=0;j<4;j++)seat.box(0,3.861,-.141+j*.124,2.884,.067,.117,m.wood,j%2?0xb67945:0x906039)
 for(let j=0;j<3;j++)seat.box(0,3.924+j*.128,-.19-.018*j,2.881,.122,.056,m.wood,0xb77942)
 w.hit(x+.461,3.824,z-.137,2.88,.141,.493)
 w.hit(x+.461,4.101,z-.399,2.88,.336,.067)
 const phone=q.cloneAt(-1.542,-.187)
 phone.box(0,3.767,0,.25,.911,.218,m.cast,black)
 phone.box(0,4.164,0,.57,.754,.439,m.cast,red)
 phone.box(0,4.336,.229,.331,.136,.024,m.cast,deep)
 for(let i=-1;i<2;i++)for(let j=0;j<4;j++)phone.box(i*.072+.028,4.194-.072*j,.242,.062,.062,.029,m.cast,chrome)
 phone.box(-.179,4.135,.268,.081,.345,.079,m.cast,black)
 for(let i of [-1,1])phone.box(-.179,4.136+i*.151,.278,.119,.1,.132,m.cast,black)
 for(let j=0;j<32;j++){
  const cord=k=>[-.092+.147*sin(k*.172),3.716+.349*cos(k*TAU/32),.253+.017*cos(k*2.716)]
  phone.pole(cord(j),cord(j+1),.01,m.cast,deep,5)
 }
 w.hit(x-1.542,4.164,z-.125,.563,.754,.469)
 // Raised yellow licence marks stop before the pedestrian path.
 for(let i=-5;i<5;i++){
  const at=x+.63+i*.651
  q.floor(at-x,3.069,4.993,.445,.087,m.paint,yellow)
  q.floor(at-x,3.069,2.712,.445,.078,m.paint,yellow)
 }
 for(const i of [-1,1])q.floor(.342+i*3.118,3.071,3.858,.086,2.367,m.paint,yellow)
}
function roadArt(){
 const map=tex('cab-bay',()=>canvasTex(1176,1496,(c,W,H)=>{
  const random=rng(99763)
  const [x,z]=school
  c.save()
  c.scale(W/25.227,H/32.544)
  c.translate(x+113.905,z-58.776)
  const stripe=(side,r,color,size,dash=[])=>{
   c.beginPath();c.arc(0,side*6.579,r,0,TAU)
   c.strokeStyle=color;c.lineWidth=size;c.setLineDash(dash);c.stroke()
  }
  for(const s of [-1,1]){
   c.globalAlpha=.88
   stripe(s,1.494,s===1?'#bd4a36':'#287c9d',.614)
   stripe(s,1.846,'#f8f2d6',.087)
   stripe(s,3.617,'#ffb943',.104,[.62,.243])
   stripe(s,9.740,'#faf1d1',.074,[1.491,.716])
   c.globalAlpha=.476
   stripe(s,6.579,'#ffc156',.079,[1.079,.382])
   for(let i=0;i<46;i++){
    c.save();c.translate((random()-.5)*1.473,(random()-.5)*.833)
    c.rotate(random()*.038)
    const r=4.657+random()*3.77
    c.globalAlpha=.192+random()*.415
    c.lineWidth=.072+random()*.111;c.strokeStyle='#1c1b1961'
    c.setLineDash([])
    const a=TAU*random()
    c.beginPath();c.arc(0,s*6.579,r,a,a+random()*3.072);c.stroke()
    c.restore()
   }
  }
  c.globalAlpha=.934
  for(let k=0;k<4;k++)for(let j=0;j<12;j++){
   c.fillStyle=(j+k)%2?'#131a1a':'#ffe19d'
   c.fillRect((k-2)*.411,(j-6)*.411,.414,.414)
  }
  for(const s of [-1,1]){
   c.save();c.translate(s*6.932,0);c.rotate(s*PI*.5)
   c.fillStyle='#ffc15f';c.textAlign='center';c.font='900 1.16px Arial'
   c.fillText('СТАРТ',0,.39,4.863)
   c.restore()
  }
  c.restore()
  for(let j=0;j<36843;j++)c.clearRect(random()*W,random()*H,.6+3*random(),.56+2*random())
 }))
 return mat(0xffffff,.873,.032,{map,transparent:true,opacity:.854,depthWrite:false,alphaTest:.016,vertexColors:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2})
}
function mark(w,p,m,i,light){
 const [x,z]=posts[i],q=p.cloneAt(x,z)
 const color=i?red:blue
 q.pole([0,3.198,0],[0,3.382,0],1.032,m.stone,0xcec5ad,28,.982,true)
 q.pole([0,3.375,0],[0,3.417,0],.991,m.trim,color,28,.993,true)
 for(let j=0;j<3;j++){
  const y=3.429+j*.227
  q.pole([0,y,0],[0,y+.224,0],.699,m.cast,deep,26,.684,true)
  for(let k=0;k<3;k++){
   const h=y+.024+k*.064
   q.pole([0,h,0],[0,h+.047,0],.707,m.trim,0x313135,26,.708)
  }
 }
 q.pole([0,4.093,0],[0,4.117,0],.479,m.cast,chrome,18,.392,true)
 q.pole([0,4.11,0],[0,6.636,0],.193,m.cast,black,14,.118,true)
 for(let j=0;j<7;j++){
  const y=4.172+j*.313
  q.pole([0,y,0],[0,y+.292,0],.198,m.trim,j%2?white:color,16,.201,true)
 }
 q.pole([0,6.281,0],[0,6.357,0],.308,m.cast,black,18,.298,true)
 q.pole([0,6.342,0],[0,6.732,0],.195,light,white,16,.203,true)
 for(let j=0;j<4;j++)q.pole([0,6.359+.099*j,0],[0,6.375+.099*j,0],.211,m.cast,color,16)
 q.pole([0,6.722,0],[0,6.781,0],.299,m.cast,black,18,.278,true)
 for(let j=-1;j<2;j++)q.box(j*.101,6.772,0,.028,.034,.433,m.cast,chrome)
 w.hit(x,3.322,z,1.711,.233,1.711)
 w.hit(x,3.744,z,1.183,.709,1.183)
 w.hit(x,5.431,z,.365,2.741,.365)
 w.perch([x-.238,6.788,z],[x+.238,6.788,z],'Маячок автодрома')
}
function circuit(w,p,m,sign,lamps){
 const [x,z]=school
 const floor=p.cloneAt(-101.292,75.048)
 floor.floor(0,3.205,0,25.227,32.544,m.asphalt,0xaba8ac)
 floor.floor(0,3.211,0,25.227,32.544,roadArt(),0xffffff,coords())
 const barrier=(at,n)=>{
  for(let j=0;j<n;j++){
   const u=(j-(n-1)*.5)*.894
   at.box(u,3.414,0,.876,.391,.399,m.trim,j%2?white:red)
   at.box(u,3.627,0,.796,.064,.272,m.cast,black)
   at.box(u,3.508,.201,.32,.073,.02,m.cast,cream)
  }
  const a=at.point(-.447*n,3.461),b=at.point(.447*n,3.461)
  w.hit((a[0]+b[0])/2,3.421,(a[2]+b[2])/2,abs(a[0]-b[0])+.388,.462,abs(a[2]-b[2])+.388)
 }
 for(let s of [-1,1]){
  barrier(p.cloneAt(x+s*10.214,z+s*15.662,s===1?PI:0),5)
  barrier(p.cloneAt(x-s*10.214,z+s*15.662,s===1?PI:0),5)
  barrier(p.cloneAt(-89.576,z+s*11.042,-PI/2),10)
 }
 const west=p.cloneAt(-115.024,z,PI/2)
 barrier(west,35)
 for(const i of [-1,1]){
  const pole=west.cloneAt(i*7.674,-.166)
  pole.pole([0,3.19,0],[0,8.077,0],.108,m.cast,deep,12,.071,true)
  pole.pole([0,3.37,0],[0,3.738,0],.213,m.cast,chrome,14,.137,true)
  pole.box(0,7.991,.067,1.752,.176,.261,m.cast,black)
  for(let j=-2;j<=2;j++)pole.box(j*.349,7.963,.24,.307,.157,.129,lamps[2],white)
 }
 west.box(0,5.761,-.134,15.711,2.829,.177,m.cast,black)
 west.plane(0,5.761,-.024,15.446,2.559,sign,white,tile(1))
 for(const h of [4.411,7.132])west.box(0,h,-.153,15.822,.095,.258,m.cast,yellow)
 w.hit(-115.157,5.761,z,.197,2.828,15.724)
 w.perch([-115.174,7.186,z-7.77],[-115.174,7.186,z+7.77],'Щит автодрома')
 for(let j=-15;j<=15;j++){
  const t=west.cloneAt(j*.972,-1.157)
  t.box(0,3.427,0,.914,.496,1.823,m.stone,0xb4aaaa)
  t.box(0,3.772,-.317,.917,.331,1.212,m.stone,0x918583)
  t.box(0,4.041,-.661,.917,.221,.576,m.stone,0x777d7c)
 }
 w.hit(-116.179,3.422,z,1.816,.471,30.178)
 w.hit(-116.501,3.78,z,1.186,.319,30.178)
 w.hit(-116.848,4.047,z,.538,.226,30.178)
 const arch=p.cloneAt(-89.631,z,PI/2)
 for(let i of [-1,1]){
  const l=6.429*i
  for(let j=0;j<2;j++)arch.pole([l,3.281,j*.471-.212],[l,6.673,j*.471-.212],.062,m.cast,black,8)
  for(let j=0;j<8;j++){
   const h=3.46+.387*j
   arch.pole([l,h,j%2?.243:-.2],[l,h+.387,j%2?-.2:.243],.027,m.cast,chrome,5)
  }
  w.hit(-89.61,4.998,z-l,.519,3.598,.133)
 }
 arch.box(0,6.786,.031,13.114,1.006,.442,m.cast,black)
 arch.plane(0,6.786,.272,6.344,.906,sign,white,tile(3))
 arch.cloneAt(0,0,PI).plane(0,6.786,.21,6.344,.906,sign,white,tile(3))
 for(let k of [-1,1])for(let j=0;j<9;j++){
  const u=k*(3.443+.336*j)
  arch.box(u,6.798,.027,.325,.916,.47,m.trim,j%2?black:yellow)
  arch.box(u,6.272,.017,.241,.039,.327,lamps[2],white)
 }
 w.hit(-89.6,6.786,z,.474,1.038,13.144)
 w.perch([-89.606,7.296,z-6.427],[-89.606,7.296,z+6.427],'Въезд на автодром')
 for(let i=0;i<2;i++)mark(w,p,m,i,lamps[i])
}
function trackCrew(w){
 const marshal=[-115.657,3.664,85.317],fan=[-116.126,3.945,64.538]
 const chief=artist(w,'marshal',marshal,PI*.5)
 const watcher=artist(w,'fan',fan,PI*.5)
 const flag=group(w.live)
 flag.name='Клетчатый флаг судьи'
 flag.visible=false
 rod(flag,[0,-.179,0],[0,.881,0],.0145,0x775033,9)
 rod(flag,[0,.823,0],[0,.884,0],.021,0xb99357,9,.014)
 const board=tex('marshal-checker',()=>canvasTex(512,320,c=>{
  for(let i=0;i<8;i++)for(let j=0;j<5;j++){
   c.fillStyle=(i+j)%2?'#ffffff':'#101b23';c.fillRect(64*i,64*j,64,64)
  }
  c.strokeStyle='#7d7a60';c.lineWidth=4;c.strokeRect(4,4,504,312)
 }))
 const cloth=grid(15,9,(u,v)=>[u*.723,.379+v*.451,0]),pos=cloth.attributes.position
 const material=mat(0xffffff,.683,.032,{map:board,side:T.DoubleSide})
 mesh(flag,cloth,material).castShadow=false
 const wrist=V(),grip=V(.018,.014,.066)
 const look=V()
 function hold(a,b){
  flag.visible=true
  b.getWorldPosition(wrist)
  flag.position.copy(wrist).add(grip)
 }
 let applause=0
 return (t,dt,p)=>{
  const d=hypot(p.x+115.911,p.y-4,p.z-75.047)
  flag.visible=false
  if(d>57){watcher.hide();chief.hide();return}
  const car=w.carAudio?.q
  const active=!!(car?.school||car?.pending&&abs(car.x+102)<18)
  const attention=active?1:d<22?.26:0
  applause+=(attention-applause)*(1-Math.exp(-dt*5.22))
  const wave=sin(t*(active?6.467:2.38))
  if(car&&active)look.set(car.x,car.y,car.z)
  else look.copy(p)
  const focus=point=>max(-.966,min(.966,atan2(point[2]-look.z,max(.1,look.x-point[0]))))
  chief(t,p,{yaw:focus(marshal),pitch:-.166,turn:applause*.174,lean:.077,
   right:[-.319-.196*applause,1.128+.456*applause+.214*wave*applause,.342,.978],
   left:[.212,1.017,.278,.537],hands:hold})
  const clap=.071+.274*(1-.66*applause)*(.5+.5*sin(t*16.178))
  watcher(t,p,{yaw:focus(fan),pitch:-.15,lean:.067,knee:.055,
   left:[clap,1.312,.372,applause],right:[-clap,1.326,.372,applause]})
  if(!flag.visible)return
  flag.rotation.set(.199+.161*applause,PI*.5,.342+.224*wave+.68*applause*wave,'YXZ')
  for(let j=0;j<10;j++)for(let i=0;i<16;i++){
   const u=i/15,v=j/9
   const ripple=sin(u*8.331-t*8.41+.792*v)
   pos.setXYZ(j*16+i,-u*(.686+.028*ripple),
    .379+v*.451-u*u*(.091-.054*ripple),u*(.084*ripple+applause*.193*sin(t*6.467-u*1.72)))
  }
  pos.needsUpdate=true
  cloth.computeVertexNormals()
 }
}
export function garage(w,m){
 const q=new Panorama()
 const sign=print()
 const lights=[0x55b9ff,0xff603a,0xffedb5].map(color=>mat(color,.281,.077,{emissive:color,emissiveIntensity:.538,vertexColors:true}))
 cabShelter(w,q,m,sign,lights[2])
 circuit(w,q,m,sign,lights)
 const team=trackCrew(w)
 q.flush(w.live,{name:'Автодром и стоянка у стадиона',w,distance:126})
 w.tick((t,d,s,p)=>{
  team(t,d,p)
  if(abs(p.x+98)>117||abs(p.z-80)>121)return
  const night=w.night||0,k=w.carAudio?.q?.school
  lights[2].emissiveIntensity=.309+1.529*night
  for(let i=0;i<2;i++){
   const pulse=sin(t*11.347+i*3.14)
   lights[i].emissiveIntensity=.533+.394*pulse+night*.827+(k?.[0]&&k[1]===i?2.153:0)
  }
 })
}
