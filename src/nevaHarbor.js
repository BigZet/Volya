import * as T from 'three'
import {ao,block,box,C,cyl,flat,glow,grid,group,lathe,mat,mesh,mix,oval,pack,PI,pipe,plane,ring,rng,rod,TAU,tex,textured,tint,V} from './geo'
import {circ,cloth,disk,grain,metal,profile,tile} from './details'
import {Panorama,coords} from './nevaMesh'
import {WALK,ROAD,skate} from './nevaPlan'
import {rail} from './nevaGround'
import {centred,enamel,mounted,scuff} from './nevaSigns'
import {brunoNotice} from './bruno'
import {trawler,freshMarket} from './nevaFishery'
import {gallery,fresnel} from './nevaLantern'
import {doorUV,windowUV} from './nevaTextures'

const cast=0x35444b,sea=0x224e51,ivory=0xefe3ca,crimson=0xb33225
const bronze=0xa1814a,buff=0xd89847,timber=0xbd8c69
function slab(w,q,m,x,y,z,wid,h,d,c=0xffffff,mask=63){
 q.box(x,y,z,wid,h,d,m,c,mask)
 w.hit(x,y,z,wid,h,d)
}
function lighthouse(w,q,m){
 const x=84,z=-40.111
 const p=w.chunk(x,0,z),warm=fresnel()
 const tin=mat(0x313f41,.438,.639)
 const shell=textured('white_plaster_02',0xf6eee0,.739,.621)
 const stone=textured('granite_tile_03',0xffffff,.713,.52)
 const red=textured('white_plaster_02',0xba382d,.666,.479)
 const bands=[
  [4.61,4.37,3.641,4.6,stone],[4.37,4.13,4.6,4.817,shell],
  [4.13,3.93,4.817,5.161,red],[3.93,3.573,5.161,11.13,shell],
  [3.573,3.24,11.13,16.916,red],[3.24,2.958,16.916,22.74,shell],
  [2.958,2.698,22.74,28.51,red],[2.698,2.497,28.51,34.398,shell],
  [2.497,2.437,34.398,36.88,red],[2.437,3.419,36.88,38.367,shell]
 ]
 slab(w,q,m.limestone,x,1.951,z,11.29,3.823,10.962,0xb5ada2)
 slab(w,q,m.stone,x,3.981,z,11.681,.236,11.46,0xd7cfbd)
 const corner=group(p)
 // Each ring is UV unwrapped in metres. The seams follow the ladder at the rear.
 for(let [r1,r2,a,b,col] of bands){
  const shape=grid(49,3,(u,v)=>{
   let r=mix(r1,r2,v),h=mix(a,b,v),theta=u*TAU+PI
   return {p:[r*Math.sin(theta),h,r*Math.cos(theta)],uv:[u*7,h*.225]}
  })
  mesh(corner,shape,col)
  if(b>35)continue
  const y=(a+b)*.5,mid=(r1+r2)*.5
  const n=mid*.751
  w.hit(x,y,z,2*mid,b-a,1.07*mid)
  w.hit(x,y,z,1.07*mid,b-a,2*mid)
  w.hit(x,y,z,n*2,b-a,n*2)
 }
 for(let h of [4.693,5.138,10.863,17.136,22.693,28.331,34.568,36.977]){
  let r=h<5?4.243:h<6?3.944:h<15?3.591:h<21?3.211:h<28?2.988:h<34?2.717:2.528
  circ(corner,0,h,0,r,.058,h>34?m.iron:shell,44)
 }
 for(let j=0;j<11;j++){
  const height=8.1+j*2.532
  const band=bands.find(([a,b,lo,hi])=>height>=lo&&height<hi)
  const [a,b,lo,hi]=band
  const r=mix(a,b,(height-lo)/(hi-lo))
  const g=group(corner)
  g.rotation.y=j*1.795+.09
  const frame=group(g,0,height,r-.011);frame.rotation.x=-.046
  box(frame,0,0,0,.729,1.224,.156,shell,.052,1)
  box(frame,0,0,.074,.563,1.059,.028,m.ink,.024,1)
  box(frame,0,-.059,.095,.034,1.007,.047,m.iron)
  box(frame,0,.119,.095,.541,.043,.048,m.iron)
  box(frame,0,-.612,.085,.871,.091,.231,shell)
 }
 const g=q.cloneAt(x,z)
 if(!w.vista)gallery(w,x,z,m)
 // The ring platform projects toward the basin. The middle of its southern
 // gallery is a flat, clear landing spot for the whole flock.
 slab(w,q,m.sheet,x,38.733,z+.766,8.492,.534,7.451,0x435455)
 slab(w,q,m.sheet,x,38.781,-34.257,7.278,.436,2.655,0x56615b)
 for(let s of [-1,1]){
  const leg=g.cloneAt(s*2.092)
  leg.pole([0,36.117,1.019],[0,38.638,6.671],.128,m.cast,cast,7)
  leg.pole([0,37.017,1.177],[0,38.587,5.447],.059,m.cast,bronze,6)
  leg.pole([0,37.814,4.171],[0,38.597,4.171],.073,m.cast,cast,7)
  rail(w,g.cloneAt(s*3.576,4.989,s*PI/2),m,0,39,0,4.196,1.143,'Галерея маяка')
  rail(w,g.cloneAt(s*4.16,.123,s*PI/2),m,0,39,0,6.083,1.076,'Галерея маяка')
  rail(w,g,m,s*2.397,39,7.063,2.332,1.08,'Галерея маяка')
 }
 rail(w,g,m,0,39,-2.884,8.291,1.073,'Галерея маяка')
 w.hit(x,36.792,z,4.779,3.381,4.771)
 cyl(corner,0,40.196,0,2.497,2.399,shell,39)
 circ(corner,0,39.094,0,2.496,.133,m.iron,36)
 circ(corner,0,41.327,0,2.519,.129,tin,36)
 const frame=group(corner,0,40.283,2.54)
 box(frame,0,0,0,1.24,1.568,.158,m.nut,.034,1)
 box(frame,0,0,.063,1.109,1.443,.071,m.jade,.021,1)
 brunoNotice(w.g,m,84,40.28,-37.44,3,0)
 w.hit(x,40.238,z,4.457,2.476,4.893)
 w.hit(x,40.324,-37.58,1.264,1.569,.285)
 for(let j=0;j<14;j++){
  const body=group(corner)
  body.rotation.y=TAU*j/14
  box(body,0,42.541,2.214,.133,2.587,.174,tin)
  const fill=group(body);fill.rotation.y=PI/14
  box(fill,0,42.553,2.116,.921,2.481,.034,warm)
 }
 const cap=profile(corner,0,0,0,[[.01,43.772],[2.278,43.772],[2.581,43.881],[2.627,44.017],[2.437,44.181],[2.171,44.621],[1.926,45.097],[1.287,45.678],[.531,45.996],[.073,46.059]],tin,36)
 circ(corner,0,44.078,0,2.563,.059,m.antique,36)
 cyl(corner,0,46.687,0,.066,1.511,m.brass,9,.043)
 oval(corner,0,46.412,0,.26,.26,.26,m.brass,13)
 for(let s of [-1,1]){
  let u=group(corner,s*2.781,40.127,0)
  cyl(u,0,1.175,0,.042,4.55,m.iron,9)
  oval(u,0,3.47,0,.097,.128,.097,warm,9)
 }
 w.hit(x,43.004,z,4.468,3.311,4.548)
 w.hit(x,45.234,z,3.371,1.577,3.387)
 w.hit(x,46.597,z,.392,2.133,.391)
 pack(p)
 const flash=glow(w.live,x,42.57,z+2.288,9.34,0xffd680,.766)
 w.tick((t,dt,s,pos,now)=>{
  if(!s.beacon){
   warm.emissiveIntensity=.066
   flash.visible=false
   return
  }
  flash.visible=true
  let phase=now*.000934
  const lamp=Math.pow(Math.max(0,Math.cos(phase-Math.atan2(pos.x-x,pos.z-z))),4)
  warm.emissiveIntensity=1.358+lamp*3.872
  flash.material.opacity=.123+.728*lamp
  flash.position.x=x+Math.sin(phase)*2.256
  flash.position.z=z+Math.cos(phase)*2.256
 })
}
function fender(q,m,x,y,z,scale=1){
  const p=q.cloneAt(x,z)
  p.pole([0,y-.194*scale,0],[0,y+.118*scale,0],.098*scale,m.cast,cast,8,.084*scale)
  p.pole([0,y+.114*scale,0],[0,y+.178*scale,0],.145*scale,m.cast,cast,10,.145*scale,true)
  p.box(0,y-.161*scale,0,.362*scale,.064*scale,.34*scale,m.sheet,cast)
}
function mooring(w,q,m){
 // The visitor stands on the tip, the captain waits on dry land behind it.
 const x=54.674,y=2.26,z=33.37
 slab(w,q,m.wood,x,y-.089,z,6.948,.178,3,0xbca687,55)
 for(let a of [-1,1]){
  const v=z+1.306*a
  q.box(x,y-.322,v,7.561,.296,.184,m.wood,0x927153)
  for(let j=0;j<4;j++){
   let u=51.753+j*1.887
   q.pole([u,-.219,v],[u,y+.211,v],.143,m.wood,0x817659,8,.131,true)
   q.pole([u,y+.071,v],[u,y+.184,v],.139,m.cast,cast,9,.139)
   if(j===1||j===2)fender(q,m,u,y+.371,v,.794)
   if(j%2===0){
    let tyre=ring(w.g,u,y-.486,v+.261*a,.309,.096,m.iron,20)
    tyre.rotation.z=a*.43
    q.pole([u,y+.171,v],[u,y-.362,v+.247*a],.022,m.cast,0x8d7650,5)
   }
  }
  w.perch([52.638,y+.018,v],[55.648,y+.018,v],'Рыбацкий причал')
 }
 for(let k=0;k<6;k++){
  let u=56.364+.293*k
  const stair=.94*(k+1)/6
  slab(w,q,m.wood,u,y+stair*.5,z,.296,stair,2.612,0xcfae8c,55)
 }
 const pp=q.cloneAt(58.186,31.081)
 pp.pole([0,WALK,0],[0,4.893,0],.052,m.cast,cast,9,.049)
 mounted(pp,m,'ПРИЧАЛ','05',0,4.657,.073,.783,.42,'dark')
}
function hut(w,q,m){
 const p=q.cloneAt(63,25.22)
 slab(w,q,m.limestone,65.353,3.788,25.199,11.633,1.181,11.231,0xa19b91)
 slab(w,q,m.wood,65.353,4.439,25.199,11.633,.122,11.231,0xded0b7,55)
 for(let i=0;i<8;i++){
  let y=(i+1)*1.3/8,z=33.121-.307*i
  slab(w,q,m.wood,63.038,WALK+y*.5,z,4.272,y,.313,0xd2ab7d,55)
 }
 slab(w,q,m.wood,63,5.979,23.314,5.122,2.956,3.898,0xad9b79)
 for(let x of [-2.458,-.716,.711,2.461]){
  p.box(x,5.997,.099,.159,2.985,.151,m.sheet,sea,31)
 }
 for(let y of [4.707,6.966,7.341])p.box(0,y,.141,5.299,.136,.099,m.sheet,sea,31)
 for(let a of [-1,1]){
  const u=1.614*a
  p.plane(u,5.951,.075,1.371,1.531,m.glass,0xc0c7be,windowUV(3,a>0?0:6))
  for(let side of [-1,1]){
   p.box(u+.697*side,5.951,.109,.056,1.61,.114,m.trim,ivory)
   p.box(u,5.951+.787*side,.124,1.438,.074,.139,m.trim,ivory)
  }
 }
 p.box(0,5.721,.066,1.292,2.44,.032,m.trim,0x265954)
 p.box(.482,5.571,.138,.043,.293,.088,m.cast,bronze)
 brunoNotice(w.g,m,63,5.75,25.31,2,0)
 mounted(p,m,'РЫБАЦКАЯ','СВЕЖИЙ УЛОВ ЕЖЕДНЕВНО',0,7.073,.414,3.622,.566,'cream')
 for(let a of [-1,1]){
  const roof=p.cloneAt(0,-1.831,a>0?0:PI)
  roof.quad(m.rust,0x417072,roof.point(-2.771,7.498,2.52),roof.point(2.771,7.498,2.52),roof.point(2.771,8.573,0),roof.point(-2.771,8.573,0))
  roof.pole([-2.768,7.471,2.514],[2.764,7.471,2.514],.069,m.cast,sea,8)
  for(let j=-4;j<=4;j++)roof.pole([j*.628,7.507,2.526],[j*.628,8.591,.023],.024,m.cast,0x758d79,6)
  const edge=p.cloneAt(2.562*a,-1.831,a*PI/2)
  edge.shape(-2.046,2.046,2,[-.051,.042],x=>8.542-Math.abs(x)*.422,()=>7.39,m.wood,0xac9374)
 }
 w.hit(63,7.716,23.389,5.119,.567,4.549)
 w.hit(63,8.244,23.389,5.119,.537,1.731)
 // Loop of line, drying net, two oars and a life buoy hang on the quay side.
 const west=p.cloneAt(-2.599,-1.823,-PI/2)
 for(let i=-5;i<=5;i++){
  const u=i*.18
  west.pole([u,6.91,.044],[u-.5,5.11,.18],.009,m.cast,0xb0a982,4)
  west.pole([u-.5,6.91,.044],[u,5.11,.173],.009,m.cast,0xb0a982,4)
 }
 for(let j=0;j<8;j++)west.pole([-1.671,5.118+j*.251,.138],[.914,5.118+j*.251,.129],.011,m.cast,0x928876,4)
 let buoy=group(w.g,60.272,5.966,22.326)
 buoy.rotation.y=-PI*.5
 ring(buoy,0,0,0,.433,.132,0xce4428,24)
 for(let i=0;i<4;i++){
  let ringPart=mesh(buoy,new T.TorusGeometry(.433,.139,8,6,.39),m.porcelain)
  ringPart.rotation.z=i*PI/2+.159
 }
 for(let j=0;j<2;j++){
  let b=group(w.g,60.082,4.506,24.269+j*.231);b.rotation.y=-PI/2
  b.rotation.z=-.341+j*.12
  cyl(b,0,1.038,0,.027,2.08,m.nut,8)
  oval(b,0,.318,0,.096,.318,.031,m.cane,10)
 }
}
function market(w,q,m){
 const x=68.718,z=25.296
 const p=q.cloneAt(x,z,PI/2)
 for(let side of [-1,1]){
  for(let end of [-1,1]){
   p.pole([side*4.451,4.5,end*1.511],[side*4.451,7.317,end*1.511],.082,m.cast,sea,8)
   p.box(side*4.451,4.851,end*1.511,.184,.694,.217,m.wood,timber)
  }
  p.pole([side*4.451,7.299,0],[side*4.451,8.099,0],.069,m.cast,sea,8)
  p.pole([-4.509,7.272,side*1.513],[4.509,7.272,side*1.513],.071,m.cast,sea,8)
 }
 p.pole([-4.525,8.099,0],[4.525,8.099,0],.071,m.cast,sea,8)
 for(let a of [-1,1])for(let j=0;j<17;j++){
  const frame=p.cloneAt(0,0,a===1?0:PI)
  const color=j%2?0xeed9ac:0x367975
  let x=(j-8)*.557
  frame.quad(m.trim,color,frame.point(x-.28,7.203,1.779),frame.point(x+.28,7.203,1.779),frame.point(x+.28,8.149,0),frame.point(x-.28,8.149,0))
  frame.quad(m.trim,color,frame.point(x+.28,7.197,1.779),frame.point(x-.28,7.197,1.779),frame.point(x-.28,8.139,0),frame.point(x+.28,8.139,0))
  frame.shape(x-.279,x+.279,6,[1.775,1.796],()=>7.219,u=>6.941-.138*Math.cos((u-x)*PI/.558),m.trim,color)
 }
 w.hit(x,7.317,z,3.562,.283,9.469)
 w.hit(x,7.831,z,1.748,.649,9.469)
 freshMarket(w,m)
 const f=p.cloneAt(0,0,PI)
 mounted(f,m,'КОРЮШКА','СВЕЖАЯ   •   САЛАКА   •   КОПЧЁНАЯ',-.339,6.513,1.77,5.373,.694,'dark')
 mounted(p,m,'НЕВСКИЙ РЫНОК','С 6 ДО 18 ЧАСОВ',-.15,6.427,1.791,6.288,.729,'cream')
}


