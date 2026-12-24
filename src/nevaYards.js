import {scenery} from './worldProps'
import * as T from 'three'
import {C,flat,group,mat,mix,PI,rng,TAU} from './geo'
import {smooth,tile} from './details'
import {Panorama,coords,district} from './nevaMesh'
import {WALK} from './nevaPlan'
import {instances} from './canopy'
import {centred,scuff} from './nevaSigns'

const iron=0x273839,cream=0xefe0b9,jade=0x356256,oak=0xa67648,rope=0xbba776
const snippets=[
 ['СУББОТНИК','В субботу в десять','убираем наш двор','Приносите перчатки','Старшая по дому'],
 ['Соседи!','Ключи с якорем','нашлись у качелей.','Спросить у вахтёра','из второй парадной'],
 ['УРОКИ ПЕНИЯ','Гаммы и свист','Дикция, трели','Группы по 4 птицы','Дом 16, кв. 9'],
 ['ВНИМАНИЕ','Кот, который сидит','на ступеньках, СЫТ!','Не верьте ему!','Жильцы дома № 17'],
 ['КРЫЖОВНИК','Отдам саженцы','смородины и мяты','в хорошие руки','Второй этаж'],
 ['ТРЕБУЕТСЯ','Смотритель маяка','Ночные смены','Оформление в порту','Пристань № 6'],
 ['РОЗЫСК!','Из кухни исчезла','селёдка с луком','Свидетелей ждут','на чердаке'],
 ['ДЖАЗ','Концерт во дворе','в субботу','Начало в 19.00','Вход свободный'],
 ['СДАМ ГНЕЗДО','Вид на канал','Тихие соседи','Два спальных места','Обращаться к сороке'],
 ['ЯРМАРКА','Книги, винил,','пишущие машинки','Каждое воскресенье','Рыбный рынок'],
 ['СОБРАНИЕ','Просьба к жильцам','проголосовать','за ремонт кровли','ТСЖ «Перо»'],
 ['СОСЕДЯМ','Хватит складывать','хлеб за трубой!','Он потом размокает.','Ваш дворник']
]
function bulletinTexture(){
 const paper=['#f7edc7','#d6dee2','#efd69b','#fff9ee','#deada2','#c6ddcf']
 const map=tile('neva/courtyard/notices',(c,W,H)=>{
  const next=rng(513)
  for(let k=0;k<4;k++){
   c.save();c.translate(k%2*1024,(k>>1)*512)
   c.fillStyle=['#31574f','#704630','#283a42','#4b5150'][k]
   c.fillRect(0,0,1024,512)
   c.strokeStyle='#d2b780';c.lineWidth=3
   c.strokeRect(11,11,1002,490)
   centred(c,['ДОМОВАЯ ДОСКА','ДЛЯ ЖИТЕЛЕЙ ДОМА','ОБЪЯВЛЕНИЯ','СОСЕДЯМ'][k],526,48,634,45,'#efeacf','Georgia','bold',true)
   for(let j=0;j<16;j++){
    let x=63+next()*827,y=117+next()*212
    c.save();c.translate(x,y);c.rotate(next()*.219-.109)
    c.fillStyle=paper[j%6];c.fillRect(-20,-21,112+next()*48,129+next()*61)
    c.fillStyle='rgba(21,33,38,.43)'
    for(let i=0;i<11;i++)c.fillRect(-7,i*11-7,68+next()*27,4)
    c.restore()
   }
   for(let j=0;j<4;j++){
    let r=snippets[(j+3*k)%snippets.length]
    let x=161+j*229+next()*16,y=250+next()*43
    c.save();c.translate(x,y);c.rotate((next()-.5)*.184)
    c.fillStyle='#1a13127d';c.fillRect(-111,-138,218,307)
    c.fillStyle=paper[(k+j*2)%6];c.fillRect(-108,-141,216,274)
    let ink=j===2?'#851815':'#232428'
    c.strokeStyle=ink;c.lineWidth=2;c.strokeRect(-100,-134,200,251)
    centred(c,r[0],0,-92,179,30,ink,'Arial','bold')
    c.fillStyle=ink;c.fillRect(-84,-62,168,3)
    for(let a=1;a<5;a++)centred(c,r[a],0,-68+33*a,187,22,ink,'Arial',a===4?'bold':'normal')
    centred(c,'•  •  •',0,94,138,17,ink,'Georgia')
    for(let a=0;a<8;a++){
     if(next()<.231)continue
     c.fillStyle=paper[(k+j*2)%6];c.fillRect(-108+27*a,131,26,51)
     c.fillStyle=ink;c.fillRect(-102+27*a,139,3,37);c.fillRect(-96+27*a,139,6,30)
    }
    c.fillStyle='#bc4226';c.beginPath();c.arc(0,-127,6,0,TAU);c.fill()
    c.restore()
   }
   scuff(c,1024,512,26*k,.119)
   c.restore()
  }
 },2048,1024)
 const paperM=mat(0xffffff,.773,.043,{map,vertexColors:true})
 paperM.userData.shadow=false
 return paperM
}
function board(q,m,x,z,yaw,k,h=4.786){
 const p=q.cloneAt(x,z,yaw*PI*.5)
 for(let s of [-1,1]){
  p.box(s*.618,WALK+(h-WALK)*.5,0,.049,h-WALK,.072,m.cast,iron)
  p.box(s*.618,WALK+.042,0,.196,.084,.214,m.cast,iron)
 }
 p.box(0,h,.032,1.538,.817,.106,m.wood,0x935f33)
 p.plane(0,h,.09,1.491,.761,m.notes,0xffffff,coords((k%2)*.5+.003,(1-(k>>1))*.5+.004,.494,.492))
 p.box(0,h+.429,.147,1.647,.033,.398,m.sheet,jade)
 p.box(0,h-.398,.096,1.542,.043,.061,m.cast,iron)
 for(let s of [-1,1]){
  p.box(s*.751,h,.089,.04,.792,.042,m.cast,iron)
  p.pole([s*.578,h+.255,.083],[s*.578,h+.418,.312],.016,m.cast,iron,5)
 }
}
function smallNotes(w,q,m){
 m.notes=bulletinTexture()
 board(q,m,-58.564,12.179,-1,0,4.618)
 board(q,m,-72.087,5.72,1,1,4.643)
 board(q,m,-14.465,2.686,1,2,4.948)
 board(q,m,-4.906,-11.661,-1,3,4.647)
 board(q,m,26.852,32.996,1,1)
 board(q,m,60.218,-3.291,-1,3)
 board(q,m,79.468,18.665,-1,2)
 board(q,m,3.869,84.241,1,0)
}
function planter(w,q,m,x,z,width,yaw,index,locations){
 const p=q.cloneAt(x,z,yaw*PI*.5)
 const h=WALK+.48,r=.327
 if(width===0){
  p.pole([0,WALK,0],[0,WALK+.111,0],.421,m.stone,0xa9a9a1,11,.432,true)
  p.pole([0,WALK+.111,0],[0,WALK+.196,0],.264,m.stone,0x8c8879,11,.174,true)
  p.pole([0,WALK+.186,0],[0,h+.01,0],.224,m.stone,0xc1b9a7,11,.473,true)
  p.pole([0,h-.029,0],[0,h+.048,0],.488,m.stone,0xccc5b2,11,.468,true)
  p.pole([0,h+.047,0],[0,h+.057,0],.399,m.plain,0x352918,11,.397,true)
  locations[index%locations.length].push({x,y:h+.06,z,sx:1.18,ry:index*.719})
  w.hit(x,WALK+.271,z,.757,.542,.757)
 }else{
  for(let i of [-1,1]){
   p.box((width*.5-.191)*i,WALK+.07,0,.164,.14,.655,m.cast,iron)
   p.box((width*.5-.031)*i,h-.173,0,.087,.442,.628,m.wood,oak)
   for(let j=0;j<3;j++)p.box(0,h-.326+j*.149,r*i,width,.141,.056,m.wood,0xe7b478,47)
   p.box(0,h+.046,.313*i,width+.062,.074,.1,m.wood,0xe5b483,47)
   for(let a of [-1,1])p.box(a*(width*.5-.139),h-.181,.366*i,.059,.438,.032,m.cast,iron)
  }
  p.floor(0,h,0,width-.074,.623,m.trim,0x4e3922)
  const count=Math.ceil(width/.54)
  for(let i=0;i<count;i++){
   const [x,,z]=p.point(width*((i+.5)/count-.5),0)
   locations[(index+(i%3?0:1))%locations.length].push({x,y:h,z,sx:.926,ry:index+i*.817})
  }
  let [u,,v]=p.point((width-.016)*.5,0,.338)
  w.hit(x,WALK+.287,z,Math.abs(x-u)*2,.574,Math.abs(z-v)*2)
 }
}
function flowers(w,q,m){
 const clusters=[[],[],[]]
 const set=[
  [-70.497,5.707,0],[-70.727,14.552,2.481,1],[-66.54,-3.371,0],[-59.613,18.285,0],
  [-60.179,-1.281,1.871,0],[-69.58,20.783,2.258,0],[-67.187,20.783,2.338,0],
  [-17.239,7.508,0],[-24.571,7.613,1.714,0],[-31.587,10.243,0],
  [-19.482,-12.938,2.281,0],[-22.413,-25.425,2.313,0],
  [3.917,14.083,0],[8.318,14.081,0],[-1.382,10.925,1.74,0],
  [13.416,9.031,0],[17.477,9.024,0],[24.371,8.721,2.416,1],
  [19.461,-7.973,2.441,0],[-1.308,-7.746,1.873,0],
  [1.931,30.499,1.951,1],[18.704,41.079,2.714,1],
  [-21.473,43.613,0],[-32.116,44.685,1.452,0],[-39.324,43.629,0],
  [-70.041,-15.117,1.711,0],[-65.115,-15.144,1.736,0],
  [40.217,19.628,2.317,1],[40.534,26.172,2.482,1],
  [40.489,-21.367,1.574,1],[40.174,-15.735,1.617,1],
  [59.724,36.829,0],[67.448,39.512,2.177,0],
  [77.413,18.016,0],[77.633,27.535,0],[17.911,90.739,0],
  [-73.718,-104.751,2.317,0],[1.986,-104.589,3.032,0],
  [38.183,-104.681,2.785,0],[78.146,-104.716,1.981,0]
 ]
 set.forEach(([x,z,width,yaw=0],i)=>planter(w,q,m,x,z,width,yaw,i,clusters))
 const roses=[],flowers=[],pots=[]
 for(let [index,list] of clusters.entries())for(let place of list){
  let {x,y,z,sx,ry}=place
  const rose={x,y:y-.096,z,ry,sx:sx*.586,sy:sx*.764,sz:sx*.551,color:[0xfff2e9,0xe2eef5,0xfffae9][index]}
  if((roses.length+index)%3===1){
   flowers.push({x,y:y-.03,z,ry,sx:sx*.761,sy:sx*.947,sz:sx*.684})
  }
  if(index!==2||sx>1.13)roses.push(rose)
  else pots.push({x,y:y-.113,z,ry,sx:sx*1.04,sy:sx,sz:sx*1.11})
 }
 scenery(w,'Rose',roses,{distance:36,wind:.021,tag:'Розы'})
 scenery(w,'Wildflower',flowers,{distance:31,wind:.028,tag:'Цветы в горшках'})
 scenery(w,'Geranium',pots,{distance:43,wind:.012,tag:'Цветы во дворах'})
}
function laundry(w,q,m){
 // The top seam follows the actual piecewise-linear clothes line including
 // the sag. Breeze acts on the unsupported hem, never on the pegs.
 const cloth=mat(0xffffff,.932,.013,{vertexColors:true,side:T.DoubleSide})
 const time={value:0}
 cloth.onBeforeCompile=shader=>{
  shader.uniforms.washTime=time
  shader.vertexShader='uniform float washTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    float a=washTime*2.1+position.x*1.687+position.z*.91;
    float b=washTime*1.71-position.x*.313;
    transformed.z+=uv.y*(.117*sin(a)+.116*cos(b));
    transformed.x+=uv.y*.062*cos(a+.734*position.y);
    transformed.y+=uv.y*.051*sin(.873*a+b);
  `)
 }
 cloth.customProgramCacheKey=()=>'washing'
 const next=rng(745)
 const line=t=>{
  const v=k=>mix(12.342,12.047,k)-4*k*(1-k)*1.314
  const i=Math.floor(t*11)
  return mix(v(i/11),v((i+1)/11),t*11-i)
 }
 const material=[0xf6ede0,0xbdd7dc,0x9a5255,0xf7f5ea,0xe6c673,0x376882,0x26666f]
 for(let k=0;k<3;k++){
  let z=1.411+k*7.397
  let t=.069+next()*.096
  for(let i=0;i<14;i++){
   const size=.356+next()*.537,wide=i%5===0
   const span=(wide?1.421:size)/14.803
   if(t+span>.922)break
   if((i+2*k)%7===3){t+=span+.043;continue}
   let shade=C(material[(i+k*2)%material.length])
   const length=wide?1.226+next()*.441:size*1.291
   const steps=wide?14:8
   let seed=next()*TAU
   const at=(u,v)=>{
    const r=t+span*u
    return [-72.647+14.803*r+.074*v*v*Math.sin(seed+u*3),line(r)-length*v+.041*v*Math.cos(seed+u*7),
     z+1.223*r+v*(.108+.115*Math.sin(seed))+v*.071*Math.cos(seed+u*19)]
   }
   for(let u=0;u<steps;u++)for(let j=0;j<6;j++){
    const a=u/steps,b=j/6,c=(u+1)/steps,d=b+1/6
    const trim=j===5||(!wide&&j===1&&i%2)
    q.quad(cloth,trim?0xe4d5c1:shade,at(a,b),at(c,b),at(c,d),at(a,d),coords(a,b,1/steps,1/6),[.948,1,.853,.779])
   }
   for(let u of [.063,.937]){
    const [x,y,a]=at(u,0)
    q.box(x,y-.007,a,.019,.107,.036,m.wood,i%2?cream:0xc56033)
   }
   t+=span+.011+next()*.021
  }
 }
 w.tick(t=>time.value=t)
}
function bowls(q,m,x,z,shade){
 q.pole([x,WALK+.003,z],[x,WALK+.028,z],.171,m.cast,iron,14,.17,true)
 q.pole([x,WALK+.025,z],[x,WALK+.097,z],.172,m.sheet,shade,14,.122,true)
 q.pole([x,WALK+.095,z],[x,WALK+.102,z],.098,m.sheet,0x3d3125,14,.101,true)
 const next=rng(713)
 for(let k=0;k<19;k++){
  let a=next()*TAU,d=.079*next()
  q.box(x+d*Math.cos(a),WALK+.11,z+d*Math.sin(a),.024,.021,.019,m.trim,0x936134,15)
 }
}
function boxes(w,q,m,x,z,dir){
 const p=q.cloneAt(x,z,dir*PI*.5)
 for(let j=0;j<3;j++){
  const stack=j===1
  const a=p.cloneAt(j===2?.461:-.418,0,j===1?.13:j===2?-.179:0)
  const y=WALK+.181+(stack?.372:0)
  for(let s of [-1,1]){
   for(let k=0;k<3;k++){
    a.box(0,y+(k-1)*.117,s*.244,.738,.097,.021,m.wood,0xdab187)
    a.box(s*.378,y+(k-1)*.117,0,.024,.097,.521,m.wood,0xe2c08f)
   }
   for(let u of [-1,1])a.box(s*.341,y,u*.211,.057,.368,.055,m.wood,0xbb9369)
  }
  a.box(0,y-.161,0,.732,.029,.461,m.wood,oak,15)
  if(stack){
   const paper=cream
   for(let k=0;k<6;k++)a.box(0,y-.068+k*.043,0,.551,.042,.377,m.trim,k%2?0xaeb7b2:paper)
   for(let s of [-1,1])a.box(.114*s,y+.15,0,.016,.024,.382,m.cast,rope)
  }
 }
 const [u,,v]=p.point(-.418,0)
 const [a,,b]=p.point(.461,0)
 w.hit(u,WALK+.371,v,.748,.742,.552)
 w.hit(a,WALK+.184,b,.717,.368,.541)
}
function courtyard(w,q,m){
 bowls(q,m,-71.223,9.778,0xbb4445)
 bowls(q,m,-71.324,10.126,0x497980)
 bowls(q,m,2.04,40.681,0x7a8c8b)
 bowls(q,m,66.281,37.061,0x486888)
 const bikes=[[-72.286,10.913,1,0x698575],[-57.997,16.337,-1,0xc75837],[22.718,13.716,2,0x779f8e],[-27.172,5.064,0,0xa9cacc],[74.192,7.768,0,0xcacacc]]
 scenery(w,'BasketBike',bikes.map(([x,z,a,color],i)=>({x,y:WALK+.016,z,ry:a*PI*.5,rx:i%2?.078:-.097,color})),{distance:41,tag:'Велосипеды с корзиной'})
 for(let [x,z,a] of bikes){
  let p=q.cloneAt(x,z,a*PI*.5)
  for(let s of [-1,1]){
   const [u,,v]=p.point(s*.556,0,.023)
   w.darkenStreet(u,v,a%2?.246:.491,a%2?.491:.246,.591)
  }
  w.darkenStreet(x,z,1.791,1.284,.239)
 }
 boxes(w,q,m,-70.816,18.112,0)
 boxes(w,q,m,-59.671,19.949,0)
 boxes(w,q,m,64.187,36.189,0)
 boxes(w,q,m,73.645,45.636,0)
 boxes(w,q,m,18.419,44.813,0)
 boxes(w,q,m,-24.112,-12.993,0)
 boxes(w,q,m,11.161,-11.394,0)
}
export function yards(w,m){
 const q=new Panorama(),wash=new Panorama()
 smallNotes(w,q,m)
 flowers(w,q,m)
 courtyard(w,q,m)
 laundry(w,wash,m)
 q.flush(w.scene,{name:'Дворы и палисадники'})
 wash.flush(w.scene,{name:'Бельё на ветру',distance:74,w})
}
