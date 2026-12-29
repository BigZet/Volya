// Coordinates use the same metre grid as the campaign apartment.
export const raidDock=[-.29,.16,-3.48]
export const raidTitle='Шпротный экспресс'
export const raidReach=1.145
export const raidClaim='sprats'
export const raidHat=22
export const raidOpen=s=>s.zone===0&&s.open&&!s.depart
export const raidNear=(pos,where=raidDock,r=raidReach)=>!!pos&&Math.hypot(pos[0]-where[0],pos[1]-where[1],pos[2]-where[2])<=r

export const bound=(x,a=0,b=1)=>Math.max(a,Math.min(x,b))
export const gap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
export const flatGap=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2])
export const lerp=(a,b,f)=>[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f]
export const shortest=x=>Math.atan2(Math.sin(x),Math.cos(x))
export const ease=(a,b,hz,dt)=>a+(b-a)*(1-Math.exp(-hz*dt))
export const heading=(p,q)=>Math.atan2(p[0]-q[0],p[2]-q[2])
export const lead=(p,yaw,x,y,z)=>[p[0]+x*Math.cos(yaw)-z*Math.sin(yaw),p[1]+y,p[2]-x*Math.sin(yaw)-z*Math.cos(yaw)]
export const crewHints=['Рулевой','Моторист','Смотритель','Связной','Ревизор','Стажёр']
export const tinSigns=[
 ['Якорь','anchor','#8ed8eb',0x398199],['Маяк','lighthouse','#f6a284',0xad4531],['Звезда','star','#f5d477',0xca8b25],
 ['Парус','sailboat','#bfe29d',0x498267],['Ракушка','shell','#e5b3fc',0x985ca3],['Рыба','fish','#f5b5c5',0xaf5265],
 ['Штурвал','ship-wheel','#a2affd',0x5d6eaf]
]
export const routes=[
 {name:'Гостиная',thing:'Шестерня',abbr:'Ш',icon:'cog',tone:'#85e0d1',color:0x42ae99,posts:[
  [-1.483,.136,-2.337,'reel'],[-1.562,.728,-.964,'mat'],[-2.799,1.127,-.559,'swing',.349,.26],
  [-2.982,.594,.831,'mat'],[-4.831,.949,2.454,'mat']
 ]},
 {name:'Кухня',thing:'Батарейка',abbr:'Б',icon:'zap',tone:'#ffd273',color:0xe9a235,posts:[
  [1.223,.136,-2.385,'reel'],[1.967,.561,-.601,'mat'],[2.636,.897,.399,'mat'],
  [4.041,1.278,-.327,'swing',.273,.495],[4.807,.999,-2.118,'mat']
 ]},
 {name:'Прихожая',thing:'Ключ',abbr:'К',icon:'key-round',tone:'#ffa893',color:0xdc6646,posts:[
  [1.339,.136,1.87,'reel'],[2.577,.373,2.849,'case'],[1.717,.527,3.973,'mat'],
  [1.712,1.241,2.841,'swing',.229,.028],[1.702,1.987,3.948,'mat']
 ]}
]
export const bells=[
 {pos:[-4.137,.128,1.286],name:'У мастерской',text:'Заберите путевой лист'},
 {pos:[2.114,.128,-2.433],name:'Кухня',text:'У причала грузового крана'},
 {pos:[3.051,.128,2.215],name:'У двери',text:'Провезите шпроты мимо звонка'},
 {pos:[-.407,.128,1.572],name:'У клетки',text:'Мимо клетки к окну'},
 {pos:raidDock,name:'База у окна',text:'Верните робота в док'}
]
export const hoist=[3.642,0,-2.854]
export const board=[3.647,.783,-2.626]
export const seatHeight=.164
export const alarmCooldown=8060
export const stationRadius=1.032
export const deckOffsets=[[-.125,.036],[.125,.036],[-.031,-.152],[.19,-.135],[-.19,-.135],[.016,.154]]
export const idleRide=()=>({q:[raidDock[0],.011,raidDock[2]],yaw:Math.PI,v:0,w:0,hitch:0,axle:.003,roll:0,brake:0,heat:0,bump:0,slots:[]})
export function ridePlace(ride,seat){
 const [x,z]=deckOffsets[Math.min(5,Math.max(0,seat))]
 return lead(ride.q,ride.yaw,x,seatHeight,z)
}
export const trolleyLength=.493
export const towYaw=ride=>ride.yaw+(ride.hitch||0)
export const axleAt=ride=>lead(ride.q,towYaw(ride),0,(ride.axle??ride.q[1])-ride.q[1],-trolleyLength)
export const basket=ride=>lead(axleAt(ride),towYaw(ride),0,.209,0)
export const rideMain=ride=>lead(ride.q,ride.yaw,0,.185,0)
export const cargoPlace=(ride,id)=>{
 const k=id%3
 return lead(axleAt(ride),towYaw(ride),k===2?.014:k===0?-.082:.082,k===2?.223:.157,k===2?.022:-.007)
}
export const centerOf=(route,i,at,clock)=>{
 const p=routes[route].posts[i],q=p.slice(0,3)
 if(p[3]!=='swing')return q
 const w=clock?.hold>at?clock.freeze:at-(clock?.lag||0)
 const phase=w*.001*(2.14+.291*route)+route
 const off=Math.sin(phase)*p[4]
 q[0]+=Math.cos(p[5])*off
 q[2]+=Math.sin(p[5])*off
 const l=3.331-p[1]
 q[1]+=l-Math.sqrt(Math.max(0,l*l-off*off))
 return q
}
export function sideAxis(route,i){
 const a=routes[route].posts[i],b=routes[route].posts[i+1]
 const n=flatGap(a,b)||1
 return [-(b[2]-a[2])/n,0,(b[0]-a[0])/n]
}
export const jumpPower=(at,now)=>{
 const v=Math.max(0,now-at)/(1040*2)
 return at?1-Math.abs(2*(v-Math.floor(v))-1):.519
}
// Range follows takeoff speed. The vertical component is chosen so that
// the feet reach the neighbouring surface on the descending part.
export function planJump(route,i,now,side,charge,hard,clock){
 const from=centerOf(route,i,now,clock)
 const next=routes[route].posts[i+1]
 const reach=flatGap(from,next)
 const dy=next[1]-from[1],span=Math.round(460+85*reach+130*Math.max(0,dy))
 const target=centerOf(route,i+1,now+span,clock)
 const distance=.211+charge*2.347
 const right=sideAxis(route,i)
 const to=[from[0]+(next[0]-from[0])*distance/reach+right[0]*side,target[1],
   from[2]+(next[2]-from[2])*distance/reach+right[2]*side]
 const error=flatGap(to,target)
 const radius=(hard?.166:.238)+(next[3]==='swing'?.028:0)
 const height=Math.min(.73,.391+.079*reach+Math.max(0,dy)*.221)
 return {from,to,target,start:now,span,height,charge,error,radius,good:error<=radius}
}
export const jumpPoint=(jump,at)=>{
 const t=bound((at-jump.start)/jump.span)
 const q=lerp(jump.from,jump.to,t)
 q[1]+=4*t*(1-t)*jump.height
 return q
}
export const riderPose=(person,time,tracks)=>{
 const {route,at,jump}=person,clock=tracks[route]
 if(!jump)return centerOf(route,at,time,clock)
 const delta=time-jump.start-jump.span
 if(delta<=0)return jumpPoint(jump,time)
 const final=centerOf(route,at+Number(jump.good),time,clock)
 const t=bound(delta/(jump.good?133:662)),k=t*t*(3-2*t)
 const q=lerp(jump.to,final,k)
 q[1]+=jump.good?-.006*sinPi(t):.227*sinPi(t)
 return q
}
const sinPi=t=>Math.sin(t*Math.PI)
export const hopHint=(j)=>{
 if(j.good)return 'Попадание'
 const u=j.to[0]-j.target[0],v=j.to[2]-j.target[2]
 const dx=j.target[0]-j.from[0],dz=j.target[2]-j.from[2]
 const forward=u*dx+v*dz,side=-dz*u+dx*v
 if(Math.abs(forward)>Math.abs(side))return forward>0?'Перелёт':'Недолёт'
 return side>0?'Левее':'Правее'
}
export const startHook=()=>({angle:-.38,radius:.494,va:0,vr:0,x:0,z:0,vx:0,vz:0,line:.553,operator:'',turn:0,liftAt:0})
export const carriage=c=>[hoist[0]-Math.cos(c.angle)*c.radius,1.655,hoist[2]+Math.sin(c.angle)*c.radius]
export function hookPose(c){
 const v=carriage(c)
 return [v[0]+c.x,v[1]-Math.sqrt(Math.max(.008,c.line*c.line-c.x*c.x-c.z*c.z)),v[2]+c.z]
}
export function advanceCrane(c,mask,dt){
 const from=carriage(c),vx=c.mx||0,vz=c.mz||0
 c.va=ease(c.va,mask[0]*.822,6.43,dt)
 c.vr=ease(c.vr,mask[1]*.792,7.36,dt)
 c.radius=bound(c.radius+c.vr*dt,.473,2.201)
 c.angle=bound(c.angle+c.va*dt,-Math.asin(Math.min(.825,1.138/c.radius)),1.265)
 const to=carriage(c)
 // Pendulum in the carriage frame. Accelerating the carriage displaces
 // the load in the opposite direction. A still boom lets it settle.
 c.mx=(to[0]-from[0])/dt;c.mz=(to[2]-from[2])/dt
 const impulse=(n,v,acc)=>{
  let w=(v-(n*(9.806/c.line)+v*2.99)*dt-acc*.492)
  const x=bound(n+w*dt,-.287,.287)
  if(Math.abs(x)>=.286&&Math.sign(x)===Math.sign(w))w*=-.23
  return [x,w]
 }
 ;[c.x,c.vx]=impulse(c.x,c.vx,c.mx-vx)
 ;[c.z,c.vz]=impulse(c.z,c.vz,c.mz-vz)
}
export function dropPosition(c){
 const q=hookPose(c),t=Math.sqrt(2*Math.max(.1,q[1]-.212)/9.806)
 return {from:q,to:[q[0]+(c.vx+(c.mx||0))*t,.204,q[2]+(c.vz+(c.mz||0))*t],span:Math.round(t*1000)}
}
export function parcelAt(o,now){
 if(!o.shot)return o.q
 const {from,to,start,span,h,drop}=o.shot,t=bound((now-start)/span)
 const q=lerp(from,to,t)
 if(drop)q[1]=from[1]+(to[1]-from[1])*t*t
 else q[1]+=4*t*(1-t)*(h||.346)
 return q
}
export const throwOrigin=(p,bird,air)=>[p[0],p[1]+[.259,.201,.164,.221,.243,.226][bird]*(air?.823:1),p[2]]
export const factionTitle=['Часовщик','Кладовщик','Ревизор']
export const gameClock=ms=>{
 const s=Math.floor(Math.max(0,ms)*.001)
 return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')
}

