import * as T from 'three'
import {PI,TAU,V,mesh,group,mat,oval,cyl,pipe,box,rod,ring,pack,plane,lathe,C,glow,ao,canvasTex,tex} from './geo'
import {plaque} from './museumFinish'
import {gilded,monument} from './museumDecor'
import {cog,clockbird,enamelSet} from './automata'
import {astrolabe,zodiac} from './clockDial'
import {dialAt,openGates} from './museumPlan'
import {handsNames,stations,angles,goal,tuned,dials,pulse} from './clockRules'
const {cos,sin,abs,pow,min,max}=Math
const clip=(q,a=0,b=1)=>max(0,min(1,(q-a)/(b-a)))
const smooth=(t,a,b)=>{const u=clip(t,a,b);return u*u*(3-2*u)}
const enamel=['#642734','#112f47','#4c3021']
const rise=11.42
const columnInk=[0xad161c,0x087d9a,0xd58423]
const front=dialAt[2]
function winding(museum,o,set,tints){
 const {m,hit,perch}=museum
 const levers=[]
 for(let i=0;i<3;i++){
  const [x,y,z]=stations[i]
  const ink=mat(columnInk[i],.383,.361)
  const socket=monument(set,m,[x,y-.191,z],.795,ink)
  const t=tints[i]
  const d=group(socket,0,y-.133,0)
  cog(d,0,.03,0,.687,20,m.gilt,.047).rotation.x=-PI/2
  ring(d,0,.044,0,.689,.022,m.gilt,32).rotation.x=PI/2
  for(let k of [-1,1]){
   const anchor=group(d,k*.336,.052,.026)
   oval(anchor,0,.129,0,.108,.216,.188,m.brass)
   rod(anchor,[0,.167,0],[k*.127,.167,0],.089,m.gilt,12,.059)
   rod(d,[k*.522,-.519,.387],[k*.647,-.084,.473],.026,m.gilt,9,.049)
  }
  const crest=group(d,0,-.331,.582)
  box(crest,0,0,.013,1.099,.461,.062,m.lining,.028,2)
  plaque(crest,handsNames[i].toUpperCase(),0,0,.064,1.082,.448,enamel[i],'#ffe6ad','НА   '+dials[goal[i]])
  const bar=group(o,x,y+.086,z)
  box(bar,0,.147,0,.405,.421,.243,m.brass,.051)
  box(bar,0,.166,.126,.339,.217,.022,ink)
  rod(bar,[-.464,.468,0],[.464,.468,0],.129,ink,18,.129)
  for(const k of [-1,1]){
   rod(bar,[k*.307,.468,0],[k*.415,.468,0],.139,m.gilt,15)
   oval(bar,k*.47,.468,0,.113,.154,.156,m.brass,14)
  }
  ring(bar,0,.194,.166,.121,.023,m.gilt,20)
  oval(bar,0,.194,.157,.111,.111,.068,t,20)
  pack(bar);gilded(bar)
  const flash=glow(o,x,y+.304,z+.11,2.184,columnInk[i],.48)
  const halo=ring(o,x,.028,z,1.037,.034,t,47)
  halo.rotation.x=-PI/2
  levers.push({bar,flash,halo})
  hit(x,.583,z,1.161,1.166,1.162)
  hit(x,1.373,z,.63,.436,.267)
  hit(x,1.731,z+.111,1.123,.421,.577)
  // Room for two birds on the long rail in front of each instrument.
  const rest=z+1.475
  for(let j of [-1,1]){
   const x0=x+.793*j
   rod(set,[x0,.089,rest],[x0,1.562,rest],.054,m.brass,9,.036)
   oval(set,x0,1.671,rest,.091,.107,.091,m.gilt,9)
   cyl(set,x0,.083,rest,.131,.176,m.brass,10,.089)
   cyl(set,x0,1.502,rest,.079,.153,m.gilt,10,.052)
  }
  rod(set,[x-.794,1.669,rest],[x+.794,1.669,rest],.044,m.gilt,11)
  perch([x-.626,1.713,rest],[x+.626,1.713,rest],handsNames[i]+' · рычаг')
 }
 return (t,dt,now,s,ready)=>{
  for(let i=0;i<3;i++){
   const h=museum.strike
   const age=h?.i===i?(now-h.at)*.001:5
   const {bar,flash,halo}=levers[i]
   const on=!!(s.complete||museum.choir?.voices[i]&&museum.choir.end>now)
   bar.rotation.x=T.MathUtils.damp(bar.rotation.x,(ready?.48:.114)+(age>=0&&age<.45?sin(PI*age/.45)*1.13*h.dir:0),22,dt)
   flash.visible=on||age<.67
   flash.material.opacity=(on?.763:.441)+.128*sin(9*t)
   halo.visible=openGates(s)&&!s.complete
   if(halo.visible)halo.scale.setScalar(on?1:.933+.057*sin(2.84*t))
  }
 }
}
function cradle(museum,o,set){
 const {m,hit,perch}=museum
 // Carved base, a pair of fluted towers and a little box with two shutters.
 const g=group(set,0,0,front)
 box(g,0,.198,-1.31,9.943,.395,3.951,m.lining,.142,2)
 box(g,0,.437,-1.31,9.691,.138,3.703,m.brass,.057,1)
 box(g,0,.519,-1.41,9.364,.086,3.439,m.teal,.028,1)
 hit(0,.274,front-1.332,9.941,.547,3.898)
 for(let s of [-1,1]){
  const x=s*3.13
  const p=group(g,x,0,-.835)
  box(p,0,2.357,.082,1.776,4.217,1.819,m.teal,.079,2)
  for(let i of [0,1,2,3]){
   cyl(p,-.692+.464*i,2.686,1.004,.111,4.491,m.brass,10,.083)
  }
  for(const h of [.602,.777,2.74,2.893,3.127]){
   box(p,0,h,.151,1.943,.116,2.151,m.gilt,.046,1)
  }
  for(let y of [1.32,1.89,2.45]){
   oval(p,0,y,1.142,.268,.268,.16,m.brass,14)
   for(let j of [-1,1])ring(p,.452*j,y,1.173,.172,.028,m.gilt,18)
   oval(p,0,y,1.287,.138,.141,.064,m.glassBead,12)
  }
  const side=x*1.448
  cyl(g,side,5.576,-1.517,.161,9.973,m.gilt,12,.125)
  oval(g,side,10.719,-1.517,.233,.296,.233,m.gilt,14)
  rod(g,[side,.57,-1.509],[s*1.564,12.274,-1.039],.129,m.brass)
  pipe(g,[[side,9.01,-1.46],[side*.883,10.67,-1.4],[2.67*s,11.947,-1.451],[2.541*s,13.859,-1.478],[1.346*s,14.621,-1.844],[0,15.175,-1.31]],.113,m.gilt,30,9)
  for(let i=0;i<13;i++){
   const y=9.91+.361*i,x0=(4.93-i*.245)*s
   const leaf=group(g,x0,y,-.968);leaf.rotation.z=-s*.815
   oval(leaf,0,.148,-.212,.159,.389,.137,m.brass,9)
   oval(leaf,0,.131,-.126,.085,.319,.092,m.gilt,8)
  }
  hit(x,2.514,front-.825,1.822,4.327,2.076)
  hit(s*4.391,5.412,front-1.427,.389,9.967,.419)
 }
 box(g,0,2.258,-1.244,4.776,3.351,.42,m.darkMetal,.152)
 box(g,0,8.031,-1.694,5.425,9.464,1.232,m.lining,.104)
 const doors=[]
 box(g,0,12.965,-1.241,4.222,3.197,1.631,m.teal,.087,2)
 box(g,0,rise-.123,-.719,4.57,.316,2.367,m.brass,.088,1)
 box(g,0,rise+.047,-.719,4.393,.133,2.231,m.gilt,.056,1)
 box(g,0,rise+1.549,-.377,3.39,3.103,.118,m.darkMetal)
 for(let s of [-1,1]){
  const x=s*1.679
  const side=group(o,x,rise+.118,front-.201)
  const gate=group(side,-s*.827,1.473,0)
  box(gate,0,0,.021,1.632,2.94,.213,m.teal,.048)
  box(gate,0,0,.143,1.352,2.54,.092,m.blue,.041,1)
  for(let n of [-1,1]){
   box(gate,.702*n,0,.196,.057,2.764,.048,m.gilt)
   box(gate,0,n*1.384,.196,1.478,.055,.05,m.gilt)
   ring(gate,0,n*.791,.263,.341,.036,m.brass,24)
   oval(gate,0,n*.868,.261,.071,.177,.061,m.gilt,9)
  }
  oval(gate,0,0,.253,.227,.571,.116,m.gilt,14)
  ring(gate,0,0,.273,.513,.039,m.gilt,24)
  for(let y of [.191,2.666])cyl(side,0,y,.181,.094,.392,m.brass,12)
  pack(side);gilded(side);doors.push(side)
  cyl(g,s*1.94,rise+1.651,-.114,.187,3.221,m.brass,13,.157)
  oval(g,s*1.941,rise+3.474,-.112,.244,.367,.258,m.gilt,16)
  const roof=box(g,s*1.146,rise+3.789,-.73,2.886,.305,2.869,m.teal,.06,2)
  roof.rotation.z=-s*.502
  for(let z of [.589,.731])rod(g,[0,rise+4.46,z],[s*2.485,rise+3.104,z],.083,m.gilt,10,.132)
 }
 for(let [x,y,r]of [[0,15.247,.392],[0,15.51,.241],[0,15.87,.183]])oval(g,x,y,0,r,r,r,m.gilt,12)
 oval(g,0,16.238,0,.103,.313,.107,m.warm,10)
 // Stack narrow strips to approximate the round instrument's bounding volume.
 for(let i=-5;i<=5;i++){
  const x=i*.917,h=2*Math.sqrt(max(.164,4.93**2-x*x))
  hit(x,dialAt[1],front-.439,.918,h,2.187)
 }
 hit(0,12.878,front-1.123,4.157,3.347,2.148)
 hit(0,14.842,front-.744,4.417,.941,2.791)
 hit(0,1.847,front-1.13,5.372,2.652,.645)
 rod(g,[-1.268,.566,.794],[1.268,.566,.794],.053,m.gilt,11)
 perch([-1.132,.623,front+.794],[1.132,.623,front+.794],'Цоколь часов')
 const p=group(o,0,3.551,front+.217)
 for(let j=-1;j<2;j++)box(p,.118*j,-1.156,0,.066,2.422,.064,j?m.brass:m.gilt,.021,1)
 oval(p,0,-2.253,.055,.534,.534,.126,m.gilt,25)
 ring(p,0,-2.253,.145,.41,.054,m.brass,31)
 oval(p,0,-2.253,.173,.341,.341,.103,m.teal,21)
 oval(p,0,-2.253,.276,.119,.119,.081,m.warm,18)
 ring(p,0,-2.253,.167,.242,.026,m.gilt,23)
 pack(p);gilded(p)
 const beat=glow(o,0,1.317,front+.517,2.026,0xffdb94,1)
 return (dt,now,live,opened)=>{
  const {swing,dt:gap}=pulse(now)
  p.rotation.z=T.MathUtils.damp(p.rotation.z,live?.559*swing:0,32,dt)
  beat.visible=live&&abs(gap)<405
  beat.material.opacity=.763*(1-smooth(abs(gap),81,405))
  for(let i=0;i<2;i++)doors[i].rotation.y=(2*i-1)*1.78*opened
 }
}

