import * as T from 'three'
import {box,cyl,grid,group,mat,mesh,oval,pipe,PI,ring,rng,rod,TAU} from './geo'
import {circ,disk,tile} from './details'

// Fired transparent colour over an engine-turned brass base. The enamel
// remains a separate material so the struck emblem can light on its own.
function baseMetal(){
 return tile('cage/engine-turned',(c,W)=>{
  const r=W/2,h=r
  const gradient=c.createRadialGradient(h*.89,h*.96,9,h,h,r)
  for(let [f,t] of [[0,'#fffef9'],[.49,'#f1efe4'],[.746,'#e5ebf0'],[.894,'#c4c4c4'],[.946,'#979895'],[1,'#5b574d']])gradient.addColorStop(f,t)
  c.fillStyle=gradient;c.fillRect(0,0,W,W)
  const next=rng(791)
  c.lineCap='round'
  for(let i=0;i<121;i++){
   const a=i*TAU/121
   c.beginPath()
   c.moveTo(h+h*.203*Math.cos(a),h+h*.203*Math.sin(a))
   c.quadraticCurveTo(h+h*.61*Math.cos(a+.16),h+h*.61*Math.sin(a+.16),h+h*Math.cos(a),h+h*Math.sin(a))
   c.strokeStyle=i%2?'rgba(247,245,212,.301)':'rgba(63,45,34,.174)'
   c.lineWidth=i%2?1.833:1.117
   c.stroke()
  }
  for(let k=0;k<4;k++){
   c.lineWidth=k%2?2.3:1.3
   c.beginPath();c.arc(h,h,(.839+.009*k)*h,0,TAU)
   c.strokeStyle=k%2?'#ffe9b833':'#63381849';c.stroke()
  }
  c.fillStyle='rgba(255,244,221,.794)'
  for(let j=0;j<48;j++){
   const a=j*TAU/48
   let x=h+Math.sin(a)*r*.901,y=h+Math.cos(a)*r*.901
   c.beginPath();c.arc(x,y,j%3===0?2.31:1.37,0,TAU);c.fill()
  }
  for(let j=0;j<1983;j++){
   let a=next()*TAU,d=1-next()**4
   c.fillStyle=j%4?'#772e1d28':'#fff9ec77'
   c.fillRect(h+Math.sin(a)*d*h,h+Math.cos(a)*d*h,.426+next()*1.741,.817+next()*1.777)
  }
  for(let j=0;j<17;j++){
   let a=next()*TAU,b=a+next()*.671,d=.901+next()*.087
   c.beginPath();c.arc(h,h,h*d,a,b)
   c.strokeStyle=j%2?'#ffffff5b':'#2f170f4a'
   c.lineWidth=next()*.981+.619;c.stroke()
  }
 },512)
}
export function enamelFace(g,k,r,ink,light){
 const map=baseMetal()
 const enamel=mat(ink,.214,.151,{
  emissive:ink,emissiveIntensity:light?.311:.16,map,emissiveMap:map,
  roughnessMap:map,envMapIntensity:1.241
 })
 const radius=r*.902,n=42,j=7
 const geometry=grid(n,j,(u,v)=>{
  const a=-TAU*u,b=Math.max(.001,v)
  const x=Math.sin(a),y=Math.cos(a)
  const p=[x*b*radius,y*b*radius,.00308+.00216*(1-b**3.746)]
  return {p,uv:[.5+.496*b*x,.5+.496*b*y]}
 },true)
 const normals=geometry.attributes.normal
 for(let i=0;i<normals.count;i++){
  let u=(i%(n+1))/n,v=Math.floor(i/(n+1))/j,a=-TAU*u
  let k=.00216/radius*3.746*v**2.746,t=1/Math.sqrt(1+k*k)
  normals.setXYZ(i,Math.sin(a)*k*t,Math.cos(a)*k*t,t)
 }
 mesh(g,geometry,enamel)
 return enamel
}
function brassAtlas(){
 return tile('cage/cast-bronze',(c,W,H)=>{
  const next=rng(1126)
  const gradient=c.createLinearGradient(0,0,0,H)
  for(let [h,color] of [
   [0,'#755e45'],[.163,'#e4e3cf'],[.258,'#d8c9b4'],[.381,'#fcf4dc'],
   [.429,'#f7eddb'],[.473,'#dfc297'],[.533,'#90764f'],[.591,'#e8daba'],
   [.741,'#b9a381'],[.824,'#817568'],[1,'#605549']
  ])gradient.addColorStop(h,color)
  c.fillStyle=gradient;c.fillRect(0,0,W,H)
  for(let y=0;y<H;y++){
   c.fillStyle=next()<.39?'#5541181f':'#fff6ca14';c.fillRect(0,y,W,.521+.391*next())
  }
  for(let j=0;j<6844;j++){
   c.fillStyle=j%2?'#54412639':'#f9f8c33d'
   c.fillRect(next()*W,next()*H,.391+next()**3*4.31,.328+next()*.982)
  }
  for(let i=0;i<230;i++){
   let x=next()*W,y=.417*H-.138*H*next()
   c.fillStyle=i%3?'#52332430':'#2769564b'
   c.fillRect(x,y,1+next()**2*10,1+next()**2*7)
  }
  const span=W/36,y=H*.337
  for(let i=0;i<36;i++){
   const x=(i+.5)*span
   for(let k=1;k>=0;k--){
    c.strokeStyle=k?'#ffedbfde':'#553816d9'
    c.lineWidth=1.93
    c.beginPath();c.moveTo(x-span*.427,y+k*2)
    c.lineTo(x,y-7+k*2);c.lineTo(x+span*.427,y+k*2)
    c.lineTo(x,y+7+k*2);c.closePath();c.stroke()
   }
  }
 },1024,512)
}
export function foundry(){
 const map=brassAtlas()
 return mat(0xffcc76,.327,.802,{map,roughnessMap:map,envMapIntensity:1.266})
}
export function brooch(g,m,h,r){
 const z=r*.819
 const seat=group(g,0,h,z)
 seat.rotation.x=-.295
 disk(seat,0,0,-.00827,.0183,.0121,m.antique,22,.0227)
 disk(seat,0,0,-.0049,.0269,.0044,m.brass,25)
 ring(seat,0,0,-.0059,.0262,.00145,m.gun,25)
 for(const sign of [-1,1]){
  const x=sign*.0297,radial=r*.562
  rod(g,[x,h,radial],[x,h,z-.0016],.0062,m.antique,8)
  rod(g,[x*.721,h-.021,radial],[x*.721,h-.021,z+.0044],.0057,m.antique,8)
 }
 return z
}
export function band(g,m,r){
 ring(g,0,0,.0031,r*.947,r*.046,m.brass,42)
 ring(g,0,0,.0025,r*.989,r*.014,m.gun,42)
 ring(g,0,0,.0039,r*.914,r*.021,m.antique,42)
}
export function pin(g,m,x,y,z){
 disk(g,x,y,z,.0133,.0039,m.gun,17)
 disk(g,x,y,z+.0022,.0127,.0033,m.brass,24)
 oval(g,x,y,z+.0038,.0114,.0114,.0036,m.antique,12)
 box(g,x,y,z+.007,.015,.0029,.0014,m.gun).rotation.z=x*23+.42
}

