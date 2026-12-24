import {birds} from './shared'
import {random32,clockOf,clockText,gridRef} from './escapeRules.js'
import {toast} from './ui'

const leaf='#234c48',blue='#21466a',carmine='#b33329',paper='#f6e6bc',dim='#656446'
const TAU=Math.PI*2
function stamp(c,id,x,y,tilt){
 const color=[blue,carmine,leaf][id]
 c.save()
 c.translate(x,y);c.rotate(tilt)
 c.lineCap='round';c.lineJoin='round'
 c.globalCompositeOperation='multiply'
 c.lineWidth=4;c.strokeStyle=c.fillStyle=color
 c.beginPath();c.roundRect(-152,-65,304,130,20);c.stroke()
 c.lineWidth=1.8;c.beginPath();c.roundRect(-144,-57,288,114,14);c.stroke()
 c.lineWidth=3
 const label=['БАЛКОН','ШАХТА','КУРЬЕР'][id]
 c.font='900 28px Manrope,Arial';c.textAlign='center'
 c.fillText(label,36,-8)
 c.font='700 21px Manrope,Arial';c.fillText('ОТКРЫТО',36,31)
 c.translate(-96,0)
 if(id===0){
  c.stroke(new Path2D('M-23 19V-25H23V19 M-30 32H30 M0-25V0M-30 0H30 M-30 32V0 M30 32V0 M-15 32V0 M15 32V0 M0 32V0'))
 }else if(id===1){
  c.beginPath();c.arc(0,0,33,0,TAU);c.stroke()
  for(let k=0;k<4;k++){
   c.rotate(Math.PI/2)
   c.fill(new Path2D('M-3-2 Q-25-19-6-27 C1-29 10-25 4-19 Q-1-11 2-4Z'))
  }
  c.beginPath();c.arc(0,0,4,0,TAU);c.fill()
 }else{
  c.stroke(new Path2D('M-26-14H26L29 26H-29Z M-14-7V-16Q-14-32 0-32Q14-32 14-16V-7 M-17 8H17M5-1L16 8L5 17'))
 }
 c.restore()
}
function image(src){
 return new Promise((resolve)=>{
  const pic=new Image()
  pic.onload=()=>resolve(pic);pic.onerror=()=>resolve(null)
  pic.src='art/'+src+'.webp'
 })
}
function seal(c,x,y,n){
 c.save();c.translate(x,y);c.rotate(-.14)
 c.strokeStyle=c.fillStyle=carmine
 c.globalCompositeOperation='multiply'
 for(const [r,w] of [[76,4],[69,1.6],[53,2.5]]){
  c.beginPath();c.arc(0,0,r,0,TAU);c.lineWidth=w;c.stroke()
 }
 for(let i=0;i<34;i++){
  c.rotate(TAU/34);c.fillRect(-1.6,58,3.2,5)
 }
 c.textAlign='center';c.font='bold 58px Georgia';c.fillText(n,0,19)
 c.restore()
}
function portrait(c,img,p,x,y){
 const b=p.bird
 c.save();c.translate(x,y)
 c.beginPath();c.arc(0,0,37,0,TAU);c.fillStyle=leaf;c.fill()
 c.beginPath();c.arc(0,0,33,0,TAU);c.clip()
 if(img){
  const step=img.width/(b?3:1),ox=b?(b%3)*step:0,oy=b>=3?step:0
  c.drawImage(img,ox,oy,step,step,-34,-34,68,68)
 }else{
  c.textAlign='center';c.fillStyle=paper;c.font='700 26px Manrope,Arial';c.fillText(birds[b].name[0],0,9)
 }
 c.restore()
}
function print(c,x,team,sky,flock,ara){
 const rng=random32(x.seed)
 function block(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
 function type(t,x,y,font,color=leaf,align='left',width=1600){
  c.textAlign=align;c.font=font;c.fillStyle=color;c.fillText(t,x,y,width)
 }
 const W=1840,H=1080
 block(0,0,W,H,'#102e2e')
 const back=c.createRadialGradient(511,116,44,540,188,1441)
 back.addColorStop(0,'#45665b');back.addColorStop(1,'#0c2829')
 block(0,0,W,H,back)
 for(let r=0;r<9300;r++)block(rng()*W,rng()*H,1+3*rng(),1.3,rng()>.5?'#faefcb15':'#0005')
 c.translate(W/2,H/2);c.rotate(-.018);c.translate(-W/2,-H/2)
 c.save()
 c.shadowColor='#021311d9';c.shadowOffsetX=10;c.shadowOffsetY=23;c.shadowBlur=39
 const page=c.createLinearGradient(75,60,1722,1078)
 page.addColorStop(0,'#eedbb4');page.addColorStop(.38,'#fbebc6')
 page.addColorStop(.61,'#e9d3a6');page.addColorStop(.86,'#ffedcb');page.addColorStop(1,'#ddc99e')
 block(60,60,1720,955,page)
 c.restore()
 block(88,88,1190,9,leaf)
 block(88,102,1190,3,leaf)
 type('НЕВСКАЯ ВОЗДУШНАЯ ПОЧТА',91,156,'900 30px Manrope,Arial',leaf)
 type('ПРОПУСК    /    НА ВСЮ СТАЮ',1269,155,'800 23px Manrope,Arial',carmine,'right')
 type('В один конец? Ещё чего!',87,253,'italic bold 73px Georgia',blue,'left',973)
 block(91,289,1200,428,'#ead2a6')
 if(sky){
  c.save()
  c.beginPath();c.rect(99,297,1184,412);c.clip()
  c.filter='sepia(0.31) saturate(.96) contrast(1.08)'
  c.drawImage(sky,99,207,1184,666)
  c.filter='none'
  const shade=c.createLinearGradient(0,462,0,711)
  shade.addColorStop(0,'#07203f00');shade.addColorStop(1,'#071d27bd')
  block(99,465,1184,248,shade)
  c.restore()
 }
 c.strokeStyle='#3c5f4d8f';c.lineWidth=2;c.strokeRect(91,289,1200,428)
 seal(c,1193,252,'17')
 type('САНКТ-ПЕТЕРБУРГ',131,660,'900 38px Manrope,Arial',sky?'#fff2d6':leaf)
 type('Дом смотрителя   →   Почтамт над каналом',131,691,'600 22px Manrope,Arial',sky?'#ffda88':dim)
 for(let [i,u] of [254,694,1127].entries())stamp(c,i,u,823,[-.065,.025,-.038][i])
 type('МАРШРУТ',100,938,'900 16px Manrope,Arial',dim)
 type(x.marks.map(gridRef).join('    →    '),100,976,'800 27px Manrope,Arial',leaf)
 type('ВРЕМЯ СИГНАЛА',459,938,'900 16px Manrope,Arial',dim)
 type(clockText(clockOf(x.seed).target).split(' · ').join(' ∶ '),459,976,'800 27px Manrope,Arial',leaf)
 type('ПРОВЕРЕНО',817,938,'900 16px Manrope,Arial',dim)
 type('Три пути из дома',817,976,'800 26px Manrope,Arial',leaf)
 type('Бруно',1200,970,'italic bold 44px Georgia',carmine,'center')
 c.save();c.setLineDash([8,7]);c.strokeStyle='#845132a6';c.lineWidth=2
 c.beginPath();c.moveTo(1336,62);c.lineTo(1336,1010);c.stroke();c.restore()
 for(let i=0;i<24;i++){
  c.fillStyle='#122e2c';c.beginPath();c.arc(1336,81+i*39.7,4.3,0,TAU);c.fill()
 }
 block(1380,89,357,104,carmine)
 type('БИЛЕТ',1406,157,'900 42px Manrope,Arial',paper)
 type('№17',1710,159,'bold 61px Georgia',paper,'right')
 type('ПАССАЖИРЫ',1381,248,'900 22px Manrope,Arial',blue)
 type(String(team.length).padStart(2,'0'),1735,248,'900 22px Manrope,Arial',blue,'right')
 for(let i=0;i<6;i++){
  const y=319+i*98
  block(1381,y-48,350,1,'#956f45a8')
  const p=team[i]
  if(!p)continue
  portrait(c,p.bird?flock:ara,p,1425,y)
  type(p.name,1485,y-2,'800 24px Manrope,Arial',leaf,'left',248)
  type(birds[p.bird].name,1485,y+28,'italic 22px Georgia',dim)
 }
 block(1381,861,350,2,'#956f45ab')
 type('Мест у окна',1383,917,'italic 28px Georgia',leaf)
 type('хватит всем.',1383,956,'italic 28px Georgia',leaf)
 c.save();c.translate(1678,932);c.rotate(.17);c.strokeStyle=carmine;c.lineWidth=4
 c.stroke(new Path2D('M-41 28 Q-28-20 -13-26 Q29-56 41-35 Q19 6 3 11 Q-17 21-33 16 M-47 36L27-30 M-14 6L4-16 M-5-6L17-6 M6-14V-25'))
 c.restore()
 for(let i=0;i<28500;i++){
  const light=rng()>.5
  block(62+1716*rng(),61+952*rng(),.68+2*rng(),.63+rng(),light?'#fff4e714':'#703b1913')
 }
}
export async function ticket(g,copy=false){
 const x=g.s?.escape
 if(!g.active||!x?.triple||g.s.zone||!g.darkroom?.saveParty)return
 const team=Array.from(g.players.values(),p=>({name:p.name,bird:p.bird})).slice(0,6)
 const [sky,flock,ara]=await Promise.all([image('escape-sky'),image('flock'),image('red')])
 if(g.dead||!g.active||g.s.zone)return
 const paper=document.createElement('canvas')
 paper.width=1840;paper.height=1080
 print(paper.getContext('2d'),x,team,sky,flock,ara)
 const blob=await new Promise(done=>paper.toBlob(done,'image/jpeg',.93))
 if(g.dead||!g.active||g.s.zone||!blob)return
 const saved=await g.darkroom.saveParty(blob,'Билет № 17 · Все три пути')
 if(saved&&g.active&&!g.dead)toast(copy?'Копия билета в альбоме на N.':'Все три выхода! В альбоме на N появился билет № 17.','book-image',3700)
 return saved
}
