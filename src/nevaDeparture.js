import * as T from 'three'
import {mat,PI,TAU,flat,rng,mix} from './geo'
import {Panorama,coords} from './nevaMesh'
import {mounted,centred,scuff} from './nevaSigns'
import {tile} from './details'
import {scenery} from './worldProps'

const x=87.047,y=3.65,z=-52.72
const oil=0xa27a51,blue=0x23484d,yellow=0xc68437,cream=0xf1dfbb
function stencil(){
 const map=tile('neva/cargo/stamp',(c,W,H)=>{
  c.fillStyle='#e4ce9b'
  c.fillRect(0,0,W,H)
  c.strokeStyle='#684636'
  c.lineWidth=7
  c.strokeRect(9,9,W-18,H-18)
  centred(c,'ПОЛЕВАЯ СТАНЦИЯ',W*.5,39,W*.886,37,'#3b4c3a','Georgia','bold',true)
  centred(c,'МАЯК–17',W*.5,132,W*.873,118,'#803727','Arial','bold',true)
  centred(c,'ВЕРХ  ↑↑    •    БЕРЕЧЬ ОТ ВЛАГИ',W*.5,222,W*.878,27,'#3b4337','Arial','bold',true)
  scuff(c,W,H,662,.43)
 },512,256)
 return mat(0xffffff,.761,.041,{map,vertexColors:true})
}
function apron(w,m,p){
 // Reference for the last take-off: this uninterrupted area is 2.78 by
 // 2.26 metres and the upper face, including planks, is exactly y=3.650.
 const width=2.78,depth=2.26
 p.box(0,y-.079,0,width,.134,depth,m.wood,oil)
 const next=rng(311)
 for(let i=0;i<11;i++){
  const v=(i-5)*depth/11
  const tint=[0xd4b783,0xc7a875,0xd7bf9d,0xb7a28e][Math.floor(next()*4)]
  p.box(0,y-.006,v,width,.012,depth/11-.003,m.trim,tint,39)
  p.floor(0,y+.0008,v,width,depth/11-.003,m.dockWood,tint,coords(.149,next(),1.634,.113))
  for(let j of [-1,1]){
   const u=(width*.5-.183)*j
   p.pole([u,y+.001,v],[u,y+.006,v],.014,m.cast,0x624f37,6,.011,true)
  }
 }
 for(let j of [-1,1]){
  p.floor(j*1.339,y+.002,0,.046,depth-.026,m.sheet,yellow)
  for(let i of [-1,1]){
   p.floor(j*1.114,y+.002,i*1.072,.388,.037,m.sheet,yellow)
   p.box(j*1.284,y-.035,i*1.128,.183,.068,.016,m.cast,0x58716c)
  }
 }
 w.hit(x,y-.074,z,width,.148,depth)
}
function gangway(w,m,p){
 const span=1.108,high=4.484
 const a=1.426,b=2.294,c=5.071,d=6.788
 const steps=5,count=8
 const tint=0x435958
 function deck(start,end,level,thick){
  const u=(start+end)*.5
  p.box(u,level-thick*.5,0,end-start,thick,span,m.sheet,tint)
  p.box(start+.023,level,0,.044,.011,span-.038,m.trim,yellow)
  w.hit(x+u,level-thick*.5,z,end-start,thick,span)
 }
 function rail(u,h,v,k,sign,n){
  const side=sign*(span*.5-.051)
  for(let t of [.539,.937]){
   p.pole([u,h+t,side],[v,k+t,side],.024,m.trim,t<.8?cream:yellow,7)
  }
  p.pole([u,h-.072,side],[v,k-.072,side],.07,m.sheet,tint,5)
  for(let i=0;i<n;i++){
   const a=mix(u,v,i/n),height=mix(h,k,i/n)
   p.pole([a,height-.099,side],[a,height+.937,side],.026,m.sheet,cream,6)
  }
  w.perch(p.point(u,h+.966,side),p.point(v,k+.966,side),'Трап на «Зарю»')
 }
 const lower=(high-3.2)/count
 for(let j=0;j<steps;j++)deck(mix(a,b,j/steps),mix(a,b,(j+1)/steps),y+(high-y)*(j+1)/steps,.063)
 deck(b,c,high,.118)
 for(let j=0;j<count;j++)deck(mix(c,d,j/count),mix(c,d,(j+1)/count),high-lower*(j+1),.069)
 for(let j=0;j<16;j++){
  const u=b+(j+.56)*(c-b)/16
  p.box(u,high+.004,0,.022,.011,span-.173,m.sheet,0x829086)
 }
 for(let side of [-1,1]){
  rail(a,y+.074,b,high,side,2)
  rail(b,high,c,high,side,3)
  rail(c,high,d,3.24,side,2)
  p.pole([d,3.201,.5*side],[d,4.19,.5*side],.024,m.sheet,cream,6)
  p.box(c-.117,3.808,.439*side,.109,1.216,.106,m.sheet,tint)
  p.box(c-.117,3.242,.439*side,.287,.082,.229,m.sheet,tint)
  p.box(d-.047,3.227,.434*side,.228,.052,.137,m.sheet,tint)
 }
 mounted(p,m,'ЗАРЯ','БОРТ МРС–17',(b+c)*.5,high+.526,.535,1.151,.316,'blue')
}
function freight(w,m,p){
 const cargo=stencil()
 const stamp=(x,y,z,wid,h,a=0)=>p.cloneAt(x,z,a).plane(0,y,0,wid,h,cargo,0xffffff,coords())
 const bananas=[],lemons=[],oranges=[],sacks=[],crates=[]
 const next=rng(17)
 for(let i=0;i<3;i++){
  const u=-1.612,v=(i-1)*.672,h=[3.504,3.527,3.551][i]
  const base=h+(i===0?.356:0)
  if(i===0){
   p.box(u,h+.179,v,.396,.358,.613,m.dockWood,0xf4d4a8)
   stamp(u+.202,h+.19,v,.398,.191,PI*.5)
  }
  p.box(u,base+.083,v,.403,.166,.622,m.dockWood,0x8b7858)
  for(let side of [-1,1]){
   p.box(u+side*.188,base+.137,v,.032,.274,.641,m.dockWood,0xe2bd84)
   p.box(u,base+.137,v+side*.303,.399,.274,.041,m.dockWood,0xe6cb9f)
   p.box(u+side*.188,base+.171,v,.043,.018,.623,m.cast,0x735d40)
   for(let k of [-1,1])p.box(u+side*.189,base+.137,v+.284*k,.056,.278,.04,m.trim,0xd4bc91)
  }
  if(i%2===0){
   for(let row=0;row<6;row++){
    for(let j=0;j<3;j++){
     lemons.push({x:x+u+(j-1)*.102,y:base+.167,z:z+v+(row-2.5)*.083,ry:(next()-.5)*.873,sx:.921+next()*.218})
    }
   }
   for(let row=-1;row<=1;row++)for(let j=0;j<2;j++)oranges.push([x+u+(j-.5)*.159,base+.231,z+v+row*.172,next()*TAU,1.27])
  }else{
   for(let j=-4;j<=4;j++){
    bananas.push({x:x+u,y:base+.166,z:z+v+j*.061-.013,ry:next()*.106,sx:1.097})
    bananas.push({x:x+u-.004,y:base+.207,z:z+v+j*.061+.017,ry:PI+next()*.133,sx:1.064})
   }
  }
  w.hit(x+u,(base+h+.277)*.5,z+v,.42,base-h+.277,.652)
 }
 // The crate stack is to the north of the open working deck. The path
 // down its centre and every route to the aft winch remain navigable.
 scenery(w,'Pallet',[[87.369,1.511,-62.538,0,1.094]],{distance:56})
 const labels=new Panorama()
 labels.plane(87.369,2.304,-62.082,.579,.272,cargo,0xffffff,coords())
 labels.flush(w.scene,{name:'Станция на море',w,distance:49,cast:false})
 for(let j=0;j<2;j++)for(let k=0;k<2;k++)crates.push([87.369+(j-.5)*.644,1.672+.602*k,-62.521,0,1])
 scenery(w,'Crates',crates,{distance:62})
 w.hit(87.369,2.191,-62.528,1.228,1.363,.78)
 scenery(w,'Sacks',[[86.357,1.522,-62.347],[86.241,1.513,-62.738,-.741],[87.96,1.494,-64.067,.422]],{distance:44})
 scenery(w,'Bananas',bananas,{distance:23,cast:false})
 scenery(w,'Lemon',lemons,{distance:24,cast:false})
 scenery(w,'Orange',oranges,{distance:24,cast:false})
}
export function leavePort(w,m){
 const q=new Panorama(),p=q.cloneAt(x,z)
 apron(w,m,p)
 gangway(w,m,p)
 freight(w,m,p)
 q.flush(w.scene,{name:'Отправление «Зари»',distance:112,w})
}