function towerCrane(w,q,m){
 const x=79,z=47.136,color=0xdf9248,y=21
 const p=q.cloneAt(x,z)
 const worn=0xa46c38
 // Riveted portal legs stand off the quay wall, clear of buses on the avenue.
 for(let side of [-1,1]){
  for(let end of [-1,1]){
   const a=side*2.782,b=end*2.281
   const c=side*1.484,d=end*1.255
   p.pole([a,WALK+.436,b],[a,6.381,b],.641,m.sheet,worn,6,.469,true)
   p.pole([a,6.1,b],[c,11.334,d],.488,m.sheet,color,6,.337)
   p.pole([c,11.219,d],[c,19.483,d],.239,m.sheet,color,6,.229,true)
   slab(w,q,m.stone,x+a,3.673,z+b,1.695,.938,1.657,0xd0c9bd)
   w.hit(x+a,5.688,z+b,.861,3.92,.861)
   w.hit(x+c,15.601,z+d,.411,7.95,.441)
  }
  p.box(side*2.787,5.804,0,.942,.923,5.125,m.sheet,worn)
  p.box(0,11.173,side*1.287,3.339,.483,.49,m.sheet,worn)
  p.box(side*1.473,11.173,0,.482,.483,2.491,m.sheet,worn)
  for(let j=0;j<4;j++){
   let a=j%2===0?1:-1,b=11.164+j*2.094
   p.pole([side*1.481,b,1.26*a],[side*1.481,b+2.113,-1.26*a],.096,m.cast,color,5)
   p.pole([a*1.493,b,1.26*side],[-a*1.493,b+2.113,1.26*side],.096,m.cast,color,5)
   p.box(side*1.479,b,0,.171,.171,2.726,m.cast,worn)
   p.box(0,b,side*1.266,3.099,.171,.171,m.cast,worn)
  }
 }
 slab(w,q,m.sheet,x,11.042,z,3.637,.687,3.169,worn)
 slab(w,q,m.sheet,x,19.712,z,5.19,.652,4.851,0x5b5450)
 slab(w,q,m.sheet,x,20.631,z+1.12,6.751,.738,7.461,color)
 slab(w,q,m.sheet,x,22.311,z-.329,3.959,2.614,2.414,0xa95830)
 // Control cabin and lamps. The public gallery on the south side remains clear.
 p.box(0,23.721,-.31,4.281,.214,2.711,m.sheet,0x3b4850)
 for(let j=-1;j<=1;j++){
  let u=j*1.199
  for(let side of [-1,1]){
   const glass=p.cloneAt(u,side>0?.907:-1.557,side>0?0:PI)
   glass.plane(0,22.431,0,1.091,1.751,m.glass,0xdde7ec,windowUV(3,j+2))
   glass.box(0,21.494,.061,1.109,.091,.14,m.trim,0xd8c697)
  }
 }
 for(let s of [-1,1]){
  rail(w,p.cloneAt(s*3.318,1.113,s*PI/2),m,0,21,0,7.242,.995,'Крановая площадка')
  rail(w,p,m,s*2.479,21,4.721,1.636,.995,'Крановая площадка')
  p.pole([-2.544,20.991,s*1.561],[0,28.621,s*.866],.164,m.sheet,color,6)
  p.pole([3.124,21.042,s*1.57],[0,28.621,s*.866],.129,m.sheet,color,6)
  p.pole([0,28.468,s*.867],[-26,27.716,s*.486],.049,m.cast,cast,6)
  p.pole([0,28.468,s*.867],[6.462,23.282,s*.857],.059,m.cast,cast,6)
 }
 rail(w,p,m,0,21,-2.484,6.512,1.032,'Крановая площадка')
 for(let side of [-1,1]){
  const z=side*.855
  p.pole([1.9,23.88,z],[-26.2,26.56,z],.138,m.sheet,color,6)
  p.pole([1.9,25.22,z],[-26.2,27.89,z],.112,m.sheet,color,6)
  for(let j=0;j<22;j++){
   const x=1.9-j*1.278,y=23.871+.122*j
   p.pole([x,y,z],[x-1.278,y+1.452,z],.059,m.cast,worn,5)
   p.pole([x,y,z],[x,y+1.324,z],.057,m.cast,color,5)
   if(side===1)p.pole([x,y,-z],[x,y,z],.081,m.cast,worn,5)
  }
  w.perch(p.point(1.427,25.388,z),p.point(-25.851,27.963,z),'Стрела портового крана')
 }
 p.box(4.731,23.294,0,6.368,1.189,2.577,m.sheet,worn)
 for(let j=0;j<4;j++)p.box(5.093+.697*j,23.886,0,.606,2.467,2.683,m.stone,0xb4aba7)
 mounted(p,m,'ПОРТ  •  07','',5.126,23.441,1.422,3.338,.729,'blue')
 const hook=group(w.live,x-22.778,26.107,z)
 for(let side of [-1,1])cyl(hook,0,-5.529,.318*side,.032,11.216,m.iron,8)
 box(hook,0,-11.314,0,.837,.854,.932,m.iron,.071,1)
 for(let j=-1;j<=1;j++)box(hook,.107*j,-11.409,.48,.091,.724,.026,buff).rotation.z=-.364
 pipe(hook,[[0,-11.691,0],[0,-12.051,0],[-.27,-12.367,0],[-.18,-12.691,0],[.218,-12.631,0],[.312,-12.451,0]],.086,m.gun,12,7)
 pack(hook)
 w.tick(t=>{hook.rotation.z=.033*Math.sin(t*.743);hook.rotation.x=.026*Math.cos(t*.693)})
}
function containers(w,q,m){
 const next=rng(139578)
 for(let [x,z,row,count] of [[86.531,39.771,3,2],[129.471,1.199,1,2],[118.711,85.618,2,3],[126.318,-64.921,2,1],[8.223,86.376,1,1]]){
  for(let i=0;i<row;i++){
   let high=1+Math.floor(next()*count)
   for(let j=0;j<high;j++){
    let xx=x+i*2.671,yy=WALK+j*2.571+.036,c=[0x27626a,0x9b462d,0x245373,0xc48244,0x49514a][Math.floor(next()*5)]
    let p=q.cloneAt(xx,z)
    p.box(0,yy+1.226,0,2.484,2.452,6.11,m.sheet,c)
    for(let side of [-1,1]){
     let sideFace=p.cloneAt(side*1.254,0,side*PI/2)
     let end=p.cloneAt(0,side*3.073,side>0?0:PI)
     for(let j=0;j<21;j++)sideFace.box((j-10)*.282,yy+1.201,.023,.109,2.293,.066,m.sheet,C(c).multiplyScalar(1.22),7)
     for(let s of [-1,1]){
      end.box(s*.576,yy+1.224,.024,1.124,2.257,.087,m.trim,c,15)
      end.box(s*.628,yy+1.223,.106,.044,2.378,.065,m.cast,0xb7b3a8,7)
      end.box(s*.586,yy+1.181,.152,.333,.084,.065,m.cast,0x858a88,7)
     }
     for(let h of [.083,2.444]){
      sideFace.box(0,yy+h,0,6.233,.131,.144,m.sheet,shade(c,.761))
      end.box(0,yy+h,0,2.606,.131,.144,m.sheet,shade(c,.761))
     }
    }
    w.hit(xx,yy+1.254,z,2.521,2.522,6.138)
   }
  }
 }
}
function shade(c,k){return C(c).multiplyScalar(k)}
function yards(w,q,m){
 // Brick stack on the converted mill is visible in the home telescope.
 const x=81.467,z=-1.281,p=w.chunk(x,0,z)
 const brick=textured('red_brick_03',0xdecabd,.799,.786)
 const flint=textured('white_plaster_02',0xefe8d1,.664,.397)
 const sections=[[19.371,23.324,2.148,1.731,brick],[23.324,38.275,1.731,1.073,brick],[38.275,40.645,1.073,1.004,flint],[40.645,43.17,1.004,.946,brick],[43.17,45.037,.946,.893,flint],[45.037,46.179,.893,.857,brick]]
 for(let [lo,hi,r0,r1,surface] of sections){
  const geo=grid(27,2,(u,v)=>{
   let r=mix(r0,r1,v),a=u*TAU,y=mix(lo,hi,v)
   return {p:[r*Math.sin(a),y,r*Math.cos(a)],uv:[u*4,y/2.783]}
  })
  mesh(p,geo,surface)
  w.hit(x,(lo+hi)*.5,z,r1*1.811,hi-lo,r1*1.811)
 }
 cyl(p,0,46.211,0,1.073,.361,m.iron,26)
 circ(p,0,46.367,0,1.01,.083,m.chrome,24)
 for(let j=0;j<11;j++){
  let y=23.776+j*1.912,r=1.719-j*.084
  circ(p,0,y,0,r,.041,m.iron,24)
 }
 pack(p)
 const hall=q.cloneAt(79.916,23.218,-PI*.5)
 mounted(hall,m,'РЫБНЫЙ РЫНОК','ТОРГОВЫЕ РЯДЫ',0,7.193,.277,9.588,.96,'blue')
 const plant=q.cloneAt(81.461,7.349)
 mounted(plant,m,'МАНУФАКТУРА','ХУДОЖЕСТВЕННЫЕ МАСТЕРСКИЕ',0,7.193,.241,11.408,.967,'red')
}
export function port(w,m){
 const q=new Panorama()
 lighthouse(w,q,m)
 if(w.vista){
  yards(w,q,m)
  q.flush(w.scene,{name:'Маяк и мануфактура'})
  return
 }
 mooring(w,q,m)
 hut(w,q,m)
 market(w,q,m)
 trawler(w,m)
 towerCrane(w,q,m)
 containers(w,q,m)
 yards(w,q,m)
 q.flush(w.scene,{name:'Маяк, причалы и портовые краны'})
}