function flyCuckoo(museum,o){
 const bird=clockbird(o,enamelSet())
 bird.base.scale.setScalar(1.674)
 gilded(bird.base)
 // Tangents of the curved path give the head its advance notice of a turn.
 // The bird leaves the clock, visits the players below, and comes home.
 const path=new T.CatmullRomCurve3([
  [0,rise+.082,front+.674],[0,11.38,-2.678],[2.608,8.35,.124],
  [4.67,5.494,3.737],[3.673,3.019,7.138],[.474,2.669,7.692],
  [-3.427,3.408,6.574],[-4.534,4.37,3.123],[-3.178,6.213,.92],
  [-1,8.731,-.273],[.631,10.252,-1.167],[0,11.741,-3.238],[0,rise+.082,front+.674]
 ].map(p=>V(...p)),false,'centripetal')
 path.arcLengthDivisions=340
 const temp=V(),nose=V(),head=V()
 return (t,dt,now,s)=>{
  if(!s.complete){bird.base.visible=false;return 0}
  const age=max(0,(now-(s.started||0))*.001)
  const lift=age%19.6
  const opened=smooth(lift,0,1.142)
  bird.base.visible=lift>.488
  const up=smooth(lift,2.736,3.638)*(1-smooth(lift,14.31,15.77))
  const travel=smooth(lift,3.095,15.543)
  const pos=path.getPointAt(travel,temp)
  pos.z-=.71*(1-smooth(lift,.424,2.12))
  bird.base.position.copy(pos)
  const dir=path.getTangentAt(travel,nose)
  const ahead=path.getTangentAt(min(1,travel+.062),head)
  const body=Math.atan2(dir.x,dir.z)
  const aim=Math.atan2(ahead.x,ahead.z)-body
  const airflow=smooth(lift,3.061,4.304)*(1-smooth(lift,13.07,15.43))
  bird.base.rotation.set(-dir.y*airflow*.489,body*airflow+sin(lift*2)*.253*(1-airflow),-.377*sin(aim)*up,'YXZ')
  bird.update(t*.734,dt,{air:up,aim:sin(aim)*up*.663+.286*sin(t*3.48)*(1-up),dip:.497-.33*airflow,sing:clip(1.52-up*1.61)})
  return opened
 }
}
export function clockRoom(museum){
 const {m,rooms}=museum
 const o=group(rooms[1]),set=group(o)
 const tints=zodiac(m)
 const controls=winding(museum,o,set,tints)
 const dial=astrolabe(group(o,...dialAt),group(set,...dialAt),m,tints)
 const cabinet=cradle(museum,o,set)
 const sing=flyCuckoo(museum,o)
 pack(set);gilded(set);gilded(o)
 museum.clock=(t,dt,now,s)=>{
  if(!rooms[1].visible||!s)return
  const live=openGates(s),ready=live&&tuned(s.teeth)
  controls(t,dt,now,s,ready)
  dial(dt,angles(s.teeth),live,ready)
  const open=sing(t,dt,now,s)
  cabinet(dt,now,ready,open)
 }
}
