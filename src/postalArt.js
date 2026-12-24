import * as T from 'three'
import {V,mix,tint,group,oval,box,rod,cyl,pipe,ring,ao,flat,pack,PI,TAU,rng,mat,mesh,grid,tex,canvasTex,plane} from './geo'
import {roofPosts,boxAt,targetHeight,arcAt} from './postalRules'
import {blueFeather} from './bruno'

const bronze=0xc7924d,blue=0x154276
const {sin,cos,max,min,hypot}=Math
export function paintLabel(key,width,height,paint,gloss=.56){
 let map=tex('print/'+key,()=>canvasTex(width,height,(c,W,H)=>{
   paint(c,W,H)
   const next=rng(94217)
   c.save()
   c.globalCompositeOperation='source-atop'
   for(let i=0;i<W*H*.119;i++){
    c.fillStyle=i%3?'#2215091c':'#ffe7c331'
    c.fillRect(next()*W,next()*H,next()*3,.51+next()*2)
   }
   c.restore()
 }))
 return mat(0xfffdf2,gloss,.063,{map,alphaTest:.172})
}
function shield(c,W,H){
  c.fillStyle='#173e69';c.fillRect(0,0,W,H)
  c.fillStyle=c.strokeStyle='#f0d4a1';c.lineWidth=5
  c.strokeRect(10,10,W-20,H-20)
  c.textAlign='center'
  c.lineWidth=9;c.lineJoin='round';c.lineCap='round'
  c.beginPath();c.moveTo(198,50);c.lineTo(317,79);c.lineTo(199,139);c.lineTo(223,88);c.closePath();c.stroke()
  c.beginPath();c.moveTo(223,88);c.lineTo(314,79);c.stroke()
  for(let a of [-1,1])for(let j=0;j<3;j++){c.beginPath();c.moveTo(256+a*88,63+22*j);c.lineTo(256+a*(188-j*21),63+22*j);c.stroke()}
  c.font='bold 66px Georgia';c.fillText('ПОЧТА',256,220)
  c.font='bold 29px Georgia';c.fillText('В О З Д У Ш Н А Я',256,267)
  c.fillRect(56,298,400,4)
  c.font='24px Georgia';c.fillText('ВЫЕМКА  ПИСЕМ',256,348)
  c.font='bold 45px Georgia';c.fillText('9:00    17:00',256,406)
  c.font='italic 23px Georgia';c.fillText('Выходной день — среда',256,449)
}
export function ironPost(w){
 const [x,y,z]=[-18.188,4.39,4.812]
 const b=group(w.live,x,y,z),edge=mat(0x244d72,.496,.26),gold=mat(bronze,.364,.461)
 const body=paintLabel('enamel',512,512,(c,W,H)=>{
  c.fillStyle='#143c68';c.fillRect(0,0,W,H)
  const n=rng(9474112)
  for(let j=0;j<780;j++){
    let x=n()*W,y=n()*H
    if(j<649){if(j%2)x=(j%4===1?1:W-2)+(n()-.5)*18;else y=(j%4===2?1:H-2)+(n()-.5)*18}
    c.fillStyle=j%3?'#99592f':'#d6b175'
    c.fillRect(x,y,n()*3.484,n()*6.317)
  }
 },.406)
 box(b,0,0,0,.719,.931,.396,body,.04)
 box(b,0,.479,0,.793,.068,.443,edge,.019)
 box(b,0,-.459,0,.767,.047,.412,edge,.011)
 box(b,0,.304,.192,.564,.146,.043,edge,.018)
 box(b,0,.299,.2141,.526,.091,.012,0x061623,.01)
 box(b,0,.371,.247,.617,.027,.154,body,.009).rotation.x=.222
 box(b,0,-.099,.204,.628,.625,.031,edge,.017)
 plane(b,0,-.1,.221,.555,.559,paintLabel('shipped',512,486,shield))
 for(let s of [-1,1]){
  for(let a of [-1,1])cyl(b,s*.294,-.095+a*.281,.22,.012,.013,gold,12).rotation.x=PI/2
  cyl(b,-.325,s*.236-.105,.199,.022,.103,gold,14)
 }
 cyl(b,.324,-.071,.204,.034,.032,gold).rotation.x=PI/2
 box(b,.324,-.071,.223,.009,.037,.004,0x301e12)
 const letter=group(b,-.081,.293,.24);letter.rotation.x=.46;letter.rotation.z=.044
 box(letter,0,0,.043,.228,.009,.172,0xf1dabb,.003)
 box(letter,.062,.006,.085,.055,.002,.039,0xc47c42)
 blueFeather(b,.07,.506,.021,.278,1.383)
 // A landing rod under the box for smaller birds.
 for(let a of [-1,1]){
  rod(b,[a*.27,-.646,-.18],[a*.27,-.488,.498],.013,edge)
  box(b,a*.27,-.646,-.18,.081,.131,.035,edge,.006)
 }
 rod(b,[-.42,-.488,.498],[.42,-.488,.498],.032,0x74492a)
 w.hit(x,y,z,.742,1.01,.419)
 w.perch([x-.402,y-.456,z+.498],[x+.402,y-.456,z+.498],'Почтовый ящик')
 w.perch([x-.294,y+.514,z+.084],[x+.294,y+.514,z+.084],'Крышка ящика')
 pack(b)
 return b
}
function mailHopper(w,i){
 const [name,p]=roofPosts[i],[x,y,z]=p,q=group(w.live,x,y,z)
 const enamel=mat(0x174a6b,.582,.137),wood=mat(0x81552f,.778),alloy=mat(0xc9b89e,.352,.377)
 const cork=paintLabel('aircloth',512,208,(c,W,H)=>{
   c.fillStyle='#a94c28';c.fillRect(0,0,W,H)
   for(let i=0;i<24;i++){
    c.fillStyle='#f2e4c5'
    c.beginPath();c.moveTo(i*24,0);c.lineTo(i*24-9,208);c.lineTo(i*24-3,208);c.lineTo(i*24+6,0);c.fill()
   }
   c.fillStyle='#f5d38c';c.fillRect(0,14,W,12);c.fillRect(0,H-26,W,12)
 })
 cork.side=T.DoubleSide
 const [low,hi]=[.206,targetHeight],r=.781
 cyl(q,0,low-.014,0,.597,.081,enamel,32)
 cyl(q,0,(low+hi)/2,0,.592,hi-low,cork,32,r,true)
 for(let j=0;j<8;j++){
    const a=TAU*j/8,s=sin(a),c=cos(a)
    rod(q,[.557*s,.012,.557*c],[r*s,hi,r*c],.016,alloy)
    cyl(q,.549*s,.023,.549*c,.069,.046,wood,11)
 }
 for(const [y,radius]of [[.192,.615],[.361,.649],[.798,.764],[hi,r]])ring(q,0,y,0,radius,.032,enamel,44).rotation.x=PI/2
 ring(q,0,hi+.006,0,r,.021,alloy,52).rotation.x=PI/2
 const label=paintLabel('circle'+i,256,164,(c,W,H)=>{
   c.fillStyle='#173648';c.fillRect(0,0,W,H);c.strokeStyle=c.fillStyle='#ffecbf'
   c.lineWidth=6;c.strokeRect(7,7,W-14,H-14)
   c.font='bold 41px Georgia';c.textAlign='center';c.fillText('ПОЧТА',128,61)
   c.font='bold 56px Georgia';c.fillText('№ '+(i+1),128,126)
 })
 for(let a=0;a<4;a++){
   let n=group(q);n.rotation.y=a*PI*.5
   plane(n,0,.528,.716,.425,.29,label).rotation.x=.259
 }
 ao(q,0,.009,0,2.652,2.652,.68);pack(q)
 const planeBox=group(q,0,.282,0);planeBox.rotation.y=-.37
 box(planeBox,0,0,0,.337,.111,.221,0xb07953,.009)
 box(planeBox,0,.058,0,.181,.007,.13,0xfff1cc,.002)
 box(planeBox,.045,.061,0,.012,.005,.228,0xe5c88d)
 w.hit(x,y+.457,z,1.328,.905,1.324)
 for(let s of [-1,1]){
  w.perch([x-.267,y+hi+.033,z+s*.755],[x+.267,y+hi+.033,z+s*.755],'Корзина почты')
  w.perch([x+s*.755,y+hi+.033,z-.267],[x+s*.755,y+hi+.033,z+.267],'Корзина почты')
 }
 return {q,parcel:planeBox,point:V(...p),label:name}
}
function glider(parent){
 const paper=group(parent)
 const head=[0,0,-.221],base=[0,-.049,.142],back=[0,0,.124]
 const parts=[...head,...base,...back]
 for(let a of [-1,1])parts.push(...head,...back,.181*a,.041,.176,...head,...base,.047*a,.01,.157)
 const shape=new T.BufferGeometry()
 shape.setAttribute('position',new T.Float32BufferAttribute(parts,3));shape.computeVertexNormals()
 mesh(paper,shape,mat(0xffeab9,.766,0,{side:T.DoubleSide}))
 for(let s of [-1,1])rod(paper,head,[s*.181,.041,.176],.0034,0xa4372b,6)
 box(paper,.063,.017,.113,.047,.005,.039,blue).rotation.z=.214
 pack(paper);paper.visible=false
 return paper
}
export function mailProps(w){
 const case0=ironPost(w),nodes=roofPosts.map((_,i)=>mailHopper(w,i))
 const dots=group(w.live)
 const paint=flat(0x8effc9)
 let route=Array.from({length:26},(_,i)=>oval(dots,0,0,0,.038,.038,.038,paint,6))
 const target=group(dots)
 for(let j=0;j<2;j++)ring(target,0,.054+j*.017,0,.096+j*.148,.018,paint,32).rotation.x=PI/2
 const flash=ring(w.live,0,0,0,.884,.018,flat(0xffd863),64)
 flash.rotation.x=PI/2;flash.visible=dots.visible=false
 const planes=nodes.map(()=>glider(w.live)),flight=nodes.map(()=>null),up=V()
 function toss(arc){flight[arc.i]=arc;planes[arc.i].visible=true}
 function pass(m,time){
   let [x,y,z]=m.b,p=m.a.slice(),duration=.69
   p[1]+=.21
   toss({i:m.i,origin:p,v:[(x-p[0])/duration,(y+.24-p[1])/duration+4.622*duration,(z-p[2])/duration],wind:[0,0],time,duration})
 }
 function draw(d,holder,pos,t,now,arc,hide){
  case0.visible=pos.distanceToSquared(case0.position)<58**2
  dots.visible=!!arc
  flash.visible=!hide&&holder>=0
  if(flash.visible)flash.position.fromArray(boxAt(holder)).y+=.097+.053*cos(t*4.133)
  for(let i=0;i<6;i++){
    const {q,point,parcel}=nodes[i]
    q.visible=holder===i||pos.distanceToSquared(point)<85**2
    parcel.visible=d.delivery[i]==='+'
    let path=flight[i]
    if(!path)continue
    const tt=min(path.duration,max(0,(now-path.time)*.001)),model=planes[i]
    if(tt>=path.duration){flight[i]=null;model.visible=false;continue}
    let delta=up.fromArray(arcAt(path,tt+.025))
    model.position.fromArray(arcAt(path,tt))
    model.lookAt(delta);model.rotateY(PI);model.rotateZ(.223*sin(7*tt))
  }
  if(arc){
   paint.color.setHex(arc.hit?0x61f5b8:arc.issue?0xff7d61:0xffda69)
   for(let i=0;i<route.length;i++){
    let len=arc.duration*(i+.11+(t*3.86%1))/route.length,dot=route[i]
    dot.position.fromArray(arcAt(arc,len))
    dot.scale.setScalar(.0027+min(.057,dot.position.distanceTo(pos)*.0052))
   }
   target.position.fromArray(arc.point)
  }
 }
 return {draw,toss,pass}
}
