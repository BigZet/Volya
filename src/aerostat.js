import * as T from 'three'
import {V,PI,TAU,grid,mesh,group,oval,cyl,pipe,box,mat,rod,ring,pack,C,canvasTex,tex,label,glow} from './geo'
const {cos,sin,abs,pow}=Math
const center=[-47.7,30.05,-96.8]
const stripes=20
function cloth(){
 return tex('gore-paint',()=>canvasTex(768,1024,(ctx,w,h)=>{
  const palette=['#d54f20','#ffc165','#f1e4ae','#107579','#173d51','#f1e4ae','#ffc165','#d54f20']
  for(let n=0;n<8;n++){
   const x=n*w/8,b=w/8
   ctx.save();ctx.translate(x,0)
   ctx.fillStyle=palette[n];ctx.fillRect(0,0,b,h)
   const light=ctx.createLinearGradient(0,0,b,0)
   for(let [v,c]of [[0,'#2a0a054a'],[.11,'#1f070418'],[.58,'#fffae619'],[.88,'#48211305'],[1,'#3712075c']])light.addColorStop(v,c)
   for(let side of [-1,1]){
    ctx.save()
    ctx.translate(0,h/2+side*214);ctx.scale(1,side)
    ctx.fillStyle=side>0?'#ab3125':'#123f45'
    ctx.beginPath();ctx.moveTo(0,-46);ctx.lineTo(b/2,36);ctx.lineTo(b,-46);ctx.lineTo(b,-141);ctx.lineTo(0,-141)
    ctx.fill()
    for(let i=0;i<3;i++){
     ctx.strokeStyle=i===1?'#1e404e':'#f6cf7d'
     const y=-52-i*11
     ctx.lineWidth=i===1?8:4
     ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(b/2,y+81);ctx.lineTo(b,y);ctx.stroke()
    }
    ctx.restore()
   }
   for(let [y,col,ht]of [[436,'#183b43',152],[433,'#ffefb0',6],[585,'#ffefb0',6],[4,'#291619',25],[959,'#493338',60]]){
    ctx.fillStyle=col;ctx.fillRect(0,y,b,ht)
   }
   ctx.save();ctx.translate(b/2,512);ctx.rotate(PI/4)
   ctx.fillStyle='#ffcc5e';ctx.fillRect(-20,-20,40,40);ctx.fillStyle=palette[n];ctx.fillRect(-14,-14,28,28);ctx.restore()
   for(let i=0;i<18;i++){
    ctx.fillStyle='#41250a22';ctx.fillRect(0,i*60,96,2)
    ctx.fillStyle='#fffcc833';ctx.fillRect(0,i*60+2,b,1)
   }
   ctx.fillStyle=light;ctx.fillRect(0,0,b,h)
   ctx.fillStyle='#471e1552';ctx.fillRect(0,0,2,h)
   ctx.fillStyle='#fff3c936';ctx.fillRect(2,0,3,h)
   for(let y=0;y<h;y+=8){ctx.fillStyle='#43290c6b';ctx.fillRect(3,y,1,4)}
   ctx.restore()
  }
  for(let y=0;y<h;y+=3){
   ctx.fillStyle='#fff8c20b';ctx.fillRect(0,y,w,1)
  }
 }))
}
function plait(){
 return tex('aero-wicker',()=>canvasTex(768,384,(c,w,h)=>{
  c.fillStyle='#4b2612';c.fillRect(0,0,w,h)
  const rows=26,n=34,step=w/n,up=h/rows
  for(let i=0;i<rows;i++){
   for(let j=-(i%2);j<n;j+=2){
    const l=step*j,t=up*i
    const light=c.createLinearGradient(l,t,l+step*2,t)
    const col=['#c87a31','#ebad63','#c39152','#dfa75e','#d38a46'][(i*i+4*j+10)%5]
    for(const [a,s] of [[0,'#552a12'],[.29,col],[.51,col],[.85,'#a86633'],[1,'#5d3016']])light.addColorStop(a,s)
    c.fillStyle=light;c.fillRect(l,t,step*2-.5,up-1.6)
    for(let a=1;a<up-2;a+=4){
     c.fillStyle='#6b2e0c3f';c.fillRect(l,t+a,step*2,.88)
    }
    c.fillStyle='#ffe28a7f';c.fillRect(l,t+2,step*2,.82)
   }
  }
 }))
}
function silk(w,o){
 const [x,y,z]=center
 const profile=new T.CatmullRomCurve3([[.99,3.98],[1.81,5.48],[3.89,8.07],[5.16,10.31],[5.58,12.41],[5.32,14.61],[4.19,16.35],[2.68,17.38],[.048,17.8]].map(([r,v])=>V(r,v,0)))
 const fabric=mat(0xffffff,.79,.02,{map:cloth(),emissive:0xfd6621,emissiveIntensity:0,side:T.DoubleSide})
 fabric.map.wrapS=T.RepeatWrapping
 const cap=grid(stripes*8,50,(u,v)=>{
  const p=profile.getPoint(v),q=TAU*u,t=sin(q*stripes/2)
  const r=p.x*(1-.021*(1-t*t))
  return {p:[r*sin(q),p.y,r*cos(q)],uv:[u*stripes/8,v]}
 })
 const canopy=mesh(o,cap,fabric)
 const cable=mat(0xa8804b,.76),band=mat(0x543324,.79,.09)
 ring(o,0,4.01,0,1.008,.076,band,62).rotation.x=PI/2
 ring(o,0,17.67,0,.891,.034,cable,40).rotation.x=PI/2
 oval(o,0,17.75,0,.783,.09,.783,0x732422)
 // Approximate the inflated envelope with close, horizontal collision bands.
 for(let i=0;i<12;i++){
  const p=profile.getPoint(i/12),r=profile.getPoint((i+.5)/12).x*.976,bottom=p.y,top=profile.getPoint((i+1)/12).y
  const slices=Math.ceil(r*1.52)
  for(let j=0;j<slices;j++){
   const z0=(2*(j+.5)/slices-1)*r
   w.hit(x,y+(top+bottom)/2,z+z0,Math.sqrt(Math.max(.01,r*r-z0*z0))*2,top-bottom,r*2/slices)
  }
 }
 w.perch([x-.54,y+17.845,z],[x+.54,y+17.845,z],'Макушка аэростата')
 for(let j=0;j<stripes;j++){
  const a=TAU*j/stripes
  const points=[]
  for(let k=0;k<16;k++){
   const p=profile.getPoint(.067+k/31)
   points.push([.984*p.x*sin(a),p.y,.984*p.x*cos(a)])
  }
  pipe(o,points,.014,cable,23,5)
  rod(o,points[0],[Math.sign(sin(a+.01))*.852,2.181,Math.sign(cos(a+.01))*1.081],.017,band,6)
 }
 return canopy
}
function gondola(w,o){
 const [x,y,z]=center
 const leather=mat(0x5d2917,.58,.04),reed=mat(0xffffff,.85,.02,{map:plait()}),brass=mat(0xd19243,.36,.62),iron=mat(0x22302f,.44,.61)
 const hit=(dx,dy,dz,b,h,l)=>w.hit(x+dx,y+dy,z+dz,b,h,l)
 box(o,0,-.116,0,2.02,.18,2.48,leather,.056)
 for(let i=0;i<15;i++)box(o,0,-.023,i*.16-1.12,1.95,.046,.158,[0xb17841,0xa46e37,0x93542b][i%3],.005,1)
 hit(0,-.1,0,2.01,.2,2.44)
 const rim=(X,Z,len,along)=>{
  const g=group(o,X,0,Z)
  if(along)g.rotation.y=PI/2
  box(g,0,.393,0,len,.93,.108,reed,.045)
  for(let h of [-.045,.813])box(g,0,h,0,len+.02,.144,.16,leather,.056)
  for(let f of [-1,1])box(g,f*len*.29,.398,0,.093,.945,.145,0x592310,.018)
  hit(X,.424,Z,along?.131:len,.905,along?len:.131)
  const a=len/2-.133
  w.perch([x+X-(along?0:a),y+.887,z+Z-(along?a:0)],[x+X+(along?0:a),y+.887,z+Z+(along?a:0)],'Корзина аэростата')
 }
 for(let s of [-1,1]){
  rim(0,1.192*s,2.063,false);rim(-.941,.831*s,.744,true)
 }
 rim(.941,0,2.443,true)
 for(let s of [-1,1])for(let t of [-1,1]){
  const X=s*.864,Z=t*1.114
  cyl(o,X,1.331,Z,.031,1.674,iron,10)
  cyl(o,X,1.147,Z,.073,.922,leather,15)
  hit(X,1.44,Z,.091,1.481,.091)
  for(let h of [1.01,1.45,1.558])cyl(o,X,h,Z,.085,.032,brass,12)
  rod(o,[X,2.18,Z],[-X,2.18,Z],.034,iron,9)
  rod(o,[X,2.18,Z],[X,2.18,-Z],.036,iron,9)
  box(o,X,2.18,Z,.143,.169,.145,brass,.036)
  if(s>0){
   cyl(o,.713,.444,Z*.822,.171,.887,0xb73228,16)
   oval(o,.713,.864,Z*.822,.169,.069,.17,iron,14)
   cyl(o,.713,.947,Z*.822,.056,.117,brass,12)
   hit(.713,.506,Z*.822,.338,1.011,.338)
   pipe(o,[[.713,.974,Z*.822],[.766,1.43,Z*.938],[.71,2.171,Z*.7],[.39,2.265,-.066]],.023,iron,18,6)
  }
 }
 for(let t of [-1,1]){
  rod(o,[-.864,2.172,.391*t],[.864,2.172,.391*t],.044,iron)
  cyl(o,.218,2.341,.225*t,.162,.26,iron,20,.199)
  for(let j=0;j<5;j++)ring(o,.218,2.343+.054*j,.225*t,.193,.018,brass).rotation.x=PI/2
  w.perch([x-.641,y+2.227,z+t*1.114],[x+.648,y+2.227,z+t*1.114],'Рама горелки')
 }
 hit(0,2.26,0,1.78,.208,.902)
 hit(.218,2.433,0,.41,.32,.893)
 const plaque=group(o,.859,.532,0)
 plaque.rotation.y=-PI/2
 box(plaque,0,0,0,1.342,.385,.034,0x493019,.012)
 label(plaque,'ЛАСТОЧКА   ·   № 05',0,.036,.018,1.295,.227,'#153e43','#fce0a7','800',512)
 label(plaque,'ПЕТЕРБУРГСКИЙ АЭРОКЛУБ',0,-.096,.018,1.295,.092,'#153e43','#fce0a7','700',512)
 for(let i=0;i<4;i++){
  const s=i%2?1:-1,z0=i<2?-.586:.586
  pipe(o,[[.88*s,.871,z0],[1.117*s,.941,z0],[1.151*s,.411,z0]],.02,0xc79958,12,6)
  oval(o,1.152*s,.228,z0,.133,.244,.146,0xb9925b,13)
  cyl(o,1.154*s,.44,z0,.107,.115,0x987040,10,.051)
 }
 // Moorings run clear of the drawbridge and lead to the granite parapet.
 for(let s of [-1,1]){
  const end=V(-47.7+5.23*s,4.114,-103.81)
  pipe(o,[[.921*s,.57,-1.195],[2.766*s,-13.21,-4.046],end.clone().sub(V(x,y,z))],.023,0x69452a,23,5)
 }
}
export function aerostat(w){
 const o=w.chunk(...center),envelope=silk(w,o)
 gondola(w,o);pack(o)
 const burner=group(w.live,center[0]+.218,center[1]+2.56,center[2])
 const inner=mat(0xffcd6c,.73,.01,{transparent:true,opacity:.83,depthWrite:false,emissive:0xff711f,emissiveIntensity:2.1})
 const jet=mat(0x3c8bef,.73,.01,{transparent:true,opacity:.73,depthWrite:false,emissive:0x228aff,emissiveIntensity:1.04})
 for(let z of [-.22,.22]){
  cyl(burner,0,.173,z,.103,.38,jet,12,.143)
  oval(burner,0,.832,z,.159,.701,.164,inner,13)
 }
 glow(burner,0,.86,0,3.72,0xff9635,.48)
 w.tick((t,dt,s,p,now)=>{
  const pulse=Math.max(0,cos((now%9200)*TAU/9200))**5
  const lit=pulse*(.944+.061*cos(47*t))
  burner.visible=lit>.021
  if(burner.visible)burner.scale.y=.12+lit*1.11
  envelope.material.emissiveIntensity=.041+.227*lit
 })
}
