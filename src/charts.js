import * as T from 'three'
import {group,mesh,box,mat,rod,cyl,plane,canvasTex,pack,PI,rng} from './geo'
import {bridges,buildings,roads,canals} from './nevaPlan'

// Positions on the paper chart and on the HUD share the XZ plane, north up.
export const bounds=[[-12.3,-6.3,17,5.12],[-117.5,-134,132,116],[-86,-147,86,106]]
const ink='#274443'
export const localNames=[
 [[-8.36,-3.75,'ПРАЧЕЧНАЯ'],[-8.25,2.2,'РЫБКИ'],[-3.58,3.19,'МАСТЕРСКАЯ'],[-.67,-2.4,'ГОСТИНАЯ'],[3.86,-2.37,'КУХНЯ'],[8.83,-1.61,'СПАЛЬНЯ'],[9.7,2.41,'КАБИНЕТ'],[15.02,.01,'ЛОДЖИЯ']],
 [[-50,-81,'БОЛЬШАЯ НЕВА'],[49,5,'КРЮКОВ КАНАЛ',-90],[-48,83,'СТАДИОН'],[80,33,'ПОРТ'],[-56,-16,'ПОЧТАМТСКАЯ'],[1,-52,'УНИВЕРСИТЕТ'],[-21,49,'СПОРТИВНАЯ'],[-60,17,'ДВОРЫ'],[77,-50,'МАЯК'],[-2,28,'РЫНОЧНАЯ']],
 [[1,-32,'ВОДОПАД'],[40,-60,'РУИНЫ'],[-29,71,'ЛАГУНА'],[29,39,'ДОМ НА ДЕРЕВЕ'],[2,-10,'КАПОК']]
]
export function baseMap(w,k=5,align=true){
 const n=w.zone,[x0,z0,x1,z1]=bounds[n]
 const canvas=document.createElement('canvas')
 const res=n?k:k*11
 canvas.width=Math.round((x1-x0)*res);canvas.height=Math.round((z1-z0)*res)
 const ctx=canvas.getContext('2d'),W=canvas.width,H=canvas.height
 ctx.fillStyle=['#cfb989','#e3d8b9','#acc798'][n];ctx.fillRect(0,0,W,H)
 ctx.save();ctx.scale(res,res);ctx.translate(-x0,-z0)
 function rects(a,tone,edge=null,w=.45){
  ctx.fillStyle=tone;ctx.strokeStyle=edge;ctx.lineWidth=w
  for(let [x,z,u,v] of a){
   ctx.fillRect(x,z,u-x,v-z)
   if(edge)ctx.strokeRect(x,z,u-x,v-z)
  }
 }
 const rect=(x,z,u,v,color)=>rects([[x,z,u,v]],color)
 if(n===0){
  rect(-11.8,-4.5,16.5,4.5,'#e4d7b8')
  rect(-1,-6.2,1.99,-4.47,'#c5caa4')
  rect(-11.8,-4.5,-5.53,.27,'#cec9b8')
  rect(-11.8,.27,-5.53,4.5,'#d6c7a3')
  rect(5.6,-4.5,13.35,.22,'#e9caae')
  rect(5.6,.22,13.35,4.5,'#dbd3b4')
  rect(13.35,-4.5,16.5,4.5,'#d1d1a9')
  for(let [x,y,z,u,v,c] of w.boxes){
   if(v<.38||y>1.9||u-x>17||c-z>10)continue
   let color=v>2.93?'#435550':v>1.64?'#9e8b66':'#b8a581'
   if(u-x>.075&&c-z>.075)rects([[x,z,u,c]],color,'#73654c9a',.014)
  }
  rects([[-.95,2.35,.95,3.95]],'#629789','#3a5e53',.095)
  rect(-1.45,-1.23,1.01,1.18,'#b2552221')
 }else if(n===1){
  const greens=[[-80,20,-61,40],[3,-5,25,11],[-45,17,-17,42],[-75,60,-32,90],[58,35,78,40]]
  rects(greens,'#afbd94')
  rects(canals,'#71aeb5','#478b95',.715)
  rects(roads,'#f8edcd','#c5b897',.2)
  rects(bridges,'#f4e5bc','#656e69',.654)
  for(const tuple of buildings){
   const [x,z,b,c,y]=tuple
   rect(x+.846,z+.98,b+.846,c+.98,'#56432850')
   rects([tuple],y>20?'#ad735a':y>15?'#c48a69':'#cca277','#805d4c',.363)
  }
  ctx.beginPath()
  ctx.roundRect(-8.75,-34.5,39.5,88,6)
  ctx.strokeStyle='#fff1cc';ctx.lineWidth=1.858;ctx.stroke()
  ctx.setLineDash([3,1]);ctx.strokeStyle='#a03c21';ctx.lineWidth=1.16;ctx.stroke();ctx.setLineDash([])
  ctx.beginPath();ctx.arc(-8.75,8.62,1.746,0,PI*2);ctx.fillStyle='#a03c21';ctx.fill()
  if(align)rect(0,12,2,14,'#184b4a')
 }else{
  const levels=['#6da9a9','#d1ce9e','#aec991','#94b880','#74a06b','#5d8763','#59775a','#4e6c57']
  const step=.712
  const layer=(x,z)=>Math.min(7,Math.ceil(Math.max(0,(w.terrain?.(x,z)||0)-.276)/2.238))
  let cols=new Int8Array(Math.ceil((x1-x0)/step))
  for(let z=z0;z<z1;z+=step){
   let last=-1,i=0
   for(let x=x0;x<x1;x+=step){
    let v=layer(x,z)
    ctx.fillStyle=levels[v];ctx.fillRect(x,z,step+.16,step+.16)
    ctx.fillStyle='#3f5e4233'
    if(last!==v)ctx.fillRect(x,z,.251,step)
    if(cols[i]!==v)ctx.fillRect(x,z,step,.26)
    cols[i++]=v;last=v
   }
  }
 }
 const unit=n?25:2
 ctx.strokeStyle='#30483426';ctx.lineWidth=.65/res
 for(let x=-100;x<=150;x+=unit)if(x>=x0&&x<=x1){ctx.beginPath();ctx.moveTo(x,z0);ctx.lineTo(x,z1);ctx.stroke()}
 for(let z=-140;z<=120;z+=unit)if(z>=z0&&z<=z1){ctx.beginPath();ctx.moveTo(x0,z);ctx.lineTo(x1,z);ctx.stroke()}
 if(align)for(let [x,z,text,a=0]of localNames[n]){
  ctx.save()
  ctx.translate(x,z);ctx.rotate(a*PI/180)
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=n===2?'#203629':'#214643'
  ctx.font='850 '+(n?3.06:.327)+'px Manrope,Arial'
  ctx.strokeStyle='#f2e5becc';ctx.lineWidth=(n?.771:.08)
  ctx.strokeText(text,0,0);ctx.fillText(text,0,0)
  ctx.restore()
 }
 ctx.restore()
 const rand=rng(78+n)
 for(let i=0;i<30000;i++){
  ctx.fillStyle=i%2?'#2b190718':'#ffffe118'
  ctx.fillRect(rand()*W,rand()*H,rand()*2,rand()*2)
 }
 return canvas
}
export function cityBoard(w){
 const map=baseMap(w,5)
 const sign=group(w.live,1.83,14.13,20.83)
 sign.rotation.y=-.44
 const verdigris=mat(0x235349,.416,.566),gold=mat(0xd0a151,.364,.803)
 for(let s of [-1,1]){
  cyl(sign,s*.931,-.547,0,.026,1.172,verdigris)
  cyl(sign,s*.931,-1.103,0,.079,.052,gold)
  box(sign,s*1.066,0,.008,.03,1.244,.106,gold,.004)
 }
 box(sign,0,0,0,2.14,1.244,.082,verdigris,.018)
 const page=canvasTex(1860,1030,(ctx,W,H)=>{
  ctx.fillStyle='#efe2bc';ctx.fillRect(0,0,W,H)
  ctx.drawImage(map,0,0,1030,1030)
  ctx.fillStyle='#143a3a';ctx.fillRect(1030,0,W-1030,H)
  ctx.fillStyle='#eabc69';ctx.font='bold 31px Manrope';ctx.fillText('Г О Р О Д С К О Й   А Т Л А С',1112,106)
  ctx.fillStyle='#fff1d6';ctx.font='bold 68px Georgia';ctx.fillText('Санкт-Петербург',1108,211)
  ctx.strokeStyle='#a58a53';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(1104,264);ctx.lineTo(1788,264);ctx.stroke()
  const list=[['Вы здесь',0,22],['Почтамт',-15,-3],['Скейт-парк',-31,25],['Старый двор',-64,9],['Рыбный рынок',63,28],['Старый маяк',84,-35],['Стадион',-51,78]]
  for(let [i,[name,x,z]]of list.entries()){
   const y=351+i*78
   ctx.textAlign='left';ctx.fillStyle='#fff1dc';ctx.font='bold 42px Manrope';ctx.fillText(name,1194,y)
   for(let [a,b]of [[(x+117.5)*4.12,(z+134)*4.12],[1132,y-14]]){
    ctx.beginPath();ctx.arc(a,b,27,0,6.29)
    ctx.fillStyle=i?'#193e3f':'#d95730';ctx.fill();ctx.lineWidth=3;ctx.strokeStyle='#ffdf89';ctx.stroke()
    ctx.textAlign='center';ctx.fillStyle='#ffdf89';ctx.font='bold 28px Manrope';ctx.fillText(String(i+1),a,b+10)
   }
  }
  ctx.textAlign='left';ctx.fillStyle='#edbf76';ctx.font='bold 32px Manrope';ctx.fillText('№ 17    ПОЧТАМТ   •   РЫБНЫЙ РЫНОК',1115,955)
 })
 plane(sign,0,0,.044,2.061,1.144,mat(0xfffcef,.828,0,{map:page}))
 pack(sign)
 for(let i=-3;i<=3;i++)w.hit(1.83+i*.275,14.13,20.83+i*.13,.311,1.23,.204)
 w.perch([.862,14.753,20.374],[2.798,14.753,21.286],'Карта города')
 return map
}
