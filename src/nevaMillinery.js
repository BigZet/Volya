import * as T from 'three'
import {ao,box,cyl,group,mat,mesh,oval,pack,PI,plane,rng,rod,TAU,textured,V} from './geo'
import {circ,cloth,curved,grain,profile,tile} from './details'

// Six human-scale interpretations of the milliner's collection. The
// miniature hats on the birds are drawn by the wardrobe system.
const labels=['Мухомор','Квакуша','Су-шеф','Полярник','Садовник','Земляничка']
function tag(k){
 let map=tile('neva/milliner/'+k,(c,W,H)=>{
  c.fillStyle='#eddfbf';c.fillRect(0,0,W,H)
  c.fillStyle='#293d39';c.textAlign='center';c.textBaseline='middle'
  c.font='bold 44px Georgia';c.fillText(labels[k],W*.5,H*.511,W*.861)
  c.strokeStyle='#9e6235';c.lineWidth=3;c.strokeRect(8,8,W-16,H-16)
 },384,102)
 return mat(0xfff4d3,.658,.063,{map})
}
function felt(color){
 return mat(color,.891,.031,{map:grain('matte')})
}
function brow(g,shade,trim,x=0){
 profile(g,x,0,0,[[.13,.006],[.164,.006],[.169,.013],[.164,.042],[.157,.079],[.138,.082],[.138,.01],[.13,.006]],shade,32)
 circ(g,x,.013,0,.167,.004,trim,32)
}
function mushrooms(g){
 const cap=felt(0xbf261f),lining=felt(0xebd3a8),pearl=felt(0xf3efda)
 brow(g,lining,pearl)
 profile(g,0,0,0,[[.134,.046],[.238,.044],[.266,.062],[.271,.093],[.258,.143],[.216,.204],[.147,.254],[.082,.276],[.001,.286]],cap,38)
 profile(g,0,0,0,[[.075,.081],[.141,.033],[.211,.028],[.254,.046],[.266,.062]],lining,34)
 for(let j=0;j<31;j++){
  const a=TAU*j/31
  rod(g,[.148*Math.cos(a),.038,.148*Math.sin(a)],[.243*Math.cos(a),.042,.243*Math.sin(a)],.0041,pearl,4)
 }
 const object=group(g)
 object.scale.set(1,.793,1)
 const next=rng(7197)
 for(let j=0;j<23;j++){
  const a=j*2.39996,t=.367+1.054*next()
  const r=.275+.004*Math.cos(a),y=.081+r*Math.cos(t)
  const s=.017+.026*next()
  const dot=oval(object,r*Math.cos(a)*Math.sin(t),y,r*Math.sin(a)*Math.sin(t),s,s,.009,pearl,8)
  dot.quaternion.setFromUnitVectors(V(0,0,1),V(dot.position.x,y-.081,dot.position.z).normalize())
 }
}
function pond(g){
 const green=felt(0x77af53),grass=felt(0x538755),white=felt(0xfef5d4),ink=mat(0x172025,.164)
 brow(g,green,grass)
 oval(g,0,.091,0,.187,.157,.177,green,18)
 for(let s of [-1,1]){
  oval(g,.099*s,.219,.061,.079,.081,.079,green,12)
  oval(g,.099*s,.217,.12,.057,.061,.043,white,12)
  oval(g,.102*s,.211,.156,.029,.031,.016,ink,12)
  oval(g,.102*s+.011,.223,.169,.008,.008,.008,white,7)
  oval(g,.106*s,.121,.147,.031,.012,.007,0xec8a73,10)
 }
 curved(g,[[-.061,.129,.164],[-.031,.111,.174],[0,.103,.178],[.028,.109,.176],[.065,.125,.164]],.004,ink,13,6)
}
function pastry(g){
 const cotton=felt(0xeae9df),carmine=felt(0xad3c29)
 profile(g,0,0,0,[[.146,.003],[.162,.004],[.161,.11],[.177,.139],[.139,.123],[.141,.004]],cotton,33)
 circ(g,0,.022,0,.163,.009,carmine,36)
 oval(g,0,.229,0,.174,.146,.172,cotton,16)
 let next=rng(461)
 for(let j=0;j<11;j++){
  const a=j*TAU/11
  oval(g,.122*Math.sin(a),.201,.122*Math.cos(a),.082,.102+.053*next(),.08,cotton,13)
 }
}
function wool(g){
 const navy=felt(0x1d3e56),clay=felt(0xa83a26),cream=felt(0xeddfc5)
 oval(g,0,.073,0,.164,.184,.164,navy,21)
 circ(g,0,.112,0,.158,.013,cream,39)
 circ(g,0,.143,0,.145,.013,clay,39)
 circ(g,0,.162,0,.139,.009,cream,39)
 for(let j=0;j<49;j++){
  let a=j*TAU/49
  oval(g,.168*Math.cos(a),.048,.168*Math.sin(a),.013,.048,.014,clay,6)
 }
 oval(g,0,.291,0,.061,.067,.064,cream,11)
 const next=rng(451)
 for(let j=0;j<30;j++){
  let a=j*2.399
  oval(g,.051*Math.cos(a),.241+next()*.1,.05*Math.sin(a),.019,.021,.018,cream,6)
 }
}
function straw(g){
 const bark=felt(0xd2a25e),linen=felt(0xeece91),ink=felt(0x21535e)
 profile(g,0,0,0,[[.117,.001],[.279,.003],[.298,.015],[.291,.036],[.207,.043],[.171,.047],[.158,.154],[.131,.188],[.092,.195],[0,.194]],bark,39)
 for(let j=0;j<9;j++)circ(g,0,.041-j*.0013,0,.18+j*.013,.0032,linen,39)
 for(let j=0;j<6;j++)circ(g,0,.108+j*.009,0,.165-j*.001,.0032,linen,31)
 cyl(g,0,.081,0,.175,.052,ink,33,.168)
 for(let j=0;j<11;j++){
  const a=j*TAU/11
  oval(g,.043*Math.cos(a),.088+.043*Math.sin(a),.181,.029,.014,.01,0xfffbdd,9).rotation.z=a
 }
 oval(g,0,.088,.187,.027,.027,.017,0xe8af29,12)
}
function berry(g){
 const raspberry=felt(0xb22e32),sprig=felt(0x659348),honey=felt(0xf9c579)
 brow(g,raspberry,sprig)
 oval(g,0,.113,0,.174,.168,.174,raspberry,19)
 for(let j=0;j<42;j++){
  let a=j*2.39974,b=.577+j*.023
  const r=.173*Math.sin(b)
  oval(g,r*Math.sin(a),.114+.168*Math.cos(b),r*Math.cos(a),.009,.014,.009,honey,6)
 }
 for(let j=0;j<7;j++){
  let a=j*TAU/7,k=group(g)
  k.rotation.y=a
  oval(k,0,.261,.068,.038,.019,.081,sprig,9).rotation.x=.413
 }
 curved(g,[[0,.254,0],[0,.303,0],[.031,.326,-.014]],.016,sprig,9,6)
}
export function displayHat(shelf,x,k){
 const label=group(shelf,x,.092,-.329)
 label.rotation.y=PI
 label.rotation.x=-.263
 box(label,0,0,0,.318,.089,.015,0xad8348,.007,2)
 plane(label,0,0,.0078,.301,.079,tag(k))
 ao(shelf,x,.002,-.01,.487,.514,.583)
 const hat=group(shelf,x,.418,0)
 hat.rotation.y=PI+Math.sin(k*2.417)*.461
 hat.rotation.z=.061*Math.sin(k+1)
 const index=Math.max(0,Math.min(5,k))
 ;[mushrooms,pond,pastry,wool,straw,berry][index](hat)
}

