// Shared rules for the three observation posts. The room seed fixes an
// individual chart, including enough ambiguity to need all three messages.
export const posts=['escapeScope','escapePC','escapeClock']
export const stationName={escapeScope:'Лоджия',escapePC:'Кабинет',escapeClock:'Спальня',escapeWash:'Прачечная',escapeTower:'Кошачья башня',escapeFridge:'Холодильник',panel:'Щиток',window:'Окно',radio:'Вертушка',pot:'Кухня',post:'Открытка',phone:'Телефон',vent:'Вентиляция',bench:'Мастерская',remote:'Пульт',bag:'Сумка'}
export const band=[
 {name:'Маяк',gen:'маяка',icon:'tower-control',mark:'Перо',to:'пера',draw:'feather',color:'#ffca68'},
 {name:'Труба',gen:'трубы',icon:'factory',mark:'Якорь',to:'якоря',draw:'anchor',color:'#78d8fc'},
 {name:'Мануфактура',gen:'мануфактуры',icon:'building-2',mark:'Письмо',to:'письма',draw:'mail',color:'#fd9bae'}
]
export const random32=s=>()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)
export function shuffle(a,rng){
 a=a.slice()
 for(let i=a.length-1;i>0;i--){
  const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]
 }
 return a
}
export const series=n=>Array.from({length:n},(_,i)=>i)
export const mod=(i,n)=>(i%n+n)%n
export const nearest=(i,n)=>mod(i+(n>>1),n)-(n>>1)
export const wrap=i=>mod(i,12)
export const match=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i])
export const GRID=7
export const area=series(GRID*GRID)
export const dX=i=>i%GRID,dY=i=>Math.floor(i/GRID)
export const taxi=(a,b)=>Math.abs(dX(a)-dX(b))+Math.abs(dY(a)-dY(b))
export const gridRef=i=>i<0?'—':'АБВГДЕЖ'[dX(i)]+(dY(i)+1)
export function candidates(chart,i){
 return area.filter(k=>!chart.blocks.includes(k)&&!chart.anchors.includes(k)&&taxi(chart.anchors[i],k)===chart.distance[i])
}
export function mapFits(chart,i,from,to){
 if(from<0||to<0||taxi(from,to)!==chart.cables[i])return false
 switch(chart.heading[i]){
  case 0:return dX(to)>dX(from)
  case 1:return dX(to)<dX(from)
  case 2:return dY(to)>dY(from)
  case 3:return dY(to)<dY(from)
 }
 return true
}
export const cardinals=['восточнее','западнее','южнее','севернее']
export function possibilities(chart,limit=100,omit=-1){
 let list=chart.anchors.map((n,i)=>i===omit?
   area.filter(k=>!chart.blocks.includes(k)&&!chart.anchors.includes(k)):candidates(chart,i))
 let out=[]
 const ok=(i,a,b)=>a!==b&&(i===omit||mapFits(chart,i,a,b))
 for(let a of list[0])for(let b of list[1]){
  if(!ok(0,a,b))continue
  for(let c of list[2]){
   if(!ok(1,b,c)||!ok(2,c,a))continue
   out.push([a,b,c])
   if(out.length>=limit)return out
  }
 }
 return out
}
const charts=new Map()
export function chartOf(seed){
 if(charts.has(seed))return charts.get(seed)
 const rnd=random32(seed),pick=a=>a[Math.floor(a.length*rnd())]
 let chart,best
 for(let tries=0;tries<120;tries++){
  const anchors=[pick([0,1,2,7,8,14]),pick([5,6,12,13,19,20,27]),pick([36,37,38,39,43,44,45,46])]
  const rest=shuffle(area.filter(k=>!anchors.includes(k)),rnd)
  const blocks=rest.slice(0,8).sort((a,b)=>a-b)
  const positions=anchors.map(a=>rest.slice(8).filter(j=>taxi(a,j)>=3&&taxi(a,j)<=7))
  if(positions.some(p=>!p.length))continue
  const marks=positions.map(a=>pick(a))
  const cable=(i,arr)=>taxi(arr[i],arr[(i+1)%3])
  const cables=marks.map((_,i,arr)=>cable(i,arr))
  if(cables.some(k=>k<2||k>7))continue
  const distance=marks.map((n,i)=>taxi(n,anchors[i]))
  chart={anchors,blocks,distance,cables,heading:[4,4,4],marks}
  if(chart.anchors.some((_,i)=>candidates(chart,i).length<3))continue
  const addHeading=(i)=>{
   const a=marks[i],b=marks[(i+1)%3]
   const horizontal=dX(a)!==dX(b)&&(dY(a)===dY(b)||rnd()<.5)
   chart.heading[i]=horizontal?Number(dX(b)<dX(a)):2+Number(dY(b)<dY(a))
  }
  const order=shuffle([0,1,2],rnd)
  for(let i=0;i<3&&possibilities(chart,2).length>1;i++)addHeading(order[i])
  if(possibilities(chart,2).length!==1)continue
  best=chart
  if(marks.every((_,i)=>possibilities(chart,2,i).length>1))break
 }
 if(!best){
  // Deterministic valid fallback for the very rare exhausted search.
  best={anchors:[1,13,45],blocks:[11,15,24,27,36,42,43,44],marks:[5,47,22],distance:[4,6,5],cables:[6,7,7],heading:[4,4,4]}
 }
 if(charts.size>64)charts.delete(charts.keys().next().value)
 charts.set(seed,best)
 return best
}

