import * as T from 'three'
import {block,box,group,mat,PI,plane,rng,TAU} from './geo'
import {tile} from './details'
import {coords} from './nevaMesh'

const indigo='#1f3e55',cream='#f0e3bd'
export const boardPatterns={
 blue:[indigo,cream,'Georgia'],cream:['#e4d7b1','#254757','Georgia'],red:['#832d28','#fcdcab','Georgia'],
 dark:['#153c38','#f8dda1','Georgia'],black:['#283132','#efe5cc','Arial'],ivory:['#deede6','#9a4636','Georgia'],
 teal:['#236365','#f7ebd1','Arial'],orange:['#e9a040','#212c37','Arial'],navy:['#173552','#f2f5ec','Arial']
}
export function centred(c,text,cx,cy,w,h,tone,face='Georgia',weight='bold',spaced=false){
 c.fillStyle=tone;c.textAlign='center';c.textBaseline='middle'
 c.font=weight+' '+h+'px '+face
 if(!spaced){c.fillText(text,cx,cy,w);return}
 const letters=[...text]
 const natural=letters.reduce((n,a)=>n+c.measureText(a).width,0)
 const spacing=Math.max(0,(w-natural)/Math.max(1,letters.length-1))
 if(spacing===0){c.fillText(text,cx,cy,w);return}
 let cursor=cx-w/2
 for(let a of letters){
  let width=c.measureText(a).width
  c.fillText(a,cursor+width/2,cy);cursor+=width+spacing
 }
}
export function scuff(c,W,H,seed=71,amount=.13){
 let next=rng(seed)
 for(let j=0;j<278;j++){
  const alpha=next()*amount
  c.strokeStyle='rgba(38,23,13,'+alpha+')'
  c.lineWidth=next()*3
  const x=next()*W,y=next()*H
  c.beginPath();c.moveTo(x,y);c.lineTo(x+(next()-.5)*45,y+next()*3);c.stroke()
 }
 for(let j=0;j<91;j++){
  c.fillStyle='rgba(255,250,215,'+next()*amount+')'
  const x=next()*W,y=next()*H
  c.beginPath();c.arc(x,y,next()*2.89,0,TAU);c.fill()
 }
}
export function messageMap(text,subtitle='',theme='blue',ratio=5){
 const [bg,fg,face]=boardPatterns[theme]||boardPatterns.blue
 const px=ratio>2?1024:512
 return tile('neva/sign/'+[text,subtitle,theme,ratio].join('/'),(c,W,H)=>{
  c.fillStyle=bg;c.fillRect(0,0,W,H)
  const u=H*.041
  c.strokeStyle=fg;c.lineWidth=H*.017;c.strokeRect(u,u,W-2*u,H-2*u)
  c.lineWidth=H*.0057;c.strokeRect(u*1.73,u*1.73,W-3.46*u,H-3.46*u)
  let titleHeight=H*(subtitle?.423:.627)
  centred(c,text,W/2,H*(subtitle?.403:.528),W*.881,titleHeight,fg,face,'bold',text.length>4)
  if(subtitle)centred(c,subtitle,W/2,H*.763,W*.786,H*.167,fg,'Arial','bold',true)
  for(let x of [u*2.739,W-u*2.739])for(let y of [u*2.613,H-u*2.613]){
   c.fillStyle='#120c07';c.beginPath();c.arc(x,y,u*.412,0,TAU);c.fill()
   c.fillStyle='#a69f80';c.beginPath();c.arc(x-1,y-1,u*.367,0,TAU);c.fill()
  }
  scuff(c,W,H,text.length*273)
 },px,Math.max(64,Math.round(px/ratio)))
}
export function enamel(g,m,text,subtitle,x,y,z,w,h,theme='blue',yaw=0,glow=0){
 const p=group(g,x,y,z)
 p.rotation.y=yaw
 const map=messageMap(text,subtitle,theme,w/h)
 box(p,0,0,-.028,w+.036,h+.037,.052,m.iron)
 const material=mat(0xffffff,.376,.13,{map,emissiveMap:glow?map:null,emissive:0xffda83,emissiveIntensity:glow})
 plane(p,0,0,.002,w,h,material)
 return p
}
export function mounted(q,m,text,subtitle,x,y,z,w,h,theme='blue',light=.093){
 const material=mat(0xffffff,.46,.121,{map:messageMap(text,subtitle,theme,w/h),vertexColors:true})
 material.emissiveMap=material.map;material.emissive.setHex(0xffdd94);material.emissiveIntensity=light
 material.userData.shadow=false
 q.box(x,y,z-.031,w+.044,h+.039,.058,m.cast,0x38352f,31)
 q.plane(x,y,z+.004,w,h,material,0xffffff,coords())
}
export function dialMap(){
 return tile('neva/clock',(c,W,H)=>{
  c.fillStyle='#cfb78d';c.fillRect(0,0,W,H)
  c.translate(W/2,H/2)
  const dial=c.createRadialGradient(-68,-116,8,0,0,508)
  dial.addColorStop(0,'#f3e8d6');dial.addColorStop(.87,'#e8dcc8');dial.addColorStop(1,'#8f826f')
  c.fillStyle=dial;c.fillRect(-W/2,-H/2,W,H)
  c.strokeStyle='#3a342e'
  for(let [r,width] of [[473,7],[426,5],[419,1],[307,3],[297,2],[119,1]]){
   c.lineWidth=width;c.beginPath();c.arc(0,0,r,0,TAU);c.stroke()
  }
  for(let j=0;j<60;j++){
   c.save();c.rotate(j*TAU/60)
   const key=j%5===0
   c.fillStyle='#181a19';c.fillRect(key?-6:-2,-463,key?12:4,key?32:15)
   c.restore()
  }
  const roman=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI']
  roman.forEach((v,i)=>{
   let a=i*TAU/12
   centred(c,v,360*Math.sin(a),-360*Math.cos(a),176,96,'#212723','Georgia')
  })
  centred(c,'ПОЧТАМТ',0,163,292,36,'#3a433e','Georgia','bold',true)
  centred(c,'1897',0,209,216,29,'#3a433e','Georgia')
  c.translate(-W/2,-H/2);scuff(c,W,H,917)
 },1024)
}

