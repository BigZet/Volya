import {group,mat,flat,pack,rod,plane,box,cyl,ring,oval,grid,mesh,V,PI,TAU,ao} from './geo'
import {paintLabel} from './postalArt'

const {sin,cos}=Math
export function lampDesk(w){
 const main=group(w.live,83.18,39.002,-35.43),top=group(main,0,.809,0)
 main.rotation.y=.15
 top.rotation.x=.267
 const copper=mat(0xbb783e,.383,.394),enamel=mat(0x1d474a,.45,.434),gold=mat(0xbe984e,.356,.56),satin=mat(0x7a5247,.314,.305)
 const button=mat(0x713f34,.322,.268,{emissive:0xff773e,emissiveIntensity:.519})
 const bright=mat(0xb5dac9,.217,.113,{emissive:0x60c5c6,emissiveIntensity:.456})
 ao(main,0,.007,0,1.835,1.279,.635)
 box(main,0,.042,0,.887,.073,.643,enamel,.031)
 for(let a of [-1,1]){
   box(main,.341*a,.389,0,.097,.682,.31,enamel,.027)
   for(let b of [0,.536])box(main,.341*a,b+.114,0,.132,.079,.397,gold,.014)
 }
 box(main,0,.322,0,.777,.172,.118,copper,.021)
 box(main,0,.442,0,.372,.645,.167,enamel,.043)
 box(top,0,0,0,1.148,.149,.725,enamel,.047)
 box(top,0,.06,0,1.072,.066,.676,0x18262e,.019)
 for(let k of [-1,1]){
   for(let a of [-1,1])cyl(top,k*.488,.091,a*.29,.018,.018,gold,12)
   box(top,k*.544,.007,0,.023,.153,.731,gold,.007)
 }
 cyl(top,-.12,.094,0,.303,.024,satin,42)
 cyl(top,-.12,.126,0,.271,.052,copper,42)
 cyl(top,-.12,.141,0,.245,.027,enamel,42)
 ring(top,-.12,.159,0,.249,.014,gold,39).rotation.x=PI/2
 for(let i=0;i<9;i++){
  let r=.221-i*.021
  ring(top,-.12,.153+i*.0047,0,r,.0096,bright,42).rotation.x=PI/2
 }
 oval(top,-.12,.18,0,.08,.049,.08,bright)
 for(let k=0;k<3;k++){
   cyl(top,.349,.117,k*.132-.035,.052,.036,gold,22)
   cyl(top,.349,.137,k*.132-.035,.035,.031,button,22)
   for(let a of [-1,1])cyl(top,.349+a*.093,.1,k*.132-.035,.018,.018,copper,12)
 }
 const mark=paintLabel('portboard',298,141,(c,W,H)=>{
   c.fillStyle='#dfc383';c.fillRect(0,0,W,H)
   c.fillStyle=c.strokeStyle='#2d2f24';c.lineWidth=5;c.strokeRect(7,7,W-14,H-14)
   c.font='bold 44px Georgia';c.textAlign='center';c.fillText('НЕВА • 17',W*.5,65)
   c.font='bold 28px Georgia';c.fillText('Ф Р Е Н Е Л Ь',W*.5,110)
 })
 plane(top,.337,.098,-.211,.27,.129,mark).rotation.x=-PI/2
 pack(main)
 w.hit(83.18,39.446,-35.43,1.113,.893,.682)
 w.perch([82.722,39.811,-35.046],[83.666,39.811,-35.159],'Фонарь маяка')
 return (s,f,t)=>{
    main.visible=f.p.distanceToSquared(main.position)<46**2
    bright.emissiveIntensity=s.beacon?1.359+.132*sin(t*4):.265
    button.color.setHex(s.beacon?0x4a9868:0xa33322)
 }
}
