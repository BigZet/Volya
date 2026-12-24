import * as T from 'three'
import {group,rod,box,mat,flat,mesh,pack,oval,ring,cyl,glow,pipe,canvasTex,plane,textured} from './geo'
import {displayProp} from './partyArenaArt'
import {wireWindow} from './partyWires.js'
import {tau} from './partyArena.js'
const copper=0xb97033,strap=0x542e1c,rope=0xd6aa65
function emblem(parent,index,scale,x,y){
 const ink=canvasTex(128,128,(c,w,h)=>{
  c.beginPath();c.arc(64,64,60,0,tau);c.fillStyle='#102825';c.fill()
  c.strokeStyle='#ffdc8b';c.lineWidth=5;c.stroke()
  c.fillStyle='#ffe6a2';c.textBaseline='middle';c.textAlign='center';c.font='900 '+(index<10?75:60)+'px Manrope,Arial'
  c.fillText(String(index),64,66)
 })
 return plane(parent,x,y,0,scale,scale,flat(0xffffff,{map:ink,alphaTest:.47,side:T.DoubleSide,toneMapped:false}))
}
function ropeLoop(g,x,r,s,side,material){
 for(let k=0;k<4;k++){
  const strand=ring(g,x+k*.017*s*side,-r,0,r+.005*s,.009*s,material,14)
  strand.rotation.y=Math.PI/2
 }
}
class Swing{
 constructor(parent,course,line,index){
  const g=this.g=group(parent,...line.q)
  const prop=group(g),s=course.zone===1?1.99:course.zone===2?1.43:1,w=line.width*.5,r=.026*s
  this.index=index;this.lamps=[]
  g.rotation.y=line.yaw
  const metal=mat(0xcd8e48,.27,.54),timber=textured(course.zone===2?'bark_brown_02':'oak_veneer_01',course.zone===2?0xe2b593:0xeec381,.7,.49)
  const twine=mat(0xbe884c,.87,.01),wood=mat(0x643b25,.63,.026)
  const bulb=this.bulb=flat(0xffce50,{toneMapped:false})
  rod(prop,[-w-.082*s,-r,0],[w+.082*s,-r,0],r,timber,18)
  for(let sign of [-1,1]){
   let x=sign*w
   const y=.073*s
   const h=course.zone===1?-line.q[1]:course.zone===2?Math.max(2.11,line.q[1]*.32):3.484-line.q[1]
   if(course.zone===1){
    rod(prop,[x,0,0],[x,h-.04,0],.019*s,metal,10,.048*s)
    for(let k=0;k<3;k++)cyl(prop,x,-s*(.12+k*.054),0,.054*s,.029*s,0xe5ccb0,12)
    cyl(prop,x,h+.181*s,0,.131*s,.261*s,wood,12,.09*s)
   }else{
    const end=[x,h,0]
    rod(prop,[x,0,0],end,.012*s,twine,7)
    if(!course.zone)cyl(prop,x,h-.036,0,.043,.065,metal,11)
    else{
     // A helium net anchors the jungle swings instead of floating stubs.
     for(let t=0;t<4;t++){
      const a=t*tau/4
      rod(prop,end,[x+.163*Math.cos(a),h+.265,.163*Math.sin(a)],.006,twine,4)
     }
     oval(prop,x,h+.4,0,.245,.28,.245,sign===1?0xc24025:0xf6a72d,17)
     ring(prop,x,h+.4,0,.246,.008,rope,21).rotation.x=Math.PI/2
     cyl(prop,x,h+.127,0,.031,.051,metal,8)
    }
   }
   rod(prop,[x,-.008,0],[x,y,0],.019*s,wood,10)
   rod(prop,[x-.013*sign*s,-r,0],[x+.077*sign*s,-r,0],.041*s,metal,12)
   ropeLoop(prop,x-.001*sign,r,s,-sign,twine)
   if(course.zone!==1)for(let k=0;k<3;k++)cyl(prop,x,y+s*(.063+k*.022),0,.022*s,.014*s,k===0?strap:rope,9)
   cyl(prop,x,y-.032*s,0,.038*s,.028*s,metal,10)
   oval(g,x,y,0,.032*s,.038*s,.032*s,bulb,12)
   this.lamps.push(glow(g,x,y,0,.445*s,0xffce50,.9))
  }
  rod(g,[-w+.013,-r*1.89,0],[w-.013,-r*1.89,0],.011*s,bulb,7)
  if(index>0){
   rod(prop,[0,0,0],[0,-.102*s,0],.01*s,metal,8)
   this.emblem=emblem(g,index,.247*s,0,-.214*s)
   this.charm=ring(g,0,-.214*s,0,.124*s,.007*s,metal,24)
  }
  pack(prop);displayProp(g)
 }
 update(g,course,now,a,score){
  const i=this.index,selected=score+1===i,landing=score===i
  this.g.visible=i>=score-1&&i<=score+2
  if(!this.g.visible)return
  const b=course.bars[i],gate=wireWindow(b,now,a.data.liveAt,a.opt.hard)
  const paint=selected?!gate.green?0xff5539:b.group?0x69e9ec:0xffd75f:landing?0x81e9ae:0x779382
  this.bulb.color.setHex(paint)
  if(this.emblem){
   this.emblem.lookAt(g.cam.position)
   this.charm.quaternion.copy(this.emblem.quaternion)
  }
  for(let l of this.lamps){
   l.material.color.copy(this.bulb.color)
   l.material.opacity=selected?.785+.177*Math.sin(now*.013):.14
  }
 }
}
export class WireArt{
 constructor(m,c){
  this.m=m;this.course=c
  this.poles=c.bars.map((p,i)=>new Swing(m.group,c,p,i))
 }
 update(now){
  for(let p of this.poles)p.update(this.m.g,this.course,now,this.m.a,this.m.me.score)
 }
}
