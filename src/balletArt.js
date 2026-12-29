import * as T from 'three'
import {V,PI,TAU,grid,mesh,group,oval,cyl,pipe,box,rod,ring,pack,mat,flat,glow} from './geo'
import {stage,axis,gate,hand} from './balletRules'
const {abs,sin,cos,min,max}=Math
const dyes=[0xff7243,0x55ddff]
const q=V(),last=V()
export function smoke(w,lane){
 // Two narrow streamers leave the outer primaries. Rebuild only this
 // small dynamic strip, using age to taper, fade and shed gentle eddies.
 const frames=45,points=[[],[]]
 const geo=new T.BufferGeometry(),pos=new Float32Array(frames*4*3),colour=new Float32Array(frames*4*4)
 const ix=[]
 for(let i=0;i<frames-1;i++)for(let row=0;row<2;row++){
  const a=i*4+row*2;ix.push(a,a+1,a+4,a+1,a+5,a+4)
 }
 geo.setIndex(ix)
 geo.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage))
 geo.setAttribute('color',new T.BufferAttribute(colour,4).setUsage(T.DynamicDrawUsage))
 const paint=flat(0xffffff,{vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false})
 const trace=mesh(w.live,geo,paint)
 trace.frustumCulled=trace.visible=false
 const shades=[new T.Color(dyes[lane]),new T.Color(lane?0xe8feff:0xffe6a3)]
 let filled=0,tick=-1,previous=V(),head=0
 for(let k=0;k<2;k++)for(let j=0;j<frames;j++)points[k].push(V())
 function draw(p,t,run){
  const root=p?.actor?.obj
  if(!root||!run||t-tick>.16||root.position.distanceToSquared(previous)>20){
   trace.visible=false;filled=0
   if(!root||!run)return
  }
  if(t-tick<.0247)return
  root.updateWorldMatrix(true,false)
  const span=[.394,.31,.204,.331,.392,.254][p.bird]
  tick=t;filled=min(frames,filled+1);head=(head+1)%frames
  previous.copy(root.position)
  for(let k=0;k<2;k++){
   let side=points[k],sg=k?1:-1
   side[head].set(span*sg,.116,.093).applyMatrix4(root.matrixWorld)
   for(let j=0;j<filled;j++){
    const u=j/(frames-1),idx=(head+frames-j)%frames
    q.copy(side[idx]);q.y+=u*(.24+.126*sin(t*3+u*5))
    const width=.018+.152*u+.047*sin(u*PI)
    for(let s=0;s<2;s++){
     const n=4*j+k*2+s,v=(s?1:-1)*width
     pos[n*3]=q.x+cos(u*5)*v
     pos[n*3+1]=q.y+v
     pos[n*3+2]=q.z+sin(u*5)*v
     colour[n*4]=shades[k].r;colour[n*4+1]=shades[k].g;colour[n*4+2]=shades[k].b
     colour[n*4+3]=.834*(1-u)**1.37
    }
   }
  }
  geo.setDrawRange(0,12*(filled-1));trace.visible=filled>=2
  geo.attributes.position.needsUpdate=geo.attributes.color.needsUpdate=true
 }
 return {draw,hide(){filled=0;trace.visible=false}}
}
function streamer(o,sign,shade,pale){
 const r=4.363
 const arc=(a,q,z)=>[z,q*sin(a),q*cos(a)]
 // The outside hem and contrasting tips stay readable in front of water.
 for(let i=0;i<7;i++){
  const u=(i+.13)*TAU/7
  const sail=(d,v)=>{
   const a=u+d*.719,t=.23*sin(d*TAU+2*u)
   return arc(a,r+v*.39+t*.32,t+sin(v*PI)*.104+d*.578)
  }
  mesh(o,grid(14,3,sail),i%3===0?pale:shade)
  pipe(o,Array.from({length:16},(_,j)=>sail(j/15,0)),.033,pale,14,5)
  const arrow=group(o,...arc(u+.286,r-.53,-.01))
  arrow.rotation.x=-u-.286
  for(let s of [-1,1]){
   const h=box(arrow,0,.065,s*.141,.121,.092,.408,pale,.013,1)
   h.rotation.x=s*sign*.624
  }
 }
 pack(o)
}
export function displayArt(w){
 const o=group(w.live)
 o.visible=false
 const hoops=[],gold=mat(0xffcb70,.324,.567,{side:T.DoubleSide}),pale=mat(0xfdf6dc,.39,.042,{side:T.DoubleSide,emissive:0xffdb94,emissiveIntensity:.31})
 for(let lane=0;lane<2;lane++){
  const m=mat(dyes[lane],.29,.126,{side:T.DoubleSide,emissive:dyes[lane],emissiveIntensity:.368})
  for(let n=0;n<2;n++){
   const hoop=group(o,...gate(lane,n))
   streamer(hoop,hand(lane,n),m,pale)
   hoops.push(hoop)
  }
 }
 const column=group(o,...axis)
 // Deliberately open in the centre. It is an aerial marker, not a mast.
 const mid=group(column),paint=flat(0xffdc7c,{transparent:true,opacity:.876,depthWrite:false,side:T.DoubleSide})
 for(let k of [-1,1]){
  const spiral=(u,v)=>{
   const a=u*TAU*3.667+k*PI/2,r=1.36+.647*sin(11*u)+v*.529
   return [sin(a)*r,u*21.5-9+v*.819,cos(a)*r]
  }
  mesh(mid,grid(145,4,spiral),k===1?pale:gold)
  pipe(mid,Array.from({length:130},(_,i)=>spiral(i/129,1)),.029,paint,129,5)
  for(let i=0;i<24;i++){
   const a=TAU*(i+.28)/24
   const j=group(column,9.3*cos(a),k*3.941,9.3*sin(a))
   j.rotation.y=-a
   oval(j,0,0,0,.097,.097,.712,i%3===0?gold:pale,8)
  }
 }
 pack(mid)
 const lower=group(o,-8,.45,-86)
 for(let i=-1;i<=1;i++)for(let t of [-1,1]){
  const marker=group(lower,i*13,0,t*8)
  cyl(marker,0,.207,0,.373,.415,gold,16,.339)
  cyl(marker,0,.611,0,.106,.607,pale,10,.077)
  mesh(marker,grid(16,3,(u,v)=>[1.874*u,.971+v*.81-u*.293,.213*sin(u*7)]),i?gold:pale)
  glow(marker,0,1.42,0,1.73,0xffd376,.613)
 }
 pack(lower)
 const deck=group(o,...stage)
 for(let j=0;j<4;j++)ring(deck,0,.028+j*.02,0,1.56+j*.062,.031,j%2?gold:pale,50).rotation.x=PI/2
 pack(deck)
 return (a,t)=>{
  o.visible=!!a&&a.i<6
  if(!o.visible)return
  for(let j=0;j<hoops.length;j++){
    const h=hoops[j]
    h.visible=a.i===j%2&&a.lane===Math.floor(j/2)
    if(h.visible)h.rotation.x=t*(a.lane===a.i?.633:-.633)
  }
  column.visible=a.i===2
  if(column.visible)mid.rotation.y=.618*t
  lower.visible=a.i===3||a.i===4
  if(lower.visible)lower.position.y=.361+sin(t*3.77)*.062
  deck.visible=a.i===5
 }
}