export function latchDetails(plate,latch,m){
 // Slotted keeper straps, turned endcaps and enamel insert on the small
 // handle. The plunger itself and its indicator stay aligned with the lock.
 for(let sign of [-1,1]){
  const x=.059*sign
  for(let s of [-1,1]){
   rod(plate,[x+.013*s,0,.047],[x+.017*s,0,.047],.0237,m.antique,16)
   const t=x+.017*s
   ring(plate,t,0,.047,.02,.0018,m.gun,19).rotation.y=PI*.5
   oval(plate,x,s*.028,.05,.0048,.0048,.0053,m.brass,9)
  }
 }
 rod(plate,[.022,-.035,.018],[-.024,-.035,.018],.0012,m.antique,6)
 for(let side of [-1,1]){
  rod(plate,[-.024,-.035,.018],[-.014,-.035+side*.006,.018],.0014,m.brass,6)
 }
 rod(latch,[-.117,0,0],[-.099,0,0],.019,m.antique,17)
 rod(latch,[-.121,0,0],[-.117,0,0],.013,m.brass,17,.019)
 for(let x of [-.117,-.111,-.105,-.098]){
  ring(latch,x,0,0,.018,.0019,m.gun,17).rotation.y=PI/2
 }
 rod(latch,[.209,0,0],[.217,0,0],.015,m.antique,17,.009)
 ring(latch,0,0,.075,.0161,.0027,m.antique,26)
 ring(latch,0,0,.078,.0139,.0016,m.brass,26)
 for(let j=0;j<21;j++){
  const a=j*TAU/21,d=Math.cos(a),h=Math.sin(a)
  rod(latch,[.025*d,.025*h,.049],[.025*d,.025*h,.061],.00162,m.brass,5)
 }
}
export function straps(g,m,sign,width){
 const side=group(g,sign*(width-.08),-.054,0)
 side.rotation.y=-sign*PI*.5
 for(let s of [-1,1]){
  const x=s*.066
  box(side,x,.002,.004,.037,.113,.006,m.gun,.002,1)
  for(let y of [-.044,.044])pin(side,m,x,y,.008)
  const z=width*sign
  ring(g,z,-.048,.078*s,.0147,.0031,m.brass,18).rotation.x=PI/2
  cyl(g,z,.057,.078*s,.018,.006,m.gun,8)
  cyl(g,z,.061,.078*s,.012,.006,m.brass,8)
  cyl(g,z,.066,.078*s,.006,.003,m.antique,16)
 }
 box(side,0,.047,.002,.084,.006,.004,m.brass)
 box(side,0,-.044,.002,.084,.006,.004,m.brass)
}
export function frayed(g,m){
 const next=rng(1421)
 for(let i=0;i<44;i++){
  const a=i*2.39996+.7*next(),x=Math.cos(a),z=Math.sin(a)
  const length=.064+next()*.071,sway=(next()-.5)*.033
  const r=.029+next()*.046,k=.00108+.00111*next()
  const thread=[0x93462b,0xcf7736,0xeda45f,0x934620,0xc77338,0xdcb076][i%6]
  const end=-1.14-length
  pipe(g,[[.011*x,-1.14,.011*z],[.021*x,-1.17,.023*z],[.67*r*x+sway,-1.181-length*.241,.714*r*z],[r*x,end,r*z]],k,thread,6,4)
  if(i%2)rod(g,[r*x,end,r*z],[r*x+.007*z,end-.019,r*z-.006*x],k*.611,thread,4,k*.061)
 }
 for(let i=-1;i<2;i++)circ(g,0,-1.137+i*.006,0,.019,.0031,m.oak,18)
}
