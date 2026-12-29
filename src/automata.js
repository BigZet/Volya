// Jointed brass automata. Distances are in local metres. The same
// punched brass and enamel vocabulary carries through the whole gallery.
import * as T from 'three'
import {PI,TAU,V,mesh,grid,group,mat,oval,cyl,pipe,box,rod,ring,pack,plane,lathe,C} from './geo'
const {cos,sin,abs,pow,min,max}=Math
const gears=new Map()
function toothWheel(n,style){
 const id=n*4+style
 let geo=gears.get(id)
 if(geo)return geo
 const shape=new T.Shape()
 const tooth=TAU/n
 for(let i=0;i<n;i++){
  for(let [d,r] of [[-.5,.901],[-.317,.909],[-.21,.997],[.199,.997],[.304,.911],[.5,.901]]){
    const phi=(i+d)*tooth
    let x=cos(phi)*r,y=sin(phi)*r
    if(i===0&&d===-.5)shape.moveTo(x,y)
    else shape.lineTo(x,y)
  }
 }
 shape.closePath()
 const hole=new T.Path()
 hole.absarc(0,0,.077,0,TAU,true);shape.holes.push(hole)
 if(style!==2){
  const blades=n>25?8:6
  for(let i=0;i<blades;i++){
   const h=new T.Path()
   const t=i*TAU/blades,start=t+.098,stop=t+TAU/blades-.098
   h.moveTo(.211*cos(t+.153),.211*sin(t+.153))
   h.lineTo(.809*cos(start),.809*sin(start))
   h.absarc(0,0,.809,start,stop,false)
   h.lineTo(.211*cos(stop-.055),.211*sin(stop-.055))
   h.absarc(0,0,.211,stop-.055,t+.153,true)
   h.closePath()
   shape.holes.push(h)
  }
 }
 geo=new T.ExtrudeGeometry(shape,{depth:1,bevelEnabled:false,curveSegments:9})
 geo.userData.shared=true;gears.set(id,geo)
 return geo
}
export function cog(o,x,y,z,r,n,m,thick=.091,style=0){
 const anvil=mesh(o,toothWheel(n,style),m,x,y,z)
 anvil.scale.set(r,r,thick)
 return anvil
}
function quill(g,x,y,z,pitch,yaw,roll,width,length,taper,m,cut){
 // Slightly cupped brass, a raised ridge, bevels along the edge.
 const a=group(g,x,y,z)
 a.rotation.set(pitch,yaw,roll,'ZXY')
 const p=(u,v)=>{
  const t=2*u-1
  const w=width*(.32+.68*sin(PI*v)**.47)*(1-taper*v)*(1-v**21)
  return [t*w,-length*v,length*.112*(1-v*v)-.096*width*t*t+width*.054*cos(t*PI)]
 }
 mesh(a,grid(6,9,p),m)
 if(cut){
  pipe(a,Array.from({length:7},(_,i)=>p(.5,i/6)),width*.063,cut,6,4)
  pipe(a,Array.from({length:8},(_,i)=>p(0,i/7)),width*.047,cut,7,4)
 }
 return a
}
export function enamelSet(compact=false){
 const brass=mat(0xe4a341,.276,.563,{side:T.DoubleSide})
 const ivory=mat(0xffe6a3,.289,.419,{side:T.DoubleSide})
 const teal=mat(0x0b7879,.289,.419,{side:T.DoubleSide})
 const blue=mat(0x103052,.289,.419,{side:T.DoubleSide})
 const ink=mat(0x080f1c,.227,.232),red=mat(0xbf2028,.198,.232,{emissive:0x9c1310,emissiveIntensity:.46})
 if(compact)return {brass,ivory,teal,blue,ink,red}
 const gleam=mat(0xffdf8a,.151,.22,{emissive:0xffa141,emissiveIntensity:1.291})
 return {brass,ivory,teal,blue,ink,red,gleam}
}
function leg(g,m,side){
 const p=group(g,.111*side,.167,.019)
 rod(p,[.011,.019,0],[.019,-.123,.042],.027,m.brass,8)
 oval(p,.016,-.124,.043,.039,.037,.039,m.blue,10)
 for(let i of [-1,0,1]){
  pipe(p,[[.016,-.118,.043],[.015+i*.018,-.14,.097],[.051*i,-.153,.138],[.055*i,-.178,.16]],.012,m.ivory,7,4)
 }
}
export function clockbird(root,m=undefined,owl=false,lod=false){
 m??=enamelSet(lod)
 const base=group(root),hull=group(base),shoulders=[]
 const core=group(hull),tail=group(hull,0,.363,-.195)
 const face=group(hull,0,.777,.134),head=group(face),jaws=group(face,0,-.071,.243)
 const eyelids=[]
 const shiny=m.gleam||m.ivory
 const dim=owl?.358:.272
 oval(core,0,.483,0,dim,.414,.318,m.brass,28).rotation.x=.173
 oval(core,0,.482,.069,dim*.949,.351,.301,owl?m.blue:m.teal,21)
 // Segment edges on the breast are visible between the overlapping scales.
 for(let k=0;k<4;k++){
   let cnt=5-k%2
   for(let j=0;j<cnt;j++){
    const a=1.644*((j+.5)/cnt-.5)
    let yy=.641-k*.103,r=.273-.008*(k-1.6)**2
    const width=owl?.079:.068
    const leaf=quill(core,sin(a)*r*(owl?1.26:1),yy,cos(a)*r+.069,.069-.147*k,a,0,width,.139,.04,(k+j)%4===0?m.ivory:m.brass,null)
   }
 }
 ring(core,0,.727,.091,dim*.836,.033,m.ivory,28).rotation.x=PI*.5
 for(let sign of [-1,1])leg(core,m,sign)
 // The fan and humerus pivot separately; epaulette stays on the body.
 for(let k=-3;k<=3;k++){
  const len=owl?.356:.79-.064*abs(k)
  quill(tail,k*.024,0,-.014*abs(k),owl?.64:1.164,k*.052,k*(owl?.11:.087),.067,len,.17,k%2?m.teal:m.blue,lod?null:m.brass)
 }
 for(let sign of [-1,1]){
  const pivot=group(hull,sign*dim*.851,.638,.017)
  const arm=group(pivot)
  const elbow=group(pivot,sign*.057,-.238,-.106)
  oval(core,sign*dim*.909,.634,.019,.082,.084,.085,m.ivory,12)
  oval(arm,.021*sign,-.124,-.023,.098,.218,.153,m.teal,16).rotation.x=.401
  const hinge=ring(arm,.105*sign,-.123,-.019,.089,.017,m.brass,14)
  hinge.rotation.y=sign*PI/2
  for(let i=0;i<6;i++)quill(arm,.071*sign,-.071,-.149+.048*i,.531-.034*i,sign*1.194,-.052*sign,.051,.32-i*.017,.08,i%2?m.ivory:m.brass,null)
  for(let j=0;j<9;j++){
   const d=j/8
   quill(elbow,.025*sign,0,.129-.027*j,.502+.449*d,sign*1.234,.137*sign*d,.055,.21+.366*d,.147,j%2?m.teal:m.blue,lod?null:m.ivory)
  }
  shoulders.push({pivot,elbow,sign})
  pack(arm);pack(elbow)
 }
 const r=owl?.383:.235
 oval(head,0,.022,0,r,r*.973,r*.943,owl?m.teal:m.brass,26)
 if(owl){
  for(const s of [-1,1]){
   const mask=group(head,s*.159,.003,.273)
   mask.rotation.y=.155*s
   oval(mask,0,0,0,.213,.239,.083,m.ivory,22)
   ring(mask,0,0,.047,.183,.022,m.brass,21)
   const ear=group(head,.198*s,.212,.018)
   ear.rotation.z=-s*.456
   cyl(ear,0,.054,0,.138,.321,m.teal,8,.017)
   quill(ear,0,.195,.037,.066,0,-.188*s,.087,.226,.13,m.brass,m.ivory)
  }
 }else{
  for(let j=-1;j<2;j++)quill(head,.076*j,.145,-.057,2.371,j*.196,-j*.121,.062,.243-.042*abs(j),.25,j?m.teal:m.ivory,m.brass)
 }
 for(let sign of [-1,1]){
  const g=group(face,sign*(owl?.159:.151),owl?.017:.042,owl?.343:.149)
  g.rotation.y=sign*(owl?.174:.691)
  const h=owl?.131:.065
  oval(g,0,0,0,h*1.149,h*1.173,h*.519,m.blue,17)
  ring(g,0,0,h*.345,h,.148*h,m.brass,21)
  const eye=group(g)
  oval(eye,0,0,h*.467,h*.896,h*.856,h*.392,owl?shiny:m.ivory,16)
  oval(eye,0,0,h*.819,h*.587,h*.601,h*.238,m.ink,13)
  oval(eye,-h*.214,h*.24,h*1.024,h*.196,h*.194,h*.103,m.ivory,8)
  pack(eye);eyelids.push(eye)
 }
 const beakGeo=(u,v)=>{
  const a=u*TAU
  return [.084*cos(a)*(1-v*v),-.029-.058*v*v+.077*sin(a)*(1-v)**.599,.143*v-.024*v*v]
 }
 const beak=mesh(head,grid(16,12,beakGeo),owl?m.brass:m.red,0,-.02,owl?.332:.192)
 oval(jaws,0,-.041,owl?.124:.002,.067,.041,.067,owl?m.brass:m.red,12)
 pack(core);pack(head);pack(tail)
 const update=(t,dt,{air=0,aim=0,dip=0,sing=0,alarm=0}={})=>{
   const wave=sin(t*19.561)
   const load=.016+.113*sing
   const blink=sin(t*2.813+sin(t*.842))>.985
   hull.position.y=.0061*sin(t*3.4)+air*.016*wave
   hull.rotation.x=air*.413+sing*.046
   tail.rotation.y=sin(t*2.269)*.126
   tail.rotation.x=sin(t*3.13)*.056-air*.091
   face.rotation.set(dip-air*.283+load*cos(t*5.22),aim,owl?.05*sin(t*.893):.093*sin(t*2.097),'YXZ')
   for(const eye of eyelids)eye.scale.y=blink&&!alarm?.064:alarm?1.17:1
   jaws.rotation.x=.114+(.775*sing+.322*alarm)*(.481+.507*sin(t*21.244))
   for(const j of shoulders){
    const w=air*(.597+.403*wave)
    j.pivot.rotation.set(.184+air*.228,.041*sin(t*2)*j.sign,j.sign*(.024+2.146*w+sing*.413+alarm*.586))
    j.elbow.rotation.z=j.sign*(.071+air*(.242+.691*sin(t*19.561-.822)))
   }
 }
 return {base,hull,head:face,tail,update}
}
