import * as T from 'three'
import {PI,TAU,V,group,mat,mesh,oval,pipe,grid,stitch,canvasTex,tex,rng,pack} from './geo'
import {Panorama} from './nevaMesh'

const {sin,cos,abs,min,max,exp,atan2}=Math
const clip=(x,l=0,h=1)=>max(l,min(h,x))
const smooth=t=>{t=clip(t);return t*t*(3-2*t)}
const fade=(x,a,b)=>smooth((x-a)/(b-a))
const lerp=(a,b,t)=>a+(b-a)*t
const damp=(a,b,t,dt)=>lerp(a,b,1-exp(-t*dt))
// Transverse sections, in metres from the highest part of the back.
// z, half width, crown, ventral surface and side fullness. A flexible neck
// grows out of the shoulders. The face and its whisker pads share one bone.
const shape=[
 [-1.052,.014,.017,-.008,.01],
 [-1.021,.096,.069,-.064,.014],
 [-.972,.143,.123,-.107,.018],
 [-.923,.171,.188,-.142,.022],
 [-.853,.189,.222,-.158,.02],
 [-.786,.189,.223,-.183,.017],
 [-.709,.184,.198,-.201,.017],
 [-.634,.179,.154,-.241,.013],
 [-.548,.202,.096,-.327,.03],
 [-.413,.247,.037,-.449,.044],
 [-.286,.282,.008,-.511,.046],
 [-.143,.302,.001,-.541,.037],
 [.012,.309,.001,-.557,.031],
 [.196,.302,-.003,-.546,.031],
 [.342,.279,-.024,-.513,.023],
 [.491,.237,-.064,-.467,.008],
 [.615,.189,-.106,-.438,-.001],
 [.726,.149,-.159,-.406,-.005],
 [.83,.112,-.214,-.391,.01],
 [.903,.068,-.259,-.371,.01],
 [.948,.003,-.312,-.32,.004]
]
function sample(list,t,k){
 const n=list.length-1,u=t*n,i=Math.floor(u),s=u-i
 const a=list[max(0,i-1)][k],b=list[i][k],c=list[min(n,i+1)][k],d=list[min(n,i+2)][k]
 const tangent0=.5*(c-a),tangent1=.5*(d-b)
 return lerp(b,c,s*s*(3-2*s))+s*(1-s)*((1-s)*tangent0-s*tangent1)
}
function fur(which){
 return tex('seal-coat-'+which,()=>canvasTex(1024,1024,(c,w,h)=>{
  const random=rng(which?164003:82831)
  const belly=which?'#bfb9a9':'#dad7cc',coat=which?'#3e4243':'#546571',cheek=which?'#888478':'#97a3a4'
  const g=c.createLinearGradient(0,0,w,0)
  for(const [t,hue] of [[0,belly],[.148,belly],[.234,cheek],[.308,coat],[.463,coat],[.5,which?'#323231':'#48545c'],[.54,coat],[.7,coat],[.762,cheek],[.85,belly],[1,belly]])g.addColorStop(t,hue)
  c.fillStyle=g;c.fillRect(0,0,w,h)
  function blot(x,y,rx,ry,rim){
   const angle=random()*TAU
   c.beginPath()
   for(let j=0;j<20;j++){
    const s=j*TAU/20,r=1+.088*sin(3*s+angle)+.091*cos(5*s-angle)+random()*.067
    c.lineTo(x+rx*cos(s)*r,y+ry*sin(s)*r)
   }
   c.closePath()
   c.fillStyle=(random()>.24?'#202332':'#152b36');c.globalAlpha=.11+random()*.249;c.fill()
   if(rim){
    c.strokeStyle=which?'#c4b8a2':'#cfdfd8'
    c.lineWidth=1+random()*3.66;c.globalAlpha=.218+random()*.288;c.stroke()
   }
  }
  for(let i=0;i<637;i++){
   const x=.148+.717*random(),y=random()*.746+.247
   const radius=2.4+random()**3*16.883
   blot(w*x,y*h,radius*(.821+random()*.67),radius*(.617+.594*random()),radius>8.3&&random()>.142)
  }
  const cheekFade=c.createLinearGradient(0,0,0,401)
  cheekFade.addColorStop(0,belly);cheekFade.addColorStop(.267,cheek);cheekFade.addColorStop(.601,'#f3e8cd15');cheekFade.addColorStop(1,'#f3e8cd00')
  c.globalAlpha=1;c.fillStyle=cheekFade;c.fillRect(0,0,w,401)
  for(let i=0;i<119;i++){
   const u=random()*.538+.231
   blot(w*u,113+random()*283,random()*7+1,random()*5+2,false)
  }
  for(let i=0;i<5130;i++){
   const u=random(),v=random()
   c.globalAlpha=.076+random()*.144
   c.strokeStyle=i%3?'#1e2d31':'#dbecdc'
   const l=4+random()*12
   c.lineWidth=.21+random()*.73;c.beginPath();c.moveTo(u*w,v*h)
   c.lineTo(u*w+l*((u-.5)*.371+(random()-.5)*.227),v*h+l)
   c.stroke()
  }
  c.globalAlpha=1
  const d=c.getImageData(0,0,w,h),a=d.data
  for(let i=0;i<a.length;i+=4){
   const k=(random()-.5)*21
   a[i]+=k;a[i+1]+=k;a[i+2]+=k
  }
  c.putImageData(d,0,0)
 }))
}
function animal(w,container,i){
 const cols=68,rows=94
 const skinIndex=[],weight=[]
 const geo=grid(cols,rows,(u,v)=>{
  const z=sample(shape,v,0),x=sample(shape,v,1),top=sample(shape,v,2),bottom=sample(shape,v,3)
  const a=TAU*(u-.5),f=cos(a),half=(top-bottom)*.5
  const throat=.0032*sin(119*z+3.1*f)*fade(z,-.793,-.691)*fade(z,-.448,-.613)*fade(f,.3,-1)
  const breadth=sample(shape,v,4)
  const r=sin(a)
  let a0=0,a1=0,b=0
  if(z<-.519){a0=2;a1=1;b=fade(z,-.712,-.519)}
  else if(z<0){a0=1;a1=0;b=fade(z,-.525,-.25)}
  else if(z<.512){a0=0;a1=3;b=fade(z,.218,.51)}
  else{a0=3;a1=4;b=fade(z,.517,.826)}
  skinIndex.push(a0,a1,0,0);weight.push(1-b,b,0,0)
  return {p:[r*(x*(1+breadth*r*r)+throat),bottom+half*(1+f)+throat*f,z],uv:[u,1-v]}
 },true)
 stitch(geo,cols,rows)
 geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(skinIndex,4))
 geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weight,4))
 const map=fur(i)
 const finish=mat(0xffffff,.336,.062,{map,bumpMap:map,bumpScale:.0016,envMapIntensity:1.034})
 const body=new T.SkinnedMesh(geo,finish)
 body.castShadow=body.receiveShadow=true
 body.frustumCulled=false
 container.add(body)
 function joint(parent,x,y,z){
  const bone=new T.Bone();parent.add(bone);bone.position.set(x,y,z);return bone
 }
 const spine=joint(body,0,0,0)
 const neck=joint(spine,0,-.139,-.421)
 const head=joint(neck,0,.087,-.244)
 const hip=joint(spine,0,-.263,.349)
 const tail=joint(hip,0,-.03,.333)
 const rig=new T.Skeleton([spine,neck,head,hip,tail])
 body.bind(rig)
 w.cleanup.push(()=>rig.dispose())
 const face=group(head,0,.052,.665)
 const rear=group(tail,0,.293,-.682)
 return {body,spine,neck,head,hip,tail,face,rear}
}
function eyelid(root,upper,hair){
 const bands=7,segments=22
 const pts=(u,v,k)=>{
  const a=(u-.5)*PI
  const r=.0413
  const inner=lerp(upper?1.044:-.806,-.046,k)
  const lid=lerp(inner,upper?1.72:-1.71,v)
  return [r*sin(a),r*cos(a)*sin(lid),r*cos(a)*cos(lid)*.865]
 }
 const geometry=grid(segments,bands,(u,v)=>pts(u,v,0),!upper)
 const blink=grid(segments,bands,(u,v)=>pts(u,v,1),!upper)
 geometry.morphAttributes.position=[blink.attributes.position]
 geometry.morphAttributes.normal=[blink.attributes.normal]
 const obj=mesh(root,geometry,hair)
 obj.castShadow=false
 return obj
}
function eyes(frame,i){
 const iris=mat(i?0x543a21:0x493423,.236,.09)
 const black=mat(0x0b1214,.217,.151)
 const glass=mat(0x070b0e,.117,.127,{envMapIntensity:1.21})
 const lid=mat(i?0x393631:0x3f4543,.389,.036,{side:T.DoubleSide})
 const glint=new T.MeshBasicMaterial({color:0xfff8de})
 const parts=[]
 for(const k of [-1,1]){
  const eye=group(frame,k*.121,.092,-.948)
  eye.quaternion.setFromUnitVectors(V(0,0,1),V(.621*k,.231,-.747).normalize())
  oval(eye,0,0,-.004,.0451,.039,.0251,black,20)
  const lens=group(eye)
  oval(lens,0,0,.001,.0387,.0342,.0271,iris,24)
  oval(lens,0,0,.007,.0318,.0322,.0247,glass,24)
  oval(lens,-.008,.013,.028,.0046,.0048,.0021,glint,10).castShadow=false
  oval(lens,.004,.015,.028,.0016,.0019,.0013,glint,8).castShadow=false
  parts.push({lens,top:eyelid(eye,true,lid),bottom:eyelid(eye,false,lid)})
 }
 return (blink,yaw,pitch)=>{
  for(const p of parts){
   p.top.morphTargetInfluences[0]=p.bottom.morphTargetInfluences[0]=blink
   p.lens.rotation.set(-pitch*.178,yaw*.197,0)
   p.lens.visible=blink<.929
  }
 }
}
function faceFeatures(root,i){
 const muzzle=group(root),jaw=group(root,0,-.044,-.967)
 const tan=mat(i?0xbeb5a2:0xc9c9b8,.638,.017)
 const rubber=mat(0x302d28,.31,.146),black=mat(0x130f11,.632,.07)
 const throat=mat(0x633439,.792,.016)
 const whiskers=[]
 const rand=rng(21744)
 for(const k of [-1,1]){
  const lip=oval(muzzle,k*.054,.008,-1.009,.078,.059,.068,tan,24)
  lip.rotation.z=k*.266
  const wing=oval(muzzle,k*.026,.057,-1.061,.035,.03,.022,rubber,20)
  wing.rotation.z=.393*k
  const hole=oval(muzzle,k*.026,.057,-1.081,.0081,.018,.0066,black,14)
  hole.rotation.z=-.49*k
  const ear=oval(muzzle,k*.192,.034,-.772,.0065,.011,.0149,black,11)
  ear.rotation.x=-.57
  const strands=group(root,k*.076,.025,-1.026)
  const q=new Panorama()
  const hair=mat(0xffffff,.551,.073,{vertexColors:true})
  for(let j=0;j<19;j++){
   const u=(j%6+.43*(j%3))/6,c=Math.floor(j/6)
   const x=.044*u,y=.018-.017*c+.003*rand(),z=-.043+.032*u+.0045*c
   const spread=.085+.123*rand(),up=.099*(rand()-.472),forward=.038+.121*rand()
   const point=n=>[k*(x+n*spread),y+up*n-.044*n*n,z-forward*n+.088*n*n]
   const tone=j%4===0?0x342d2c:j%3===0?0xb7a58d:0xeee2c6
   for(let l=0;l<6;l++){
    q.pole(point(l/6),point((l+1)/6),.00104*(1-l*.131),hair,tone,4,.00104*(1-(l+1)*.131))
   }
   const [px,py,pz]=point(0)
   q.pole([px,py,pz+.003],[px,py,pz-.001],.00177,hair,0x362925,6,.00131,true)
  }
  q.flush(strands,{cast:false})
  whiskers.push(strands)
 }
 oval(muzzle,0,.045,-1.065,.044,.031,.019,rubber,20)
 pipe(muzzle,[[0,.039,-1.08],[0,.008,-1.072],[0,-.022,-1.069]],.00281,black,9,5)
 oval(muzzle,0,-.042,-1.003,.094,.015,.056,black,19)
 oval(jaw,0,-.014,-.029,.087,.028,.068,tan,21)
 oval(jaw,0,.003,-.047,.062,.009,.039,throat,14)
 pipe(muzzle,[[-.088,-.028,-1.029],[-.051,-.041,-1.055],[0,-.034,-1.063],[.051,-.041,-1.055],[.088,-.028,-1.029]],.00349,black,17,5)
 pack(muzzle);pack(jaw)
 return (t,twitch,bark)=>{
  jaw.rotation.x=-.453*bark
  for(let i=0;i<2;i++){
   const f=whiskers[i]
   f.rotation.x=-.121*twitch+.041*sin(t*4.27+i)
   f.rotation.y=(i?1:-1)*(.081*sin(7.43*t+i)+.377*twitch)
  }
 }
}
function paddle(root,k,hind,material,nail){
 const arm=hind?group(root,k*.071,-.31,.793):group(root,k*.217,-.204,-.333)
 const scale=hind?1.24:1
 const sample=(u,t)=>{
  const a=(u-.5)*TAU
  const r=sin(a),f=cos(a)
  const taper=fade(t,1,.847)
  const sx=(hind?.058+.073*t:.083+.036*sin(t*PI*.96))*(.811+.189*taper)
  const sy=(.014+.052*(1-t)**1.72)*Math.sqrt(taper)
  const digit=r*PI*2.52
  const folds=.0034*cos(2*digit)*smooth(t)
  const l=.357*scale*(1+.124*r+.116*r*r-(hind?.056:.029)*cos(2*digit))
  const z=t*lerp(.37*scale,l,smooth(t))
  const x=k*(r*sx+.043*t*t)
  const y=f*sy+folds+.013*t*t-.015*r*r
  return {p:[x,y,z],c:new T.Color().setScalar((.325+.463*taper)*(1+.054*cos(2*digit)))}
 }
 const geom=grid(28,20,sample,k>0)
 stitch(geom,28,20)
 mesh(arm,geom,material)
 if(!hind)for(let j=0;j<5;j++){
  const u=.5+Math.asin((j-2)*.386)/TAU
  const [x,y,z]=sample(u,.992).p
  pipe(arm,[[x,y,z-.012],[x,y-.003,z+.012],[x,y-.012,z+.019]],.0023,nail,6,5)
 }
 pack(arm)
 return arm
}
export function pinniped(w,parent,i){
 const obj=group(parent)
 obj.name='Балтийская нерпа'
 const {body,neck,head,hip,tail,face,rear}=animal(w,obj,i)
 const gaze=eyes(face,i),breathe=faceFeatures(face,i)
 const front=[],aft=[]
 const finish=mat(i?0x4c4946:0x3b4143,.341,.06,{vertexColors:true})
 const ivory=mat(0x8c8070,.461,.054)
 for(let k of [-1,1]){
  front.push(paddle(obj,k,false,finish,ivory));aft.push(paddle(rear,k,true,finish,ivory))
 }
 let start=-3,next=1.27+i,look=0,pitch=0,tilt=0,rolled=0
 function pose(t,dt,rider,observer,call,glance){
  const speed=rider.speed,v=clip(speed/6.81),swim=rider.ride
  const wet=swim?.wet||0,air=fade(swim?.h||0,0,.534)
  const pulse=sin(PI*clip(call/.57)),bark=smooth(pulse)
  const phase=t*2.681+i*2.883+(swim?.d||0)*.886
  const wave=sin(phase),stroke=sin(phase+1.54)
  if(t>next){start=t;next=t+2.446+1.417*abs(sin(t*11.01))}
  const shut=sin(PI*clip((t-start)/.239))
  const side=observer.x,z=-observer.z
  const attending=glance*(1-v)
  const yaw=clip(-atan2(side,max(.127,z)),-1.01,1.01)
  const up=clip(atan2(observer.y-.094,Math.hypot(side,z)),.011,.703)
  look=damp(look,yaw*attending+.107*sin(t*.891+i)*(1-v)-.071*wave*v,7.19,dt)
  pitch=damp(pitch,up*attending+.113*(1-v)-.261*wet+.177*bark+.042*stroke,6.72,dt)
  tilt=damp(tilt,.137*wave*(1-v)+.489*rider.bankAngle+.181*attending*sin(1.71*t+i),5.497,dt)
  neck.rotation.set(pitch*.337,look*.436,tilt*.23,'YXZ')
  head.rotation.set(pitch*.671,look*.561,tilt*.73,'YXZ')
  hip.rotation.set(.078*wave+.061*air,.101*sin(phase+.592)*v,.086*stroke,'YXZ')
  tail.rotation.set(.165*stroke+.116*air,.331*sin(phase-.226)*v,.081*wave,'YXZ')
  gaze(shut,yaw*attending-look,up*attending-pitch)
  breathe(t,.161*sin(t*9.471)+.233*attending+.551*bark,bark)
  for(let j=0;j<2;j++){
   const k=j?1:-1,fin=front[j]
   const p=sin(phase+.231*k),rise=cos(phase+.231*k)
   fin.rotation.set(.36-.313*rise+.177*air,k*(.657+.213*v+.619*v*p+.236*attending-.493*air),-.413*k*rise,'YXZ')
   aft[j].rotation.set(.112*k*p,.264*k+v*.176*rise,-.056*k+.13*wave)
  }
  body.castShadow=Math.abs(observer.z)<15&&Math.abs(observer.x)<15
  face.visible=Math.abs(observer.z)<26&&Math.abs(observer.x)<26
 }
 return {obj,pose}
}
