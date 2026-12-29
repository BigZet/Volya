import * as T from 'three'
import {PI,TAU,V,box,block,cyl,pipe,grid,mesh,lathe,ring,rod,flat,mat,group,glow,oval,pack,plane,textured,tex,canvasTex,rng,dispose} from './geo'
import {clamp} from './partyTracks.js'
import {vaultIndex,vaultMetal} from './partyVault'
import {lineBetween,lerpScalar} from './partyCabinet'

const brass=()=>mat(0xe4aa51,.32,.58),patina=()=>mat(0x39706a,.41,.38)
const ink=0x152728,night=0x0c181d,brown=0x4d3025,cream=0xffedb5
const onFace=(p,x,y,z,r,h,m,n=24)=>{
 const o=cyl(p,x,y,z,r,h,m,n)
 o.rotation.x=PI*.5;return o
}
const rim=(p,w,h,z,r,m)=>{
 for(const side of [-1,1]){
  box(p,0,side*(h*.5-r*.5),z,w,r,r,m)
  box(p,side*(w*.5-r*.5),0,z,r,h-2*r,r,m)
 }
}
export const vaultMetric=n=>{
 const slot=n===3?1.961:2.368
 const span=n===3?1.636:1.817
 const x=i=>(i-(n-1)*.5)*slot
 return {x,span,slot,y:.055}
}
const halo=(p,r,n,m,thick=1)=>{
 const dash=group(p)
 for(let j=0;j<n;j++){
  const t=j*TAU/n
  const w=(j%3===0?.013:.006)*thick
  const h=(j%3===0?.071:.038)*thick
  box(dash,r*Math.sin(t),r*Math.cos(t),0,w,h,.014,m).rotation.z=-t
 }
 return pack(dash)
}
function logo(){
 return tex('vault-bom',()=>canvasTex(512,512,c=>{
  c.translate(256,256);c.strokeStyle='#d3ab66';c.fillStyle='#dac292';c.lineWidth=4
  for(const r of [244,228,182,156]){c.beginPath();c.arc(0,0,r,0,TAU);c.stroke()}
  c.textAlign='center';c.textBaseline='middle'
  c.font='bold 124px Georgia';c.fillText('БС',0,-2)
  c.font='bold 31px Georgia';c.fillText('1901',0,73)
  c.font='bold 35px Georgia'
  const type='БАНК СУХАРЕЙ'
  for(let i=0;i<type.length;i++){
   c.save();c.rotate((i-(type.length-1)*.5)*.178);c.fillText(type[i],0,-207);c.restore()
  }
  for(const side of [-1,1])for(let i=0;i<10;i++){
   c.save();c.rotate((i*.144+1.274)*side)
   c.beginPath();c.ellipse(0,-201,11,4,.72*side,0,TAU);c.fill();c.restore()
  }
  c.save();c.translate(0,-97)
  for(let i=0;i<3;i++){c.rotate(TAU/3);c.beginPath();c.ellipse(0,13,7,19,0,0,TAU);c.stroke()}
  c.restore()
 }))
}
function safeWall(scene,count){
 const big=group(scene)
 const wood=textured('wood_table_001',0x604337,.64,.26),edge=brass(),rimColor=patina()
 const marble=textured('granite_tile_03',0x9f715b,.71,.21)
 block(big,0,0,-.851,16,8,.112,wood,1.92)
 const step=count===2?3.648:4.439
 box(big,0,0,-.484,step*2,3.376,.445,rimColor,.056)
 box(big,0,0,-.224,step*2-.122,3.226,.099,ink,.053)
 rim(big,step*2-.171,3.185,-.133,.029,edge)
 rim(big,step*2-.307,3.041,-.131,.013,rimColor)
 for(let i=-16;i<=16;i++)for(let side of [-1,1]){
  const x=i*step/17
  onFace(big,x,side*1.418,-.137,.023,.039,rimColor,10)
  box(big,x,side*1.418,-.112,.024,.004,.004,night).rotation.z=.753*i
 }
 for(let side of [-1,1]){
  const x=side*(step-.606)
  for(const y of [-.838,.869]){
   const pin=group(big,x,y,-.079)
   onFace(pin,0,0,0,.298,.092,night,40)
   ring(pin,0,0,.053,.281,.012,edge)
   ring(pin,0,0,.052,.23,.008,rimColor)
   halo(pin,.258,42,edge,.49)
   onFace(pin,0,0,.086,.084,.144,rimColor,24)
   box(pin,0,0,.193,.085,.425,.078,edge,.034).rotation.z=side*1.17
   for(const a of [-1,1])onFace(pin,a*.299,0,.065,.016,.018,edge,10)
  }
  onFace(big,x,0,-.089,.36,.076,night,48)
  ring(big,x,0,-.018,.356,.014,edge)
  plane(big,x,0,-.014,.711,.711,flat(cream,{transparent:true,map:logo(),opacity:.887}))
  block(big,0,side*1.735,-.378,11.55,.14,1.1,wood,1.49)
  box(big,0,side*1.738,.19,11.55,.033,.026,edge)
 }
 block(big,0,-1.461,.099,8.27,.184,.782,marble,1.27)
 box(big,0,-1.39,.499,8.28,.022,.037,edge)
 const perch=rod(big,[-4.27,-1.198,.219],[4.27,-1.198,.219],.035,0x854531,20)
 for(let i=-3;i<=3;i++)rod(big,[i,-1.398,.222],[i,-1.191,.221],.017,edge)
 pack(big)
 return big
}
function trackPattern(w){
 return tex('vault-mat-'+w,()=>canvasTex(768,768,(c,width)=>{
  const rnd=rng(8811)
  const span=width/w
  c.fillStyle='#132525';c.fillRect(0,0,width,width)
  for(let i=0;i<w;i++)for(let j=0;j<w;j++){
   const x=i*span,y=j*span
   const strip=c.createLinearGradient(x,y,x+span*.43,y+span)
   strip.addColorStop(0,'#2f4840');strip.addColorStop(.64,'#29413e');strip.addColorStop(1,'#213735')
   c.fillStyle=strip;c.beginPath();c.roundRect(x+2,y+2,span-4,span-4,13);c.fill()
   c.strokeStyle='#53665b';c.lineWidth=1;c.stroke()
   c.fillStyle='#728372';c.beginPath();c.arc(x+span*.5,y+span*.5,3.6,0,TAU);c.fill()
  }
  for(let i=0;i<34000;i++){
   c.fillStyle=(i%2?'rgba(0,28,21,':'rgba(217,215,146,')+rnd()*.112+')'
   c.fillRect(rnd()*768,rnd()*768,1+rnd()*2,1+rnd()*2)
  }
  for(let i=0;i<20;i++){c.strokeStyle='rgba(194,194,163,.112)';c.beginPath();const x=rnd()*768,y=rnd()*768;c.moveTo(x,y);c.lineTo(x+rnd()*54,y+rnd()*33);c.stroke()}
 }))
}
function riveted(p,span,i,w){
 const wood=textured('oak_veneer_01',0x614133,.48,.29)
 const accent=mat(vaultMetal[i],.375,.326)
 const gold=brass()
 const border=group(p)
 box(border,0,0,-.089,span+.217,span+.217,.15,wood,.049)
 rim(border,span+.183,span+.183,.004,.019,gold)
 rim(border,span+.102,span+.102,.004,.037,accent)
 rim(border,span+.031,span+.031,.015,.022,gold)
 for(const x of [-1,1])for(const y of [-1,1]){
  const v=(span+.112)*.5
  onFace(border,v*x,v*y,.034,.028,.021,gold,10)
  box(border,v*x,v*y,.045,.023,.005,.006,brown).rotation.z=x*y*.493
 }
 pack(border)
 const panel=plane(p,0,0,.001,span,span,mat(0xffffff,.76,0,{map:trackPattern(w)}))
 return panel
}
function partition(root,w,span,walls){
 const tile=span/w,offset=span*.5
 const rails=group(root)
 const edge=mat(0xf8d78e,.399,.28),body=brass()
 for(let p=0;p<w*w;p++){
  const x=p%w,y=Math.floor(p/w),u=(x+.5)*tile-offset,v=offset-(y+.5)*tile
  if(x+1<w&&(walls[p]&2)){
   box(rails,u+tile*.5,v-.009,.004,.071,tile+.022,.004,night)
   box(rails,u+tile*.5,v,.046,.039,tile+.028,.075,body,.011,1)
   box(rails,u+tile*.5,v,.086,.023,tile+.009,.009,edge)
   for(let side of [-1,1])onFace(rails,u+tile*.5,v+tile*.5*side,.052,.026,.076,body,12)
  }
  if(y+1<w&&(walls[p]&4)){
   box(rails,u,v-tile*.5-.011,.004,tile+.018,.069,.004,night)
   box(rails,u,v-tile*.5,.045,tile+.029,.039,.074,body,.012,1)
   box(rails,u,v-tile*.5,.085,tile+.009,.023,.009,edge)
   for(let side of [-1,1])onFace(rails,u+tile*.5*side,v-tile*.5,.052,.026,.076,body,12)
  }
 }
 return pack(rails)
}
function buildNut(p,i,cell){
 const shade=onFace(p,0,0,.013,cell*.307,.004,mat(0x091b1c,.89),18)
 const nut=group(p),shell=group(nut)
 const color=mat(vaultMetal[i],.275,.52)
 const edge=mat(0xffdda2,.271,.5)
 const n=32
 lathe(shell,0,0,0,[[0,-.995],[.262,-.916],[.61,-.77],[.798,-.481],[.901,-.08],[.932,.352],[.741,.617],[.538,.816],[0,.896]],color,n)
 for(let j=0;j<12;j++){
  const t=j*TAU/12
  const pts=[[.137,-.944],[.619,-.779],[.861,-.315],[.929,.105],[.89,.398],[.63,.687]].map(([r,y])=>[Math.sin(t)*r,y,Math.cos(t)*r])
  pipe(shell,pts,.015,edge,9,5)
 }
 for(let j=0;j<4;j++)ring(shell,0,.513+j*.095,0,.837-.084*j,.081,edge,22).rotation.x=.5*PI
 rod(shell,[0,.82,0],[.28,1.046,.009],.102,edge,10,.072)
 pack(shell)
 nut.scale.setScalar(cell*.323)
 nut.rotation.z=-.42
 const light=glow(p,0,0,.099,.621,0xfde192,.292)
 const clip=group(p)
 const iron=mat(0xdb9239,.316,.538)
 for(let side of [-1,1]){
  box(clip,side*.098,.001,0,.022,.086,.052,iron,.008)
  box(clip,side*.079,0,.017,.024,.075,.025,night)
 }
 box(clip,0,.004,.002,.192,.019,.018,iron)
 pack(clip)
 clip.rotation.z=.713
 clip.scale.setScalar(cell/.311)
 return {nut,shade,clip,light}
}
function keySlot(root,z,cell){
 const g=group(root,0,0,z)
 const light=flat(0xffc04c)
 onFace(g,0,0,.003,cell*.364,.007,0x07141a,28)
 ring(g,0,0,.009,cell*.367,.009,brass(),31)
 ring(g,0,0,.014,cell*.359,.006,light,31)
 for(let j=0;j<4;j++){
  const a=j*PI*.5
  const arrow=cyl(g,cell*.408*Math.sin(a),cell*.408*Math.cos(a),.018,.016,.028,light,6,.001)
  arrow.rotation.z=PI-a
 }
 onFace(g,0,.011,.018,.021,.011,light,14)
 box(g,0,-.014,.018,.018,.042,.011,light)
 return {socket:g,light}
}
function seal(p,span){
 const panel=group(p)
 const emery=mat(0x3c6171,.64,.34)
 box(panel,0,0,.008,span-.009,span-.009,.007,0x1d343a)
 for(let i=-9;i<=9;i++)box(panel,i*span*.053,0,.012,.008,span-.014,.002,emery)
 const c=flat(0xdac18d,{map:logo(),transparent:true,opacity:.294})
 plane(panel,0,0,.014,span*.86,span*.86,c)
 pack(panel)
 return panel
}
function tileXY(pos,w,span){
 const [x,y]=vaultIndex(pos,w),step=span/w
 return [(x+.5)*step-span*.5,span*.5-(y+.5)*step]
}
function plate(scene,data,metric,i){
 const {w}=data,{span,x,y}=metric
 const p=group(scene,x(i),y,0),cell=span/w
 const cover=riveted(p,span,i,w)
 const frozen=seal(p,span)
 const marble=buildNut(p,i,cell)
 const pocket=keySlot(p,.018,cell)
 const [u,v]=tileXY(data.goal[i],w,span)
 pocket.socket.position.set(u,v,.018)
 const guide=group(p)
 const dash=flat(0x86efd6,{transparent:true,opacity:.85,depthWrite:false})
 const trace=cyl(guide,0,0,0,.009,1,dash,8)
 const ghost=ring(guide,0,0,.115,cell*.262,.009,dash,24)
 return {p,cover,frozen,marble,pocket,i,guide,dash,trace,ghost}
}
function prize(p,index){
 const gem=group(p),plate=group(gem),item=group(gem,0,0,.138)
 const gold=brass(),light=flat(0xffdf8f)
 onFace(plate,0,0,0,.676,.078,night,54)
 ring(plate,0,0,.052,.662,.041,gold,48)
 ring(plate,0,0,.052,.605,.006,light,48)
 halo(plate,.566,42,gold,1.321)
 glow(plate,0,0,.114,1.66,0xe8a951,.567)
 pack(plate)
 const rnd=rng(411)
 if(index===0){
  ring(item,0,0,0,.269,.126,mat(0xcd752d,.47),54)
  for(let i=0;i<293;i++){
   const t=rnd()*TAU,r=(rnd()-.5)*.212
   oval(item,Math.sin(t)*(.269+r),Math.cos(t)*(.269+r),Math.sqrt(.126*.126-r*r),.006,.009,.006,0x3e3737,6).rotation.z=rnd()*TAU
  }
 }else if(index===1){
  const silver=mat(0x9b8c5c,.387,.52)
  onFace(item,0,0,0,.39,.064,silver,52)
  ring(item,0,0,.034,.378,.014,gold,43)
  ring(item,0,0,.034,.329,.004,gold,46)
  for(let side of [-1,1]){
   box(item,.182*side,0,.036,.055,.338,.023,gold)
   box(item,.091*side,.019,.036,.049,.297,.023,gold).rotation.z=side*-.641
   box(item,.189*side,-.162,.036,.162,.024,.023,gold)
  }
 }else if(index===2){
  oval(item,0,-.041,0,.355,.331,.324,mat(0xc32218,.294),30)
  const l=group(item,0,.251,.148)
  for(let i=0;i<6;i++){
   const a=i*TAU/6
   oval(l,.091*Math.cos(a),.081*Math.sin(a),.077,.129,.033,.036,0x508845,11).rotation.z=a
  }
  rod(l,[0,0,0],[.09,.178,.177],.024,0x509239,8,.014)
 }else if(index===3){
  for(let s of [-1,1])for(let i=0;i<29;i++){
   const y=i/32-.352
   const x=s*.112*Math.sin(PI*(i+4)/34)
   const blade=oval(item,x*.56,y,0,.029,.087+Math.abs(x)*.467,.024,i%2?gold:0xdfa039,10)
   blade.rotation.z=-s*.734
  }
  rod(item,[0,-.537,.022],[0,.416,.022],.015,gold,10,.003)
  item.rotation.z=-.66
 }else if(index===4){
  ring(item,0,.251,0,.127,.019,gold,24)
  ring(item,0,-.103,0,.231,.021,gold,22)
  oval(item,0,-.103,0,.195,.195,.176,mat(0x7bbaba,.22,.48),21)
  oval(item,-.052,-.066,.165,.027,.039,.008,light,12)
 }else{
  const biscuit=group(item)
  box(biscuit,0,0,0,.669,.729,.232,0x914119,.097,3)
  box(biscuit,0,0,.062,.56,.628,.132,0xe5a553,.082,3)
  for(let i=0;i<234;i++){
   const x=(rnd()-.5)*.502,y=(rnd()-.5)*.557,r=rnd()*.016+.003
   oval(biscuit,x,y,.128,r*.83,r,.003,i%3===0?0xffdb94:0xb76f29,6)
  }
  biscuit.rotation.z=-.22
 }
 pack(item)
 return {gem,item}
}
export class VaultSet{
 constructor(v){
  this.v=v
  const d=v.m.a.data
  this.wall=safeWall(v.scene,d.count)
  this.metric=vaultMetric(d.count)
  this.reset()
 }
 reset(){
  const {v,metric}=this,{a}=v.m,d=a.data
  if(this.booth)dispose(this.booth)
  this.booth=group(v.scene)
  this.boards=Array.from({length:d.count},(_,i)=>plate(this.booth,d,metric,i))
  this.loot=prize(this.booth,a.round-1)
  this.loot.gem.visible=false
 }
 sheets(){
  const {v,metric}=this
  const {w}=v.m.a.data
  for(const board of this.boards){
   const lines=v.walls?.[board.i]
   board.frozen.visible=!lines
   if(!!board.rails===!!lines)continue
   if(board.rails){dispose(board.rails);board.rails=null}
   if(lines)board.rails=partition(board.p,w,metric.span,lines)
  }
 }
 update(now,dt){
  const {v,metric}=this,{m,g}=v,{a,me}=m,d=a.data,{span}=metric
  const t=g.t
  const moving=d.motion&&now<d.busy
  const motion=d.motion
  const progress=moving?clamp((now-motion.at)/motion.duration):1
  const easing=progress*progress*(3-2*progress)
  const bounce=moving?Math.sin(PI*progress):0
  const opening=d.clearAt?clamp((now-d.clearAt+2950)/574):0
  const spin=opening*Math.PI
  for(const board of this.boards){
   const {i,p,marble,pocket,guide,ghost,trace,dash}=board
   const cell=d.pos[i],fitted=cell===d.goal[i]
   const [x,y]=tileXY(cell,d.w,span)
   const [u,z]=moving?tileXY(motion.from[i],d.w,span):[x,y]
   const k=u+(x-u)*easing,l=z+(y-z)*easing
   const tilt=moving?motion.dir:d.lead
   const lean=moving?.081*bounce:d.release?.044:0
   p.rotation.y=lerpScalar(p.rotation.y,tilt===1?lean:tilt===3?-lean:0,26,dt)
   p.rotation.x=lerpScalar(p.rotation.x,tilt===0?-lean:tilt===2?lean:0,26,dt)
   p.position.z=-opening*.107
   p.position.x=metric.x(i)*(1+opening*.118)
   marble.nut.position.set(k,l,.087+span/d.w*.218)
   const rock=bounce*(k===x&&l===y?0:1)
   marble.nut.rotation.x=(z-y)*easing*17*rock
   marble.nut.rotation.z=-.46+(u-x)*easing*16*rock
   marble.shade.position.set(k+.008,l-.014,.019)
   marble.light.visible=fitted&&!moving
   marble.light.position.set(k,l,.065)
   pocket.light.color.setHex(fitted?0x67fac1:0xffd867)
   pocket.socket.scale.setScalar(fitted?1.09:1+.051*Math.sin(t*4.29+i))
   const pinned=moving?motion.locks&1<<i:d.clamp&1<<i
   marble.clip.visible=!!pinned
   marble.clip.position.set(k,l,.241)
   const target=v.preview(i)
   const draw=!moving&&!d.clearAt&&target!=null&&target!==cell
   guide.visible=draw
   if(draw){
    const [dx,dy]=tileXY(target,d.w,span)
    ghost.position.set(dx,dy,.111)
    const col=target===d.goal[i]?0x94ffc1:me.vote===4?0xffba8e:0x9ae6fc
    dash.color.setHex(col)
    dash.opacity=.757+Math.sin(g.t*7.61)*.183
    lineBetween(trace,x,y,.109,dx,dy,.109)
   }
  }
  const {gem,item}=this.loot
  gem.visible=!!opening
  if(opening){
   gem.position.set(0,.083,.237+.291*opening)
   gem.rotation.z=(1-opening)*1.99
   gem.scale.setScalar(Math.max(.001,opening+.174*Math.sin(spin)))
   item.rotation.y=.266*Math.sin(t*3.1)
  }
 }
}
