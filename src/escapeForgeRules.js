import {series,shuffle,random32,mod} from './escapeRules.js'

export const stamps=[
  ['Волна','waves','#56b7d6'],['Искра','sun','#fdaa31'],['Капля','droplet','#a399ed'],
  ['Сердце','heart','#f66e68'],['Лист','leaf','#6dc577'],['Перо','feather','#ddd4b9']
]
export const dies=series(6)
export const axles=series(4)
export const allDies=()=>{
 const recur=(prefix,rest)=>prefix.length===4?[prefix]:rest.flatMap(i=>recur([...prefix,i],rest.filter(k=>k!==i)))
 return recur([],dies)
}
export function proof(target,guess){
 let direct=0,indirect=0
 for(let i=0;i<4;i++){
  if(guess[i]===target[i])direct++
  else if(target.includes(guess[i]))indirect++
 }
 return [direct,indirect]
}
export function consistent(line,{guess,score},col=-1){
 const e=proof(line,guess)
 return (col===1||score[0]===e[0])&&(col===0||score[1]===e[1])
}
const lines=allDies()
export const forgeCandidates=(clues,col=-1)=>lines.filter(v=>clues.every(item=>consistent(v,item,col)))
// Six stamps, four independent pivots. Both sides of the shop book are
// needed. Every sheet, including the last row, narrows the possibilities.
export const patterns=[
 '21542415421020533240','35040235210524133105','23044251354135203140','54124305023451321045','54103042043152042135',
 '54203510401223453415','42512413534040253452','35421530532150133254','45033015153050324352','34022451132552414213',
 '23044102305445011450','35123104053454304305','04154015410224014350','45310342321414353140','15340345130440523421',
 '32052345031435403502','45021540543112544032','42504312351235200435','05343041401231525213','53411045540350321240',
 '31055342235013452045','04312051431513452504','30155204531413525310','42505401523421052041','54102405253150343241'
]
export function forgeOf(seed,variant=-1){
 const rng=random32(seed^0x51e99a11),labels=shuffle(dies,rng),index=shuffle(axles,rng)
 const map=line=>index.map(i=>labels[line[i]])
 const target=map('0123')
 const rows=patterns[variant===-1?Math.floor(rng()*patterns.length):variant].match(/..../g)
 const clues=shuffle(rows,rng).map(row=>{
  const guess=map(row)
  return {guess,score:proof(target,guess)}
 })
 return {target,clues}
}
export const newForge=()=>({picked:[-1,-1,-1,-1],trials:[],fixed:false,bolt:0,angle:0,gap:24,pressure:40,clamped:0,holds:[],torque:false})
export function committee(x,n,pid){
 const flock=Object.keys(x.stations).filter(k=>x.stations[k]==='bench')
 const several=n>1,count=several?Math.max(2,Math.min(3,flock.length)):1
 const seat=flock.indexOf(pid)
 const seatNo=seat>=0&&seat<count?mod(seat-x.forge.bolt,count):-1
 return {flock,count,several,seat,seatNo,waiting:several&&flock.length<2,
  mine:i=>seat===i%count,turn:i=>seatNo===i%count}
}

export const tools=[
 {id:'gap',name:'Клюв',units:'мм',min:20,max:56,eps:1,icon:'wrench',tint:'#75dceb'},
 {id:'angle',name:'Наклон',units:'°',min:-24,max:24,eps:1,icon:'rotate-cw',tint:'#ffbe6d'},
 {id:'pressure',name:'Пружина',units:'Н',min:10,max:78,eps:1,icon:'settings-2',tint:'#a9e792'}
]
export const stampTime=1200
export function calibrate(x){
 const f=x.forge,k=Math.min(f.bolt,2),rng=random32(x.seed^(1431973+k*3197337))
 const gap=[32,47,25][k]+Math.floor(rng()*6)
 const angle=[-18,12,-10][k]+Math.floor(rng()*6)
 const pressure=[27,58,18][k]+Math.floor(rng()*11)
 return [gap,angle,pressure]
}
export function thread(x,angle=x.forge.angle){
 const base=calibrate(x),k=Math.min(2,x.forge.bolt),end=[12,-19,22][k]
 const complete=Math.min(1,Math.max(0,(angle-base[1])/(end-base[1])))
 const gap=Math.round(base[0]+[7,-10,13][k]*complete)
 const pressure=Math.round(base[2]+[16,-24,33][k]*complete)
 return {complete,dir:Math.sign(end-base[1]),base,values:[gap,end,pressure]}
}
export function turnLimit(x,angle,n){
 const f=x.forge,{values,dir}=thread(x)
 let next=f.angle
 if(dir*(angle-next)<=0)return next
 while(next!==angle&&next!==values[1]){
  const [gap,_,pressure]=thread(x,next+dir).values
  if(Math.abs(gap-f.gap)>3||n===3&&Math.abs(pressure-f.pressure)>5)break
  next+=dir
 }
 return next
}
export function assembly(x,n,pid){
 const role=committee(x,n,pid),f=x.forge
 const {complete,dir,values,base}=thread(x)
 const targets=f.torque?values:base
 const meters=tools.slice(0,Math.max(role.count,2)).map((t,i)=>{
  const value=f[t.id],eps=f.torque?[2,0,4][i]:t.eps
  return {...t,i,value,eps,target:targets[i],mine:role.turn(i),ownedBy:role.flock[(i+f.bolt)%role.count],
   visible:f.torque||role.count===1||!role.turn(i),ok:Math.abs(targets[i]-value)<=eps}
 })
 return {...role,meters,complete,dir,ready:!role.waiting&&meters.every(r=>r.ok)}
}

