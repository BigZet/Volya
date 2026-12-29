import * as T from 'three'
import {PI,TAU,V,C,group,cyl,ring,rod,pipe,pack,mat,flat,tex,canvasTex,textured,plane,oval,dispose,glow} from './geo'
import {dyes,chartAt,charts,pin,fits,spindle} from './loomRules'
const {cos,sin}=Math
const center=V(...spindle),brass=0xc89949,teal=0x165555
const web=q=>'#'+q.toString(16).padStart(6,'0')
function disc(c,x,y,r,color,stroke,w=1){
 c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=color;c.fill()
 if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke()}
}
function icon(c,key,x,y,size,color){
 c.save();c.translate(x,y);c.scale(size,size)
 c.fillStyle=c.strokeStyle=color
 if(key===0){
  disc(c,0,0,.49,color)
  for(let i=0;i<8;i++){
   c.rotate(PI/4);c.lineWidth=.117;c.lineCap='round';c.beginPath();c.moveTo(.68,0);c.lineTo(.94,0);c.stroke()
  }
 }else if(key===1){
  c.beginPath();c.arc(0,0,.905,.06,4.876)
  c.bezierCurveTo(-.207,-.256,.259,.303,.903,.049);c.fill()
 }else if(key===2){
  c.beginPath();c.moveTo(0,.847)
  for(let d of [1,-1]){
   c.save();c.scale(d,1)
   c.moveTo(0,.847);c.bezierCurveTo(.198,.643,.919,.155,.919,-.29)
   c.bezierCurveTo(.919,-.871,.326,-1.009,0,-.489);c.restore()
  }
  c.fill()
 }else{
  c.beginPath()
  for(let i=0;i<10;i++){const a=i*PI/5,q=i%2?.464:1;c.lineTo(q*sin(a),-q*cos(a))}
  c.fill()
 }
 c.restore()
}
function badge(iconId,n){
 return tex('artel/card/'+iconId+'_'+n,()=>canvasTex(196,244,(c,w,h)=>{
  c.fillStyle='#15393c';c.beginPath();c.roundRect(11,14,174,217,58);c.fill()
  c.strokeStyle='#fff4c4';c.lineWidth=7;c.stroke()
  icon(c,iconId,98,93,61,'#fff6d8')
  c.font='900 57px Arial';c.textAlign='center';c.fillStyle='#f9c172';c.fillText(n,98,205)
 }))
}
function plaque(n){
 return tex('artel/azimuth'+n,()=>canvasTex(1280,1280,(c,w,h)=>{
  c.translate(w*.5,h*.5)
  const gold='#eac78c',light='#9fcebe',pelagic='#21474a'
  disc(c,0,0,633,'#7c542e','#edc17a',8)
  disc(c,0,0,614,pelagic,'#b5e1c2',3)
  disc(c,0,0,590,'#224c51',gold,3)
  disc(c,0,0,552,'#1d3d46',gold,5)
  for(let j=0;j<n*10;j++){
   c.save();c.rotate(TAU*j/(n*10))
   c.fillStyle=j%10===0?'#ffe9b1':'#a9864e'
   c.fillRect(j%10===0?-3:-1,-628,j%10===0?6:2,j%10===0?31:j%5?7:13)
   c.restore()
  }
  for(let j=0;j<n;j++){
   c.save();c.rotate(TAU*j/n)
   c.strokeStyle='#7fa09a';c.lineWidth=2;c.beginPath();c.moveTo(0,-95);c.lineTo(0,-531);c.stroke()
   c.fillStyle='#285056';c.beginPath()
   c.moveTo(0,-100);c.lineTo(17,-371);c.lineTo(0,-519);c.closePath();c.fill()
   c.font='bold 27px Georgia';c.fillStyle=gold;c.textAlign='center';c.fillText(j+1,0,-562)
   c.rotate(PI/n)
   c.fillStyle='#714d35';c.beginPath();c.moveTo(0,-369);c.lineTo(25,-498);c.lineTo(0,-540);c.lineTo(-25,-498);c.fill()
   for(let p=0;p<4;p++)disc(c,0,-379-32*p,7-p*.897,'#ecc181')
   c.restore()
  }
  disc(c,0,0,198,'#133238',gold,3)
  for(let i=0;i<16;i++){
   c.fillStyle=i%2?light:gold;c.rotate(TAU/16)
   c.beginPath();c.moveTo(0,-167);c.lineTo(19,-73);c.lineTo(-19,-73);c.fill()
  }
  disc(c,0,0,88,'#98462b',gold,4)
  icon(c,3,0,0,71,gold)
 }))
}
function base(g,card){
 const wood=textured('oak_veneer_01',0xd39b69,.654,.51),metal=mat(brass,.467,.424),base=group(g)
 const r=card.n===8?3.324:card.n===10?3.589:3.781
 cyl(base,0,-.006,0,r,.028,wood,82)
 const badgeMat=mat(0xffffff,.82,.133,{map:plaque(card.n),alphaTest:.461})
 plane(base,0,.009,0,r*2,r*2,badgeMat).rotation.x=-PI*.5
 for(let d of [-1,1])ring(base,0,.014,0,r-.056+.037*d,.013,metal,96).rotation.x=PI*.5
 for(let i=0;i<card.n;i++){
  const p=V(...pin(card,i)).sub(center),b=group(base,p.x,0,p.z)
  const height=.271
  cyl(b,0,.035,0,.192,.053,metal,16,.174)
  cyl(b,0,.091,0,.14,.088,teal,20,.078)
  cyl(b,0,height*.5,0,.032,height-.072,wood,12,.026)
  for(const a of [.13,.38])cyl(b,0,a,0,.056,.031,metal,12)
  oval(b,0,height+.166,0,.036,.035,.036,metal,12)
  if(p.y>1.5)rod(b,[0,.469,0],[0,p.y-.353,0],.003,0xecc78d,5)
  for(const d of [-1,1])cyl(b,0,height+d*.123,0,.154,.027,metal,20)
 }
 pack(base)
}
function peg(g,c,i){
 const p=V(...pin(c,i)).sub(center),b=group(g,p.x,p.y,p.z)
 const silk=textured('fabric_pattern_07',0xffdc92,.624,.37)
 const thread=group(b,0,.271-p.y,0)
 cyl(thread,0,0,0,.122,.224,silk,18)
 for(let j=0;j<4;j++)ring(thread,0,-.083+.055*j,0,.123,.007,silk,16).rotation.x=PI*.5+.101*sin(7*j)
 const spark=glow(b,0,0,0,1.57,0xffcb74,.45)
 const ringMat=flat(0xffcd6d),outline=ring(b,0,0,0,.426,.013,ringMat,48)
 const sign=new T.Sprite(new T.SpriteMaterial({map:badge(c.marks[i],i+1),alphaTest:.39,depthWrite:false,toneMapped:false}))
 sign.position.y=.591;sign.scale.set(.36,.45,1);b.add(sign)
 pack(b)
 return {p,b,silk,outline,spark,sign}
}
function rope(g,c,paths){
 const set=group(g)
 for(let i=0;i<paths.length;i++){
  const cord=paths[i],col=mat(dyes[i],.467,.047,{emissive:dyes[i],emissiveIntensity:.309})
  for(let j=1;j<cord.length;j++){
   const a=V(...pin(c,cord[j-1])).sub(center),b=V(...pin(c,cord[j])).sub(center)
   const m=a.clone().lerp(b,.5)
   a.y+=.057*(i-1);b.y+=.057*(i-1);m.y+=.057*(i-1)-a.distanceTo(b)*.032
   pipe(set,[a,m,b],.025,col,17,7)
   for(let d of [.205,.425,.645,.865]){
    const p=a.clone().lerp(b,d)
    p.y-=a.distanceTo(b)*.128*d*(1-d)
    oval(set,...p.toArray(),.028,.028,.028,0xffe6aa,8)
   }
  }
 }
 return pack(set)
}
export function spoolArt(w){
 const root=group(w.scene,...spindle),bob=[]
 const feet=charts.slice(0,3).map(c=>c.marks.map((_,i)=>{
  const [x,y,z]=pin(c,i)
  return w.hit(x,spindle[1]-.091,z,.246,.102,.246)
 }))
 const color=new T.Color(),up=V(0,1,0),pos=V()
 for(let n=0;n<3;n++){
  bob.push(cyl(root,0,0,0,.017,1,flat(dyes[n]),7))
 }
 let index=-1,epoch='',loose,stage,pegs
 return function(t,s,near,focus,crew,aim,highlight){
  root.visible=near
  if(!near)return
  const chart=chartAt(s)
  if(index!==s.round){
   if(stage)dispose(stage)
   for(let j=0;j<feet.length;j++)for(const a of feet[j])a[4]=spindle[1]+(chart.n===feet[j].length?.449:-.031)
   stage=group(root);base(stage,chart)
   pegs=chart.marks.map((_,i)=>peg(stage,chart,i))
   index=s.round;epoch=''
  }
  const key=s.paths.join('/')
  if(epoch!==key){
   if(loose)dispose(loose)
   loose=rope(root,chart,s.paths);epoch=key
   for(let i=0;i<chart.n;i++)pegs[i].taken=s.paths.findIndex(path=>path.includes(i))
  }
  const mine=focus===undefined||focus===null?null:crew.find(m=>m.id===focus)
  const thread=mine&&s.paths[mine.strand]
  for(let i=0;i<chart.n;i++){
   const pin=pegs[i]
   const {taken,spark,outline,sign,silk,p}=pin
   const goal=thread?(mine.tied?fits(chart,s.paths,mine.strand,i):thread.at(-1)===i):chart.start.includes(i)
   const choose=highlight===i
   const col=choose?0xffffff:goal&&thread?dyes[mine.strand]:taken>=0?dyes[taken]:0xcdab69
   color.setHex(col)
   silk.color.copy(color);silk.emissive.copy(color).multiplyScalar((taken>=0||goal)?.41:.057)
   const v=1+.096*sin(3.43*t+i)
   spark.visible=goal||choose
   spark.material.color.copy(color);spark.material.opacity=.491*v
   outline.visible=choose||goal||!!thread&&taken<0
   if(outline.visible){
    outline.material.color.copy(color);outline.rotation.y=-TAU*i/chart.n
    outline.scale.setScalar(choose?1.175*v:goal?v:.557)
    outline.material.color.multiplyScalar(choose||goal?1:.56)
   }
   sign.position.y=.582+.042*sin(t*2.39+i)
   sign.scale.set(.38,.47,1).multiplyScalar(choose?1.47:goal?1.113:taken>=0?.765:.908)
   sign.material.opacity=taken>=0&&!choose&&!goal?.735:1
  }
  for(const n of bob)n.visible=false
  for(const m of crew){
   const route=s.paths[m.strand],n=bob[m.strand]
   if(!route||!m.tied||route.length===chart.shape[m.strand].length)continue
   const next=aim(m.id)
   if(!next)continue
   const start=pegs[route.at(-1)].p
   pos.copy(next).sub(center).sub(start)
   const d=pos.length()
   if(d<.039||d>11.311)continue
   n.visible=true;n.scale.y=d
   n.position.copy(start).addScaledVector(pos,.5)
   n.quaternion.setFromUnitVectors(up,pos.divideScalar(d))
  }
 }
}
