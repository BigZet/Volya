import * as T from 'three'
import {box,block,grid,group,rod,cyl,ring,mat,plane,mesh,flat,PI,TAU,rng,oval} from './geo'
import {disk,bolt,curved,tile,profile,circ,grain} from './details'
import {dyedCloth} from './wingProps'
import {scenery} from './worldProps'

// All of the little wrap-around labels come from a single paper atlas.
export function spiceLabels(){
 const map=tile('pantry/tins',(c,W,H)=>{
  let next=rng(187)
  c.fillStyle='#eee3c8';c.fillRect(0,0,W,H)
  for(let i=0;i<19000;i++){
   c.fillStyle=next()>.5?'rgba(89,49,22,.08)':'rgba(255,250,240,.5)'
   c.fillRect(next()*W,next()*H,next()*4,next()*2)
  }
  const tins=['Паприка','Сахар','Корица','Кофе']
  c.textAlign='center'
  tins.forEach((name,i)=>{
   c.save();c.translate(W*.5,H*(i+.5)/4)
   const ink=['#863019','#285948','#965021','#513323'][i]
   c.lineWidth=2;c.strokeStyle=c.fillStyle=ink
   c.strokeRect(-190,-54,380,108);c.strokeRect(-183,-47,366,94)
   c.font='bold italic 51px Georgia'
   c.fillText(name,0,16,234)
   for(let side of [-1,1]){
    c.beginPath();c.arc(149*side,0,13,0,TAU);c.fill()
    c.fillStyle='#f5ead2';c.font='bold 19px Georgia';c.fillText(String(i+1),149*side,6)
    c.fillStyle=ink
   }
   c.restore()
  })
 })
 return mat(0xffffff,.78,0,{map})
}
export function spice(g,m,r,y,index){
 const q=grid(15,1,(u,v)=>{
  let t=(u-.5)*1.819+.096*Math.sin(index*2.74)
  return {p:[-Math.cos(t)*r*1.016,y+(v-.5)*.037,Math.sin(t)*r*1.016],uv:[u,1-(1+index-v)*.25]}
 })
 mesh(g,q,m)
}

function clothrail(g,m){
 // A folded fabric heightfield over the rail below the sink.
 const towel=dyedCloth(0xffeed9,.64)
 const map=tile('pantry/towel',(c,W,H)=>{
  let next=rng(32)
  c.fillStyle='#fffbf1';c.fillRect(0,0,W,H)
  for(let i=0;i<W;i++){
   c.fillStyle='rgba(58,34,22,'+(next()*.09)+')';c.fillRect(i,0,1,H)
   c.fillStyle='rgba(84,55,25,'+(next()*.067)+')';c.fillRect(0,i,W,1)
  }
  c.fillStyle='#3b817d'
  for(let [y,h] of [[13,2],[24,12],[40,4],[49,2],[75,1],[117,1],[158,1],[194,1],[236,1],[274,1],[314,1],[352,1],[391,1],[447,2],[456,7],[479,4],[484,2]])c.fillRect(0,y,W,h)
  c.fillStyle='#b49361';c.fillRect(0,55,W,3)
  c.fillStyle='#50887a';c.fillRect(7,0,2,H);c.fillRect(W-11,0,2,H)
 })
 towel.map=map;towel.side=T.DoubleSide
 const p=group(g,3.792,0,-3.612)
 for(let x of [-.205,.205]){
  disk(p,x,.789,-.102,.025,.027,m.antique,16)
  rod(p,[x,.789,-.096],[x,.789,0],.012,m.brass)
 }
 rod(p,[-.217,.789,0],[.217,.789,0],.009,m.brass)
 for(let f=0;f<2;f++){
  const layer=grid(23,13,(u,v)=>{
   let t=v*v
   return {p:[(u-.5)*(.274+.051*t)-.044-.022*t+.009*Math.sin(u*6.2+t*2.1),.805-v*(f?.319:.418)+t*(.008*Math.sin(u*4.1+1.241)+.035*u),.016+(f?.017:-.018)+(.013+.018*v)*Math.sin(u*17.94+.95*v)+.003*Math.sin(u*39.5)-t*.024],uv:[u,v]}
  },true)
  mesh(p,layer,towel)
 }
 // The rounded fabric turn at the top, hiding the far side of the rail.
 mesh(p,grid(23,5,(u,v)=>[(u-.5)*.274-.044+.009*Math.sin(u*6.2),.805+.012*Math.sin(PI*v),.015-.018*Math.cos(PI*v)+.013*Math.sin(u*17.94)+.003*Math.sin(u*39.5)]),towel)
}

