import * as T from 'three'
import {V,TAU,group,oval,tex,canvasTex,dispose} from './geo'
const colors=[0xffcd4f,0xff7c26,0xff8da3,0xd6edff,0xffdf89,0xfb6156]
function stamp(icon){
 return tex('particle-'+icon,()=>canvasTex(128,128,(c,w,h)=>{
  c.translate(64,64);c.fillStyle='white'
  if(icon==='heart'){
   c.beginPath();c.moveTo(0,56);c.bezierCurveTo(-105,-12,-41,-85,0,-36)
   c.bezierCurveTo(41,-85,105,-12,0,56);c.fill()
  }else if(icon==='note'){
   c.font='bold 116px Georgia';c.textAlign='center';c.textBaseline='middle';c.fillText('♫',0,-2)
  }else if(icon==='puff'){
   let grad=c.createRadialGradient(0,0,0,0,0,64);grad.addColorStop(0,'#ffffffbf');grad.addColorStop(.44,'#ffffff64');grad.addColorStop(1,'#ffffff00');c.fillStyle=grad;c.fillRect(-64,-64,w,h)
  }else{
   c.beginPath();c.moveTo(0,-64)
   for(let i=0;i<4;i++){c.quadraticCurveTo(4,-5,64,0);c.rotate(Math.PI/2)}
   c.fill()
  }
 }))
}
export class Effects{
 constructor(scene){this.g=group(scene);this.items=[]}
 burst(where,icon='sun',species=0,count=9,spread=1){
  if(this.items.length>105)return
  const rand=Math.random
  for(let i=0;i<count;i++){
   let tint=icon==='heart'?0xff6483:icon==='puff'?0xe2f2ff:colors[species]
   const particle=new T.Sprite(new T.SpriteMaterial({map:stamp(icon),color:tint,transparent:true,depthWrite:false,toneMapped:false}))
   this.g.add(particle)
   let angle=TAU*rand()
   particle.position.copy(where).add(V((rand()-.5)*.09,.13+rand()*.12,(rand()-.5)*.09))
   const speed=icon==='puff'?.076:icon==='heart'?.14:.36
   const vector=V(Math.cos(angle)*speed,(rand()*.32+.066)+(icon==='heart'?.16:0),Math.sin(angle)*speed).multiplyScalar(spread)
   const size=(icon==='heart'?.101:icon==='note'?.084:icon==='puff'?.125:.047)*(.41+rand())*Math.sqrt(spread)
   particle.scale.setScalar(.001)
   this.items.push({particle,vector,size,age:0,life:.41+rand()*.7,spin:(rand()-.5)*2.54,fall:icon==='sun'})
  }
 }
 update(dt){
  for(let i=this.items.length-1;i>=0;i--){
   let p=this.items[i],f=(p.age+=dt)/p.life
   if(f>=1){this.items.splice(i,1);p.particle.material.dispose();p.particle.removeFromParent();continue}
   p.particle.position.addScaledVector(p.vector,dt)
   if(p.fall)p.vector.y-=.48*dt
   p.particle.scale.setScalar(p.size*Math.sin(Math.PI*f)**.56)
   p.particle.material.opacity=.92-f*f*.92
   p.particle.material.rotation=p.spin*f
  }
 }
 destroy(){for(let a of this.items)a.particle.material.dispose();this.items=[];this.g.removeFromParent()}
}
