import * as T from 'three'
import {group,mat,box,plane,PI,TAU,oval,ao,cyl,rod,ring,pipe,glow,pack,rng,V} from './geo'
import {cloth,grain,metal,bolt,curved} from './details'
import {paintLabel} from './postalArt'
import {cords,pocket,basket,fallTime} from './rescueRules'
import {landmark} from './reserveRules'
const {cos,sin,abs}=Math
function flightBook(w){
   const [x,y,z]=landmark.book
   let root=group(w.live,x,15.785,z)
   const leather=mat(0x6a2b1b,.712,.05,{map:grain('matte')}),gold=metal(0xcf974f)
   root.rotation.y=PI-.171
   box(root,0,.023,0,.233,.034,.326,0xf1d69f,.003)
   for(let k of [.004,.042])box(root,-.002,k,0,.251,.0075,.348,leather,.003)
   box(root,-.127,.023,0,.016,.045,.347,leather,.005)
   for(let i=-2;i<=2;i++)box(root,-.126,.023,.061*i,.021,.051,.008,gold,.002)
   box(root,.089,.025,0,.021,.048,.352,cloth(0x25180c),.002)
   const stamp=paintLabel('expeditionBook',542,750,(c,W,H)=>{
     c.textAlign='center';c.strokeStyle='#cfab6f';c.fillStyle='#e5c490';c.lineWidth=6
     c.strokeRect(21,24,W-42,H-48);c.lineWidth=1.5;c.strokeRect(35,38,W-70,H-76)
     c.font='bold 53px Georgia';c.fillText('ПОЛЕВОЙ',W/2,155);c.fillText('ДНЕВНИК',W/2,216)
     c.translate(W/2,H*.541)
     for(let a=0;a<16;a++){
       c.rotate(PI/8);c.beginPath();c.moveTo(-19,-45);c.lineTo(0,a%2?-95:-145);c.lineTo(20,-45);c.closePath();c.fill()
     }
     c.beginPath();c.arc(0,0,104,0,TAU);c.lineWidth=3;c.stroke()
     c.font='34px Georgia';c.fillText('С Т А Н Ц И Я    1 7',0,224)
   })
   plane(root,-.018,.0466,0,.183,.311,stamp).rotation.x=-PI/2
   ao(root,0,.0001,0,.442,.574,.61)
   pack(root)
   return root
}
function stationDesk(w){
  const [x,y,z]=landmark.station
  const g=group(w.live,x,11.925,z)
  g.rotation.y=PI+.063
  const brass=metal(0xb48849),rim=metal(0x63706b),shell=mat(0x3d5347,.57,.347,{map:grain('matte')})
  const rubber=mat(0x1b201e,.729),grill=mat(0x131a1c,.476,.261),bone=mat(0xd8d2ac,.473,.322)
  box(g,0,.164,0,.501,.309,.249,shell,.031)
  box(g,0,.151,.124,.46,.263,.012,rim,.006)
  box(g,0,.15,.129,.45,.252,.009,shell,.004)
  for(let k of [-1,1]){
    for(let n of [-1,1]){
      cyl(g,.199*k,.012,.076*n,.031,.023,rubber)
      bolt(g,.21*k,.152+.11*n,.139,.0081,brass,n-.7*k)
    }
    box(g,.176*k,.316,-.026,.038,.016,.05,rim,.006)
    box(g,.176*k,.347,-.026,.021,.065,.033,rubber,.005)
  }
  box(g,0,.377,-.026,.368,.033,.034,rubber,.012)
  rod(g,[-.213,.292,-.073],[-.204,.37,-.087],.021,rubber)
  rod(g,[-.204,.37,-.087],[-.134,.719,-.099],.0046,rim)
  rod(g,[-.193,.419,-.087],[-.089,.944,-.107],.0029,brass)
  oval(g,-.089,.944,-.107,.007,.007,.007,rubber)
  const scale=paintLabel('transmissionScale',658,170,(c,W,H)=>{
    c.fillStyle='#ada168';c.fillRect(0,0,W,H)
    c.fillStyle='#213331';c.font='bold 34px Arial'
    c.fillText('МАЯК  •  17',21,48)
    for(let i=0;i<121;i++)c.fillRect(28+i*5,74,i%10===0?4:2,i%10===0?62:i%5?22:36)
    c.fillStyle='#b73828';c.fillRect(369,0,7,164)
   })
  box(g,.071,.205,.143,.232,.077,.019,grill,.003)
  plane(g,.071,.205,.154,.217,.066,scale)
  for(let i of [-1,0,1]){
    const knob=group(g,.071+.075*i,.096,.129)
    for(let [p,q,r,m] of [[0,.018,.031,brass],[.021,.046,.028,rubber],[.042,.047,.023,bone]])rod(knob,[0,0,p],[0,0,q],r,m,21)
    box(knob,0,.013,.048,.003,.016,.004,grill)
  }
  for(let k=0;k<16;k++){
    const b=(k-7.5)/7.7,a=.086*Math.sqrt(1-b*b)
    box(g,-.126,.15+b*.097,.14,a*1.54,.007,.004,grill,.002)
  }
  ao(g,0,.001,0,.819,.499,.679)
  pack(g)
  const red=mat(0xef7845,.31,.362,{emissive:0xff5724})
  const bulb=oval(g,.16,.25,.136,.0081,.0081,.007,red)
  const halo=glow(g,.16,.251,.147,.168,0xff7847,.58)
  w.hit(x,12.079,z,.5,.301,.258)
  return {g,halo,red}
}
function satchel(parent){
  const g=group(parent)
  const canvas=cloth(0xcb7033,.337),strap=cloth(0x27423e,.411),sand=cloth(0xfce5a5,.317),fold=cloth(0x93391d,.348),brass=metal(0xd99e5b)
  box(g,0,0,0,.656,.345,.339,canvas,.088,3)
  box(g,0,.075,0,.67,.129,.353,fold,.061)
  box(g,0,.119,0,.671,.125,.381,canvas,.063,4)
  box(g,0,.014,.154,.331,.201,.075,fold,.029)
  box(g,0,.027,.172,.316,.168,.053,canvas,.023)
  const patch=paintLabel('sling17',400,175,(c,W,H)=>{
     c.fillStyle='#ecd9a7';c.fillRect(0,0,W,H)
     c.fillStyle='#332411';c.font='bold 68px Georgia';c.fillText('ПОСТ',32,85)
     c.font='bold 98px Georgia';c.fillText('17',253,97)
     c.fillRect(36,115,316,9)
  })
  for(let s of [-1,1]){
    const band=group(g,.216*s,0,0)
    pipe(band,[[0,.184,.12],[0,.192,0],[0,.168,-.142],[0,.117,-.195],[0,-.118,-.188],[0,-.176,-.107],[0,-.181,.114],[0,-.114,.18],[0,.115,.194],[0,.184,.12]],.019,strap,34)
    box(band,0,.008,.177,.052,.232,.028,strap,.013)
    box(band,0,.041,.194,.065,.052,.019,brass,.009)
    box(band,0,.041,.205,.049,.026,.009,strap,.004)
    ring(band,0,.206,0,.038,.009,brass,17)
    rod(g,[.215*s,.231,0],[.015*s,.476,0],.016,strap)
    box(g,0,-.067,-.17*s,.343,.035,.019,sand,.004)
    const plate=plane(g,0,.031,s>0?.2:-.179,.196,.08,patch)
    if(s<0)plate.rotation.y=PI
  }
  curved(g,[[-.191,.144,0],[-.108,.241,-.006],[.141,.239,0],[.21,.143,.027]],.022,strap,12)
  ring(g,0,.491,0,.044,.011,brass,16)
  pack(g)
  const light=glow(g,0,.151,0,1.81,0xffcd5b,.23)
  return {g,light}
}
function archRopes(w){
  const root=group(w.live)
  const twine=mat(0xac8349,.79,.124,{map:grain('silk')}),braid=mat(0xe4c88d,.83,.057)
  const {g,light}=satchel(root)
  const hub=basket(0,0)
  const loop=cords.map(({p:[x,y,z],h,color},i)=>{
    const post=group(root,x,h,z),length=h-y
    const tint=cloth(color)
    rod(post,[0,0,0],[0,-length+.049,0],.019,twine,9)
    for(let s of [0,PI]){
      const helix=[]
      for(let k=0;k<=114;k++)helix.push([.015*cos(k*.81+s),-length*k/114,.015*sin(k*.81+s)])
      pipe(post,helix,.008,braid,132,5)
    }
    for(let k=0;k<5;k++)ring(post,0,-length+.06+k*.026,0,.041,.015,tint,17).rotation.x=PI/2
    const tie=group(post,0,-length,0)
    for(let k=0;k<3;k++)ring(tie,0,0,(k-1)*.031,.132,.022,tint,26)
    const tassel=group(tie,.137,.061,0)
    tassel.rotation.z=-.57-.48*i
    for(let n=0;n<2;n++)box(tassel,.057*n,-.127,0,.054,.297+.049*n,.012,tint,.005).rotation.z=(n-.5)*.23
    pack(post)
    const blink=glow(post,0,-length,0,2.075,color,.439)
    const sling=group(root)
    curved(sling,[[x,y-.092,z],[(x+hub[0])*.5,(hub[1]+y)*.5+.02,(hub[2]+z)*.5],[hub[0],hub[1]+.526,hub[2]]],.019,twine,16)
    return {post,sling,blink}
  })
  return {root,g,light,loop}
}
export function recoveryScenery(w){
  const book=flightBook(w),dial=stationDesk(w),arch=archRopes(w)
  return (g,o,now)=>{
    const f=g.flight.p
    book.visible=f.distanceToSquared(book.position)<18**2
    dial.g.visible=f.distanceToSquared(dial.g.position)<24**2
    if(dial.g.visible){
       let pulse=!o.log?.13:o.transmit?.33:.53+.421*sin(now*.005)
       dial.halo.material.opacity=pulse
       dial.red.emissiveIntensity=pulse*2
    }
    const seen=abs(f.x+11)<38&&f.z>47
    arch.root.visible=seen
    if(!seen)return
    for(let i=0;i<3;i++){
       const {post,sling,blink}=arch.loop[i],gone=(o.straps>>i)&1
       let amp=sin(now*.00168+i*1.714)
       sling.visible=!gone
       post.rotation.z=amp*(gone?.116:.0044)
       blink.visible=o.opened&&!gone
       blink.material.opacity=.481+.263*amp
    }
    arch.g.visible=!o.sling
    if(!o.sling){
       arch.g.position.fromArray(basket(o.drop,now))
       arch.g.rotation.y=.41+.29*sin(now*.00135)
       arch.g.rotation.z=o.drop?.096*sin(now*.00257):0
       arch.light.material.opacity=o.drop?.611+.19*sin(now*.004):.083
    }
  }
}
