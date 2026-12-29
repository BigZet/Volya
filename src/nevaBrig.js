import {PI,TAU,mix,mat,rng} from './geo'
import {tile} from './details'
import {Panorama,coords} from './nevaMesh'
import {brig} from './regattaRules'
import {rigBrig} from './nevaSails'
import {harbourFete} from './nevaFete'

const [X,Y,Z]=brig
const navy=0x14303c,night=0x0b1c29,ochre=0xf5bd69,brass=0xe6a348,ivory=0xfff0cc
const rope=0x5e4936,tar=0x232326,teak=0xad5a33,red=0xaa3025
const aftY=Y+.55,foreY=Y+.38
const height=x=>x< -7.5?aftY:x>9.6?foreY:Y
// Station tables run from the counter stern to the clipper bow. Heights
// below deck narrow into the sea independently from flare near the bow.
const frames=[[-13.65,1.31],[-13.2,1.69],[-12.6,2.01],[-11.6,2.36],[-10.28,2.58],[-9.32,2.716],[-7.88,2.865],[-7.5,2.89],[-6,2.977],[-4,3.04],[0,3.083],[4,2.989],[6,2.86],[8,2.616],[9.6,2.283],[10.7,1.934],[11.68,1.54],[12.68,1.066],[13.74,.462],[14.5,.067]]
const sheer=x=>.104+.67*Math.pow(Math.abs(x)/14.15,3.67)
function width(x){
 for(let i=1;i<frames.length;i++){
  const [a,u]=frames[i-1],[b,v]=frames[i]
  if(x<=b)return mix(u,v,(x-a)/(b-a))
 }
 return .066
}
function cable(d,m,a,b,dip=.2,r=.035,c=rope,n=6){
 let prev=a
 for(let j=1;j<=n;j++){
  const t=j/n,p=[mix(a[0],b[0],t),mix(a[1],b[1],t)-dip*4*t*(1-t),mix(a[2],b[2],t)]
  d.pole(prev,p,r,m.trim,c,5)
  prev=p
 }
}
function hull(w,q,d,m){
 const stations=frames.map(([x,v])=>{
  const crown=sheer(x)
  const flare=Math.max(0,Math.abs(x)-10)*.176*Math.sign(x)
  return [
   [x-1.42*flare,-.27,v*.64],[x-1.03*flare,.61,v*.884],
   [x-.87*flare,.82,v*.927],[x-.55*flare,1.03+crown*.39,v*.951],
   [x-.36*flare,1.242+crown*.63,v*.969],[x-.25*flare,1.314+crown*.63,v*.977],
   [x-.123*flare,1.904+crown*.68,v*.992],[x,2.032+crown*.78,v*1.014],
   [x,2.793+crown*.87,v*1.017],[x,2.92+crown*.88,v*1.023],
   [x,3.25+crown*.96,v*1.007],[x,Y+crown,v],[x,Y+crown+.099,v*1.013]
  ]
 })
 const bands=[red,night,navy,night,brass,navy,night,ivory,ochre,night,navy,brass]
 for(let i=1;i<frames.length;i++){
  const [x0,v0]=frames[i-1],[x1,v1]=frames[i]
  const x=(x0+x1)/2,y=height(x),v=width(x)
  // Narrow independent hull and deck boxes keep water accessible under
  // the prow. Walkable timber planking follows the exact deck contours.
  w.hit(X+x,(y+.8)*.5,Z,x1-x0,y-.8,v*2-.094)
  w.hit(X+x,.305,Z,x1-x0,1.16,v*1.74)
  q.quad(m.timber,0xffffff,q.point(x0,y,v0),q.point(x1,y,v1),q.point(x1,y,-v1),q.point(x0,y,-v0))
  const a=stations[i-1],b=stations[i]
  for(const s of [-1,1]){
   const pt=([x,h,z])=>q.point(x,h,s*z)
   for(let j=0;j<bands.length;j++){
    const list=[pt(a[j]),pt(b[j]),pt(b[j+1]),pt(a[j+1])]
    if(s<0)list.reverse()
    q.quad(j===4||j===8||j===11?m.cast:m.trim,bands[j],...list,null,[.86,.87,1,1])
   }
   const railHeight=y+.84
   const gap=x0===-9.32&&s<0
   const endPts=[[x0,y+.19,s*v0],[x1,y+.19,s*v1]]
   if(!gap){
    const upper=endPts.map(([x,,z])=>[x,railHeight,z])
    const lower=endPts.map(([x,,z])=>[x,railHeight-.289,z])
    q.pole(upper[0],upper[1],.057,m.wood,0x913e20,7)
    d.pole(lower[0],lower[1],.027,m.cast,brass,6)
    const n=Math.max(1,Math.round((x1-x0)/.711))
    for(let j=0;j<n;j++){
     const x=mix(x0,x1,j/n),z=s*mix(v0,v1,j/n)
     d.pole([x,y-.128,z],[x,railHeight,z],.032,m.cast,night,6)
     d.pole([x,y+.12,z],[x,y+.228,z],.051,m.cast,ochre,7)
    }
    const a=upper[0].slice(),b=upper[1].slice()
    a[1]+=.058;b[1]+=.058
    if(x1-x0>.57)w.perch(q.point(...a),q.point(...b),'Фальшборт брига')
   }
   const base=gap?y-.047:y+.117
   const A=q.point(x0,base,s*v0),B=q.point(x1,base,s*v1)
   const a0=q.point(x0,Y+sheer(x0)+.094,s*v0*1.017),a1=q.point(x1,Y+sheer(x1)+.094,s*v1*1.017)
   // Inner buttress and dark deck caulking.
   const A1=q.point(x0,y-.066,s*(v0-.064)),B1=q.point(x1,y-.066,s*(v1-.064))
   const face=[A1,A,B,B1]
   if(s<0)face.reverse()
   q.quad(m.trim,navy,...face)
   if(!gap)q.pole([x0,base,s*v0],[x1,base,s*v1],.064,m.trim,navy,6)
   const top=s>0?[a0,a1,B,A]:[a1,a0,A,B]
   if(base<Y+sheer(x)+.094)top.reverse()
   q.quad(m.cast,brass,...top)

  }
 }
 for(const i of [0,stations.length-1]){
  const pts=stations[i],s=i?1:-1
  for(let j=0;j<bands.length;j++){
   const [x,y,z]=pts[j],[u,v,t]=pts[j+1]
   q.quad(m.trim,bands[j],q.point(x,y,z*s),q.point(x,y,-z*s),q.point(u,v,-t*s),q.point(u,v,t*s))
  }
  const [x,y,v]=pts.at(-1),h=height(x)+.84
  q.pole([x,h,v],[x,h,-v],.066,m.wood,teak,8)
  for(const side of [-1,1])q.pole([x,y-.287,v*side],[x,h,v*side],.047,m.cast,night)
 }
 for(const s of [-1,1]){
  // Scuttles with thick rims, reflective recesses and a run of fenders.
  for(let i=0;i<17;i++){
   const x=-12.16+i*1.51,h=2.416+sheer(x)*.823
   const a=-Math.atan2(s*(width(x+.15)-width(x-.15)),.3)+(s<0?PI:0)
   const t=d.cloneAt(x,s*width(x)*1.015,a)
   t.pole([0,h,-.056],[0,h,.046],.233,m.cast,brass,16,.224)
   t.pole([0,h,.043],[0,h,.066],.178,m.cast,0x153941,16,.178,true)
   t.box(-.041,h+.079,.069,.113,.025,.008,m.trim,0x768887)
   for(let k=0;k<6;k++){
    const r=TAU*k/6
    t.box(Math.cos(r)*.201,h+Math.sin(r)*.201,.05,.024,.024,.024,m.cast,night)
   }
  }
  for(const x of [-10.37,-5.27,3.48,8.94]){
   const h=height(x)
   const z=s*(width(x)+.249)
   d.pole([x,h+.77,z-s*.249],[x,2.013,z],.024,m.trim,rope)
   d.pole([x,1.103,z],[x,2.101,z],.208,m.trim,0xdbd6b8,10,.207,true)
   for(const y of [1.028,2.101])d.pole([x,y,z],[x,y+.096,z],.197,m.trim,navy,9,.194,true)
  }
 }
 // The companionways at the two level changes have shallow collision
 // ramps. A bird can walk the entire deck without a special interaction.
 for(const s of [-1,1]){
  const x0=s>0?9.6:-7.5,end=s>0?foreY:aftY
  const n=Math.ceil((end-Y)/.039)
  const span=s>0?1.06:1.474
  q.box(x0,(Y+end)*.5,0,.074,end-Y,width(x0)*2,m.wood,teak)
  for(let j=0;j<n;j++){
   const x=x0-s*(j+.5)*span/n,h=mix(end,Y,(j+.291)/n)
   w.hit(X+x,(Y+h)*.5,Z,span/n+.001,h-Y,1.99)
  }
  for(let j=0;j<5;j++){
   const x=x0-s*(j+.5)*span/5,h=mix(end,Y,(j+.53)/5)
   d.box(x,(Y+h)*.5,0,span/5,h-Y,2.04,m.wood,0xc7956a)
   d.box(x-s*span/10,h-.013,0,.024,.032,2.059,m.cast,brass)
  }
 }
}

