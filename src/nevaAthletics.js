import * as T from 'three'
import {PI,TAU,C,rng,mat,flat,group,box,cyl,ring,oval,pack,V} from './geo'
import {tile} from './details'
import {Panorama,coords} from './nevaMesh'
import {streetProgram} from './nevaOcclusion'
import {centred,scuff} from './nevaSigns'
import {scenery} from './worldProps'
import {WALK} from './nevaPlan'

// Directional scuffs at the top of a ramp and dark wheel marks on concrete.
function wheels(ramp){
 const map=tile('neva/skate/worn'+ramp,(c,W,H)=>{
  const next=rng(38747)
  c.fillStyle='#ece8db';c.fillRect(0,0,W,H)
  c.lineCap='round'
  for(let i=0;i<86;i++){
   const x=next()*W,y=next()*H
   const r=71+next()*653,a=next()*TAU,b=a+.384+next()*.724
   for(let s of [-1,1]){
    c.strokeStyle='rgba(29,31,28,'+next()*.164+')'
    c.lineWidth=next()*3.746+1
    c.beginPath();c.arc(x,y,r+s*8,a,b);c.stroke()
   }
  }
  const trail=c.createLinearGradient(0,0,W,0)
  trail.addColorStop(0,'rgba(32,33,31,.071)')
  trail.addColorStop(.383,'rgba(56,59,54,.019)')
  trail.addColorStop(.912,'rgba(36,37,39,.104)')
  trail.addColorStop(.985,'rgba(32,36,40,.416)')
  trail.addColorStop(1,'rgba(35,39,42,.139)')
  if(ramp){c.fillStyle=trail;c.fillRect(0,0,W,H)}
  for(let i=0;i<454;i++){
   const x=next()*W,y=next()*H
   c.lineWidth=next()*3.78+.371
   c.strokeStyle=i%2?'rgba(226,215,194,.179)':'rgba(36,34,29,.163)'
   c.beginPath();c.moveTo(x,y)
   c.quadraticCurveTo(x+next()*41,y+next()*16-8,x+next()*147,y+next()*54-27)
   c.stroke()
  }
  for(let j=0;j<37;j++){
   c.save();c.translate(next()*W,next()*H);c.rotate(next()*TAU)
   for(let i=0;i<14;i++){
    c.fillStyle='rgba(42,37,33,'+next()*.161+')'
    c.fillRect(next()*84,next()*51,1+next()*11,1+next()*6)
   }
   c.restore()
  }
 },1024)
 map.anisotropy=8
 return map
}
function pavement(m,ramp){
 const material=m.fresh.clone()
 material.polygonOffset=true;material.polygonOffsetFactor=-1;material.polygonOffsetUnits=-2
 material.roughness=.672
 material.normalScale.multiplyScalar(.53)
 const scuff={value:wheels(ramp)}
 material.onBeforeCompile=shader=>{
  shader.uniforms.uWheels=scuff
  if(m.streetMap)streetProgram(shader,m.streetMap)
  shader.fragmentShader='uniform sampler2D uWheels;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   float strength=dot(diffuseColor.rgb,vec3(.281,.632,.087));
   vec3 stone=mix(vec3(.448,.451,.433),.223*diffuseColor.rgb+1.32*strength*vec3(.978,.94,.902),.527);
   vec3 marks=texture2D(uWheels,vMapUv*${ramp?'1.':'.423'}).rgb;
   diffuseColor.rgb=stone*marks;
  `)
 }
 material.customProgramCacheKey=()=>ramp?'Concrete/ramp':'Concrete/park'
 return material
}
function plaza(m){
 const map=tile('neva/skate/mats',(c,W,H)=>{
  const next=rng(184)
  const vals=[0x5e5a54,0x88665a,0x8c9796,0x819090,0xbcae9d,0xc4bdb5,0xe5dacc]
  const img=c.createImageData(W,H),p=img.data
  for(let i=0;i<W*H;i++){
   let tone=(next()*vals.length)|0
   let l=vals[tone],k=4*i
   let f=.43+next()*.34
   p[k]=Math.round(255*(1-f)+f*(l>>16))
   p[k+1]=Math.round(255*(1-f)+f*((l>>8)&255))
   p[k+2]=Math.round(255*(1-f)+f*(l&255))
   p[k+3]=255
  }
  c.putImageData(img,0,0)
  for(let i=0;i<7301;i++){
   c.fillStyle=i%3?'rgba(47,48,47,.253)':'rgba(239,230,219,.339)'
   const x=next()*W,y=next()*H,r=next()*3+.36
   c.fillRect(x,y,r,r*.77)
  }
  c.fillStyle='rgba(49,44,43,.526)'
  c.fillRect(0,0,1.65,H);c.fillRect(0,0,W,1.65)
  c.fillStyle='rgba(239,228,219,.39)'
  c.fillRect(1.65,0,1,H);c.fillRect(0,1.65,W,1)
 },512)
 map.anisotropy=8
 const material=mat(0xffffff,.788,.023,{map,bumpMap:map,bumpScale:.032,vertexColors:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
 material.userData.shadow=false
 material.userData.metres=1.102
 if(m.streetMap){
  material.onBeforeCompile=shader=>streetProgram(shader,m.streetMap)
  material.customProgramCacheKey=()=>'Rubber/granules'
 }
 return material
}
function stickerMap(){
 const map=tile('neva/park/stickers',(c,W,H)=>{
  let next=rng(5778)
  c.clearRect(0,0,W,H)
  const captions=['ЛЕТИ','ОХТА','БЕРЕГ','ВОЛЯ','ПЕТЕРБУРГ','КРЫЛЬЯ','ЛАСТОЧКА','СКЕЙТ','НЕВА','КЛЮВ']
  const colors=['#972f26','#3c7091','#e8c14e','#eb822e','#31978a','#73699c']
  for(let j=0;j<14;j++){
   c.save();c.translate((.06+.88*next())*W,(.17+.66*next())*H)
   c.rotate((next()-.5)*.819)
   const pad=.831+next()*.527
   c.scale(pad,pad)
   c.lineWidth=6;c.strokeStyle='#fff5d8';c.fillStyle=colors[j%6]
   c.beginPath()
   if(j%3)c.roundRect(-65,-23,130,46,6)
   else c.arc(0,0,57,0,TAU)
   c.fill();c.stroke()
   centred(c,captions[j%10],0,0,j%3?111:92,22,j%6===2?'#174259':'#ffefd7','Arial','900',false)
   if(j%3===0){
    centred(c,'★',0,-31,31,22,'#fffbd6','Arial','bold')
    c.fillStyle='#fffbd6';c.fillRect(-20,24,40,3)
   }
   c.restore()
  }
  c.globalCompositeOperation='source-atop'
  scuff(c,W,H,732,.279)
 },1024,512)
 map.anisotropy=8
 const matl=mat(0xffffff,.671,.092,{map,alphaTest:.361,vertexColors:true})
 matl.userData.shadow=false
 return matl
}
export function skateFinish(m){
 m.wear=pavement(m,false)
 m.ramp=pavement(m,true)
 m.granules=plaza(m)
 m.stickers=stickerMap()
}
function panelAtlas(){
 const map=tile('neva/skate/ad',(c,W,H)=>{
  let next=rng(968)
  const signs=[
   ['КАТИСЬ!','СВОБОДНЫЙ ЗАЕЗД','#265c60','#ffdd8d'],
   ['ЧЁРНЫЙ КОТ','КОМАНДА ДВОРА','#f0b345','#211e21'],
   ['БЕЛАЯ НОЧЬ','ЛЕТНИЙ КУБОК','#26364c','#b1cddd'],
   ['НЕВА','ШКОЛА СКЕЙТА','#a24935','#fff0ce']
  ]
  for(let k=0;k<4;k++){
   const [label,sub,bg,fg]=signs[k]
   c.save();c.translate(k%2*1024,Math.floor(k/2)*384)
   c.fillStyle=bg;c.fillRect(0,0,1024,384)
   c.save()
   c.beginPath();c.rect(0,0,1024,384);c.clip()
   for(let i=0;i<17;i++){
    let x=i*71-117
    c.beginPath();c.moveTo(x,374);c.lineTo(x+163,23);c.lineTo(x+197,23);c.lineTo(x+31,374)
    c.fillStyle='rgba(255,241,201,'+next()*.087+')';c.fill()
   }
   c.restore()
   c.strokeStyle=fg;c.lineWidth=5;c.strokeRect(18,18,988,348)
   centred(c,label,512,148,848,126,fg,'Arial','900',true)
   centred(c,sub,512,278,632,49,fg,'Arial','bold',true)
   scuff(c,1024,384,711+k,.241)
   c.restore()
  }
 },2048,768)
 map.anisotropy=8
 const poster=mat(0xffffff,.69,.039,{map,vertexColors:true})
 poster.userData.shadow=false
 return poster
}
export function barriers(w,m,q){
 const ads=panelAtlas()
 const p=q.cloneAt(-31,29.5)
 const top=WALK+.506
 for(let s of [-1,1]){
  const side=p.cloneAt(s*13.674,0,s*PI/2)
  for(let i=-1;i<=1;i++){
   let u=3.364*i
   let index=(i+1+(s>0?0:2))%4
   const face=side.cloneAt(u,.213,PI)
   face.plane(0,WALK+.926,.001,2.179,.862,ads,0xffffff,coords((index%2+.004)*.5,(1-Math.floor(index/2)+.007)*.5,.496,.493))
   for(let e of [-1,1]){
    side.box(u+e*1.141,WALK+.942,.249,.045,.936,.143,m.cast,0x314747)
    side.box(u,WALK+.926+e*.464,.245,2.346,.045,.15,m.cast,0x435759)
   }
   let [x,,z]=side.point(u,0,.229)
   w.hit(x,WALK+.927,z,.097,.898,2.211)
  }
  side.plane(4.597,WALK+.216,.351,.992,.338,m.stickers,0xffffff,coords())
  for(let j=0;j<8;j++){
   const z=19.5+20*(j%2)
   let p0=q.cloneAt(-31+s*14.23,z,s*PI/2)
   const n=(j>>1)-1.5
   let a=n*1.014
   p0.box(a,4.798,.143,.233,.073,.211,m.cast,0x515756)
   if(j<2)p0.plane(-1.503,4.329,.188,1.119,.566,m.stickers,0xffffff,coords())
  }
 }
 // Gear left on the ledges, away from the two clear driving lanes.
 scenery(w,'SkateHelm',[[-44.54,top,27.717,.688,1.04],[-17.364,top,31.913,-1.695,.952,0xf1ccac]],{distance:21,tag:'Шлемы'})
 scenery(w,'BasketBall',[[-44.504,top,26.875,.831,.964]],{distance:34,tag:'Баскетбольный мяч'})
 scenery(w,'Can',[[-44.421,top,30.28,.386,.941],[-44.578,top,30.362,-2.122,.928]],{distance:14,tag:'Банки'})
}


function slide(w,m,q){
 const x=22.176,z=4.576,y=3.236
 scenery(w,'Slide',[[x+2.4,y,z+.6,0,1,0xf2e9d4]],{distance:89,tag:'Детская горка'})
 // Support at the platform and stair treads, lower trough clear underneath.
 w.hit(x,y+1.17,z,1.281,.061,1.281)
 for(let s of [-1,1])for(let r of [-1,1]){
  w.hit(x+.574*s,y+1.258,z+.574*r,.087,2.516,.087)
  w.darkenStreet(x+.574*s,z+.574*r,.321,.329,.795)
 }
 for(let i=0;i<5;i++){
  const xx=x+1.807-i*.269
  w.hit(xx,y+.179+.20*i,z,.268,.041,.626)
 }
 // Piecewise trough at its measured curve. AABB increments are short
 // enough to walk up without hitting an invisible wall.
 const rail=[1.2,1.156,1.054,.918,.778,.633,.485,.38,.314,.281,.28,.28,.28]
 for(let i=0;i<12;i++){
  const d=.25*i+.698
  const u=(rail[i]+rail[i+1])/2
  w.hit(x,y+u-.033,z+d,.541,.066,.256)
 }
 w.hit(x,y+2.488,z,1.619,.119,1.619)
 w.hit(x,y+2.736,z,1.138,.529,1.14)
 w.hit(x,y+3.082,z,.612,.377,.616)
 w.hit(x,y+3.333,z,.182,.297,.187)
 w.perch([x-.037,y+3.483,z],[x+.037,y+3.483,z],'Верхушка горки')
 w.perch([x-.211,y+1.201,z-.286],[x+.211,y+1.201,z-.286],'Площадка горки')
 w.darkenStreet(x,z,1.971,2.622,.537)
 w.darkenStreet(x,z+2.837,.891,1.511,.475)
}
function hopscotch(q,m){
 const map=tile('neva/play/classics',(c,W,H)=>{
  const next=rng(271)
  c.clearRect(0,0,W,H)
  c.lineJoin='round';c.lineWidth=13
  c.strokeStyle='#fff8e4'
  const blocks=[[0,0],[-.5,1],[.5,1],[0,2],[0,3],[-.5,4],[.5,4],[0,5],[-.5,6],[.5,6]]
  for(let [j,[x,z]] of blocks.entries()){
   let u=W/2+x*211,v=H-157-z*219
   c.beginPath();c.roundRect(u-103,v-108,207,216,4)
   c.stroke()
   centred(c,String(j+1),u,v,149,118,'#fff5d3','Georgia','bold')
  }
  c.beginPath();c.arc(256,284,211,PI,TAU);c.stroke()
  c.globalCompositeOperation='destination-out'
  for(let i=0;i<17101;i++){
   c.fillStyle='rgba(0,0,0,'+next()*.79+')'
   c.fillRect(next()*W,next()*H,next()*12,next()*6)
  }
 },512,1838)
 const surface=mat(0xffffff,.723,0,{map,alphaTest:.442,vertexColors:true,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-1})
 surface.userData.shadow=false
 const f=q.cloneAt(14.016,7.896,-PI*.5)
 f.floor(0,3.219,0,.976,3.861,surface,0xe1e7dc,coords())
}
function sandcastle(w,m,q,kit){
 const x=21.593,z=-.571,h=3.366
 const p=q.cloneAt(x,z,.202)
 const warm=0xe2c690
 const tint=m.sand.color
 tint.multiplyScalar(1.471)
 kit.shadow(x-.924,h,z+.115,.617,.578)
 kit.shadow(x-.564,h,z+.254,.274,.273)
 kit.shadow(x-.817,h,z+.429,.651,.186)
 kit.shadow(x+.611,h,z+.683,.311,.315)
 kit.shadow(x+.274,h,z-.539,1.998,1.769)
 for(let j=0;j<3;j++){
  const d=1-.211*j
  p.pole([.379,h+j*.035,-.497],[.379,h+(j+1)*.035,-.497],.721*d,m.sand,warm,17,.616*d,true)
 }
 p.box(.38,h+.159,-.484,.616,.213,.446,m.sand,0xe2c08c)
 p.pole([.381,h+.239,-.477],[.381,h+.43,-.477],.132,m.sand,0xe6c199,18,.10,true)
 for(let sx of [-1,1])for(let sz of [-1,1]){
  const u=.378+.303*sx,v=-.487+.221*sz
  p.pole([u,h+.081,v],[u,h+.318,v],.091,m.sand,0xe4c38c,12,.069,true)
  p.pole([u,h+.317,v],[u,h+.334,v],.055,m.sand,0xf1d5a8,12,.055,true)
  for(let i=0;i<4;i++){
   const a=i*PI*.5
   p.box(u+.043*Math.cos(a),h+.35,v+.043*Math.sin(a),.031,.037,.031,m.sand,0xf2d6ad)
  }
 }
 p.pole([.381,h+.404,-.477],[.381,h+.713,-.477],.006,m.cast,0xbfb5a3,6)
 p.quad(m.paint,0xe75139,p.point(.381,h+.714,-.477),p.point(.381,h+.61,-.477),p.point(.552,h+.672,-.496))
 p.quad(m.paint,0xe75139,p.point(.552,h+.672,-.496),p.point(.381,h+.61,-.477),p.point(.381,h+.714,-.477))
 const [a,,b]=p.point(.381,0,-.477)
 w.hit(a,h+.125,b,.713,.254,.546)
 w.hit(a,h+.339,b,.233,.182,.233)
 for(let i=0;i<15;i++){
  const u=-1.478+Math.sin(i*.73)*.136+i*.107,v=.649+Math.cos(i*.72)*.071
  const t=p.cloneAt(u,v,i*TAU/29)
  for(let u of [-1,0,1]){
   t.pole([u*.021,h+.001,.014],[u*.021,h+.003,.014],.009,m.sand,0xb69c7e,7,.009,true)
  }
  t.pole([0,h+.001,-.012],[0,h+.003,-.012],.019,m.sand,0xc2ae8e,8,.018,true)
 }
 scenery(w,'SandToys',[[x-.796,h,z+.171,.318,1.085]],{distance:37,tag:'Мяч и совок'})
 scenery(w,'Pail',[[x+.611,h,z+.683,-.752,.94,0xd2fbf2]],{distance:26,tag:'Детское ведёрко',prepare:batch=>{
  const material=batch.material=batch.material.clone();material.userData.shared=false
  material.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor.rgb=vec3(.872,.283,.062)*(.113+diffuseColor.b*1.18);')}
 }})
 w.hit(x-.924,h+.181,z+.115,.326,.371,.326)
 w.hit(x+.611,h+.092,z+.683,.178,.182,.178)
}
function seesaw(w,m,q){
 const x=12.246,z=-1.224
 scenery(w,'SeeSaw',[[x-.2,3.221,z-2.3,0,1,0xded7c7]],{distance:57,tag:'Качели-балансир'})
 for(let j=-3;j<=3;j++){
  let u=j*.436
  let top=3.805+u*.158
  w.hit(x+u,top-.076,z,.436,.148,.293)
 }
 w.hit(x,3.456,z,.493,.511,.494)
 for(let s of [-1,1])w.darkenStreet(x+s*1.34,z,.728,.483,.443)
 w.perch([x-1.422,3.621,z],[x-1.152,3.676,z],'Сиденье балансира')
 w.perch([x+1.15,4.018,z],[x+1.422,4.057,z],'Сиденье балансира')
}
function bosses(w,m,q){
 const p=q.cloneAt(15.95,3.25)
 const steel=0xa29479
 for(let r of [-1,1]){
  for(let j of [-1,1]){
   const u=r*2.169,d=j*1.27
   const foot=p.cloneAt(u,d)
   for(let s of [-1,1])for(let k of [-1,1]){
    const x=.079*s,z=.105*k
    foot.pole([x,3.292,z],[x,3.331,z],.019,m.cast,steel,6,.019,true)
   }
   let [x,,z]=foot.point(0,0)
   w.darkenStreet(x,z,.361,.392,.713)
   p.pole([r*2.157,3.61,j*1.067],[r*2.153,3.683,j*1.031],.092,m.cast,steel,10)
   p.pole([r*2.012,5.597,j*.148],[r*2.009,5.699,j*.077],.087,m.cast,0xa84029,9)
  }
  p.pole([r*2.111,5.86,0],[r*2.161,5.86,0],.049,m.cast,0x9b8d7c,6,.047,true)
  p.pole([r*1.787,5.86,0],[r*1.917,5.86,0],.071,m.cast,0x5e6461,11)
 }
}
export function playground(w,m,q,kit){
 slide(w,m,q)
 hopscotch(q,m)
 sandcastle(w,m,q,kit)
 seesaw(w,m,q)
 bosses(w,m,q)
}