export const clueText=([type,a,b,value])=>{
 const names=tinSigns.map(([title])=>'«'+title+'»'),x=names[a],y=names[b]
 switch(type){
  case'left':return x+' строго левее '+y+'.'
  case'next':return x+' сразу перед '+y+'.'
  case'gap':return 'Между '+x+' и '+y+' ровно '+(value===2?'одна банка':(value-1)+' банки')+'.'
  case'touch':return x+' и '+y+' стоят рядом.'
  case'between':return x+' где-то между '+y+' и '+names[value]+'.'
  case'sum':return 'Номера мест '+x+' и '+y+' в сумме дают '+value+'.'
  case'side':return x+' в '+(value?'правой':'левой')+' половине состава.'
  case'even':return 'Место '+x+' имеет '+(value?'нечётный':'чётный')+' номер.'
  case'far':return x+' и '+y+' не соседствуют.'
  case'outer':return x+(value?' на одном из краёв.':' не на краю.')
 }
 return ''
}
export const readSlots=order=>{
 const idx=new Array(order.length)
 for(let i=0;i<order.length;i++)idx[order[i]]=i+1
 return idx
}
export function fits(clue,pos){
 const [type,a,b,k]=clue,x=pos[a],y=pos[b]
 switch(type){
  case'left':return x<y
  case'next':return x===y-1
  case'gap':return Math.abs(x-y)===k
  case'touch':return Math.abs(x-y)===1
  case'between':return (x-y)*(x-pos[k])<0
  case'sum':return x+y===k
  case'side':return k?x>(pos.length+1)/2:x<(pos.length+1)/2
  case'even':return x%2===k
  case'far':return Math.abs(x-y)>1
  case'outer':return +(x===1||x===pos.length)===k
 }
 return false
}
export const booksFor=(count,index)=>{
 if(count<=1)return [0,1,2]
 if(count===2)return index===0?[0,2]:[1]
 return [index%3]
}
export const availableSeats=(total,hard)=>Math.min(total,hard?3:2)
export const roleSlots=(people,hard=false)=>{
 const role=Array.from(people).filter(p=>p.mount==='desk'&&!p.offline)
 // Never disclose another active player's pages while they fly to the desk.
 const total=people.filter(p=>!p.offline).length
 const expected=Math.max(role.length,availableSeats(total,hard))
 return role.map((u,i)=>({id:u.id,books:booksFor(expected,i)}))
}