function recipe(g,m){
 const paper=tile('pantry/recipe',(ctx,W,H)=>{
  const rand=rng(892)
  ctx.fillStyle='#eee5cf';ctx.fillRect(0,0,W,H)
  ctx.fillStyle='#b9b7a1';ctx.fillRect(0,0,W,3)
  ctx.fillStyle='#8a3931';ctx.font='bold 32px Georgia';ctx.fillText('Лимонный пирог',18,52)
  ctx.fillStyle='#b9945f';ctx.fillRect(18,70,W-36,3)
  ctx.fillStyle='#c6bfa8'
  for(let y=116;y<H;y+=39)ctx.fillRect(15,y,W-30,1.6)
  ctx.fillStyle='#33566b';ctx.font='italic 23px Segoe Print, Georgia'
  const lines=['Масло — 100 г','Мука — 2 стакана','Сахар — 3 ложки','Яйцо — 2 шт.','Сок 1 лимона, цедра','','180° — 30–35 мин.']
  for(let i=0;i<lines.length;i++)ctx.fillText(lines[i],20+rand()*6,109+i*39,W-37)
  ctx.translate(W-47,H-57);ctx.rotate(-.7)
  ctx.fillStyle='#d1b335';ctx.beginPath();ctx.ellipse(0,0,16,25,0,0,TAU);ctx.fill()
  ctx.fillStyle='#5e9657';ctx.beginPath();ctx.ellipse(14,-25,16,6,-.33,0,TAU);ctx.fill()
 },324,441)
 const p=group(g,4.509,1.288,.411)
 p.rotation.y=-PI*.5
 p.rotation.z=-.071
 const page=grid(6,6,(u,v)=>[(u-.5)*.184,(v-.5)*.25,.001+.022*u*u*(1-v)**4])
 mesh(p,page,mat(0xffffff,.71,0,{map:paper,side:T.DoubleSide}))
 disk(p,-.026,.117,.009,.018,.011,m.antique,17)
 disk(p,-.026,.117,.017,.016,.01,0x36665e,17,.013)
}

function drainer(w,m){
 const g=w.g,p=group(g,3.721,.971,-4.156)
 const t=m.chrome
 // Angled stacking comb of a chromed plate stand.
 box(p,0,.009,0,.359,.018,.344,m.cane,.006,1)
 for(let x of [-.133,.133])rod(p,[x,.025,-.154],[x,.025,.154],.0045,t,9)
 for(let i=0;i<10;i++){
  let z=-.148+i*.032
  rod(p,[-.144,.031,z],[.144,.031,z],.0031,t,8)
  for(let x of [-.121,.121])rod(p,[x,.032,z],[x,.129,z-.018],.0036,t,7)
 }
 for(let i=0;i<6;i++){
  let z=-.126+i*.032
  let p2=group(p,0,.153-i*.005,z-.022)
  p2.rotation.x=.151
  let mat=i%2===0?m.porcelain:m.jade
  disk(p2,0,0,0,.121-i*.005,.008,mat,33,.119-i*.005)
  disk(p2,0,0,-.007,.076-i*.004,.011,mat,29,.088-i*.004)
  ring(p2,0,0,.005,.114-i*.005,.002,m.brass,32)
  ring(p2,0,0,.004,.085-i*.005,.002,mat,30)
 }
 w.contact(3.721,.97,-4.156,.694,.646,.593)
 w.hit(3.721,1.101,-4.168,.328,.255,.287)
}

export function pantryLife(w,m){
 const g=w.g
 clothrail(g,m)
 recipe(g,m)
 drainer(w,m)
 // A pale ceramic crock and a steel soap pump by the cold tap.
 const p=group(g,2.489,.972,-4.223)
 profile(p,0,0,0,[[0,0],[.047,0],[.054,.007],[.059,.135],[.051,.147],[.019,.165],[0,.165]],m.jade,23)
 for(let h of [.016,.029,.117,.122])circ(p,0,h,0,.055+h*.025,.002,m.brass,23)
 cyl(p,0,.169,0,.018,.026,m.gun,19)
 cyl(p,0,.193,0,.007,.032,m.chrome,11)
 cyl(p,0,.211,0,.018,.011,m.chrome,16)
 rod(p,[0,.207,0],[.047,.207,.016],.006,m.chrome,9)
 rod(p,[.047,.207,.016],[.052,.195,.017],.005,m.chrome,8)
 w.contact(2.489,.971,-4.223,.178,.181,.675)
 w.contact(2.489,.971,-4.223,.366,.319,.37)
 for(let x of [2.952,3.078,3.204])w.contact(x,.971,-4.38,.109,.104,.664)
 scenery(w,'Microwave',[[5.214,.964,-3.191,-PI/2,1.056]])
 w.contact(5.21,.971,-3.191,.828,.954,.496)
 w.hit(5.214,1.109,-3.191,.39,.286,.507)
 // Weatherproof sockets and appliance lead.
 const under=group(g,5.434,0,-3.625)
 under.rotation.y=-PI/2
 box(under,0,1.263,0,.188,.094,.022,m.shell,.007,1)
 for(let x of [-.042,.042]){
  disk(under,x,1.263,.017,.032,.015,0x938470)
  disk(under,x,1.263,.021,.027,.011,m.shell)
  for(let a of [-.012,.012])disk(under,x+a,1.263,.031,.004,.01,m.iron,7)
 }
 disk(under,.042,1.263,.044,.021,.041,m.gun)
 curved(under,[[.042,1.263,.055],[.087,1.136,.079],[.126,1.082,.054],[.202,1.051,.044]],.006,m.iron,15,6)
 // Localised grounding under the board, spoon pot, cooktop and storage jars.
 w.contact(4.992,.971,-2.421,.879,1.369,.463)
 w.contact(4.926,1.011,-2.578,.136,.484,.645,.51)
 w.contact(4.956,.971,-1.631,.446,.416,.422)
 w.contact(5.015,.971,-.993,1.116,1.495,.421)
 for(let i=0;i<4;i++)w.contact(5.304,.971,-1.667-i*.336,.419,.411,.331)
}
