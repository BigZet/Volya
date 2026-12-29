import * as T from 'three'
import {V,C,PI,TAU,grid,mesh,mat,flat,tex,textured,group,box,block,ring,rod,pipe,plane,cyl,oval,pack,glow,rng,ao} from './geo'
import {circ,disk,curved,profile,grain,tile} from './details'
import {pulleys,parcel,wreck,clamp,curve,blend,wrap,capstan,cableGoal,hatchOpen} from './diveRules'
import {cleatRing,drum,sign,lacquer,plate} from './diveMaterials'
const {cos,sin,abs,pow,hypot}=Math
const center=wreck[2]
const stern=-3.486,bow=10.869
function beam(x,f=1){
 const n=x>8.486?clamp((x-8.486)/(bow-8.486)):0
 const tail=x<-1.961?clamp((-1.961-x)/(-1.961-stern)):0
 return Math.max(.038,2.351*(.543+.467*curve(Math.min(1,f*1.467)))*(1-pow(n,1.682)*.994)*Math.sqrt(1-.988*tail*tail))
}
function sheer(x){return .391*curve((x-8.386)/2.315)+.211*curve((-x-.914)/2.576)}
function plank(g,lo,hi,h,r,m,n=48){
 for(const s of [-1,1]){
  const frame=mesh(g,grid(n,2,(u,v)=>{
   const x=blend(lo,hi,u),z=beam(x,1)
   return {p:[x,4.582+h+sheer(x),center+s*z*v],uv:[x/2.81,z*v*(s/2.13)]}
  },s===1),m)
 }
}
function hullSide(g,m){
 const dark=mat(0x193847,.523,.332,{map:grain('nickel')})
 const chipped=textured('rusty_metal_sheet',0x945441,.84,.511)
 const flatWhite=lacquer(0xe5cf9f,.554,.207)
 const marine=mat(0x224b52,.638,.313,{map:grain('brass')})
 const panes=mat(0x133440,.247,.607,{emissive:0x0d2937,emissiveIntensity:.8})
 for(let s of [-1,1]){
  const coord=(x,y,j=0)=>{
   const f=clamp((y-.611)/3.96)
   return [x,y+sheer(x)*f,center+s*(beam(x,f)+j)]
  }
  for(const [a,b,material]of [[.45,1.679,chipped],[1.679,1.763,m.rim],[1.763,2.331,marine],
    [2.331,2.447,flatWhite],[2.447,3.911,dark],[3.911,4.151,m.red],[4.151,4.552,marine]]){
   mesh(g,grid(68,4,(u,v)=>{
    const x=blend(stern,bow,u),y=blend(a,b,v)
    return {p:coord(x,y),uv:[x*.298,y*.46]}
   },s===-1),material)
  }
  for(const [y,r,material]of [[1.665,.041,m.rim],[2.428,.046,m.brass],[3.936,.032,m.rim],[4.496,.104,m.nuts],[4.578,.041,m.brass]]){
   const pts=Array.from({length:39},(_,i)=>coord(blend(stern,bow,i/38),y,.018))
   pipe(g,pts,r,material,55,7)
  }
  for(let i=0;i<11;i++){
   const x=-1.98+i*.981
   if(x>1.17&&x<5.41)continue
   const frame=group(g,...coord(x,3.229,.029))
   frame.rotation.y=s<0?PI:0
   disk(frame,0,0,0,.346,.083,m.rim,20)
   disk(frame,0,0,.049,.317,.044,m.gun,23)
   disk(frame,0,0,.083,.237,.016,panes,24)
   cleatRing(frame,0,0,.087,.266,.041,m.brass,22,10,m.gun)
   const visor=ring(frame,0,0,.079,.362,.027,m.rim,11,PI)
   visor.scale.y=1.073
  }
  const face=group(g,...coord(3.28,3.219,.047))
  if(s<0)face.rotation.y=PI
  box(face,0,0,0,3.58,1.043,.093,m.rim,.043,2)
  sign(face,0,0,.053,3.447,.921,'Д У Б О К','#162934','#f5d490','С А Н К Т - П Е Т Е Р Б У Р Г')
  for(let x of [-1.679,1.679])for(let y of [-.371,.371])disk(face,x,y,.069,.037,.033,m.brass,6)
  // Two rows of plate rivets with occasional patches below the waterline.
  for(let i=0;i<25;i++){
   const x=blend(-3.29,9.984,(i+.167)/25)
   for(let y of [2.046,4.282]){
    oval(g,...coord(x,y,.019),.044,.044,.032,m.rim,6)
   }
  }
  for(let i=0;i<4;i++){
   const x=-1.824+i*3.46
   const line=[coord(x,.737),coord(x,1.913,.007),coord(x,2.318,.023)]
   pipe(g,line,.026,m.rim,6,5)
  }
  // Bent stanchions and worn teak rail.
  const posts=[]
  for(let i=0;i<=15;i++){
   const x=-2.785+i*(12.974/15)
   const tip=coord(x,4.469,-.093)
   const angle=i%7===0?-.41:i%9===1?.176:.028
   const top=[tip[0]+angle,tip[1]+.824+(i%7===0?-.137:0),tip[2]+s*angle*.614]
   posts.push(top)
   rod(g,tip,top,.038,m.gun,7)
   cyl(g,tip[0],tip[1]+.149,tip[2],.067,.133,m.rim,9)
   oval(g,...top,.056,.055,.056,m.brass,7)
  }
  for(const strip of [posts.slice(0,5),posts.slice(6,12),posts.slice(12)]){
   pipe(g,strip,.047,m.nuts,18,6)
   pipe(g,strip.map(([x,y,z])=>[x,y-.348,z]),.017,m.brass,16,5)
  }
  for(let i=0;i<2;i++){
   const rim=group(g,i?6.639:-.309,4.818,center+s*2.445)
   rim.rotation.set(.071*s,i?.129:-.051,i?-.19:.211)
   ring(rim,0,0,0,.321,.094,m.red,27)
   for(let j=0;j<4;j++)ring(rim,0,0,0,.321,.096,m.shell,6,.391).rotation.z=j*PI*.5-.164
   ring(rim,0,0,0,.452,.016,m.brass,26)
  }
 }
 for(const x of [stern,bow]){
  const depth=beam(x)
  box(g,x,2.501+sheer(x)*.5,center,.135,4.167+sheer(x),2*depth+.059,m.rim,.044,1)
 }
 plank(g,stern,1.32,0,1,m.oak)
 plank(g,5.251,bow,0,1,m.oak)
 for(const s of [-1,1]){
  block(g,3.28,4.493,center+s*2.112,4.09,.192,.527,m.oak,1.868,.024)
  block(g,3.28,4.611,center+s*1.913,4.166,.118,.141,m.rim,1.169,.012)
 }
 for(let x of [1.209,5.348])block(g,x,4.611,center,.129,.135,3.961,m.rim,1.96,.012)
 // A traversable cargo hold. Keep the centre clear down to the oak floor.
 block(g,3.28,1.343,center,4.281,.266,4.29,m.oak,1.626,.019)
 for(let s of [-1,1]){
  block(g,3.28+s*2.064,3.001,center,.184,3.053,4.131,m.nuts,1.637)
  block(g,3.28,3.001,center+s*1.987,4.162,3.045,.136,m.nuts,1.986)
  for(let i=0;i<5;i++){
   const h=i*.706+1.732
   box(g,3.28+s*1.99,h,center,.082,.046,3.979,m.rim)
   box(g,3.28,h,center+s*1.923,4.051,.051,.056,m.gun)
  }
  const lamp=group(g,3.28+s*1.847,3.927,center)
  cyl(lamp,0,0,0,.091,.267,m.amber,13)
  for(let h of [-.168,.168])cyl(lamp,0,h,0,.127,.072,m.rim,13)
  glow(lamp,0,0,0,.874,0xffbb60,.479)
 }
 for(let x of [1.512,5.048])for(let z of [1.869,-1.647])box(g,x,3.042,z,.17,3.117,.151,m.rim)
}
function wheelhouse(g,m,i){
 const [x,y,z]=pulleys[i].q
 const root=group(g,x,4.588,z)
 block(root,0,.455,0,2.037,.891,2.194,m.shell,1.948,.123)
 for(let s of [-1,1]){
  for(let turn=0;turn<2;turn++){
   const frame=group(root)
   frame.rotation.y=(s<0?PI:0)+turn*PI/2
   const d=turn?1.029:1.101
   box(frame,0,.56,d,1.781,.379,.042,m.rim,.018,1)
   for(let j=-1;j<=1;j++){
    box(frame,j*.573,.563,d+.017,.51,.303,.028,m.pane,.011,1)
    box(frame,j*.573,.524,d+.028,.483,.015,.022,m.gun)
   }
   for(let u of [-.246,.221])disk(frame,u,.176,d+.018,.035,.038,m.rim,7)
  }
 }
 box(root,0,.911,0,2.313,.139,2.352,m.gun,.053,2)
 box(root,0,.986,0,2.173,.066,2.263,m.copper,.032,1)
 cyl(root,0,1.184,0,.765,.364,m.gun,28,.561)
 for(let i=0;i<12;i++){
  const a=TAU*i/12
  const p=group(root,.648*sin(a),1.179,.648*cos(a))
  p.rotation.y=a
  box(p,0,0,0,.056,.412,.11,m.rim).rotation.x=.532
  cyl(root,.814*sin(a),1.073,.814*cos(a),.058,.113,m.brass,6)
 }
 cyl(root,0,1.412,0,.733,.191,m.rim,26)
 cyl(root,0,1.498,0,.772,.049,m.brass,28)
 const coil=group(root,0,1.723,0)
 cyl(coil,0,0,0,.417,.444,m.gun,26)
 for(let j=0;j<6;j++)circ(coil,0,-.139+j*.051,0,.431,.027,m.copper,23)
 cyl(coil,0,.24,0,.747,.081,m.brass,28)
 cyl(coil,0,.293,0,.726,.037,m.trim,28)
 circ(coil,0,.324,0,.597,.033,m.shine,27)
 cyl(coil,0,.372,0,.139,.111,m.rim,12)
 for(let j=0;j<8;j++){
  const a=TAU*j/8
  const rod=group(coil);rod.rotation.y=a
  box(rod,0,.348,.347,.062,.047,.571,m.brass,.011,1)
  cyl(rod,0,.436,.644,.041,.219,m.nuts,9)
  oval(rod,0,.567,.644,.052,.059,.052,m.rim,7)
 }
 for(let j=0;j<4;j++)cyl(coil,.254*sin(j*PI/2),.363,.254*cos(j*PI/2),.023,.053,m.amber,8)
 pack(coil)
 return coil
}
function shutters(g,m,s){
 const p=group(g,3.28+s*.979,4.535,center)
 box(p,0,0,0,1.95,.139,3.706,m.trim,.033,2)
 for(let j=-4;j<=4;j++){
  const z=j*.396
  block(p,0,.074,z,1.761,.034,.374,j%3?m.nuts:m.oak,1.332)
  for(let side of [-1,1])cyl(p,.837*side,.091,z,.028,.021,m.brass,7)
 }
 for(let u of [-1,1]){
  box(p,.681*u,.109,0,.097,.043,3.663,m.gun)
  for(let j=-4;j<=4;j++)cyl(p,.681*u,.146,j*.401,.033,.031,m.rim,7)
 }
 box(p,-s*.938,.031,0,.072,.149,3.692,m.brass)
 const logo=group(p,-s*.431,.139,0)
 logo.rotation.x=-PI*.5
 sign(logo,0,0,0,.41,1.068,s===1?'02':'01','#244752','#fee193')
 pack(p)
 return p
}
function prop(m,root){
 const axle=group(root,-3.806,1.624,center)
 drum(axle,.361,0,0,.178,.989,m.rim,'x',19)
 drum(axle,-.134,0,0,.163,.114,m.brass,'x',17)
 for(let j=0;j<3;j++){
  const blade=group(axle);blade.rotation.x=j*TAU/3+.347
  const p=oval(blade,.041,.443,.089,.059,.397,.183,m.copper,15)
  p.rotation.set(.323,.484,-.295)
 }
 const fin=group(root,-4.181,1.479,center)
 fin.rotation.y=-.629
 box(fin,0,0,0,.618,1.691,.133,m.corrosion,.058,1)
 cyl(fin,.219,.458,0,.075,1.918,m.gun,9)
 return axle
}
function trim(g,m){
 const coiled=group(g,8.786,3.369,2.47)
 ring(coiled,0,0,0,.236,.049,m.brass,17)
 const chain=new T.CatmullRomCurve3([V(0,0,0),V(.441,-.381,.195),V(.923,-.671,.054),V(1.472,-.927,-.729),V(1.659,-1.944,-1.098),V(1.641,-2.671,-1.031)])
 for(let i=0;i<25;i++){
  const u=i/24,p=chain.getPointAt(u),a=chain.getTangentAt(u)
  const part=ring(coiled,p.x,p.y,p.z,.074,.021,m.gun,10)
  part.scale.y=1.648
  part.quaternion.setFromUnitVectors(V(0,1,0),a)
  if(i%2)part.rotateY(PI*.5)
 }
 for(const s of [-1,1]){
  const deck=group(g,3.28,4.59,center+s*2.141)
  for(let i=0;i<4;i++)ring(deck,-2.835,.074+i*.034,0,.224-i*.019,.017,m.copper,16).rotation.x=PI*.5
  const ladder=group(g,.457,2.848,center+s*2.482)
  for(let h of [-.249,.249])cyl(ladder,h,.01,0,.039,3.61,m.copper,10)
  for(let j=0;j<8;j++)drum(ladder,0,1.367-j*.38,0,.036,.549,m.chrome,'x',9)
 }
 const rand=rng(88173)
 for(let i=0;i<119;i++){
  const x=-2.196+rand()*11.086,z=(i%2?1:-1)*beam(x,.293),r=.037+rand()**3*.114
  const a=group(g,x,1.413+sin(2.42*x)*.207+(rand()-.5)*.416,center+z)
  a.rotation.x=z>0?1.091:-1.103
  cyl(a,0,0,0,r,r*.936,i%3?m.rim:m.corrosion,7,r*.49)
 }
}
export function steamer(g,m){
 const base=group(g),fixed=group(base)
 hullSide(fixed,m)
 trim(fixed,m)
 for(const [x,z,r]of [[1.287,0,11.347],[5.763,.208,9.864]])ao(base,x,.743,z,r,7.833,.417)
 const house=group(base)
 const coils=[0,1].map(i=>wheelhouse(house,m,i))
 for(const coil of coils)base.attach(coil)
 const gears=[-1,1].map(s=>shutters(base,m,s))
 const axle=prop(m,base)
 pack(fixed);pack(house);pack(axle)
 const lamp=[0,1].map(i=>glow(base,pulleys[i].q[0],6.861,center,1.719,0x68f9d1,.38))
 return {base,update(d,t,now,dt){
  const k=hatchOpen(d,now)
  gears[0].position.x=3.28-.979-1.947*k;gears[1].position.x=3.28+.979+1.947*k
  for(let i=0;i<2;i++){
   const w=d.wheels[i]
   const m=w?.spin||0
   coils[i].rotation.y=(w?-w.sign:1)*m
   lamp[i].visible=d.phase==='turn'
   if(lamp[i].visible)lamp[i].material.opacity=w?.open?.511:.173+.156*sin(3.143*t+i)
  }
  axle.rotation.x=.066*sin(t*1.129)
 }}
}