function gangway(w,q,d,m){
 const x=-8.6,z0=-2.62,z1=-4.981,n=25
 for(let j=0;j<n;j++){
  const t=(j+.5)/n,z=mix(z0,z1,t),y=mix(aftY,3.2,t)
  w.hit(X+x,y-.081,Z+z,1.32,.162,(z0-z1)/n+.0007)
  d.box(x,y-.055,z,1.34,.11,(z0-z1)/n*.984,m.wood,j%3?0xeecc9f:0xc2a079)
 }
 for(const s of [-1,1]){
  const u=x+s*.663
  q.pole([u,aftY-.031,z0],[u,3.17,z1],.066,m.cast,navy)
  for(const t of [0,.5,1]){
   const z=mix(z0,z1,t),y=mix(aftY,3.2,t)
   d.pole([u,y-.16,z],[u,y+.776,z],.043,m.cast,brass)
  }
  for(const v of [.394,.776]){
   q.pole([u,aftY+v,z0],[u,3.2+v,z1],.032,m.trim,ivory)
  }
 }
 for(const [x,u] of [[-12.43,-15.58],[11.58,15.81],[-.11,4.14]]){
  const [a,b]=[[x,height(x)+.4,-width(x)],[u,3.411,-4.019]]
  d.box(u,3.392,-4.019,.442,.073,.381,m.cast,tar)
  d.pole([u,3.399,-4.019],[u,3.613,-4.019],.116,m.cast,tar,8,.121,true)
  d.pole([u-.165,3.555,-4.019],[u+.165,3.555,-4.019],.076,m.cast,brass,8,.077,true)
  cable(q,m,a,b,.327,.043)
  cable(d,m,[a[0]+.101,a[1]+.021,a[2]],b,.328,.04,0xa27d4c)
 }
}
function wheel(w,q,d,m){
 const x=-9.67,base=aftY,h=base+1.02
 q.box(x,base+.457,0,.32,.875,.364,m.wood,teak)
 d.box(x,base+.082,0,.47,.168,.52,m.cast,brass)
 q.pole([x-.25,h,0],[x+.26,h,0],.172,m.cast,brass,12,.152,true)
 const point=(r,t)=>[x-.17,h+Math.sin(t)*r,Math.cos(t)*r]
 for(let j=0;j<32;j++){
  const theta=TAU*j/32,next=TAU*(j+1)/32
  d.pole(point(.616,theta),point(.616,next),.054,m.wood,teak,8)
  const a=point(.539,theta),b=point(.539,next)
  d.pole(a,b,.021,m.cast,brass)
  if(j%4===0){
   d.pole(point(.123,theta),point(.829,theta),.033,m.wood,teak,7,.035,true)
   d.pole(point(.225,theta),point(.283,theta),.046,m.cast,brass)
   d.pole(point(.699,theta),point(.805,theta),.061,m.wood,teak,8,.045)
  }
 }
 w.hit(X+x-.017,base+.651,Z,.484,1.301,.468)
 w.perch(q.point(x-.17,h+.837,-.075),q.point(x-.17,h+.837,.075),'Штурвал')
 // Pilot's companion and binnacle.
 q.box(x+1.26,base+.495,1.56,.457,.99,.457,m.wood,teak)
 d.pole([x+1.26,base+.98,1.56],[x+1.26,base+1.24,1.56],.334,m.cast,brass,12,.26,true)
 d.pole([x+1.26,base+1.24,1.56],[x+1.26,base+1.254,1.56],.19,m.trim,ivory,12,.19,true)
 d.box(x+1.26,base+1.257,1.56,.257,.01,.024,m.cast,red)
 w.hit(X+x+1.26,base+.626,Z+1.56,.471,1.252,.471)
}
function deck(w,q,d,m){
 gangway(w,q,d,m)
 wheel(w,q,d,m)
 // Companion hatch, cable bitts, working windlass, skylight glass.
 q.box(-11.67,aftY+.206,.32,1.59,.412,1.497,m.wood,teak)
 q.box(-11.67,aftY+.421,.32,1.512,.062,1.412,m.cast,0x36616b)
 d.box(-11.67,aftY+.461,.32,1.52,.053,.099,m.wood,teak)
 for(let i=0;i<8;i++)d.box(-12.4+i*.21,aftY+.457,.32,.041,.041,1.476,m.wood,teak)
 w.hit(X-11.67,aftY+.225,Z+.32,1.59,.45,1.497)
 for(const x of [-2.235,2.486,7.77]){
  q.box(x,Y+.126,0,1.712,.252,1.73,m.wood,teak)
  q.box(x,Y+.243,0,1.476,.027,1.508,m.trim,tar)
  for(let j=0;j<16;j++){
   const off=-.703+j*.0928
   d.box(x+off,Y+.269,0,.043,.039,1.505,m.wood,0xeeae75)
   d.box(x,Y+.267,off,1.505,.034,.049,m.wood,0xda9b68)
  }
  w.hit(X+x,Y+.144,Z,1.709,.288,1.73)
 }
 for(const s of [-1,1]){
  for(const x of [-11.4,-8.56,-6.8,-1.34,3.53,7.14,10.05,11.76]){
   const h=height(x),z=s*(width(x)-.342)
   if(s<0&&x===-8.56)continue
   d.box(x,h+.04,z,.584,.081,.237,m.cast,navy)
   for(const shift of [-.169,.169]){
    d.pole([x+shift,h+.047,z],[x+shift,h+.417,z],.064,m.cast,tar)
    d.pole([x+shift,h+.381,z],[x+shift,h+.438,z],.097,m.cast,brass,8,.102,true)
   }
  }
  for(const x of [-5.27,4.22]){
   // Coiled hawsers.
   const z=s*(width(x)-.657)
   for(let j=0;j<56;j++){
    const a=TAU*j/12,b=TAU*(j+1)/12
    const p=(j,a)=>[x+.39*Math.cos(a),Y+.036+j*.00422,z+.248*Math.sin(a)]
    d.pole(p(j,a),p(j+1,b),.031,m.trim,0xc3a17b,5)
   }
  }
 }
 const x=10.63,h=foreY
 for(const s of [-1,1]){
  q.box(x,h+.285,s*.622,.43,.57,.358,m.wood,teak)
  d.box(x,h+.565,s*.622,.46,.104,.424,m.cast,brass)
 }
 q.pole([x,h+.363,-1.26],[x,h+.363,1.26],.159,m.wood,teak,8,.159,true)
 for(let j=0;j<13;j+=1)cable(d,m,[x,h+.363,j*.065-.37],[x+.81,h+.036,j*.065-.37],.081,.031,0x715850,3)
 w.hit(X+x,h+.31,Z,.491,.62,1.69)
 // Carved trailboards, bowsprit and dolphin striker.
 q.pole([11.47,h+.238,0],[18.88,h+2.581,0],.217,m.wood,teak,10,.096,true)
 q.pole([17.63,h+2.231,0],[21.21,h+3.481,0],.112,m.wood,0xca8b4e,9,.04,true)
 q.pole([18.277,h+2.413,0],[18.716,3.69,0],.057,m.cast,night)
 cable(q,m,[21.12,h+3.48,0],[18.716,3.69,0],.052,.027,tar)
 cable(q,m,[18.716,3.69,0],[14.12,2.16,0],.092,.043,tar)
 for(const s of [-1,1]){
  cable(q,m,[18.83,h+2.54,0],[11.59,2.725,s*1.63],.13,.027,tar)
  for(let i=0;i<2;i++){
   const P=t=>[12.72+3.27*t,3.681+.732*t+1.127*t*t-.361*i,s*(1.027-.89*t)]
   for(let j=0;j<12;j++)q.pole(P(j/12),P((j+1)/12),.071,m.cast,brass)
  }
 }
 w.perch(q.point(15.43,5.63,0),q.point(18.65,6.642,0),'Бушприт')
 w.perch(q.point(18.94,6.756,0),q.point(21.035,7.49,0),'Бушприт')
}

