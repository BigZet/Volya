// One block print, re-used by the local paper and all three weathered notices.
import * as T from 'three'
import {ao,block,box,C,cyl,flat,grid,group,mat,mesh,mix,oval,PI,pipe,plane,ring,rng,rod,TAU,tint,V} from './geo'
import {disk,grain,tile} from './details'

function portrait(c,x,y,w,h){
 let next=rng(94113)
 c.save();c.translate(x,y);c.scale(w/420,h/474)
 c.beginPath();c.rect(0,0,420,474);c.clip()
 let sky=c.createLinearGradient(0,0,303,471)
 sky.addColorStop(0,'#a0bcb8');sky.addColorStop(.7,'#e4cc94');sky.addColorStop(1,'#9f976f')
 c.fillStyle=sky;c.fillRect(0,0,420,474)
 for(let i=0;i<80;i++){
  let x=next()*461,y=next()*517,r=21+next()*61
  c.fillStyle=i%3?'#264d4745':'#f2dd9b65'
  c.beginPath();c.ellipse(x,y,r*.68,r,next()*PI,0,TAU);c.fill()
 }
 const fill=(path,col)=>{c.fillStyle=col;c.fill(new Path2D(path))}
 const line=(path,col,width)=>{c.lineWidth=width;c.strokeStyle=col;c.stroke(new Path2D(path))}
 // Tail and toes are behind the breast.
 fill('M217 226 Q301 302 375 462 Q317 423 187 259Z','#15426a')
 fill('M228 227 C288 261 338 333 389 445 Q356 432 225 289Z','#256b91')
 fill('M210 266 Q293 414 351 485 C320 462 252 405 191 277Z','#1e596b')
 line('M229 276 Q312 368 352 435','#6a9baf',3)
 fill('M-12 376 Q143 371 435 317 L438 341 C322 347 123 408 -15 401Z','#735236')
 line('M-12 383 Q178 368 425 326','#a47745',7)
 for(let i=0;i<45;i++){
  let x=next()*420,y=387-x*.119
  c.fillStyle='#37281975';c.fillRect(x,y+next()*12,1+next()*17,2)
 }
 for(let i=0;i<2;i++){
  const x=161+i*43,y=349-i*5
  c.save();c.translate(x,y)
  line('M16 -67 C7 -41 10 -14 0 -3','#4c524f',16)
  line('M16 -57 Q12 -16 -5 -2','#89876f',6)
  for(let a of [-1,0,1]){
   c.save();c.translate(a*7,0)
   line('M0 -6 C-6 3 -25 1 -19 17','#605c4f',8)
   line('M-19 15 Q-22 23 -12 25','#2f302c',4)
   c.restore()
  }
  c.restore()
 }
 fill('M145 118 C115 145 103 193 121 237 Q135 275 168 310 L157 323 Q179 321 195 312 Q227 322 249 299 L248 287 Q258 252 244 201 L218 116Z','#d99827')
 fill('M134 134 C100 177 124 254 169 283 C170 222 218 195 202 128Z','#f5c341')
 fill('M126 118 C136 169 195 153 216 132 L239 161 L216 69Z','#deb449')
 for(let j=0;j<121;j++){
  let x=124+next()*81,y=156+next()*105
  if(x<120+(y-188)*.53)continue
  c.strokeStyle=j%3===1?'#a06d2044':'#ffde8091';c.lineWidth=1.4
  c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+3,y+7,x+7,y+8);c.stroke()
 }
 fill('M186 152 C207 119 253 155 270 191 Q302 260 316 324 C280 317 253 297 222 271 C202 252 170 204 186 152Z','#176589')
 fill('M191 161 Q214 124 248 170 C263 198 261 220 267 262 Q207 226 191 161Z','#348ea2')
 for(let j=0;j<5;j++){
  let x=273-j*8,y=211+j*8
  c.save();c.translate(x,y);c.rotate(-.438)
  fill('M-4 0 C8 17 14 65 4 128 C-8 123 -13 33 -4 0',j%2?'#224766':'#1b5e80')
  line('M-1 6 Q8 68 4 120','#4d8b9c',1.5)
  c.restore()
 }
 for(let j=0;j<6;j++)for(let i=0;i<5;i++){
  let x=198+j*5+i*11,y=158+j*11+i*3
  c.save();c.translate(x,y);c.rotate(-.43)
  fill('M-8 0 Q-12 26 1 28 Q12 22 7 0',j%2?'#1d698d':'#247e96')
  line('M-7 8 Q-4 30 5 23','#63a8aa',1.2)
  c.restore()
 }
 fill('M83 101 C67 78 84 41 129 35 C184 24 217 66 222 111 L231 149 Q210 133 184 126 C151 129 109 133 83 101Z','#1c728e')
 fill('M81 89 C77 55 116 25 164 39 C127 50 97 71 95 92Z','#398473')
 fill('M86 84 C98 49 145 46 170 79 L189 108 Q175 132 144 132 C117 130 95 116 86 84Z','#e8ddbb')
 fill('M99 97 Q138 124 166 131 C163 143 148 162 130 164 L112 147Z','#202c2b')
 fill('M92 82 C59 80 36 125 77 162 C65 140 85 118 112 115 Q111 91 92 82Z','#1b2529')
 fill('M111 112 Q110 138 87 142 Q117 156 123 124Z','#303532')
 line('M79 92 C58 105 62 132 67 140','#87938b',3)
 for(let j=0;j<4;j++)line('M110 '+(93+j*5)+' Q122 '+(108+j*5)+' 149 '+(96+j*6)+' Q159 '+(90+j*6)+' 166 '+(104+j*5),'#30332d',1.83)
 for(let [r,col] of [[12,'#3f4944'],[9,'#e5c76f'],[6,'#212725']]){
  c.fillStyle=col;c.beginPath();c.arc(134,80,r,0,TAU);c.fill()
 }
 c.fillStyle='white';c.fillRect(130,76,3.4,3.4)
 c.save();c.translate(214,325);c.rotate(.17)
 c.fillStyle='#ab2620';c.fillRect(-13,-10,26,21)
 c.fillStyle='#fff4d1';c.textAlign='center';c.font='bold 14px Arial';c.fillText('17',0,6)
 c.restore()
 c.restore()
}
function letter(c,text,x,y,font,col='#302722',align='left',width=840){
 c.textAlign=align;c.font=font;c.fillStyle=col;c.fillText(text,x,y,width)
}
function press(c,W,H){
 const k='#292921'
 c.fillStyle=k;c.fillRect(28,31,W-56,4)
 letter(c,'Вечерняя Нева',W*.5,104,'bold italic 68px Georgia',k,'center')
 c.fillRect(28,121,W-56,3);c.fillRect(28,129,W-56,1)
 letter(c,'ГОРОДСКИЕ НОВОСТИ',38,161,'bold 20px Arial',k)
 letter(c,'19 ИЮЛЯ   •   ВЫПУСК  112',W-39,161,'bold 18px Arial',k,'right')
 c.fillRect(29,177,W-58,6)
 letter(c,'После грозы пропал ара',W*.5,255,'bold 64px Georgia',k,'center',W-66)
 letter(c,'Вы видели Бруно?',W*.5,341,'bold 73px Georgia',k,'center',W-58)
 portrait(c,41,373,374,422)
 c.save()
 c.globalCompositeOperation='multiply'
 c.globalAlpha=.173;c.fillStyle='#c59d63';c.fillRect(41,373,374,422);c.restore()
 const lines=[
  'В ночь на пятницу порыв',
  'ветра распахнул окно.',
  'Сине-жёлтый ара вылетел',
  'на улицу и не вернулся.',
  '',
  'Семья ищет Бруно уже',
  'третьи сутки. Дворник',
  'слышал знакомый свист',
  'у старого почтамта.',
  '',
  'На лапе у Бруно красное',
  'кольцо с номером 17.'
 ]
 for(let i=0;i<lines.length;i++)letter(c,lines[i],438,397+i*34.4,i>9?'bold 26px Georgia':'25px Georgia',k,'left',290)
 c.fillStyle=k;c.fillRect(39,H-75,W-78,3)
 letter(c,'На снимке Бруно сидит у окна в своей комнате',W*.5,H-38,'italic 23px Georgia',k,'center',W-96)
 c.strokeStyle='#9d3930';c.lineWidth=4;c.beginPath();c.ellipse(594,760,163,49,-.043,0,TAU);c.stroke()
}
function handbill(c,W,H,stage){
 const ink='#2b2620'
 c.fillStyle='#a53f32';c.fillRect(23,23,W-46,96)
 letter(c,'П Р О П А Л',W*.5,98,'bold 81px Arial','#f5e4bf','center',W-72)
 letter(c,'АРА БРУНО',W*.5,192,'bold 72px Georgia',ink,'center')
 portrait(c,115,215,402,454)
 c.lineWidth=3;c.strokeStyle='#4e4233';c.strokeRect(112,212,408,460)
 letter(c,'КРАСНОЕ КОЛЬЦО № 17',W*.5,724,'bold 36px Arial',ink,'center')
 c.fillStyle=ink;c.fillRect(51,744,W-102,3)
 letter(c,['','Ищут на рыбном рынке','Видели у маяка','За рекой, у старого сада'][stage],W*.5,816,'italic bold 41px Georgia','#324671','center',W-68)
 for(let k=0;k<8;k++){
  c.fillStyle='#71543b';c.fillRect(21+k*74,861,1.2,46)
  letter(c,'БРУНО',28+k*74,886,'bold 14px Arial',ink,'left',61)
 }
 if(stage===3){
  c.save();c.translate(486,573);c.rotate(-.152)
  c.fillStyle='#e4d3a8';c.fillRect(-91,-84,196,143)
  c.lineWidth=3;c.strokeStyle='#72908a';c.beginPath();c.moveTo(-82,-22);c.bezierCurveTo(-43,7,16,-59,86,-1);c.stroke()
  c.lineWidth=2;c.strokeStyle='#595a37'
  for(let i=0;i<3;i++){
   c.beginPath();c.moveTo(-79+i*49,-32);c.lineTo(-51+i*49,-67);c.lineTo(-23+i*49,-32);c.stroke()
  }
  c.strokeStyle='#a33529';c.lineWidth=4;c.beginPath();c.ellipse(-4,-47,36,29,-.116,0,TAU);c.stroke()
  letter(c,'Сюда!',-54,41,'italic 27px Georgia','#8a3123')
  c.restore()
 }
}
export function brunoArt(stage=0){
 return tile('bruno/notice/'+stage,(c,W,H)=>{
  const next=rng(7838+stage)
  const g=c.createLinearGradient(0,0,W*.414,H)
  g.addColorStop(0,'#ccb68b');g.addColorStop(.11,'#ebd8af');g.addColorStop(.63,'#efdfbd');g.addColorStop(1,'#c7af81')
  c.fillStyle=g;c.fillRect(0,0,W,H)
  if(stage)handbill(c,W,H,stage)
  else press(c,W,H)
  for(let i=0;i<31;i++){
   const x=next()*W,y=next()*H,r=next()*57
   const fade=c.createRadialGradient(x,y,0,x,y,r+.1)
   fade.addColorStop(0,'#8b593321');fade.addColorStop(.8,'#61371912');fade.addColorStop(1,'#73351b00')
   c.fillStyle=fade;c.fillRect(x-r,y-r,r*2,r*2)
  }
  c.fillStyle='#97663642';c.fillRect(W*.5-1,0,6,H);c.fillRect(0,H*.493,W,4)
  c.fillStyle='#fff7e345';c.fillRect(W*.5+3,0,5,H);c.fillRect(0,H*.493+4,W,3)
  let p=c.getImageData(0,0,W,H)
  for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i+=4){
   let f=(next()-.5)*41+(next()>.985?47:0)+7*Math.sin((x+y)*PI*.667)
   p.data[i]+=f;p.data[i+1]+=f;p.data[i+2]+=f
   if(x<1+next()*7||y<1+next()*6||x>W-1-next()*7||y>H-2-next()*9)p.data[i+3]=0
  }
  c.putImageData(p,0,0)
 },stage?632:768,stage?911:884)
}
export function brunoNotice(g,m,x,y,z,stage=0,yaw=0){
 const p=group(g,x,y,z)
 p.rotation.y=yaw
 const w=stage?.77:.373,h=stage?1.111:.429
 const ink=mat(0xfffbec,.914,.009,{map:brunoArt(stage),alphaTest:.511,side:T.DoubleSide})
 const paper=grid(13,14,(u,v)=>{
  let curl=.289*Math.max(0,.231-v)**2+.156*Math.max(0,u-.719)**2
  return [(u-.5)*w,(v-.5)*h,h*(.0036*Math.sin(PI*u*3)+.006*(1-2*Math.abs(.5-v))+curl)]
 })
 mesh(p,paper,ink)
 for(let a of [-1,1]){
  disk(p,a*.396*w,.449*h,.012,w*.023,.018,m.antique,13)
  oval(p,a*.396*w,.449*h,.021,w*.018,w*.018,w*.011,a>0?0xbc4c32:m.jade,10)
 }
 return p
}
export function blueFeather(g,x,y,z,size=.248,angle=0){
 const map=tile('bruno/down',(c,W,H)=>{
  let next=rng(64723)
  const px=t=>W*(.481+.041*Math.sin(PI*t))
  let hue=c.createLinearGradient(0,H,0,0)
  hue.addColorStop(0,'#5e8295');hue.addColorStop(.19,'#2caebb')
  hue.addColorStop(.47,'#007eb7');hue.addColorStop(1,'#153b6c')
  for(let j=0;j<520;j++){
   let t=j/539,y=H*(1-t)
   for(let a of [-1,1]){
    let r=Math.sin(t*PI)**.731*(a>0?.461:.336)*W
    let d=r*(1-next()*.063)*(t>.411&&t<.422?.738:1)
    let tip=px(t)+a*d
    c.strokeStyle=j%4===1?'#9edeea':hue;c.lineWidth=.869+next()*1.713
    c.globalAlpha=j%4===1?.44:.93
    c.beginPath();c.moveTo(px(t),y)
    c.bezierCurveTo(px(t)+a*d*.271,y-r*.27,tip-a*d*.17,y-r*.567,tip,y-r*.851);c.stroke()
   }
  }
  c.globalAlpha=1;c.strokeStyle='#e6d3a2';c.lineWidth=3.4
  c.beginPath();for(let i=0;i<50;i++)c.lineTo(px(i/50),H*(1-i/50));c.stroke()
 },166,570)
 const p=group(g,x,y,z);p.rotation.y=angle
 const f=mat(0xfffef8,.573,.04,{map,side:T.DoubleSide,alphaTest:.18})
 mesh(p,grid(7,25,(u,v)=>{
  let dx=(u-.5)*.264*size
  return [dx+.126*size*v*v,.009+.048*size*Math.sin(v*PI)+Math.abs(dx)*.157,.5*size-v*size]
 }),f)
 pipe(p,[[0,.006,size*.612],[0,.009,size*.5],[.002,.013,size*.349]],.0015,0xe6d5ad,6,5)
 ao(p,0,.002,0,.216*size,size*.86,.47)
 return p
}
