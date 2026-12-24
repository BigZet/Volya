import * as T from 'three'
import {PI,TAU,mat,flat,group,box,pipe,rod,ring,cyl,mesh,plane,pack,canvasTex,imageTex} from './geo'
import {basket,spinning} from './escapeShaftRules.js'
function cloth(seed){
 const {edge,base,odd}=basket(seed),k=edge[odd],f=base[odd]
 const pattern=canvasTex(288,352,(c,w,h)=>{
  c.fillStyle='#eddfbf';c.fillRect(0,0,w,h)
  c.strokeStyle=c.fillStyle='#87461c';c.lineWidth=12
  for(let x=0;x<w+30;x+=59)for(let y=43;y<h+30;y+=60){
   c.beginPath()
   if(f===0)c.arc(x,y,12.2,0,TAU)
   if(f===1){c.fillRect(0,y,w,13);continue}
   if(f===2){c.moveTo(x-24,y);c.lineTo(x,y-26);c.lineTo(x+24,y);c.lineTo(x,y+26)}
   c.closePath();c.fill()
  }
  c.fillStyle=['#c44544','#368456','#2e68ab'][k]
  c.fillRect(0,0,w,h*.246)
  c.fillStyle='#fff3d2'
  c.fillRect(0,h*.063,w,12);c.fillRect(0,h*.158,w,9)
  c.fillStyle='#d48c43';c.beginPath();c.arc(0,h*.826,61,0,TAU);c.fill()
  c.beginPath();c.arc(w,h*.967,65,0,TAU);c.fill()
 })
 const shape=new T.Shape()
 shape.moveTo(.35,.5);shape.lineTo(.026,.5);shape.lineTo(.007,-.089)
 shape.bezierCurveTo(-.483,-.012,-.521,-.381,-.243,-.41)
 shape.lineTo(.147,-.444);shape.quadraticCurveTo(.374,-.458,.34,-.217)
 shape.lineTo(.35,.5)
 const geo=new T.ExtrudeGeometry(shape,{depth:.068,bevelEnabled:true,bevelThickness:.021,bevelSize:.027,bevelSegments:3,curveSegments:12})
 const {position:p,uv}=geo.attributes
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  uv.setXY(i,(x+.449)*1.18,(y+.49)*.971)
  p.setZ(i,z+.063*Math.sin(y*8+x*5)+.018*Math.cos(y*23-x*6))
 }
 geo.computeVertexNormals()
 const m=mat(0xffffff,.93,0,{map:pattern,normalMap:imageTex('textures/fabric_pattern_07N.webp',true),normalScale:new T.Vector2(.42,.42)})
 return mesh(null,geo,m)
}
export function washerRoom(w,g){
 if(!w.washerDrum||!g.s.escape)return
 const sock=cloth(g.s.escape.seed),v=group(w.sections?.main||w.live,5.284,2.639,1.662)
 v.rotation.order='YXZ';v.rotation.y=-PI*.5;v.add(sock);v.scale.setScalar(.251)
 const other=sock.clone()
 other.scale.setScalar(.118);other.position.set(0,.103,.013);other.rotation.z=.363
 w.washerDrum.add(other)
 let lifted=0
 w.tick((t,dt,s,pos,now)=>{
  const d=s.escape?.duct
  if(!d)return
  const idle=d.caught===0
  v.visible=!!d.ties&&d.caught<2
  other.visible=d.gone.length===10&&d.caught<2
  if(v.visible){
   lifted+=((idle?0:.07)-lifted)*(1-Math.exp(-dt*8))
   v.position.y=2.639+lifted+.017*Math.sin(t*7)
   v.rotation.z=.367+.179*Math.sin(t*11)+.036*Math.sin(t*24)
   v.rotation.x=.096*Math.cos(7*t)
  }
  if(other.visible&&d.spin){
   const rotation=spinning(d,now)
   w.washerDrum.rotation.z=-TAU*rotation.phase
  }else if(d.caught>=2)w.washerDrum.rotation.z=.82
 })
}
