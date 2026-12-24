import * as T from 'three'
import {V,PI,TAU,mat,flat,group,box,oval,ring,cyl,rod,pipe,pack,glow,ao,label,plane,canvasTex,tex,imageTex} from './geo'
import {random32} from './escapeRules.js'
import {office} from './escapePostRules.js'

function clerk(parent,x,y,z){
 const strand=tex('m17coat',()=>canvasTex(384,384,(p,w,h)=>{
  const r=random32(19391)
  p.fillStyle='#e4e0d9';p.fillRect(0,0,w,h)
  for(let i=0;i<47000;i++){
   const x=r()*w,y=r()*h
   p.strokeStyle=r()>.57?'#3a231c55':'#fffdec95';p.lineWidth=.3+r()*.44
   p.beginPath();p.moveTo(x,y);p.lineTo(x+.4+2*r(),y+2+r()*8);p.stroke()
  }
 }))
 const fur=mat(0x9f8c75,.91,0,{map:strand}),belly=mat(0xd6c9b2,.84,0,{map:strand}),pink=mat(0xdcaa93,.75),nose=mat(0x804743,.55)
 const w=group(parent,x,y,z)
 const back=group(w)
 oval(back,0,.139,-.041,.105,.168,.103,fur,23).rotation.x=.088
 oval(back,0,.117,.023,.082,.127,.055,belly,20)
 for(let k of [-1,1]){
  oval(back,.061*k,.017,-.04,.047,.023,.052,fur,14)
  oval(back,.064*k,.015,.002,.031,.018,.065,pink,14)
  for(let j=0;j<3;j++)oval(back,.064*k+.012*(j-1),.011,.059,.007,.008,.012,pink,7)
 }
 pipe(back,[[0,.028,-.11],[-.142,.006,-.079],[-.213,.006,.024],[-.276,-.069,.12],[-.27,-.133,.118]],.009,pink,19,8)
 const vest=mat(0x315352,.78,0,{normalMap:imageTex('textures/fabric_pattern_07N.webp',true),normalScale:new T.Vector2(.37,.37)})
 oval(back,0,.191,-.029,.109,.096,.112,vest,20)
 for(let j=0;j<2;j++)oval(back,0,.153+j*.034,.086,.009,.009,.004,0xe7bf72,9)
 const head=group(w,0,.31,.005)
 oval(head,0,.024,-.012,.112,.108,.119,fur,24)
 oval(head,0,-.003,.071,.087,.068,.101,fur,18)
 oval(head,0,-.027,.113,.065,.038,.066,belly,17)
 oval(head,0,-.009,.165,.021,.015,.012,nose,14)
 for(let k of [-1,1]){
  const ear=group(head,.087*k,.099,-.037)
  ear.rotation.y=.32*k;ear.rotation.z=-.47*k
  oval(ear,0,0,0,.054,.069,.017,fur,17)
  oval(ear,0,0,.008,.044,.059,.013,pink,17)
  ring(ear,0,.001,.017,.042,.003,0xa36a59,16,PI).scale.y=1.34
  oval(head,.069*k,.041,.095,.021,.024,.02,mat(0x1d1513,.137),18)
  oval(head,.069*k-.005,.051,.111,.0042,.0043,.003,flat(0xffffff),8)
  for(let j=0;j<4;j++)pipe(head,[[.037*k,-.02+j*.006,.139],[.094*k,-.017+j*.008,.168],[.152*k,(j-1.4)*.023,.156]],.0012,0x57443b,6,4)
 }
 const cap=group(head,0,.122,-.011)
 cap.rotation.x=.09;cap.rotation.z=-.12
 oval(cap,0,.006,.024,.077,.021,.072,0x192e36,21)
 oval(cap,0,.008,.081,.057,.009,.061,0x243739,16)
 oval(cap,0,.022,0,.075,.032,.071,0x355c58,16)
 oval(cap,0,.013,.098,.015,.011,.005,0xd79e4f,11)
 const left=group(w,-.097,.201,-.018)
 rod(left,[0,0,0],[-.053,-.066,.093],.024,fur,14,.016)
 oval(left,-.058,-.066,.096,.018,.016,.025,pink,14)
 const arm=group(w,.087,.193,.012)
 rod(arm,[0,0,0],[.058,-.056,.094],.024,fur,14,.016)
 oval(arm,.064,-.056,.096,.021,.015,.025,pink,14)
 cyl(arm,.068,-.061,.109,.009,.069,0x9f3624,12)
 cyl(arm,.068,-.087,.109,.031,.014,0xa9422f,12)
 cyl(arm,.068,-.096,.109,.029,.007,0x172325,12)
 for(let g of [back,head,left,arm])pack(g)
 return t=>{
  head.rotation.y=.14+.37*Math.sin(.89*t)+.089*Math.sin(4.08*t)
  head.rotation.x=.12+.072*Math.sin(t*3.01)
  head.position.y=.31+.003*Math.sin(t*4.07)
  arm.rotation.x=-.44*Math.abs(Math.sin(t*2.91))**.6
  head.rotation.z=.056*Math.sin(t*1.87)
  back.scale.y=1+.016*Math.cos(t*3.1)
 }
}
function paper(g,x,y,z,c,rnd){
 const stack=group(g,x,y,z)
 for(let i=0;i<4;i++){
  const slip=box(stack,0,i*.006,0,.156,.005,.093,i===3?c:0xcebe98)
  slip.rotation.y=.17*(rnd()-.5)
 }
 box(stack,.026,.022,0,.012,.003,.105,0x973828)
 return stack
}
export function depot(tile,seed,depth){
 const rnd=random32(seed+512)
 const dir=office(seed).door
 const g=group(tile)
 g.rotation.y=-dir*PI*.5
 const booth=group(g,0,.944,-depth+.132)
 const desk=group(booth)
 const grain=imageTex('textures/wood_table_001D.webp')
 const frame=mat(0xf5bc7c,.52,.11,{map:grain}),trim=mat(0xa77e59,.79,0,{map:grain}),paint=mat(0x305c54),brass=mat(0xd69549,.35,.58)
 box(desk,0,0,-.017,1.44,1.092,.247,trim,.032)
 box(desk,0,0,.109,1.39,1.031,.019,paint)
 box(desk,0,-.35,.261,1.376,.26,.333,0x263937)
 for(let k of [-1,1]){
  box(desk,k*.66,0,.269,.056,1.025,.394,trim,.012)
  box(desk,k*.663,0,.463,.066,1.045,.033,frame,.011)
  for(let j=0;j<3;j++){
   box(desk,.499*k,.29-j*.194,.207,.254,.021,.173,frame)
   const count=1+Math.floor(rnd()*3)
   for(let f=0;f<count;f++)paper(desk,.496*k,.305-j*.194+f*.026,.219,j%2?0xffdfa7:0xdad0b6,rnd)
  }
  for(let j=0;j<4;j++){
   const x=.188*k+.061*(j-1.5)
   rod(desk,[x,-.1,.145],[x,.364,.145],.022,brass,12)
   cyl(desk,x,.188,.145,.026,.083,0x825032,12)
  }
  for(let y of [.441,-.445])cyl(desk,.661*k,y,.485,.017,.012,brass,6).rotation.x=PI*.5
 }
 box(desk,0,.486,.258,1.348,.07,.394,trim)
 box(desk,0,-.218,.338,1.421,.058,.393,frame,.012)
 ao(desk,-.117,-.185,.291,.571,.414,.82)
 ao(desk,.384,-.186,.355,.609,.266,.76)
 box(desk,-.143,-.121,.394,.57,.026,.229,trim,.009)
 for(let x of [-.38,.072])box(desk,x,-.167,.394,.035,.106,.189,frame)
 box(desk,0,-.404,.464,1.286,.212,.069,trim,.016)
 const signs=label(desk,'ПНЕВМОПОЧТА   •   В-17',0,-.404,.504,1.223,.163,'#18403b','#ffd58f','900',512)
 signs.material=flat(0xffeac1,{map:signs.material.map})
 for(let k=0;k<3;k++){
  const x=.263+k*.141
  const key=group(desk,x,-.163,.372)
  key.rotation.z=(rnd()-.5)*.26
  cyl(key,0,.032,0,.048,.157,brass,21)
  cyl(key,0,.112,0,.052,.019,[0xb84838,0x4d9979,0xd49e43][k],21)
  cyl(key,0,.045,0,.05,.074,0xf0e2b7,21)
  label(key,['108','12/Д','17-М'][k],0,.047,.051,.075,.038,'#ecddb4','#483526','900',128)
  ao(key,0,-.021,0,.174,.158,.64)
 }
 box(desk,-.148,-.101,.39,.28,.008,.182,0xdfd2a7)
 for(let j=0;j<8;j++)box(desk,-.167,-.0965,.46-j*.02,.154+.047*rnd(),.001,.0024,0x9b7e5b)
 ring(desk,-.052,-.096,.428,.027,.003,0xb53224,17).rotation.x=PI*.5
 box(desk,-.126,-.184,.494,.399,.091,.043,trim,.008)
 const plaque=label(desk,'Т И Х О Н',-.126,-.184,.517,.376,.072,'#cca268','#30200d','900',186)
 plaque.material=flat(0xf3d3a2,{map:plaque.material.map})
 paper(desk,-.441,-.182,.371,0xe7ddbd,rnd)
 const lamp=group(desk,.244,.388,.335)
 rod(lamp,[0,.042,0],[0,.111,0],.012,0x25201d,13)
 cyl(lamp,0,.028,0,.067,.077,0xbe6534,24,.036)
 oval(lamp,0,-.003,0,.053,.013,.053,flat(0xffdf91),16)
 const halo=glow(lamp,0,-.021,.031,.47,0xffb135,.63)
 pack(desk)
 const mouse=clerk(booth,-.148,-.187,.284)
 return t=>{mouse(t);halo.material.opacity=.65+.035*Math.sin(t*7)}
}
