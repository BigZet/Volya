import * as T from 'three'
import {PI,TAU,V,mix,mat,canvasTex} from './geo'
import {Panorama,coords} from './nevaMesh'
import {smooth,tile} from './details'
import {boatAt,ferries} from './nevaRoutes'
import {guardians} from './nevaGuardians'
import {bindLeaf} from './nevaLeafContact'
import {sfx} from './sound'

const river=.3,walk=3.211,bronze=0x38584f,shadow=0x1d3432,trim=0x87a187,brass=0xe0ae61,ashlar=0xc4b3a5
const reach=5.263,angleMax=.971,rows=34
const span=reach/rows
const interval=495/ferries[0].speed
const alarm=-18,begin=-13,lower=7,shut=20
function tide(x,now){
 const [a]=boatAt(0,now)
 // Wrap a single boat cycle around the moment the bow clears the bridge.
 const u=(a-x)/ferries[0].speed
 return u-interval*Math.floor(u/interval+.5)
}
function position(t){
 return angleMax*smooth((t-begin)/11)*smooth((shut-t)/(shut-lower))
}

function signalClock(){
 const map=canvasTex(512,256,()=>{})
 const face=new T.MeshBasicMaterial({map,vertexColors:true})
 face.userData.shadow=false
 const c=map.image.getContext('2d')
 let last=''
 function draw(t){
  const warning=t>=alarm&&t<shut,name=warning?'МОСТ РАЗВОДИТСЯ':'ДО РАЗВОДКИ'
  const seconds=Math.max(0,Math.ceil(warning?shut-t:(t>alarm?interval:0)+begin-t))
  const key=name+seconds
  if(key===last)return
  last=key
  c.fillStyle='#132325';c.fillRect(0,0,512,256)
  c.strokeStyle='#c99351';c.lineWidth=7;c.strokeRect(4,4,504,248)
  c.strokeStyle='#ffcb74';c.lineWidth=1.5;c.strokeRect(14,14,484,228)
  c.textAlign='center';c.textBaseline='middle'
  c.fillStyle='#fdde97';c.font='bold 40px Georgia, serif';c.fillText('МОСТ ГРИФОНОВ',256,60,442)
  c.fillStyle=warning?'#ff8b67':'#e9b86b'
  c.fillRect(47,97,418,2)
  c.font='bold 22px Arial';c.fillText(name,256,128)
  c.font='bold 66px Consolas, monospace'
  c.fillText('0'+Math.floor(seconds/60)+'   '+String(seconds%60).padStart(2,'0'),256,190)
  for(const y of [177,201]){c.beginPath();c.arc(256,y,4.8,0,TAU);c.fill()}
  map.needsUpdate=true
 }
 return {face,draw}
}
function lights(w){
 const points=[]
 const lens=mat(0xffedbe,.336,.111,{emissive:0xffae4a,emissiveIntensity:.13,vertexColors:true})
 const state=mat(0x43e8a4,.307,.041,{emissive:0x45efa8,emissiveIntensity:.13,vertexColors:true})
 const board=signalClock()
 const fixture=(x,y,z)=>points.push(x,y,z)
 function finish(){
  const map=tile('bridge/halos',(c,W,H)=>{
   const g=c.createRadialGradient(W/2,H/2,1,W/2,H/2,W/2)
   g.addColorStop(0,'#fff8c6');g.addColorStop(.21,'#ffd082b7');g.addColorStop(.48,'#ffb66c45');g.addColorStop(1,'#ffbf6a00')
   c.fillStyle=g;c.fillRect(0,0,W,H)
  },96)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  const halo=new T.PointsMaterial({color:0xffffff,map,size:3.58,blending:T.AdditiveBlending,transparent:true,opacity:.83,depthWrite:false})
  const o=new T.Points(geo,halo);w.live.add(o)
  return (t,p,dist)=>{
   const night=(w.night||0)+.71*(w.dusk||0),stop=t>=alarm&&t<shut
   o.visible=night>.076&&dist<138
   lens.emissiveIntensity=.105+night*2.466;halo.opacity=.914*night
   state.color.setHex(stop?0xff3d1c:0x24cd7e);state.emissive.copy(state.color)
   state.emissiveIntensity=stop?.28+1.316*(.5+.5*Math.sin(9*t)):.38+night*.738
   if(dist<45)board.draw(t)
  }
 }
 return {lens,state,fixture,board:board.face,finish}
}
function tower(w,q,d,m,l,x,z,s,v){
 const block=(y,a,b,h,col,mat=m.cast)=>q.box(x,y,z,a,h,b,mat,col)
 block(walk+.112,.783,.841,.224,ashlar,m.stone)
 block(walk+.616,.642,.692,.884,shadow)
 block(walk+1.107,.766,.812,.142,brass)
 block(walk+1.192,.693,.72,.041,trim)
 const column=(a,b,u,t,c)=>q.pole([x,a,z],[x,b,z],u,m.cast,c,10,t,true)
 column(4.385,4.72,.321,.216,bronze)
 column(4.722,6.767,.235,.149,bronze)
 column(6.676,6.789,.219,.248,brass)
 column(6.801,7.035,.188,.341,shadow)
 for(const h of [4.689,4.879,6.281,6.374,6.67])column(h,h+.047,.239,.226,brass)
 for(let j=0;j<9;j++){
  const a=TAU*j/9
  d.pole([x+.224*Math.cos(a),4.913,z+.224*Math.sin(a)],[x+.172*Math.cos(a),6.281,z+.172*Math.sin(a)],.027,m.cast,trim)
 }
 for(let side of [-1,0,1]){
  const h=7.141-Math.abs(side)*.558,u=x+side*.514
  if(side){
   q.pole([x,6.251,z],[u,h-.047,z],.05,m.cast,shadow)
   q.pole([x,6.55,z],[u,h-.047,z],.031,m.cast,brass)
  }
  q.pole([u,h-.082,z],[u,h+.022,z],.164,m.cast,brass,6,.162,true)
  q.pole([u,h+.023,z],[u,h+.543,z],.141,l.lens,0xffffff,6,.222)
  q.pole([u,h+.543,z],[u,h+.74,z],.277,m.cast,shadow,6,.054,true)
  q.pole([u,h+.735,z],[u,h+.891,z],.068,m.cast,brass,6,.015,true)
  for(let i=0;i<6;i++)d.pole([u+.141*Math.cos(i*PI/3),h,z+.141*Math.sin(i*PI/3)],[u+.221*Math.cos(i*PI/3),h+.541,z+.221*Math.sin(i*PI/3)],.017,m.cast,shadow,5)
  l.fixture(u,h+.368,z)
 }
 const facing=v>0?0:PI
 const p=d.cloneAt(x,z,facing)
 p.pole([0,5.05,.184],[0,5.05,.291],.25,m.cast,shadow,10,.281,true)
 p.pole([0,5.05,.289],[0,5.05,.34],.214,l.state,0xffffff,10,.212,true)
 if(s===v){
  p.box(-.678,4.056,.387,1.182,.638,.169,m.cast,brass)
  p.box(-.979,3.519,.367,.064,.66,.098,m.cast,bronze)
  p.plane(-.678,4.056,.475,1.129,.595,l.board,0xffffff,coords())
 }
 w.hit(x,walk+1.873,z,.473,3.737,.482)
 w.hit(x,walk+.554,z,.718,1.176,.763)
 w.perch([x-.137,7.996,z],[x+.137,7.996,z],'Фонарь моста')
}
function chain(w,q,d,m,a,b){
 const pos=u=>[mix(a[0],b[0],u),mix(a[1],b[1],u)-1.212*4*u*(1-u),mix(a[2],b[2],u)]
 const n=18
 for(let j=0;j<n;j++){
  const p=pos(j/n),s=pos((j+1)/n)
  q.pole(p,s,.043,m.cast,shadow,5)
  if(j%2===1){
   d.pole(p,[p[0],walk-.026,p[2]],.029,m.cast,bronze)
   d.box(p[0],walk+.071,p[2],.109,.162,.116,m.cast,shadow)
   d.box(p[0],walk+.153,p[2],.119,.043,.125,m.cast,brass)
   d.pole([p[0],p[1]-.153,p[2]],p,.052,m.cast,brass)
  }
  if(j%3===0){
   const u=pos((j+3)/n),v=p.slice()
   u[1]+=.083;v[1]+=.083
   w.perch(v,u,'Цепь грифона')
  }
 }
 // Alternate the visible planes of the suspension links.
 for(let i=0;i<53;i++){
  const point=angle=>{
   const t=(i+Math.cos(angle)*.779)/52
   const p=pos(t);p[i%2]+=.073*Math.sin(angle);return p
  }
  for(let j=0;j<6;j++)d.pole(point(TAU*j/6),point(TAU*(j+1)/6),.022,m.cast,i%4===0?trim:shadow,4)
 }
}
function fixed(w,q,d,m,l,statues,x,z,side,half,length,rail){
 const dir=-side
 const pivot=z+side*reach,Z=pivot+side*length*.5
 q.box(x,walk-.227,Z,half*2,.412,length,m.cast,bronze,55)
 q.floor(x,walk,Z,half*2,length,m.granite,0xf6e6ce)
 w.hit(x,walk-.22,Z,half*2,.44,length)
 const cz=pivot+side*.851
 q.box(x,1.317,cz,half*2+1.127,3.119,1.708,m.limestone,ashlar)
 q.box(x,2.553,cz,half*2+1.293,.326,1.915,m.stone,0xccc6b5)
 w.hit(x,1.264,cz,half*2+1.244,2.914,1.845)
 for(const s of [-1,1]){
  const u=x+s*(half-.19),v=x+s*(half-.631),a=pivot+side*(length-2.573)
  const p=q.cloneAt(x+s*half,Z,s*PI*.5)
  p.box(0,walk-.17,.04,length,.359,.147,m.cast,bronze)
  p.box(0,walk-.071,.131,length,.074,.143,m.cast,brass)
  const r=length/2
  const base=t=>2.831-.936*(1-Math.sqrt(Math.max(0,1-t*t/(r*r))))
  p.shape(-r,r,22,[-.197,.088],()=>2.969,base,m.cast,bronze)
  p.shape(-r,r,22,[.088,.142],t=>base(t)+.071,base,m.cast,trim)
  rail(w,p,m,0,walk,-.142,length-.083,1.004,'Ограда у грифона',true)
  for(let k=0;k<8;k++){
   const h=mix(0,TAU,k/8)
   d.pole([u+.059*s,walk-.243+.413*Math.sin(h),pivot+.413*Math.cos(h)],[u+s*.45,walk-.243+.413*Math.sin(h),pivot+.413*Math.cos(h)],.051,m.cast,brass,7)
  }
  q.pole([u-s*.077,walk-.257,pivot],[u+s*.417,walk-.257,pivot],.562,m.cast,shadow,18,.552,true)
  q.pole([u+s*.401,walk-.257,pivot],[u+s*.45,walk-.257,pivot],.3,m.cast,brass,18,.276,true)
  tower(w,q,d,m,l,u,cz,s,side)
  const pedestal=walk+.969
  q.box(v,walk+.491,a,1.182,.98,2.46,m.limestone,0xcac1aa)
  for(const k of [.093,.874])q.box(v,walk+k,a,1.31,.184,2.62,m.stone,ashlar)
  q.box(v,pedestal-.037,a,1.345,.084,2.624,m.cast,brass)
  w.hit(v,walk+.484,a,1.281,.969,2.499)
  statues.push([v,pedestal,a,dir])
  chain(w,q,d,m,[v,pedestal+1.424,a+dir*.914],[u,6.371,cz+side*.023])
 }
}

