import * as T from 'three'
import {ao,block,box,C,canvasTex,cyl,flat,glow,grid,group,imageTex,label,lathe,mat,mesh,mix,oval,pack,PI,pipe,plane,ring,rng,rod,stitch,TAU,tex,textured,tint,V} from './geo'
import {bolt,capsule,china,circ,cloth,curved,disk,ease,edging,grain,metal,particles,profile,saturate,smooth,tile} from './details'

// Original period prints for the living room, a travelling naturalist's souvenirs.
export function print(name){
 return tile('print/'+name,(c,w,h)=>{
  const next=rng(name==='palms'?333:1234)
  c.fillStyle='#eddcc0';c.fillRect(0,0,w,h)
  c.save()
  c.scale(w/500,h/650)
  c.beginPath();c.rect(23,21,454,551);c.clip()
  let bg=c.createLinearGradient(0,20,0,579)
  bg.addColorStop(0,name==='palms'?'#2b7470':'#7eaf9a')
  bg.addColorStop(.73,name==='palms'?'#edd18e':'#f2d795')
  bg.addColorStop(1,'#efaa65')
  c.fillStyle=bg;c.fillRect(22,20,458,558)
  c.fillStyle='#f7da88';c.beginPath();c.arc(318,177,101,0,TAU);c.fill()
  for(let j=0;j<4;j++){
   c.fillStyle=['#bc9d67','#cb7549','#92533d','#293f36'][j]
   c.beginPath();c.moveTo(0,560)
   let y=328+56*j
   for(let i=0;i<25;i++){
    let x=22*i
    c.lineTo(x,y+27*Math.sin(i*.29+1.37*j)+11*Math.sin(i*.64)+17*next())
   }
   c.lineTo(525,600);c.lineTo(0,610);c.fill()
  }
  c.fillStyle='#527e72';c.beginPath();c.moveTo(11,372)
  c.bezierCurveTo(111,431,202,356,321,421);c.bezierCurveTo(291,439,264,431,203,438)
  c.bezierCurveTo(121,448,364,472,431,460);c.bezierCurveTo(583,437,493,497,487,535)
  c.lineTo(11,555);c.closePath();c.fill()
  for(let i=0;i<61;i++){
   c.fillStyle=i%2?'#f3b556':'#fdda8a'
   c.fillRect(next()*283+13,416+next()*90,16+next()*22,1+next()*2)
  }
  function palm(x,y,length,angle,shade){
   c.save();c.translate(x,y);c.rotate(angle);c.scale(length/340,length/340)
   c.fillStyle=shade;c.beginPath();c.moveTo(-19,3);c.bezierCurveTo(1,-88,66,-194,53,-328)
   c.lineTo(61,-328);c.bezierCurveTo(88,-177,43,-97,21,2);c.fill()
   c.translate(57,-321)
   for(let i=0;i<10;i++){
    c.save();c.rotate(i*TAU/10+next()*.2)
    c.scale(.73+next()*.63,.76+next()*.31)
    c.beginPath();c.moveTo(0,0);c.bezierCurveTo(63,-38,112,-21,153,38)
    for(let j=12;j>0;j--){
     let x=j*11,t=x/153
     let f=18*t*t+28*t
     c.lineTo(x,f+next()*24);c.lineTo(x-2,f-.7)
    }
    c.fill();c.restore()
   }
   c.restore()
  }
  palm(42,546,378,-.061,'#173731')
  palm(438,562,201,-.33,'#1a4337')
  palm(499,564,251,-.31,'#2f503f')
  for(let j=0;j<9;j++){
   let x=next()*173+233,y=next()*73+136
   c.strokeStyle='#512e21';c.lineWidth=2.2
   c.beginPath();c.moveTo(x-17,y-5);c.quadraticCurveTo(x-3,y-5,x,y+2)
   c.quadraticCurveTo(x+8,y-4,x+17,y-2);c.stroke()
  }
  c.restore()
  c.fillStyle='#153e39';c.font='bold '+Math.round(h*.059)+'px Georgia';c.textAlign='center'
  c.fillText('З А П О В Е Д Н И К   № 1 7',w*.5,h*.963,w*.79)
  const p=c.getImageData(0,0,w,h)
  for(let i=0;i<p.data.length;i+=4){
   let noise=(next()-.5)*25+(next()>.991?73:0)
   p.data[i]+=noise;p.data[i+1]+=noise;p.data[i+2]+=noise
  }
  c.putImageData(p,0,0)
 },684,856)
}
function readingCorner(w,m){
 const g=w.g
 const lamp=group(g,-3.927,0,1.656)
 cyl(lamp,0,.037,0,.208,.071,m.gun,34,.188)
 cyl(lamp,0,.073,0,.116,.038,m.brass,24,.068)
 cyl(lamp,0,.78,0,.019,1.486,m.antique,14)
 circ(lamp,0,.271,0,.024,.005,m.gun,14)
 profile(lamp,0,1.378,0,[[.023,0],[.079,.041],[.093,.095],[.082,.157],[.048,.247],[.042,.286]],m.jade,28)
 let fabric=cloth(0xd9ac6e,.71)
 fabric.side=T.DoubleSide;fabric.emissive.setHex(0xffbf77);fabric.emissiveIntensity=.126
 const geo=stitch(grid(72,3,(u,v)=>{
  const a=TAU*u,r=.267-.069*v+.006*Math.sin(u*TAU*29)
  return {p:[r*Math.cos(a),1.563+.361*v,r*Math.sin(a)],uv:[u*3,v]}
 },true),72,3)
 mesh(lamp,geo,fabric)
 circ(lamp,0,1.566,0,.267,.009,m.nut,48)
 circ(lamp,0,1.922,0,.198,.007,m.nut,44)
 oval(lamp,0,1.681,0,.054,.084,.054,0xf7ca73,12)
 const cone=glow(lamp,0,1.594,.033,.847,0xffb759,.187)
 pipe(lamp,[[0,1.686,0],[.058,1.563,.017],[.071,1.318,.023]],.0018,m.iron,9,4)
 oval(lamp,.071,1.31,.024,.011,.017,.011,m.brass,12)
 ao(lamp,0,.001,0,.713,.706,.76)
 w.hit(-3.927,.843,1.656,.055,1.647,.055)
 w.hit(-3.927,1.739,1.656,.447,.352,.447)
 w.tick((t,dt,s)=>{
  cone.material.opacity=ease(cone.material.opacity,s.lights?.58:.121,8,dt)
  fabric.emissiveIntensity=.117+cone.material.opacity*1.17
 })
}
function shafts(w){
 const map=tile('haze',(c,width,height)=>{
  let next=rng(919)
  for(let x=0;x<width;x++){
   let u=(x/width-.5)*2
   let f=Math.exp(-u*u*6)*(.73+next()*.19+.083*Math.sin(21*u)+.039*Math.sin(53*u))
   let grad=c.createLinearGradient(0,0,0,height)
   for(let [v,a] of [[0,0],[.07,.8],[.29,.95],[.63,.35],[1,0]])grad.addColorStop(v,'rgba(255,255,255,'+f*a+')')
   c.fillStyle=grad;c.fillRect(x,0,1,height)
  }
 },192,96)
 const shafts=[]
 for(let [x,y,z,wx,wy,opacity,len] of [[-2.531,2.367,-4.42,.422,.71,.058,7.276],[-1.39,1.821,-4.45,.323,-.749,.035,7.21],[-.384,1.926,-4.45,.654,.317,.051,7.322],[.622,2.412,-4.45,.884,.476,.063,7.63],[3.223,1.982,-4.38,.412,.314,.047,5.59]]){
  const tint=flat(0xffdf9b,{map,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,toneMapped:false,opacity})
  tint.forceSinglePass=true
  const geo=grid(1,1,(u,v)=>{
   const f=(1-v)*len,h=(u-.5)*2
   return [x+wx*h+f*.375,y+wy*h-f*.177,z+f]
  })
  const o=mesh(w.live,geo,tint)
  o.frustumCulled=false;o.renderOrder=4;o.castShadow=false
  shafts.push([o,opacity])
 }
 let flare=glow(w.live,-1.628,2.721,-4.268,3.35,0xffce87,.176)
 let flare2=glow(w.live,3.112,2.393,-4.282,1.961,0xffcd83,.117)
 w.tick((t,dt,s,pos)=>{
  let strength=w.quality===0?0:smooth((pos.z+3.968)/2.9)
  flare.visible=flare2.visible=strength>0
  flare.material.opacity=.24*strength;flare2.material.opacity=.137*strength
  for(let [o,opacity] of shafts){
   o.visible=strength>0
   o.material.opacity=opacity*strength
  }
 })
}
export function interiorLight(w,m){
 shafts(w)
 readingCorner(w,m)
}
