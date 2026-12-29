import * as T from 'three'
import {PI,TAU,mix,mat,mesh,rng,V} from './geo'
import {tile,smooth} from './details'
import {brig,spars,signals,yardAngle,yardOffset,celebrationMs} from './regattaRules'
import {meshFace} from './climbing'

const [X,Y,Z]=brig
const pine=0x9b5934,cream=0xffecd4,brass=0xe6a348,tar=0x221f21,rope=0x574336

// One fabric atlas shared by all sails, pennants and the four hand signals.
function compass(c,x,y,r){
 c.save();c.translate(x,y)
 for(const f of [.68,.74,.925]){
  c.beginPath();c.arc(0,0,r*f,0,TAU);c.strokeStyle='#ffcb74b0';c.lineWidth=f===.74?5:2;c.stroke()
 }
 for(let i=0;i<16;i++){
  const h=i%4===0?r*1.29:i%2===0?r*.976:r*.68
  c.rotate(PI/8)
  for(const s of [-1,1]){
   c.fillStyle=s>0?'#ffe492be':'#d18d43af'
   c.beginPath();c.moveTo(0,0);c.lineTo(.143*r*s,-.144*r);c.lineTo(0,-h);c.closePath();c.fill()
  }
 }
 c.beginPath();c.arc(0,0,r*.142,0,TAU);c.fillStyle='#ffe8b9';c.fill()
 c.restore()
}
function flagIcon(c,i){
 c.translate(128,128)
 c.fillStyle='#102239';c.strokeStyle='#102239';c.lineWidth=13;c.lineCap='round'
 if(i===0){
  c.beginPath();c.arc(0,0,41,0,TAU);c.fill()
  for(let j=0;j<12;j++){c.rotate(PI/6);c.fillRect(-6,52,12,26)}
 }else if(i===1){
  c.beginPath();c.arc(0,0,77,0,TAU);c.fill()
  c.fillStyle=signals[i].fill;c.beginPath();c.arc(33,-26,61,0,TAU);c.fill()
 }else if(i===2){
  for(let j=-1;j<2;j++){
   c.beginPath()
   for(let x=-83;x<=83;x+=2)c.lineTo(x,j*42+12*Math.sin(x*.064))
   c.stroke()
  }
 }else{
  c.beginPath()
  for(let j=0;j<10;j++){
   const r=j%2?34:87,a=j*PI/5
   c.lineTo(Math.sin(a)*r,-Math.cos(a)*r)
  }
  c.closePath();c.fill()
 }
}
function cloth(){
 const map=tile('scarlet/herringbone',(c,W,H)=>{
  const next=rng(616)
  const panel=(x,y,w,h,rose=false)=>{
   c.save();c.translate(x,y);c.scale(w/1024,h/1024)
   const g=c.createLinearGradient(0,0,83,1024)
   g.addColorStop(0,'#a41227');g.addColorStop(.285,'#dc2530')
   g.addColorStop(.726,'#df3029');g.addColorStop(1,'#a81326')
   c.fillStyle=g;c.fillRect(0,0,1024,1024)
   for(let k=1;k<14;k++){
    const u=k*1024/14
    c.fillStyle='#771e2161';c.fillRect(u-2.7,0,4.5,1024)
    c.fillStyle='#ffbc7a56';c.fillRect(u+1.6,0,1.16,1024)
    c.fillStyle=next()>.5?'#ffde7408':'#4605210f';c.fillRect(u+.6,0,1024/14-1,1024)
   }
   for(let j=0;j<10328;j++){
    c.fillStyle=next()<.5?'#ffccaf0a':'#41071510'
    c.fillRect(next()*992,next()*1024,10+19*next(),.77+next())
   }
   c.strokeStyle='#741123';c.lineWidth=12;c.strokeRect(7,7,1010,1010)
   c.strokeStyle='#ffba7358';c.lineWidth=2;c.strokeRect(19,19,986,986)
   c.setLineDash([6,3]);c.strokeRect(27,27,970,970)
   if(rose){c.setLineDash([]);c.scale(.7,1);compass(c,512/.7,527,268)}
   c.restore()
  }
  panel(0,0,1024,1024,true);panel(1024,0,1024,768)
  for(let i=0;i<4;i++){
   c.save();c.translate(1024+i*256,768)
   c.fillStyle=signals[i].fill;c.fillRect(0,0,256,256)
   c.strokeStyle='#1a2c39';c.lineWidth=9;c.strokeRect(11,11,234,234)
   c.strokeStyle='#fff9cebc';c.lineWidth=3;c.strokeRect(21,21,214,214)
   flagIcon(c,i);c.restore()
  }
 },2048,1024)
 map.anisotropy=4
 const fabric=mat(0xffffff,.865,0,{map,side:T.DoubleSide,vertexColors:true,emissive:0xeeeeee,emissiveMap:map,emissiveIntensity:.154})
 return fabric
}
// Pre-baked deformations live on the GPU. Reefing and two wind phases
// interpolate positions AND normals on a single indexed mesh.
function loft(w){
 const points=[[],[],[],[]],uv=[],rgb=[],tri=[]
 function cut(cols,rows,sample,plate=-1,tone=1){
  const k=points[0].length/3
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
   const u=i/cols,v=j/rows
   for(let s=0;s<4;s++)points[s].push(...sample(u,v,s))
   const a=mix(.005,.995,u),b=mix(.006,.994,v)
   if(plate===-2)uv.push(a*.5,1-b)
   else if(plate===-1)uv.push(.5+a*.5,1-b*.75)
   else uv.push(.5+.125*(plate+a),.25*(1-b))
   const shade=tone*(.953+.046*Math.sin(PI*u)*Math.sin(PI*v))
   rgb.push(shade,shade,shade)
   if(i===cols||j===rows)continue
   const x=k+j*(cols+1)+i,y=x+cols+1
   tri.push(x,y,x+1,y,y+1,x+1)
  }
 }
 function finish(){
  const attr=(data,n=3)=>new T.Float32BufferAttribute(data,n)
  const make=arr=>{
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',attr(arr))
   geo.setIndex(tri)
   geo.computeVertexNormals()
   return geo
  }
  const geo=make(points[0])
  geo.setAttribute('uv',attr(uv,2))
  geo.setAttribute('color',attr(rgb))
  geo.morphTargetsRelative=true
  geo.morphAttributes.position=[];geo.morphAttributes.normal=[]
  for(let j=1;j<4;j++){
   const alt=make(points[j])
   for(const name of ['position','normal']){
    const a=geo.attributes[name],b=alt.attributes[name]
    for(let i=0;i<b.array.length;i++)b.array[i]-=a.array[i]
    geo.morphAttributes[name].push(b)
   }
  }
  geo.boundingSphere=new T.Sphere(V(X+1,15,Z),26.1)
  const fabric=cloth()
  const o=mesh(w.live,geo,fabric)
  o.name='Алые паруса · ветер и рифы'
  const f=o.morphTargetInfluences
  w.tick((t,dt,s,p,now)=>{
   const stamp=(now%600000)*.001
   const elapsed=w.regatta?.finish?now-w.regatta.finish:-1
   const hoist=elapsed<0?0:smooth(elapsed/4560)*smooth((celebrationMs-elapsed)/4600)
   f[0]=.614*Math.sin(stamp*1.267)+.247*Math.sin(stamp*3.706)
   f[1]=.622*Math.cos(stamp*1.267)+.156*Math.sin(stamp*3.06)
   f[2]=hoist
   fabric.emissiveIntensity=.152+.351*(w.night||0)+hoist*.184
  })
 }
 // Running rigging shares the same morphs so a sheet never hangs in
 // mid-air when wind or a successful call changes a sail's free corner.
 function tether(first,last,r=.021){
  cut(4,1,(u,v,t)=>{
   const p=v?last:first(t)
   return [p[0]+Math.cos(TAU*u)*r,p[1],p[2]+Math.sin(TAU*u)*r]
  },-1,.021)
 }
 return {cut,tether,finish}
}
function breeze(phase,x){return phase===1?Math.sin(x):phase===2?Math.cos(x):0}
function square(w,q,d,m,panel,spar,tier,fore){
 const {low,mid,high,half}=spar
 const h=[low,mid,high][tier]
 const floor=[6.237,low+1.715,mid+.732][tier]
 const base=half*[1,.838,.666][tier]
 const full=(h-floor-.176),height=full*[.821,.864,.725][tier]
 const swell=full*.199
 const top=base+(tier===0?1.179:.67),r=tier?.083:.117
 const point=(u,v,phase)=>{
  const wind=phase===3?1:0,c=2*u-1
  const billow=Math.sin(PI*v)
  const side=Math.sin(PI*u)
  const length=mix(height,full,wind)
  const run=breeze(phase,TAU*(u+v*.45)+h)
  const x=c*(base+v*base*.136)
  const y=h-.084-v*(length-.54*side)+v*run*.081
  const roll=(1-wind)*.081*Math.exp(-9*(1-v))*Math.sin(v*59)
  const z=yardOffset+billow*swell*(.658+.503*side)+roll+.12*side+.067
   +run*(.208*billow+.134*v)+.037*billow*Math.sin(43*u+7*v)
  return q.point(x,y,z)
 }
 panel.cut(w.quality===0?18:32,w.quality===0?11:20,point,tier===0&&!fore?-2:-1,tier===2?.932:1)
 const left=[-top,h,yardOffset],right=[top,h,yardOffset]
 q.pole(left,right,r,m.wood,pine,9,r,true)
 for(const s of [-1,1]){
  const a=base*s,b=top*s
  // The four call points are distinct, even with no colour perception.
  if(!tier){
   const sig=signals[(fore?2:0)+(s<0?1:0)]
   const from=(base+1-sig.length)*s,to=(base+1)*s
   const color=parseInt(sig.fill.slice(1),16)
   q.pole([from,h,yardOffset],[to,h,yardOffset],.124,m.trim,color,10,.124,true)
   for(const x of [from,from+s*.104,to-s*.104,to])d.pole([x-.018,h,yardOffset],[x+.018,h,yardOffset],.132,m.cast,brass,10)
   const mark=signals.indexOf(sig)
   // Short jackstaff outboard of the landing line. The signal cannot
   // disappear inside a bellying course sail, even at full hoist.
   q.pole([b,h-.104,yardOffset],[b,h+1.869,yardOffset],.046,m.cast,brass,7,.033,true)
   q.pole([b,h+1.793,yardOffset],[b,h+1.918,yardOffset],.082,m.cast,brass,7,.059,true)
   panel.cut(13,7,(u,v,t)=>{
    const along=s>0?u:1-u
    const wave=breeze(t,along*7+v*.93)
    return q.point(b+s*along*1.613,h+1.728-v*1.354-.157*along*along+.051*along*wave,
       yardOffset+along*(.187*wave+.084*Math.sin(along*6+v)))
   },mark,1.168)
   w.perch(sig.from,sig.to,'Рея · '+sig.name)
  }else{
   w.perch(q.point(s*.72,h+r,yardOffset),q.point(b-s*.201,h+r,yardOffset),'Верхняя рея')
   q.pole([a,h,yardOffset],[b,h,yardOffset],r+.007,m.trim,cream,8)
  }
  q.pole([0,h+tier*.26+2.057,0],[b-s*.28,h+.021,yardOffset],.023,m.trim,tar,5)
  for(let j=0;j<8;j++){
   const o=a*(j+.157)/8
   d.pole([o-.049,h,yardOffset],[o+.049,h,yardOffset],r+.011,m.cast,tar,8)
  }
  const bx=(base*1.136)*s
  const lead=tier?[bx*.966,(tier===1?low:mid)+.031,yardOffset]:[bx*.619,4.073,.148]
  if(!tier)d.pole([lead[0],Y-.121,lead[2]],lead,.054,m.cast,brass,7,.065,true)
  panel.tether(t=>point(s>0?1:0,1,t),q.point(...lead))
 }
 // Closely spaced collision slabs follow the central, permanently set
 // part of the curved canvas. Slack edges and the free hem remain soft.
 const count=Math.ceil(base*2.35)
 for(let row=0;row<3;row++){
  const v=(row+.5)/3
  for(let k=0;k<count;k++){
   const p=point((k+.5)/count,v,0)
   w.hit(...p,base*1.487/count+.066,height*.294,base*1.319/count+.061)
  }
 }
}

