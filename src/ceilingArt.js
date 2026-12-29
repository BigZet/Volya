import * as T from 'three'
import {V,PI,TAU,box,cyl,rod,pipe,ring,oval,plane,group,pack,mat,flat,glow,tex,canvasTex} from './geo'
import {roofNames,screws} from './ceilingLock'
const mint=0x75ffca
function number(n){
 return tex('rafters/'+n,()=>canvasTex(124,124,(c,w,h)=>{
  c.fillStyle='#153338';c.beginPath();c.arc(62,62,61,0,TAU);c.fill()
  c.strokeStyle='#b98134';c.lineWidth=7;c.stroke()
  c.textAlign='center';c.textBaseline='middle'
  c.fillStyle='#ffe2a1';c.font='bold 54px Georgia';c.fillText(roofNames[n],62,66)
 }))
}
function dial(w,i,m){
 const [x,z]=screws[i]
 const b=group(w.g,x,2.673,z),rim=mat(0xb17937,.389,.576)
 cyl(b,0,-.013,0,.077,.022,m.gun,23)
 for(let j=0;j<3;j++){
  const a=j*TAU/3,r=.064
  oval(b,r*Math.sin(a),-.029,-r*Math.cos(a),.011,.005,.012,[0x57c48f,0xf5ab39,0x66bfff][j],9)
 }
 const spin=group(w.live,x,2.638,z)
 const gem=mat(0x75ffca,.256,.402,{emissive:0x75ffca,emissiveIntensity:.57})
 cyl(spin,0,0,0,.055,.021,rim,27)
 for(let k=0;k<12;k++){
  const a=k*TAU/12
  box(spin,Math.sin(a)*.057,0,Math.cos(a)*.057,.015,.022,.014,rim,.001,1).rotation.y=a
 }
 ring(spin,0,-.012,0,.045,.006,gem,25).rotation.x=.5*PI
 rod(spin,[0,-.015,-.029],[0,-.015,-.064],.011,m.brass,6,.0023)
 const word=plane(b,0,-.057,0,.067,.067,flat(0xffffff,{map:number(i),alphaTest:.49}))
 word.rotation.x=PI*.5;word.rotation.y=i<3?-PI*.5:PI*.5
 const halo=glow(spin,0,-.032,0,.227,mint,.391)
 pack(spin)
 let r=null,theta
 return (state,t,dt,live)=>{
  if(state!==r){
   let a=-state*TAU/3
   theta=r==null?a:spin.rotation.y+Math.atan2(Math.sin(a-spin.rotation.y),Math.cos(a-spin.rotation.y))
   if(r==null)spin.rotation.y=a
   r=state
   const c=[mint,0xffac2a,0x77bfff][state]
   gem.emissive.setHex(c);gem.color.setHex(c)
   halo.material.color.setHex(c)
  }
  spin.rotation.y=T.MathUtils.damp(spin.rotation.y,theta,14.4,dt)
  if(live)halo.material.opacity=.359+.094*Math.sin(t*4.68+i)
  spin.visible=live
 }
}
export function rafters(w,m,wire,rail){
 const g=w.g,y=2.67
 const panels=[group(w.live),group(w.live)]
 for(let j=-12;j<=12;j++){
  const x=j*.076
  if(Math.abs(x)>.419)rod(g,[x,y,2.35],[x,y,3.95],.005,wire,9)
  else{
   rod(g,[x,y,2.35],[x,y,2.794],.005,wire,9)
   rod(g,[x,y,3.51],[x,y,3.95],.005,wire,9)
   rod(panels[j<0?0:1],[x,y+.006,2.794],[x,y+.006,3.51],.005,wire,9)
  }
 }
 for(const z of [2.794,3.51]){
  for(let n of [-1,1]){
   rod(g,[n*.941,2.678,z],[n*.409,2.678,z],.011,rail,10)
   rod(panels[n<0?0:1],[n*.418,2.681,z],[n*.007,2.681,z],.011,m.antique,10)
  }
 }
 for(let sign of [-1,1]){
  const panel=panels[sign<0?0:1]
  rod(g,[sign*.417,y,2.794],[sign*.417,y,3.51],.012,rail,9)
  rod(panel,[sign*.012,y+.018,2.795],[sign*.012,y+.018,3.504],.011,m.antique,10)
  const h=group(panel,sign*.166,2.687,3.15)
  for(const z of [-.141,.141]){
   cyl(h,0,0,z,.026,.031,m.antique,16)
   ring(h,0,.021,z,.024,.004,m.brass,14)
  }
  pipe(h,[[0,.013,-.141],[0,.087,-.103],[0,.091,0],[0,.087,.103],[0,.013,.141]],.01,m.antique,15,8)
  rod(h,[0,.09,-.086],[0,.09,.086],.014,m.nut,13)
  pack(panel)
 }
 const controls=screws.map((_,i)=>dial(w,i,m))
 const grille=(x,z,a,b)=>w.hit(x,2.649,z,a,.062,b)
 grille(0,2.572,1.9,.444);grille(0,3.73,1.9,.44)
 grille(-.6845,3.152,.531,.716);grille(.6845,3.152,.531,.716)
 grille(0,3.152,.838,.716).lid=true
 let open
 w.tick((t,dt,s,p)=>{
  const desired=Number(!!s.skylight)
  open=open==null?desired:T.MathUtils.damp(open,desired,6.51,dt)
  const v=T.MathUtils.smoothstep(open,0,1)
  for(let i=0;i<2;i++){
   panels[i].position.x=(i?1:-1)*.434*v
   panels[i].position.y=.04*(1-(1-v)**6)
  }
  const near=Math.abs(p.x)<4.865&&Math.abs(p.z-3.15)<6.31
  if(s.rafters)for(let i=0;i<controls.length;i++)controls[i](s.rafters[i],t,dt,near)
 })
}