function transom(w,q,d,m){
 const nameplate=mat(0xffffff,.547,.21,{vertexColors:true,map:tile('brig/plate',(c,W,H)=>{
  const grad=c.createLinearGradient(0,0,0,H)
  grad.addColorStop(0,'#1d4654');grad.addColorStop(1,'#0e2429')
  c.fillStyle=grad;c.fillRect(0,0,W,H)
  c.strokeStyle='#e2ab62';c.lineWidth=7;c.strokeRect(9,9,W-18,H-18)
  c.strokeStyle='#f8c770';c.lineWidth=1.5;c.strokeRect(21,21,W-42,H-42)
  c.textAlign='center';c.textBaseline='middle'
  c.fillStyle='#ffdc96';c.font='bold 98px Georgia, serif';c.fillText('АЛЫЕ ПАРУСА',W*.5,H*.431,W*.89)
  c.fillStyle='#ffd987';c.font='35px Georgia, serif';c.fillText('САНКТ-ПЕТЕРБУРГ',W*.5,H*.729)
  for(const s of [-1,1]){
   c.fillRect(W*.5+s*321-96,H*.717,192,3)
   c.beginPath();c.arc(W*.5+s*434,H*.717,7,0,TAU);c.fill()
  }
 },1024,256)})
 const a=d.cloneAt(-13.652,0,-PI*.5)
 a.box(0,4.104,.041,2.597,.716,.129,m.cast,brass)
 a.plane(0,4.104,.107,2.533,.676,nameplate,0xffffff,coords())
 a.box(0,3.719,.062,2.773,.106,.183,m.cast,ochre)
 for(const x of [-.786,0,.786]){
  a.box(x,3.218,.041,.623,.823,.109,m.cast,brass)
  a.plane(x,3.218,.101,.546,.744,m.cast,0x203942)
  a.box(x,3.218,.127,.039,.735,.048,m.cast,brass)
  a.box(x,3.423,.124,.54,.04,.05,m.cast,brass)
 }
 for(const s of [-1,1]){
  const a=d.cloneAt(-9.18,2.778*s,s>0?-.098:PI+.098)
  a.box(0,3.416,.024,3.82,.661,.092,m.cast,brass)
  a.plane(0,3.416,.074,3.735,.605,nameplate,0xffffff,coords())
 }
 for(const s of [-1,1]){
  const x=-13.225,z=s*1.554
  q.pole([x,4.188,z],[x,5.91,z],.05,m.cast,brass,6)
  d.pole([x,5.205,z],[x,5.26,z],.227,m.cast,brass,6,.22,true)
  d.pole([x,5.26,z],[x,5.82,z],.159,m.trim,0xffd685,6,.232)
  d.pole([x,5.82,z],[x,6.081,z],.275,m.cast,brass,6,.076,true)
  for(let i=0;i<6;i++)d.pole([x+.159*Math.cos(i*PI/3),5.24,z+.159*Math.sin(i*PI/3)],[x+.233*Math.cos(i*PI/3),5.82,z+.233*Math.sin(i*PI/3)],.011,m.cast,tar)
 }
 q.pole([-13.16,4.108,0],[-13.968,8.528,0],.078,m.wood,teak,8,.054,true)
}
function timber(){
 const map=tile('brig/trim-planks',(c,W,H)=>{
  const next=rng(399)
  c.fillStyle='#604126';c.fillRect(0,0,W,H)
  const n=20
  for(let j=0;j<n;j++){
   const h=H/n,y=j*h
   c.fillStyle='hsl('+(24+next()*8)+',46%,'+(60+next()*9)+'%)'
   c.fillRect(0,y+.87,W,h-1.74)
   let joint=(.15+next()*.7)*W
   c.fillStyle='#51341d';c.fillRect(joint,y,1.3,h)
   for(let i=0;i<34;i++){
    const length=13+W*.74*next(),x=next()*(W-length)
    c.fillStyle=next()>.55?'#561a0a23':'#ffe6b325'
    c.fillRect(x,y+next()*(h-2),length,.248+next())
   }
   for(let i of [-5,6])for(let t of [.22,.78]){
    c.fillStyle='#5733179d';c.fillRect(joint+i,y+h*t,1.7,1.7)
   }
  }
 },768)
 const wood=mat(0xfff7f0,.76,.018,{map,vertexColors:true})
 wood.userData.metres=3.547
 return wood
}
export function regattaShip(w,m){
 const q=new Panorama().cloneAt(X,Z),d=new Panorama().cloneAt(X,Z)
 const kit={...m,timber:timber()}
 hull(w,q,d,kit)
 deck(w,q,d,kit)
 transom(w,q,d,kit)
 rigBrig(w,q,d,kit)
 q.flush(w.scene,{name:'Бриг · Алые паруса',distance:288})
 d.flush(w.scene,{name:'Бриг · такелаж и палуба',distance:70,cast:false})
 harbourFete(w)
}