function leaf(w,m,x,z,side,half,rail){
 const dir=-side,L=reach-.01,a=z+side*reach,q=new Panorama()
 q.box(0,-.139,dir*L/2,2*half,.253,L,m.cast,shadow,55)
 q.floor(0,0,dir*L/2,2*half,L,m.wood,0xebceb2)
 for(let s of [-1,1]){
  const p=q.cloneAt(s*half,dir*L*.5,s*PI*.5)
  p.box(0,-.132,.017,L,.346,.161,m.cast,bronze)
  p.box(0,-.339,.02,L,.082,.231,m.cast,trim)
  p.box(0,-.061,.098,L,.084,.093,m.cast,brass)
  p.box(0,-.389,-.361,L,.283,.219,m.cast,shadow)
  for(let i=0;i<15;i++){
   const u=L*((i+.5)/15-.5)
   p.box(u,-.19,.114,.044,.247,.057,m.cast,shadow)
   p.box(u,-.177,.149,.063,.071,.036,m.cast,brass)
  }
  rail(null,p,m,0,.011,-.119,L-.151,.969)
  q.box(s*(half-.301),.005,dir*L*.5,.087,.011,L,m.cast,brass)
 }
 for(let j=0;j<4;j++)q.box(0,-.379,dir*L*(j+.5)/4,2*half-.187,.209,.183,m.cast,bronze)
 q.box(0,-.102,dir*(L-.076),2*half,.218,.153,m.cast,brass)
 const group=q.flush(w.live,{name:'Мост грифонов · створка'})
 group.position.set(x,walk,a)
 // Fixed horizontal extents keep the broad phase valid through the whole
 // stroke. Only vertical intervals change as a leaf tilts above the river.
 const strips=[]
 for(let j=0;j<rows;j++)strips.push(w.hit(x,walk-.137,a+dir*(j+.5)*span,2*half,.274,span))
 bindLeaf(w,strips,x,half,a,walk,dir,L,group.rotation)
 const row=d=>Math.max(0,Math.min(rows-1,Math.floor(d/span)))
 let last=0
 function lean(theta,p){
  if(last===theta)return
  let rider=-1
  const d=dir*(p.z-a)
  if(d>.018&&d<=reach*Math.cos(last)+.028&&Math.abs(p.x-x)<half+.017&&Math.abs(theta-last)<.117){
   for(let i=row(d-.0619);i<=row(d+.0619);i++)if(Math.abs(p.y-strips[i][4])<.009){
    rider=Math.min(reach-.013,d/Math.cos(last));break
   }
  }
  const cap=reach*Math.cos(theta),rise=Math.tan(theta),h=.348/Math.cos(theta)
  group.rotation.x=side*theta
  for(let i=0;i<rows;i++){
   const u=(i+.5)*span
   const y=u<cap+.048?walk+Math.min(cap,Math.max(0,u-.032))*rise:river-5
   strips[i][1]=y-h;strips[i][4]=y
  }
  if(rider>=0){
   const q=rider*Math.cos(theta)
   p.z=a+dir*q
   let y=walk
   for(let i=row(q-.0619);i<=row(q+.0619);i++)y=Math.max(y,strips[i][4])
   p.y=y
  }
  last=theta
 }
 return lean
}
export function openingBridge(w,root,m,bounds,rail){
 const [x0,z0,x1,z1]=bounds
 const x=(x0+x1)/2,z=(z0+z1)/2,half=(x1-x0)/2,approach=(z1-z0)/2-reach
 const lightsKit=lights(w),details=new Panorama(),statues=[],leaves=[]
 for(const side of [-1,1]){
  fixed(w,root,details,m,lightsKit,statues,x,z,side,half,approach,rail)
  leaves.push(leaf(w,m,x,z,side,half,rail))
 }
 guardians(w,statues)
 details.flush(w.scene,{name:'Мост грифонов · звенья и фонари',distance:55,cast:false})
 const glow=lightsKit.finish()
 let before=-100
 w.tick((t,dt,s,p,now)=>{
  const offset=tide(x,now),tilt=position(offset)
  const dist=Math.hypot(p.x-x,p.z-z,p.y-walk)
  for(const move of leaves)move(tilt,p)
  glow(offset,p,dist)
  if(dist<35&&offset-before<.414){
   if(before<alarm&&offset>=alarm||before<alarm+1.4&&offset>=alarm+1.4)sfx('bell',0,.431)
   if(before<begin&&offset>=begin||before<lower&&offset>=lower)sfx('switchboard',0,.592)
  }
  before=offset
 })
}
