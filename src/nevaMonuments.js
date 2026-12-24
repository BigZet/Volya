import * as T from 'three'
import {ao,block,box,C,cyl,flat,glow,grid,group,label,lathe,mat,mesh,mix,oval,pack,PI,pipe,plane,ring,rng,rod,TAU,tint,textured,V} from './geo'
import {circ,disk,grain,metal,profile,tile} from './details'
import {Panorama,coords} from './nevaMesh'
import {rail} from './nevaGround'
import {windowUV,doorUV} from './nevaTextures'
import {dialMap,mounted} from './nevaSigns'
import {WALK} from './nevaPlan'

const pale=0xe5d8bc,granite=0xbaaa92,bronze=0x394c40,lead=0x567669
const gilt=0xf8bf5a,loam=0xa48273,imperial=0xe7bc6f
function structure(w,q,m,x,y,z,width,height,depth,col){
 q.box(x,y,z,width,height,depth,m,col)
 w.hit(x,y,z,width,height,depth)
}
function drum(w,x,z,start,end,radius){
 const d=end-start,y=(start+end)*.5
 for(let [a,b] of [[.944,.518],[.776,.776],[.518,.944]])w.hit(x,y,z,2*a*radius,d,2*b*radius)
}
function cross(g,x,y,z,s,m){
 const p=group(g,x,y,z)
 p.scale.setScalar(s)
 cyl(p,0,.681,0,.044,1.362,m,8)
 for(let [h,w] of [[1.078,.37],[.831,.742],[.373,.493]]){
  const bar=box(p,0,h,0,w,.062,.062,m)
  if(h<.5)bar.rotation.z=.237
  for(let sign of [-1,1])oval(p,sign*w*.5,h+(h<.5?sign*.056:0),0,.056,.056,.056,m,7)
 }
 oval(p,0,1.371,0,.079,.081,.079,m,8)
}
function goldDome(g,m,x,y,z,r,h,n=32,ribs=18){
 const p=group(g,x,y,z)
 const gold=m.gilding
 const geo=grid(n,14,(u,v)=>{
  let a=TAU*u,b=v*PI*.5
  let rim=r*Math.cos(b)*(1+.042*Math.sin(v*PI))
  return {p:[rim*Math.sin(a),h*Math.sin(b),rim*Math.cos(a)],uv:[u*7,v*2.414]}
 })
 mesh(p,geo,gold)
 for(let i=0;i<ribs;i++){
  const strut=group(p)
  strut.rotation.y=i*TAU/ribs
  let samples=[]
  for(let j=0;j<8;j++){
   let v=j/7,b=v*PI*.5
   samples.push([0,h*Math.sin(b),r*Math.cos(b)*(1+.042*Math.sin(v*PI))+r*.007])
  }
  pipe(strut,samples,r*.009,m.glint,10,4)
 }
 circ(p,0,.017,0,r,r*.017,m.glint,n)
 circ(p,0,h*.058,0,r*1.002,r*.016,m.glint,n)
 return p
}
function order(q,m,x,z,y,h,r,col=0xb58275,bell=false){
 q.pole([x,y+.193,z],[x,y+h-.472,z],r,m.trim,col,bell?9:13,r*.873)
 q.pole([x,y+.033,z],[x,y+.324,z],r*1.437,m.cast,bronze,bell?9:12,r*1.201,true)
 q.pole([x,y+.314,z],[x,y+.426,z],r*1.209,m.cast,0x877450,11,r*1.027)
 q.pole([x,y+h-.801,z],[x,y+h-.249,z],r*.961,m.cast,bronze,11,r*1.564,true)
 q.box(x,y+h-.161,z,r*3.04,.283,r*3.04,m.cast,bronze)
 if(!bell){
  q.pole([x,y+h-.87,z],[x,y+h-.799,z],r*1.036,m.cast,0xb28c4d,11)
  for(let j=0;j<9;j++){
   const a=TAU*j/9
   q.pole([x+r*Math.sin(a),y+h-.757,z+r*Math.cos(a)],[x+r*1.484*Math.sin(a),y+h-.279,z+r*1.484*Math.cos(a)],.054,m.cast,0x617055,5,.132)
  }
 }
}
function tympanum(w,s,m,x,z,angle,len,deep,small=false){
 const q=s.cloneAt(x,z,angle)
 const columns=small?6:8
 const step=len/columns
 const h=15.783,y=5.069
 // The colonnade is open all the way around the building.
 for(let i=0;i<columns;i++){
  const u=step*(i-(columns-1)*.5)
  const r=small?.319:.389
  order(q,m,u,deep-.792,y,h-y,r,loam)
  const [a,,b]=q.point(u,0,deep-.792)
  w.hit(a,.5*(h+y),b,r*1.961,h-y,r*1.961)
 }
 for(let side of [-1,1]){
  const u=side*(columns-1)*step/2
  if(deep>3.6){
   order(q,m,u,.921,y,h-y,.392,loam)
   const [a,,b]=q.point(u,0,.921)
   w.hit(a,(y+h)*.5,b,.793,h-y,.793)
  }
 }
 const caps=[[h+.071,.327,len+.156,deep+.223,granite],[h+.616,.792,len+.064,deep+.091,pale],
 [h+1.026,.127,len+.248,deep+.332,bronze],[h+1.19,.249,len+.388,deep+.492,pale],
 [h+1.361,.182,len+.67,deep+.683,granite]]
 for(let [level,H,L,D,c] of caps)q.box(0,level,deep*.5,L,H,D,m.trim,c)
 const a=q.point(-len*.5,0,-.184),b=q.point(len*.5,0,deep+.209)
 w.hit((a[0]+b[0])*.5,h+.679,(a[2]+b[2])*.5,Math.abs(a[0]-b[0]),1.479,Math.abs(a[2]-b[2]))
 const d=deep+.374,span=len*.5
 const peak=h+1.443,rise=small?2.214:2.922
 const f=u=>peak+rise*(1-Math.abs(u/span))
 q.shape(-span,span,2,[-.17,d-.241],f,()=>peak,m.trim,granite)
 q.shape(-span,span,2,[d-.231,d-.206],u=>f(u)-.094,()=>peak,m.cast,bronze)
 q.shape(-span-.231,span+.231,2,[d-.299,d+.173],u=>f(u)+.261,u=>f(u)+.041,m.trim,pale)
 q.shape(-span-.268,span+.268,2,[-.413,d+.191],u=>f(u)+.343,u=>f(u)+.265,m.sheet,lead)
 for(let i=-13;i<=13;i++){
  let u=(i/13)*span*.85,height=Math.max(.02,f(u)-peak-.409)
  const col=i%2?0x496652:0x5b7060
  q.pole([u,peak+.028,d-.046],[u*.93,peak+height*.68,d-.061],.176,m.cast,col,7,.23)
  q.pole([u*.93,peak+height*.681,d-.061],[u*.93,peak+height*.798,d-.081],.156,m.cast,col,6,.149)
  q.pole([u*.966,peak+height*.561,d-.04],[u*.881-.283,peak+height*.673,d-.04],.073,m.cast,col,5)
 }
 for(let j=0;j<32;j++)q.box(-span+.5*len/32+j*len/32,h+1.017,d-.086,.149,.221,.118,m.trim,pale,31)
 for(let side of [-1,1]){
  const u=side*(span-.313)
  q.box(u,peak+.531,d-.814,.648,.543,.687,m.trim,granite)
  q.pole([u,peak+.791,d-.814],[u,peak+1.994,d-.814],.309,m.cast,bronze,7,.141,true)
  q.pole([u,peak+1.884,d-.811],[u+side*.489,peak+2.689,d-.818],.196,m.cast,bronze,6,.024)
 }
}
function isaac(w,m,q){
 const x=-65.513,z=-41.131
 const p=q.cloneAt(x,z)
 const g=w.chunk(x,0,z)
 // Granite podium and broad stairway. The low side ledges are walkable.
 for(let i=0;i<7;i++){
  let y=3.2+(i+1)*.263
  structure(w,q,m.stone,x,y-.138,z,31.772-i*.506,.273,34.711-i*.515,0xe0d7ce)
 }
 structure(w,q,m.limestone,x,13.121,z,20.594,16.113,22.073,0xc3beb1)
 structure(w,q,m.trim,x,21.194,z,21.313,.586,22.793,pale)
 structure(w,q,m.sheet,x,21.619,z,21.483,.242,22.957,lead)
 for(let a=0;a<4;a++){
  const small=a%2===1
  let angle=PI*.5*a
  const distance=small?10.297:11.0365
  const w0=small?22.074:20.594
  const fx=x+Math.sin(angle)*distance,fz=z+Math.cos(angle)*distance
  const side=q.cloneAt(fx,fz,angle)
  tympanum(w,q,m,fx,fz,angle,small?15.611:17.744,small?3.178:4.066,small)
  const [d1,d2]=small?[3.167,6.219]:[2.907,5.771]
  for(let u of [-d2,-d1,0,d1,d2]){
   const door=Math.abs(u)<.02
   if(door){
    side.plane(0,8.892,.018,3.19,7.673,m.entry,0xb6a685,doorUV(3))
    for(let n of [-1,1])side.box(n*1.748,8.976,.162,.292,7.701,.323,m.trim,pale)
    side.box(0,12.888,.177,4.342,.284,.54,m.trim,pale)
   }else{
    side.plane(u,10.691,.018,1.433,6.811,m.glass,0xb8c9cb,windowUV(3,3))
    side.box(u,7.289,.126,1.672,.17,.252,m.trim,pale)
   }
  }
  for(let s of [-1,1]){
   let u=s*(w0*.5-1.117)
   side.box(u,12.146,.12,1.34,13.852,.259,m.trim,granite)
   for(let y of [5.041,7.149,14.691,15.119,18.874,20.413]){
    side.box(u,y,.171,1.621,.266,.374,m.trim,pale)
   }
  }
  for(let i=0;i<10;i++){
   let u=(i-4.5)*1.998
   side.box(u,20.177,.149,.174,1.517,.327,m.trim,granite)
  }
 }
 for(let a of [-1,1])for(let b of [-1,1]){
  const dx=a*8.076,dz=b*8.714
  p.box(dx,22.04,dz,4.672,.913,4.871,m.trim,granite)
  p.box(dx,22.611,dz,4.879,.283,5.064,m.trim,pale)
  const tower=group(g,dx,22.74,dz)
  cyl(tower,0,.297,0,2.112,.596,m.lime,17)
  cyl(tower,0,1.87,0,1.407,2.715,m.oxidized,12)
  for(let j=0;j<8;j++){
   const a=j*PI/4
   order(p,m,dx+1.844*Math.sin(a),dz+1.844*Math.cos(a),23.24,3.524,.139,loam,true)
  }
  cyl(tower,0,4.091,0,2.239,.393,m.lime,16)
  cyl(tower,0,4.402,0,2.124,.231,m.oxidized,16)
  goldDome(tower,m,0,4.524,0,2.083,2.179,24,8)
  cyl(tower,0,6.871,0,.314,.383,m.gilding,9)
  cross(tower,0,7.073,0,.927,m.gilding)
  w.hit(x+dx,24.239,z+dz,4.011,5.179,4.017)
  w.hit(x+dx,27.894,z+dz,3.034,2.634,3.043)
 }
 cyl(g,0,22.638,0,8.941,1.814,m.lime,34)
 circ(g,0,23.606,0,8.997,.231,m.lime,37)
 cyl(g,0,24.027,0,8.713,.746,m.oxidized,35)
 cyl(g,0,27.901,0,6.824,7.604,m.lime,36)
 for(let j=0;j<24;j++){
  let a=TAU*j/24,dx=Math.sin(a),dz=Math.cos(a)
  order(p,m,dx*7.719,dz*7.719,24.233,7.221,.303,loam,true)
  let panel=p.cloneAt(dx*6.821,dz*6.821,a)
  panel.plane(0,28.13,.047,1.123,4.783,m.glass,0x92a4a3,windowUV(3,4))
  panel.box(0,25.671,.138,1.243,.193,.279,m.trim,granite)
 }
 for(let [y,r,h,col] of [[31.378,8.129,.428,m.lime],[31.735,8.454,.259,m.oxidized],
 [32.091,8.536,.406,m.lime],[32.592,7.899,.632,m.lime],[33.074,7.931,.297,m.oxidized],
 [33.31,7.474,.219,m.gilding]])cyl(g,0,y,0,r,h,col,41)
 goldDome(g,m,0,33.394,0,7.442,8.397,54,24)
 cyl(g,0,41.827,0,1.414,1.014,m.oxidized,16)
 cyl(g,0,42.422,0,1.631,.357,m.gilding,18)
 cyl(g,0,43.624,0,1.116,2.094,m.oxidized,12)
 for(let j=0;j<8;j++)order(p,m,1.319*Math.sin(j*PI/4),1.319*Math.cos(j*PI/4),42.39,2.674,.094,gilt,true)
 cyl(g,0,45.076,0,1.649,.219,m.gilding,17)
 goldDome(g,m,0,45.199,0,1.572,1.762,24,8)
 cross(g,0,46.884,0,1.719,m.gilding)
 drum(w,x,z,21.754,24.316,8.892)
 drum(w,x,z,24.316,31.434,6.841)
 drum(w,x,z,31.434,33.394,8.434)
 for(let j=0;j<7;j++)drum(w,x,z,33.394+j*1.19,33.394+(j+1)*1.19,7.51*Math.sqrt(1-((j+.41)/7)**2))
 drum(w,x,z,41.744,45.391,1.531)
 w.hit(x,46.788,z,1.336,2.595,1.337)
 w.perch([x-.63,48.383,z],[x+.63,48.383,z],'Крест на куполе')
 pack(g)
}
function needle(w,m,q){
 const x=9.731,z=-130.521
 const p=q.cloneAt(x,z),g=w.chunk(x,0,z)
 structure(w,q,m.limestone,x,3.513,z,34.293,.639,22.483,0xb9b2a4)
 structure(w,q,m.masonry,x,10.594,z,30.678,13.554,18.581,imperial)
 for(let j=0;j<4;j++){
  const side=j%2===1,len=side?18.581:30.678
  const d=side?15.339:9.293
  const a=j*PI/2,b=p.cloneAt(Math.sin(a)*d,Math.cos(a)*d,a)
  const count=side?5:9
  for(let i=0;i<count;i++){
   const u=((i+.5)/count-.5)*len
   b.plane(u,10.841,.021,1.714,6.634,m.glass,0xced8d7,windowUV(3,i%6))
   for(let s of [-1,1])b.box(u+.94*s,10.841,.124,.194,6.669,.249,m.trim,pale)
   b.box(u,7.523,.153,2.318,.206,.306,m.trim,pale)
   b.box(u,14.347,.153,2.281,.251,.319,m.trim,pale)
   if(i>0){
    const v=(i/count-.5)*len
    b.box(v,10.301,.161,.501,12.939,.327,m.trim,pale)
    b.box(v,16.463,.238,.851,.631,.481,m.trim,pale)
   }
  }
  for(let y of [4.487,6.894,16.548,17.034])b.box(0,y,.214,len+.392,.316,.433,m.trim,pale)
 }
 structure(w,q,m.sheet,x,17.741,z,31.607,.842,19.759,lead)
 for(let j=0;j<5;j++){
  let size=10.736-j*1.213,y=18.165+j*4.873
  structure(w,q,m.masonry,x,y+2.31,z,size,4.621,size,imperial)
  structure(w,q,m.trim,x,y+4.713,z,size+.728,.317,size+.728,pale)
  for(let k=0;k<4;k++){
   let angle=k*PI/2,d=size/2
   let r=p.cloneAt(d*Math.sin(angle),d*Math.cos(angle),angle)
   for(let a of [-1,1]){
    r.box(a*(d-.549),y+2.37,.181,.347,4.621,.413,m.trim,pale)
    r.box(a*(d-.549),y+4.373,.221,.691,.316,.548,m.trim,pale)
    r.box(a*(d-.549),y+.341,.221,.694,.671,.529,m.trim,pale)
   }
   if(j===2){
    let clock=group(g,d*Math.sin(angle),y+2.278,d*Math.cos(angle))
    clock.rotation.y=angle
    mesh(clock,new T.CircleGeometry(1.681,33),mat(0xffffff,.614,.071,{map:dialMap()}),0,0,.171)
    ring(clock,0,0,.177,1.7,.081,m.gilding,31)
    box(clock,0,.629,.248,.091,1.218,.082,m.iron)
    box(clock,.521,0,.245,1.17,.13,.077,m.iron)
   }else{
    r.plane(0,y+2.481,.051,1.932,2.931,m.glass,0x9caaa8,windowUV(3,4))
    r.box(0,y+4.001,.132,2.429,.226,.261,m.trim,pale)
    r.box(0,y+.974,.144,2.466,.188,.278,m.trim,pale)
   }
  }
 }
 let cloud=profile(g,0,42.532,0,[[.01,0],[3.357,0],[3.391,.321],[3.027,.423],[2.881,.793],[2.147,1.184],[2.129,1.749],[2.201,2.278],[1.446,3.178],[1.179,4.479],[.13,4.973]],m.oxidized,21)
 cyl(g,0,47.271,0,1.328,.579,m.gilding,18)
 cyl(g,0,59.337,0,1.087,23.905,m.gilding,16,.092)
 for(let j=0;j<9;j++)circ(g,0,47.963+j*2.516,0,1.073-j*.101,.067,m.glint,16)
 oval(g,0,71.351,0,.451,.471,.45,m.gilding,14)
 cross(g,0,71.819,0,1.619,m.gilding)
 w.hit(x,44.41,z,4.673,3.883,4.673)
 w.hit(x,52.614,z,1.821,12.912,1.821)
 w.hit(x,65.508,z,.94,12.798,.94)
 w.perch([x-.593,73.213,z],[x+.593,73.213,z],'Петербургский шпиль')
 for(let side of [-1,1]){
  const u=side*11.147
  cyl(g,u,19.961,0,3.657,3.638,m.lime,18)
  cyl(g,u,21.867,0,3.832,.416,m.oxidized,19)
  goldDome(g,m,u,22.062,0,3.718,3.73,28,11)
  cyl(g,u,25.874,0,.747,1.423,m.oxidized,9)
  cross(g,u,26.646,0,1.209,m.gilding)
  w.hit(x+u,20.312,z,6.778,4.327,6.772)
  w.hit(x+u,23.776,z,5.139,2.988,5.134)
 }
 pack(g)
}
export function monuments(w,m){
 const q=new Panorama()
 m.gilding=metal(0xffc450,.246,.742)
 m.glint=metal(0xffdd81,.221,.714)
 m.lime=textured('white_plaster_02',0xe7dbbe,.693,.527)
 m.oxidized=mat(0x375f55,.457,.447)
 isaac(w,m,q)
 needle(w,m,q)
 q.flush(w.scene,{name:'Соборы и шпиль'})
}

