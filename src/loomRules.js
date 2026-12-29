// Each sky chart leaves one global solution. Distances are counted in
// spaces around the outside of the frame, taking the shorter direction.
// Every strand has its own fixed first pin. Only a free pin can be used.
export const pinIcons=['sun','moon','heart','star']
export const pinNames=['Солнце','Луна','Сердце','Звезда']
export const cordNames=['Коралл','Василёк','Мёд']
export const dyes=[0xff6056,0x55dcff,0xffcb43]
export const loomTitles=[
 'Первая петля','Крендель','Северный цветок',
 'Песочные часы','Фонарик','Якори',
 'Леденец','Разводной мост','Крылья стрекозы',
 'Бабочка','Лодочник','Птичий рынок',
 'Малый парус','Розетка','Последний трамвай'
]
const cards=[
 ["21101002",["210","120"],[6,7],2],
 ["0210102012",["01210","02102"],[11,10],7],
 ["321321102030",["3103","2103","2120"],[9,6,13],9],
 ["12000112",["121","010"],[3,5],2],
 ["1220020011",["12020","20101"],[10,9],3],
 ["112001233230",["1231","0230","3120"],[9,7,13],8],
 ["20120011",["201","021"],[6,4],2],
 ["0121122000",["01021","21020"],[10,10],5],
 ["033201210312",["0321","0213","0321"],[9,7,14],8],
 ["12012010",["120","201"],[5,6],1],
 ["1002112200",["10120","10202"],[8,14],7],
 ["103021231320",["1313","2020","1302"],[10,9,8],9],
 ["10022101",["120","201"],[4,5],2],
 ["1101202020",["12021","02010"],[9,11],5],
 ["312021032013",["3131","2130","2020"],[10,9,10],7]
]
export const charts=cards.map(([marks,orders,length,crossings],k)=>{
 const n=marks.length
 const start=orders.map((_,i)=>Math.round(i*n/orders.length))
 const shape=orders.map(q=>Array.from(q,Number))
 const tall=Array.from(marks,(_,i)=>k>0&&i%3===k%3||orders.length>2&&i%2===0)
 return {n,start,shape,marks:Array.from(marks,Number),length,crossings,tall,title:loomTitles[k]}
})
export const spindle=[21.139,19.076,82.698]
export const ropeMode=([x,y,z])=>Math.hypot(x-spindle[0],z-spindle[2])<8.36&&y>spindle[1]-.08&&y<spindle[1]+6.61
export function pin(card,i){
 const phi=i*2*Math.PI/card.n
 const r=card.n===8?2.799:card.n===10?3.108:3.413
 return [spindle[0]+Math.sin(phi)*r,spindle[1]+(card.tall[i]?2.357:.859),spindle[2]-Math.cos(phi)*r]
}
export const loosePins=chart=>chart.start.map(p=>[p])
export const arcBetween=(chart,i,j)=>Math.min(Math.abs(i-j),chart.n-Math.abs(i-j))
export const stepsFor=(chart,route)=>route.slice(1).reduce((a,p,i)=>a+arcBetween(chart,p,route[i]),0)
export function crossings(routes){
 const parts=routes.flatMap(seq=>seq.slice(1).map((u,i)=>[u,seq[i]]))
 let count=0
 for(let i=0;i<parts.length;i++)for(let j=i+1;j<parts.length;j++){
  const [a,b]=parts[i],[c,d]=parts[j],p=Math.min(a,b),q=Math.max(a,b)
  if(a===c||b===c||a===d||b===d)continue
  if((p<c&&c<q)!==(p<d&&d<q))count++
 }
 return count
}
export function fits(chart,routes,line,i){
 const path=routes[line]
 return !!path&&chart.shape[line].length>path.length&&i>=0&&i<chart.n&&!routes.some(r=>r.includes(i))&&chart.marks[i]===chart.shape[line][path.length]
}
export function review(chart,paths){
 const cost=paths.map(r=>stepsFor(chart,r))
 const done=chart.shape.map((r,i)=>r.length===paths[i].length)
 const joined=done.every(Boolean),links=crossings(paths)
 const paid=cost.map((c,i)=>c===chart.length[i]&&done[i])
 const success=joined&&links===chart.crossings&&paid.every(Boolean)
 return {cost,done,joined,links,paid,success}
}
export const chartAt=s=>charts[Math.min(charts.length-1,s.round)]
export const loomComplete=s=>s.round>=charts.length

// A swept ellipsoid catches a high-speed pass between two socket messages.
// The return value also orders hits if two pegs cross the same message.
export function threadPass(a,b,target){
 const dx=(b[0]-a[0]),dy=(b[1]-a[1])*.657,dz=b[2]-a[2]
 const x=target[0]-a[0],y=(target[1]-a[1]-.028)*.657,z=target[2]-a[2]
 const q=dx*dx+dy*dy+dz*dz
 const u=Math.min(1,Math.max(0,(x*dx+y*dy+z*dz)/(q||1)))
 return (x-dx*u)**2+(y-dy*u)**2+(z-dz*u)**2<.756**2?u:Infinity
}
export function selectPin(chart,paths,member,a,b){
 if(!member.tied){
  const n=paths[member.strand].at(-1)
  if(threadPass(a,b,pin(chart,n))<Infinity)return n
  return -1
 }
 let first=Infinity,which=-1
 for(let i=0;i<chart.n;i++){
  if(!fits(chart,paths,member.strand,i))continue
  const u=threadPass(a,b,pin(chart,i))
  if(u<first){which=i;first=u}
 }
 return which
}
export const metres=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