function stays(q,d,m,s){
 const {x,low,mid,high,top}=s
 q.pole([x,Y-.11,0],[x,low+1.81,0],.257,m.wood,pine,11,.176,true)
 q.pole([x-.056,low+.937,0],[x-.125,mid+1.434,0],.152,m.wood,pine,10,.126,true)
 q.pole([x-.108,mid+.699,0],[x-.157,top,0],.124,m.wood,cream,9,.072,true)
 for(const y of [Y+.119,Y+.539,6.51,8.852,11.771,low-.193,low+.643,mid,mid+1.246,high]){
  const r=y>mid?.13:y>=low?.195:y>10?.224:.273
  d.pole([x-(y>=mid?.12:0),y,0],[x-(y>=mid?.12:0),y+.113,0],r,m.cast,y>mid?brass:tar,9,r,true)
 }
 for(const i of [-1,1]){
  const h=low+1.051
  const p=(u,v)=>[x+mix(-2.127+u*2.965,-.395+.554*u,v),mix(Y+.552,h,v),i*mix(2.774,.168,v)]
  for(let j=0;j<=4;j++){
   const a=p(j/4,0)
   q.pole(a,p(j/4,1),.023,m.trim,tar,5)
   d.pole([a[0],Y-.073,a[2]],a,.054,m.cast,tar,6)
   d.pole(a,[a[0],a[1]+.151,a[2]],.087,m.cast,0x684636,6,.081,true)
  }
  for(let k=1;k<24;k++)d.pole(p(0,k/24),p(1,k/24),.012,m.trim,0x352d2e,4)
  for(const u of [0,1]){
   const a=[x+u*1.52-1.026,h,i*.963]
   q.pole(a,[x-.124,mid+.746,0],.022,m.trim,tar,5)
   q.pole([x+u*.88-.441,mid+.71,i*.626],[x-.138,high+.651,0],.018,m.trim,tar,5)
  }
 }
}
function ratlines(w,q,d,m,x,y){
 // A vertical, climbable Jacob's ladder supplements the sloping stays.
 // Keep the entire grippable face outside the square collision footprint
 // of the crow's nest, including the bird's body on the uppermost rung.
 const nx=Math.SQRT1_2,nz=-nx,rad=1.214,half=.368
 const at=(u,h,r=rad)=>[x+nx*r+nz*u,h,nz*r-nx*u]
 const foot=at(0,Y)
 const face=meshFace(X+foot[0],Z+foot[2],nx,nz,.713,Y+.016,y+.275,'Ванты брига','rope')
 const crest=at(0,y+.013,.598)
 face.crest=[X+crest[0],crest[1],Z+crest[2]]
 ;(w.climbFaces??=[]).push(face)
 for(let sign of [-1,1]){
  const u=sign*half
  q.pole(at(u,Y),at(u,y+.364),.021,m.trim,rope,6)
  q.pole(at(u,Y-.037),at(u,Y+.199),.052,m.cast,brass,7,.037,true)
  q.pole(at(u,y-.139,.759),at(u,y-.104,rad+.048),.052,m.wood,pine,6)
  d.pole(at(u,y+.351),at(sign*.269,y+.648,.994),.023,m.trim,tar,5)
  d.pole(at(u,y+.368),at(u,y+.465),.047,m.cast,brass,7,.053,true)
  for(let base of [Y+.212,y-.406])for(let n=0;n<4;n++){
   d.pole(at(u,base+.029*n),at(u,base+.029*n+.022),.031,m.trim,0xb32c1d,6)
  }
 }
 const n=Math.floor((y-Y)/.238)
 for(let j=1;j<=n;j++){
  const h=mix(Y+.017,y-.04,j/n)
  q.pole(at(-half-.032,h),at(half+.032,h),.019,m.wood,j%5===0?cream:0xc78244,6,.019,true)
  for(let s of [-half,half])d.pole(at(s,h-.019),at(s,h+.019),.032,m.trim,tar,5)
 }
}
function nest(w,q,d,m,s,y,r){
 const x=s.x-.084
 q.pole([x,y-.398,0],[x,y-.081,0],r*.452,m.wood,pine,12,r,true)
 q.pole([x,y-.089,0],[x,y,0],r,m.cast,brass,12,r,true)
 w.hit(X+x,y-.104,Z,r*1.597,.207,r*1.63)
 if(r<.71)return
 ratlines(w,q,d,m,x,y)
 for(let k=0;k<12;k++){
  const p=(j,h)=>[x+r*Math.cos(TAU*j/12),y+h,r*Math.sin(TAU*j/12)]
  const a=p(k,.649),b=p(k+1,.649)
  d.pole(p(k,-.079),a,.025,m.cast,tar,5)
  if(k===10)continue
  q.pole(a,b,.037,m.wood,pine,6)
  d.pole(p(k,.306),p(k+1,.306),.022,m.trim,tar,5)
  if(k%2===0)w.perch(q.point(...p(k,.689)),q.point(...p(k+1,.689)),'Марс брига')
 }
}
function foreAndAft(q,m,panel){
 const [main,fore]=spars
 for(const [a,b] of [
  [[fore.x,fore.high+.236,0],[20.989,7.411,0]],
  [[fore.x,fore.mid+.552,0],[18.784,6.532,0]],
  [[fore.x,fore.low+.718,0],[14.901,5.511,0]],
  [[fore.x,fore.high+.177,0],[main.x,main.high+.267,0]],
  [[fore.x,fore.mid+.421,0],[main.x,main.mid+.417,0]],
  [[main.x,main.high+.21,0],[-13.258,4.478,1.542]],
  [[main.x,main.high+.21,0],[-13.258,4.478,-1.542]],
  [[main.x,main.mid+.376,0],[-11.871,4.586,2.104]]
 ])q.pole(a,b,.021,m.trim,tar,5)
 // Three triangular staysails. The leeches curve back in from the luff.
 for(let k=0;k<3;k++){
  const end=[[20.989,7.411],[18.784,6.532],[14.901,5.511]][k]
  const peak=[fore.high+.236,fore.mid+.552,fore.low+.718][k]
  const clew=[[11.668,11.988],[9.67,9.127],[6.201,6.768]][k]
  const h=mix(peak,end[1],.04)
  const x=mix(fore.x,end[0],.04)
  const corner=(u,v,t)=>{
   const open=t===3?1:[.924,.883,.967][k]
   const f=v*u*open,g=Math.sin(PI*u)*Math.sin(PI*v)
   const xx=mix(x,end[0],v)+f*(clew[0]-end[0])+.317*g
   const y=mix(h,end[1],v)+f*(clew[1]-end[1])+.291*Math.sin(PI*u)*v
   const z=.032+.477*g+.622*f+.362*v*Math.sin(PI*u)*breeze(t,u*3+v*6)
   return q.point(xx,y,z)
  }
  panel.cut(13,16,corner,-1,1.084)
  panel.tether(t=>corner(1,1,t),q.point(clew[0]-1.12,Y-.082,1.116),.018)
 }
 // Gaff and boom on the main mast.
 q.pole([-4.29,6.307,-.433],[-15.765,7.491,-1.231],.086,m.wood,pine,8,.066,true)
 q.pole([-4.306,13.93,-.33],[-12.881,17.582,-1.667],.077,m.wood,pine,8,.045,true)
 q.pole([-12.881,17.582,-1.667],[-4.251,20.717,0],.027,m.trim,tar,5)
 q.pole([-15.658,7.431,-1.221],[-12.85,17.555,-1.66],.023,m.trim,tar,5)
 panel.cut(21,17,(u,v,t)=>{
  const open=t===3?1:.884
  const xx=mix(-4.614,mix(-12.796,-15.483,v),u*open)
  const y=mix(mix(13.797,17.479,u),mix(6.411,7.593,u),v)
  const z=-.373-mix(1.321,.882,v)*u-.639*Math.sin(PI*v)*Math.sin(PI*u)+.147*breeze(t,5*u+3*v)*u
  return q.point(xx,y,z)
 },-1,.953)
 // A signal bridge with a run of festive bunting between trucks.
 for(let i=0;i<11;i++){
  const u=(i+.5)/11
  const x=mix(main.x,fore.x,u),y=mix(main.top,fore.top,u)-.483-.681*Math.sin(PI*u)
  panel.cut(4,4,(a,b,t)=>q.point(x+(a-.5)*.564*(1-b)+b*.118,y-.835*b,.143*b*breeze(t,u*8+3*b)),i%4,1.062)
 }
 for(let i=0;i<12;i++){
  const vertex=u=>[mix(main.x,fore.x,u),mix(main.top,fore.top,u)-.483-.681*Math.sin(PI*u),0]
  q.pole(vertex(i/12),vertex((i+1)/12),.016,m.trim,tar,5)
 }
 function streamer(x,h,length,drop,plate=-1){
  panel.cut(23,5,(u,v,t)=>{
   const wave=breeze(t,TAU*u*1.715+2*v)
   const notch=Math.max(0,1-Math.abs(2*v-1))
   return q.point(x-u*length+notch*.867*u*u*u,h-drop*v-.381*u*u+.177*Math.sin(u*4)*u+.116*wave*u,.241*u*Math.sin(12*u+v)+.305*u*wave)
  },plate,1.15)
 }
 streamer(main.x-.157,main.top-.06,6.73,.859)
 streamer(fore.x-.157,fore.top-.06,3.728,.63)
 streamer(-13.807,8.492,4.027,1.689,-2)
}
export function rigBrig(w,q,d,m){
 const panel=loft(w)
 for(const s of spars){
  const u=q.cloneAt(s.x,0,-yardAngle),v=d.cloneAt(s.x,0,-yardAngle)
  stays(q,d,m,s)
  nest(w,q,d,m,s,s.low+1.069,1.032)
  nest(w,q,d,m,s,s.mid+.598,.665)
  w.hit(X+s.x-.075,(s.top+Y)*.5,Z,.401,s.top-Y,.38)
  w.perch(q.point(s.x-.241,s.top+.037,0),q.point(s.x-.044,s.top+.037,0),'Флагшток брига')
  for(let tier=0;tier<3;tier++)square(w,u,v,m,panel,s,tier,s===spars[1])
 }
 foreAndAft(q,m,panel)
 panel.finish()
}