export const roadPhase=phase=>phase==='road'||phase==='getaway'||phase==='crane'
export function approach(d,u,pos){
 if(!d||!u||u.mount)return null
 const parts=d.items
 if(u.item>=0)return {what:'aim',text:'Бросить'}
 let best=Infinity,choice=null
 function near(where,r,what,text,index=0,bias=0){
  const k=gap(pos,where)
  if(k<=r&&k+bias<best){best=k+bias;choice={what,index,text,q:where}}
 }
 for(const item of parts)if(item.mode==='lost'){
  near(item.q,.983,'pick','Поднять '+(item.id<3?'деталь':'банку'),item.id,-.221)
 }
 if(d.phase==='relay'){
  d.tracks.forEach((tr,i)=>{
   if(!tr.user&&parts[i].mode==='post')near(routes[i].posts[0],.896,'take','На катушку · '+routes[i].thing,i)
   if(tr.user&&tr.user!==u.id)near(routes[i].posts[0],.783,'hold','Удержать качели',i)
  })
 }
 if(d.phase==='manifest'){
  near(board,1.278,'desk','Открыть ведомость')
  if(!choice&&d.crew.some(p=>p.mount==='desk'))choice={what:'desk',text:'Получить свою часть схемы'}
 }
 if(d.phase==='crane'&&!d.hook.operator)near(board,1.277,'hoist','Управлять краном')
 if(roadPhase(d.phase)&&d.ride.slots.length<2)near(rideMain(d.ride),.903,'ride','Сесть на пылесос',0,.055)
 return choice
}
export function cargoAim(d,eye,dir,crew,who){
 const target=d.phase==='relay'?rideMain(d.ride):basket(d.ride)
 const list=[{q:target,id:'ride',word:d.phase==='relay'?'Пылесос':'Корзина'}]
 for(const peer of crew)if(who!==peer.id&&peer.q)list.push(peer)
 const range=d.phase==='relay'?3.691:2.315
 let best=null,rank=Infinity
 for(const t of list){
  const axis=[t.q[0]-eye[0],t.q[1]-eye[1],t.q[2]-eye[2]],dist=Math.hypot(...axis)
  const along=axis.reduce((k,v,i)=>k+v*dir[i],0)
  const miss=Math.sqrt(Math.max(0,dist**2-along**2))
  const visible=along>0&&miss<(.251+.079*dist)
  const near=dist<(t.id==='ride'?.814:.469)
  // When several beaks converge at the dock, prefer unloading over
  // accidentally circulating the same package among the waiting birds.
  const score=near?dist*.135-(t.id==='ride'?1:0):miss+dist*.07
  if(dist<range&&(visible||near)&&score<rank){best={...t,dist};rank=score}
 }
 return best
}
export const userAt=(d,u,now)=>{
 if(u.mount==='hop')return riderPose(u,now,d.tracks)
 if(u.mount==='drive')return ridePlace(d.ride,d.ride.slots.indexOf(u.id))
 return null
}
export const itemCount=(d,part=false)=>d.items.filter(item=>item.mode==='stored'&&(part?item.id<3:item.id>=3)).length
