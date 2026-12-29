import * as T from 'three'
import {PI,TAU,tex,canvasTex,mat,rng} from './geo'
import {Panorama,coords} from './nevaMesh'
import {bridges} from './nevaPlan'

const {sin,cos,min,max,abs}=Math
const black=0x15272d,dark=0x253d42,brass=0xc49861,ivory=0xffeed2
const walls=[[ -129,42 ],[58,143]]
const structures=[
 {title:'ПЕНЬКОВЫЙ',steel:0x29544a,trim:0x649482,line:0xffe6ae},
 {title:'СОЛЯНОЙ',steel:0x793231,trim:0xd08b67,line:0xf9d9a1},
 {title:'КАНАТНЫЙ',steel:0x314d6b,trim:0x6485a9,line:0xd4e6d9},
]
const clip=t=>min(1,max(0,t))

// A soft amount of diffuse light reaches the underside of the deck even
// when the real-time shadow camera is looking at a different district.
function waterShade(w){
 const material=w.nevaWater?.material
 if(!material)return
 const compile=material.onBeforeCompile,key=material.customProgramCacheKey()
 material.customProgramCacheKey=()=>key+'/canal-shade'
 material.onBeforeCompile=function(shader,r){
  compile.call(this,shader,r)
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   float canalSpan=abs(wpWater.z-108.5);
   if(canalSpan<7.67) {
    vec3 reach=abs(vec3(-10.5,32.5,97.65)-wpWater.x);
    float span=min(min(reach.x,reach.y),reach.z);
    float tunnel=1.-smoothstep(3.83,6.21,span+nWater.x*.996);
    float shade=tunnel*(1.-smoothstep(6.581,7.699,canalSpan));
    float stone=smoothstep(5.196,7.623,canalSpan)*smoothstep(6.0,9.,abs(wpWater.x-50.));
    outgoingLight*=vec3(1.)-vec3(.497,.393,.356)*shade;
    outgoingLight*=vec3(1.)-vec3(.418,.291,.236)*stone;
    outgoingLight+=vec3(.006,.027,.026)*shade*(seaB.b+.211);
   }
   #include <opaque_fragment>
  `)
 }
}
function dampAtlas(){
 const texture=tex('canal-salt',()=>canvasTex(1536,256,(c,w,h)=>{
  const random=rng(825171),pixels=c.createImageData(w,h),d=pixels.data
  const lines=Array.from({length:44},()=>[random(),.18+.82*random(),.003+.011*random()])
  for(let ix=0;ix<w;ix++){
   const u=ix/w,a=u*TAU
   const tide=sin(13*a)*.012+sin(7*a)*.017+.014*sin(3*a)+.006*cos(47*a)
   const belt=.771+tide
   let leak=0
   for(const [x,volume,size]of lines){
    const t=abs(u-x)/size
    if(t<1.37)leak=max(leak,(1-t*.744)*volume)
   }
   const shift=sin(a*23.63)*.014+sin(a*4.947)*.042
   for(let iy=0;iy<h;iy++){
    const v=iy/h
    const noise=random()-.5
    const h0=v-belt+noise*.066
    const wet=clip((h0+.113)*6.92)
    const algae=clip((h0+.144+shift)*7.71)*clip((.112-h0)*9.41)
    const stain=leak*(.977-.968*clip(v*.812+shift))*clip(1.071-abs(noise))
    const salt=clip(1-abs(h0+.134)*66.18)*clip(.53+noise)*clip(.6+17*shift)
    const opacity=clip(wet*.386+algae*(.318+.482*noise)+.459*stain+salt*.483+.054*noise)
    const i=4*(iy*w+ix)
    d[i]=16+algae*39+48*stain+noise*16+salt*176
    d[i+1]=25+algae*51+11*stain+noise*16+salt*135
    d[i+2]=31+algae*8+6*stain+noise*9+salt*89
    d[i+3]=opacity*255
   }
  }
  c.putImageData(pixels,0,0)
 }))
 texture.wrapS=T.RepeatWrapping
 const material=mat(0xffffff,.471,.106,{map:texture,transparent:true,opacity:.926,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2})
 material.userData.shadow=false
 return material
}
function tideMarks(){
 const texture=tex('canal-ruler',()=>canvasTex(128,768,(c,w,h)=>{
  c.fillStyle='#efe5ba';c.fillRect(0,0,w,h)
  c.strokeStyle='#14253d';c.lineWidth=7;c.strokeRect(4,4,w-8,h-8)
  for(let i=0;i<60;i++){
   const y=20+12*i,tick=i%10===0,mid=i%5===0
   c.fillStyle=i<20?'#af2618':'#0a1c30'
   c.fillRect(8,y,tick?78:mid?56:33,tick?7:4)
   if(tick){c.font='bold 54px Arial';c.fillText(String(6-i/10),59,y+66)}
  }
 }))
 return mat(0xe4ccad,.526,.104,{map:texture})
}
function ventilator(p,m,x){
 const inner=black
 const outer=0x605443
 const h=1.935
 p.box(x,h,.025,.933,.669,.074,m.stone,0x7e7266)
 p.box(x,h-.087,.074,.762,.441,.063,m.plain,inner)
 const r=.381,z=.106
 const shape=u=>h+.126+Math.sqrt(max(0,r*r-u*u))*.727
 const frame=u=>shape(u)+.109
 const base=h+.124
 const q=p.cloneAt(x,0)
 q.shape(-r,r,14,[.034,z],shape,()=>base,m.plain,inner)
 q.shape(-r,r,14,[.096,z+.064],frame,shape,m.stone,0xb19782)
 for(let j=0;j<9;j++){
  const t=(j-4)*.078,y=shape(t)
  q.box(t,(base-.433+y)/2,.138,.027,y-base+.443,.039,m.cast,outer)
 }
 q.box(0,h-.154,.134,.849,.049,.048,m.cast,outer)
 q.box(0,h-.317,.111,1.161,.107,.232,m.stone,0xb09d87)
 q.box(0,h-.396,.079,1.019,.063,.193,m.stone,0x867261)
}
function stanchion(q,m,x,i){
 const brown=i%2?0x765540:0x826145
 q.box(x,1.007,.116,.184,1.776,.194,m.wood,brown)
 for(let h of [.881,1.629,1.851]){
  q.box(x,h,.132,.209,.118,.218,m.cast,0x473b32)
  q.pole([x,h,.223],[x,h,.254],.019,m.cast,brass,6,.019,true)
 }
 q.box(x,1.938,.115,.208,.073,.206,m.cast,dark)
 q.pole([x,1.799,.221],[x,1.799,.297],.037,m.cast,black,8,.026,true)
 const point=j=>[x+.088*sin(j*TAU/14),1.711+.088*cos(j*TAU/14),.265+.023*sin(j*TAU/14)]
 for(let j=0;j<14;j++)q.pole(point(j-.091),point(j+1.091),.012,m.cast,brass,5)
}
function bankDetails(w,m){
 const mark=tideMarks(),stain=dampAtlas()
 const q=new Panorama()
 for(const a of [-1,1]){
  const z=a>0?101:116
  for(const [left,right] of walls){
   const p=q.cloneAt((left+right)*.5,z,a>0?0:PI),len=right-left
   p.plane(0,1.543,.023,len,2.809,stain,0xffffff,coords(0,0,len/19.774,1))
   let num=0
   for(let x=left+(a>0?4.324:8.739);x<right-.763;x+=9.417){
    if(abs(x+79.04)<5.3||x>118&&x<126||abs(x+10.5)<4.782||abs(x-32.5)<4.837||abs(x-97.65)<4.864)continue
    const dx=(x-(left+right)*.5)*a
    if(num%3===0)ventilator(p,m,dx-1.446)
    if(num%3===1){
     p.box(dx+1.727,1.523,.083,.392,2.598,.171,m.cast,0x484742)
     p.plane(dx+1.727,1.523,.173,.358,2.571,mark,0xffffff,coords())
    }
    stanchion(p,m,dx,num++)
   }
  }
 }
 q.flush(w.live,{name:'Солёный след у воды',cast:false})
}
function plaque(){
 const map=tex('canal-arches',()=>canvasTex(1152,384,(c,w,h)=>{
  for(let i=0;i<3;i++){
   c.fillStyle='#172c36';c.fillRect(0,128*i,1152,128)
   c.strokeStyle='#d5a862';c.lineWidth=5;c.strokeRect(10,128*i+10,1132,108)
   c.fillStyle='#f0d19a';c.textAlign='center';c.font='600 74px Georgia, serif'
   c.fillText(structures[i].title+'   МОСТ',576,i*128+88,1020)
   for(let x of [51,1102]){
    c.beginPath();c.arc(x,64+i*128,11,0,TAU);c.fill()
   }
  }
 }))
 return mat(0xffffff,.515,.11,{map,emissiveMap:map,emissive:0xffdf9f,emissiveIntensity:.336})
}
function tunnelLights(w){
 const face=mat(0xffefd0,.451,.084,{emissive:0xffb862,emissiveIntensity:.601})
 const glow=tex('canal-bloom',()=>canvasTex(96,96,(c,w)=>{
  const g=c.createRadialGradient(48,48,1,48,48,48)
  g.addColorStop(0,'#ffecba');g.addColorStop(.24,'#ffdd9fad')
  g.addColorStop(.55,'#ffbc5f45');g.addColorStop(1,'#e58e4400')
  c.fillStyle=g;c.fillRect(0,0,96,96)
 }))
 const lamps=[]
 const lens=(q,x,y,z)=>lamps.push(...q.point(x,y,z))
 function finish(){
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(lamps,3))
  const halo=new T.PointsMaterial({color:0xffdb9f,size:1.946,transparent:true,map:glow,depthWrite:false,opacity:.481,blending:T.AdditiveBlending})
  const o=new T.Points(geometry,halo)
  w.live.add(o)
  w.tick((t,dt,s,p)=>{
   o.visible=p.z>51&&p.y<36
   if(o.visible){
    const n=w.night||0
    face.emissiveIntensity=.851+n*2.466;halo.opacity=.271+.538*n
   }
  })
 }
 return {face,lens,finish}
}
function luminaire(p,m,light,v){
 const post=0x203138
 const brass=0xcb9b55
 p.box(0,3.55,.238,.274,.789,.312,m.cast,post)
 p.pole([0,3.737,.223],[0,5.541,.223],.074,m.cast,post,9,.044,true)
 for(const h of [3.854,4.087,5.146,5.332])p.pole([0,h,.223],[0,h+.054,.223],.088,m.cast,brass,8,.078,true)
 p.pole([0,5.391,.223],[0,5.473,.223],.134,m.cast,post,6,.188,true)
 p.pole([0,5.476,.223],[0,5.912,.223],.146,light.face,ivory,6,.197,true)
 p.pole([0,5.902,.223],[0,5.946,.223],.252,m.cast,post,6,.252,true)
 p.pole([0,5.927,.223],[0,6.119,.223],.241,m.cast,v.trim,6,.049,true)
 p.pole([0,6.047,.223],[0,6.231,.223],.037,m.cast,brass,7,.012,true)
 for(let i=0;i<6;i++){
  const a=i*TAU/6
  p.pole([sin(a)*.151,5.426,.223+cos(a)*.151],[sin(a)*.209,5.917,.223+cos(a)*.209],.012,m.cast,post,5)
 }
 light.lens(p,0,5.711,.421)
}
function underBridge(p,m,width,light,v){
 // Recessed webs run perpendicular to the roadway, leaving both passenger
 // launches and flying parrots the original under-bridge clearance.
 for(let j=0;j<=5;j++){
  const dx=(j-2.5)*width/6
  p.box(dx,2.577,0,.064,.186,14.986,m.cast,v.steel)
  p.box(dx,2.489,0,.174,.046,14.986,m.cast,dark)
  for(let s of [-1,1]){
   const z=s*6.184
   p.pole([dx,2.48,z],[dx,2.179,s*7.45],.081,m.cast,v.steel,5,.131,true)
   if(j===1||j===4){
    p.box(dx,2.411,s*5.796,.277,.167,.338,m.cast,dark)
    p.box(dx,2.331,s*5.796,.186,.061,.291,light.face,ivory)
    light.lens(p,dx,2.284,s*5.796)
   }
  }
 }
 for(const s of [-1,1]){
  const q=p.cloneAt(0,s*7.481,s>0?PI:0)
  q.box(0,1.467,.021,width,2.727,.031,m.limestone,0x686661)
  q.box(0,1.718,.052,width,.088,.071,m.cast,black)
  for(let i of [-1,1]){
   q.pole([-width/2,1.827+.111*i,.08],[width/2,1.827+.111*i,.08],.041,m.cast,v.trim,8,.041)
   for(let k=0;k<8;k++){
    const x=(k-3.5)*width/8
    q.box(x,1.827+.111*i,.086,.073,.118,.116,m.cast,0x453f36)
    q.pole([x,1.827+.111*i,.127],[x,1.827+.111*i,.151],.02,m.cast,brass,7,.021,true)
   }
  }
 }
}
function ornateBridges(w,m){
 const bridgesHere=bridges.filter(b=>b[1]===99.978)
 const light=tunnelLights(w),font=plaque()
 for(const [i,[a,b,c,d]] of bridgesHere.entries()){
  const x=(a+c)/2,z=108.5,width=c-a
  const q=new Panorama(),v=structures[i]
  underBridge(q.cloneAt(x,z),m,width,light,v)
  for(let s of [-1,1]){
   const p=q.cloneAt(x+width*s*.5,z,s*PI/2)
   p.box(0,2.978,.165,15.016,.303,.096,m.cast,v.steel)
   for(const h of [2.858,3.12])p.box(0,h,.231,15.008,.026,.057,m.cast,v.trim)
   p.box(0,3.161,.177,15.096,.055,.17,m.cast,black)
   for(let j=-16;j<=16;j++){
    const u=j*.44
    p.box(u,2.991,.221,.042,.239,.062,m.cast,v.trim)
    for(let k of [-1,1]){
     const y=2.989+k*.083
     p.pole([u,y,.244],[u,y,.267],.0127,m.cast,brass,6,.013,true)
    }
   }
   p.box(0,3.002,.306,3.186,.407,.124,m.cast,v.trim)
   p.plane(0,3.003,.373,3.127,.356,font,0xffffff,coords(0,(2-i)/3,1,1/3))
   for(let k of [-1,1]){
    const u=7.192*k
    const head=p.cloneAt(u,0)
    head.box(0,1.349,.138,.64,2.897,.562,m.stone,0x807672)
    head.box(0,2.195,.191,.693,.179,.668,m.stone,0x968777)
    head.box(0,2.798,.179,.801,.284,.793,m.stone,0xb8a897)
    head.box(0,3.193,.179,.613,.538,.571,m.stone,0xa59c98)
    head.box(0,3.424,.181,.735,.117,.669,m.stone,0xcec1ac)
    const loc=head.point(0,1.856,.207)
    w.hit(...loc,.711,3.218,.693)
    luminaire(head,m,light,v)
    w.hit(...head.point(0,4.74,.224),.218,2.549,.238)
    w.perch(head.point(-.136,6.102,.222),head.point(.136,6.102,.222),'Мостовой фонарь')
    head.pole([0,2.813,.64],[0,3.179,.64],.064,m.cast,v.steel,8,.043,true)
   }
  }
  q.flush(w.live,{name:v.title+' мост',w,distance:93})
 }
 light.finish()
}
export function canalDecor(w,m){
 waterShade(w)
 bankDetails(w,m)
 ornateBridges(w,m)
}
