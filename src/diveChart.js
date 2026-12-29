import {PI,TAU,clamp,along,add,sub,distance,horizontal,near,normal,glass,berth,drydock,pulleys,paint,
 species,pennants,caches,rank,coordinate,depth,nowSeconds,runGates,hatchOpen,fitsScan} from './diveRules'
import {arch,pump,bellGlass,earthenware,islets,posts,aerators,collide,prowler,clearLine} from './diveSound'
import {resident} from './diveFishLogic'
import {lineTarget} from './diveTowing'
const {cos,sin,abs,hypot}=Math
const ruler=18,W=1050,H=376,X=W*.5,Z=H*.5
const waterX=glass.x*ruler,waterZ=glass.z*ruler
const aqua='#83e6d5',gold='#ffd082',paper='#e8f4e9',navy='#0c2431',danger='#ff957e'
export const senders=[gold,'#66e9e9','#fea5bd','#c7b1ff']

// Select an unobstructed, reachable sampling point for display. It is just
// a recommendation; every point forming a good triangle is valid on host.
export function samplePoint(d,u){
 const a=d.marks
 if(!a.length||a.length>=3||fitsScan(a,u.q,d.hard))return null
 const first=a[0].q,last=a.at(-1).q
 const gap=a.length===1?(d.hard?7.34:5.72):(d.hard?5.38:4.19)
 const axis=a.length===1?[first[0]<14?1:-1,0,0]:normal([0,0,0],[first[2]-last[2],0,last[0]-first[0]])
 const level=clamp(last[1],3.72,13.933)
 let best=null,score=Infinity
 for(const sign of [1,-1]){
  if(a.length===1&&sign===-1&&best)break
  for(const k of [1,.75,.5,.25,0]){
   const q=add(along(first,last,k),axis,sign*gap)
   q[1]=level
   collide(q,null,.924,0)
   if(!fitsScan(a,q,d.hard))continue
   const blocked=!clearLine(last,q,.677,0)
   const weight=distance(q,last)+(blocked?9:0)+(sign===-1?.321:0)+.33*abs(q[2])
   if(weight<score){score=weight;best=q}
  }
 }
 if(!best){
  for(const x of [-21,0,20])for(const z of [-6.6,6.6]){
   const q=[x,9.717,z]
   if(!fitsScan(a,q,d.hard))continue
   const weight=distance(q,last)
   if(weight<score){score=weight;best=q}
  }
 }
 return best
}
export function flagLocation(canvas,event){
 const rect=canvas.getBoundingClientRect()
 const x=((event.clientX-rect.left)*W/rect.width-X)/ruler,z=((event.clientY-rect.top)*H/rect.height-Z)/ruler
 return {x:clamp(x,-glass.x,glass.x),z:clamp(z,-glass.z,glass.z)}
}
function label(c,word,x,z,ink,size=15){
 c.save();c.textAlign='center';c.textBaseline='middle'
 c.font='800 '+size+'px Manrope, sans-serif'
 c.lineWidth=4;c.strokeStyle='#071e2aef';c.lineJoin='round'
 c.strokeText(word,x,z)
 c.fillStyle=ink;c.fillText(word,x,z)
 c.restore()
}
const px=q=>X+q[0]*ruler,pz=q=>Z+q[2]*ruler
function dot(c,x,z,r,fill,edge,width=2){
 c.beginPath();c.arc(x,z,r,0,TAU)
 if(fill){c.fillStyle=fill;c.fill()}
 if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke()}
}
function line(c,a,b,ink,w=2,dash){
 c.beginPath();c.moveTo(px(a),pz(a));c.lineTo(px(b),pz(b))
 if(dash)c.setLineDash(dash)
 c.strokeStyle=ink;c.lineWidth=w;c.stroke()
 if(dash)c.setLineDash([])
}
function ring(c,q,t,ink,r=11,width=3){
 dot(c,px(q),pz(q),r+7*(t%1),null,ink+'91',width*.65)
 dot(c,px(q),pz(q),r,navy+'ac',ink,width)
}
function arrow(c,u,me,k,large){
 const x=px(u.q),z=pz(u.q),fill=paint(u.slot)
 c.save();c.translate(x,z);c.rotate(-u.yaw)
 if(me){
  c.beginPath();c.moveTo(0,0);c.lineTo(-1.32*k,-3.3*k);c.lineTo(1.32*k,-3.3*k)
  c.fillStyle='#ffdc9538';c.fill()
 }
 c.beginPath();c.moveTo(0,-k*1.163);c.lineTo(.872*k,k);c.lineTo(0,k*.571);c.lineTo(-.872*k,k);c.closePath()
 c.fillStyle=me?'#fff5cf':fill;c.strokeStyle=me?fill:navy;c.lineWidth=k*.333
 c.stroke();c.fill()
 c.restore()
 if(large)label(c,me?'Вы':String(u.slot+1),x,z-21,me?paper:fill,16)
}
function glow(c,x,z,r,color){
 const g=c.createRadialGradient(x,z,0,x,z,r)
 g.addColorStop(0,color);g.addColorStop(1,'#29a08800')
 c.fillStyle=g;c.fillRect(x-r,z-r,r*2,r*2)
}
function copperplate(c,large){
 const c1=c.createLinearGradient(0,0,W,H)
 c1.addColorStop(0,'#0d3442');c1.addColorStop(.59,'#0d3040');c1.addColorStop(1,'#092131')
 c.fillStyle=c1;c.fillRect(0,0,W,H)
 glow(c,290,96,301,'#135050aa');glow(c,710,240,290,'#27424cd4')
 c.save();c.beginPath();c.rect(X-waterX,Z-waterZ,2*waterX,2*waterZ);c.clip()
 c.lineWidth=2;c.strokeStyle='#588a8f4f';c.fillStyle='#28616d'
 for(const [x,z,r,h,rz]of islets){
  c.beginPath();c.ellipse(X+ruler*x,Z+ruler*z,r*ruler,rz*ruler,0,0,TAU)
  c.fill();c.stroke()
 }
 for(const [x,z,r]of aerators){
  dot(c,X+x*ruler,Z+z*ruler,r*ruler,'#88daf014','#88d3ed52')
  dot(c,X+x*ruler,Z+z*ruler,r*ruler*.61,null,'#88d3ed98')
 }
 for(const [x,z,r]of posts)dot(c,X+x*ruler,Z+z*ruler,r*ruler,'#316375','#82b0bd')
 c.beginPath()
 for(const [i,[x,z]]of [[-3.18,-1.44],[-2.304,-2.262],[8.95,-2.262],[10.61,-.273],[10.61,.64],[8.97,2.496],[-2.309,2.496],[-3.18,1.643]].entries())
  i?c.lineTo(X+x*ruler,Z+z*ruler):c.moveTo(X+x*ruler,Z+z*ruler)
 c.closePath();c.fillStyle='#6b604b';c.strokeStyle='#c1a577';c.lineWidth=3.1;c.fill();c.stroke()
 c.fillStyle='#313d3e';c.fillRect(X+1.35*ruler,Z-1.819*ruler,3.874*ruler,3.797*ruler)
 c.strokeStyle='#d5bc8b';c.strokeRect(X+1.35*ruler,Z-1.819*ruler,3.874*ruler,3.797*ruler)
 for(const p of pulleys)dot(c,px(p.q),pz(p.q),12,navy,'#dfba89',2.4)
 c.strokeStyle='#7fa8b4';c.fillStyle='#2e5565';c.lineWidth=3.4
 c.fillRect(X-26.55*ruler,Z-3.29*ruler,5.08*ruler,8.783*ruler)
 c.strokeRect(X-26.55*ruler,Z-3.29*ruler,5.08*ruler,8.783*ruler)
 c.fillStyle='#47767d96';c.fillRect(X-13.177*ruler,Z+.823*ruler,2.082*ruler,7.44*ruler)
 for(let i=0;i<32;i++){
  const x=X-waterX+waterX*.0625*i
  line(c,[-glass.x+i*glass.x/16,0,-glass.z],[-glass.x+i*glass.x/16,0,glass.z],i%4?'#95cacb10':'#95cacb42',i%4?1:1.6)
 }
 for(let i=0;i<16;i++)line(c,[-glass.x,0,-glass.z+i*glass.z/8],[glass.x,0,-glass.z+i*glass.z/8],i%4?'#95cacb10':'#95cacb42',i%4?1:1.6)
 c.restore()
 c.lineWidth=2;c.strokeStyle='#629998';c.strokeRect(X-waterX,Z-waterZ,2*waterX,2*waterZ)
 if(large){
  for(let i=0;i<8;i++){
   const x=X-waterX+(i+.5)*waterX/4
   for(const z of [16,H-16])label(c,'АБВГДЕЖЗ'[i],x,z,'#93b7b9',16)
  }
  for(let i=0;i<4;i++){
   const z=Z-waterZ+(i+.5)*waterZ/2
   for(const x of [15,W-15])label(c,String(i+1),x,z,'#93b7b9',17)
  }
  for(const [x,z,name]of [[3.46,3.37,'Дубок'],[24.253,-2.691,'Фильтр'],[-12.14,3.91,'Арка'],[-23.892,-2.11,'Камбуз'],[-21.74,-6.69,'Амфора'],[18.84,-7.58,'Часы'],[21.75,6.77,'Мель']])
   label(c,name,X+x*ruler,Z+z*ruler,'#9cc8c9',15)
 }
}
export class SonarChart{
 constructor(canvas){this.canvas=canvas;this.c=canvas.getContext('2d');this.stock=[]}
 draw(d,u,now,large){
  const c=this.c,t=nowSeconds(d,now),slot=+large
  if(!this.stock[slot]){
   const plate=document.createElement('canvas');plate.width=W;plate.height=H
   copperplate(plate.getContext('2d'),large)
   this.stock[slot]=plate
  }
  if(this.canvas.width!==W||this.canvas.height!==H){this.canvas.width=W;this.canvas.height=H}
  c.drawImage(this.stock[slot],0,0)
  c.save()
  c.beginPath();c.rect(X-waterX,Z-waterZ,2*waterX,2*waterZ);c.clip()
  const bob=now*.001,k=large?1:1.691
  for(const v of d.crew){
   const f=(now-v.sonar+1424)/1424
   if(f>=0&&f<1)dot(c,px(v.q),pz(v.q),f*334,null,'#a8e7e666',2.61*k)
  }
  const paw=prowler(d,now)
  if(paw.slam>-2.41&&paw.slam<1.17){
   const band=54+clamp(paw.slam)*227
   glow(c,px(paw.q),pz(paw.q),band*1.81,'#f7835aad')
   dot(c,px(paw.q),pz(paw.q),band,null,danger,3*k)
   if(large)label(c,'Лапа!',px(paw.q),pz(paw.q)-28,danger,15)
  }
  if(d.phase==='bottles'){
   for(const [i,mark] of d.marks.entries()){
    if(d.marks.length<3&&large)for(const [j,range]of mark.ranges.entries()){
     c.setLineDash([9,6])
     dot(c,px(mark.q),pz(mark.q),range*ruler,null,senders[j]+'b5',1.9)
     c.setLineDash([])
    }
    const before=d.marks[i-1]
    if(before)line(c,before.q,mark.q,aqua,2.4*k,[10,7])
    dot(c,px(mark.q),pz(mark.q),6.3*k,navy,aqua,2.6*k)
   }
   if(d.marks.length===3)line(c,d.marks[0].q,d.marks[2].q,aqua,1.9*k,[7,9])
   const proposed=samplePoint(d,u)
   if(proposed){
    line(c,u.q,proposed,aqua,2.89*k,[7,6])
    ring(c,proposed,bob,aqua,12*k,2.97*k)
    if(large)label(c,'F',px(proposed),pz(proposed),paper,14)
   }
   for(const b of d.bottles){
    if(!b.q||b.found||now<b.on)continue
    ring(c,b.q,bob,senders[b.i],12*k,3*k)
    if(large)label(c,rank(b.i),px(b.q),pz(b.q),paper,13)
   }
  }
  if(d.phase==='turn')for(const w of d.wheels)if(!w.open){
   const q=pulleys[w.i].q
   ring(c,q,bob,w.who?aqua:gold,13*k,3.51*k)
   if(large)label(c,w.sign===1?'A':'D',px(q),pz(q),paper,15)
  }
  if(d.phase==='chase'&&d.fish){
   ring(c,d.fish.q,bob,d.fish.calm>now?aqua:gold,13*k,3.16*k)
   if(d.fish.bell&&d.fish.calm>now)line(c,d.fish.q,d.fish.bell.q,aqua,2.6*k,[5,6])
  }
  if(d.phase==='free'){
   for(const entry of d.album){
    if(entry.by)continue
    const i=entry.i,q=resident(i,t).q
    dot(c,px(q),pz(q),8*k,species[i].color,navy,2.96*k)
    if(large)label(c,species[i].name,px(q),pz(q)-18,species[i].color,15)
   }
  }
  if(d.phase==='raising'){
   const course=runGates(d.hard,d.tide),cargo=d.cargo,j=cargo.gate
   for(let i=j;i<course.length;i++){
    const q=course[i].q,p=i===j?cargo.q:course[i-1].q
    if(i===j||large)line(c,p,q,i===j?gold:gold+'75',2.7*k,[8,7])
    if(i===j)ring(c,q,bob,gold,14*k,3.421*k)
    else dot(c,px(q),pz(q),7*k,navy,'#daab73',2.81*k)
    if(large)label(c,String(i+1),px(q),pz(q),paper,14)
   }
   c.fillStyle=aqua;c.strokeStyle=navy;c.lineWidth=3*k
   c.fillRect(px(cargo.q)-10*k,pz(cargo.q)-7*k,20*k,14*k)
   c.strokeRect(px(cargo.q)-10*k,pz(cargo.q)-7*k,20*k,14*k)
  }
  for(const v of d.crew){
   if(v.offline)continue
   const dest=lineTarget(d,v)
   if(dest)line(c,v.q,dest,v.line.fray>.13?danger:aqua,2.81*k)
   if(v.flag){
    const q=v.flag.q
    ring(c,q,bob,paint(v.slot),11*k,2.93*k)
    if(large)label(c,pennants[v.flag.i][1],px(q),pz(q)-18,paint(v.slot),15)
   }
  }
  c.restore()
  for(const v of d.crew)if(v!==u&&!v.offline)arrow(c,v,false,11*k,large)
  arrow(c,u,true,13*k,large)
 }
}