export const offsets=[[1,1,0],[0,1,1],[1,0,-2]]
export const dialName=['Часовая','Минутная','Секундная']
export const digit=(j,n)=>String(j?wrap(n)*5:(wrap(n)||12)).padStart(2,'0')
export const clockText=a=>a.map((v,i)=>digit(i,v)).join(' · ')
export function turnClock(hands,shaft,n=1){
 return hands.map((v,i)=>wrap(v+offsets[shaft][i]*n))
}
export function clockOf(seed){
 const random=random32(seed^2074721)
 const target=[1+Math.floor(random()*11),1+Math.floor(random()*11),1+Math.floor(random()*11)]
 let start=target.slice()
 for(let i=0;i<3;i++){
  const step=(2+Math.floor(random()*4))*(random()>.5?-1:1)
  start=turnClock(start,i,step)
 }
 return {start,target}
}
export function clockSteps(hands,target){
 // One notch is a twelfth of a turn for each hand. The winding shafts
 // are coupled, but their 3x3 relation is invertible over Z/12.
 const [h,m,s]=hands.map((v,i)=>target[i]-v)
 const a=s-m+2*h
 return [a,m-a,h-a].map(k=>nearest(k,12))
}
export const activeAt=(x,id)=>Object.values(x.stations||{}).includes(id)
export const hasCrew=(x,people)=>people===1||activeAt(x,'escapePC')&&activeAt(x,'escapeScope')
export function jobs(x,people){
 if(people<=1)return ['escapeClock','escapeClock','escapeClock']
 const third=people>2&&activeAt(x,'escapeScope')
 return ['escapeClock','escapePC',third?'escapeScope':'escapePC']
}
export function cluesFor(x,people,id){
 // The reading on the screen is the number another bird needs. The
 // clock owner can use the field notes when exploring without a partner.
 if(people<=1)return [0,1,2]
 const [a,b,c]=jobs(x,people)
 const visible=[b,c===b?a:c,a]
 return [0,1,2].filter(i=>visible[i]===id)
}
export const guessEnd=(x,crew)=>crew.length>0&&crew.every(id=>x.wound.includes(id))
export const clueUse=(x,key)=>[0,1,2].every(i=>x[key]?.[i])
export function plural(n,one,two,five){
 const k=Math.abs(n)
 if(k%100>=11&&k%100<=14)return five
 if(k%10===1)return one
 return k%10>=2&&k%10<=4?two:five
}

// Image coordinates normalized within our photographed panorama. The city
// camera itself is fixed, focus distances depend on the station and seed.
export const lensRatio=16/9
export const signalLocations=[[.492,.303],[.796,.239],[.818,.611]]
export function optics(seed,i){
 const random=random32(seed^1707053)
 const focus=[78,33,57].map(q=>q+Math.floor(random()*15)-7)
 const [x,y]=signalLocations[i]
 return {x,y,target:focus[i],minZoom:[2.4,3.25,2.9][i]}
}
export function alignScope(seed,lens,i){
 const {x,y,target,minZoom}=optics(seed,i)
 const distance=Math.hypot((x-lens.x)*lensRatio,y-lens.y)*lens.zoom
 const clarity=Math.abs(lens.focus-target)
 return {distance,clarity,minZoom,ready:distance<.072&&clarity<=5&&lens.zoom>=minZoom}
}
