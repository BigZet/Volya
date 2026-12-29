// Coordinates are in the surveyor's units. The whole sound is a little
// smaller than the glass tank in the flat, scaled up by a factor of 25.
export const diveName='Двадцать тысяч лье под тумбой'
export const diveTag='nautilus'
export const diveHat=28
export const divePost=[-10.163,1.779,.681]
export const diveOpen=s=>s?.zone===0&&s.open&&!s.depart
export const atScope=p=>!!p&&p[1]>1.13&&distance(p,divePost)<1.02
export const PI=Math.PI,TAU=PI*2
export const clamp=(n,lo=0,hi=1)=>Math.max(lo,Math.min(hi,n))
export const curve=x=>(x=clamp(x),x*x*(3-2*x))
export const blend=(a,b,f)=>a+(b-a)*f
export const delta=(x,y)=>Math.atan2(Math.sin(x-y),Math.cos(x-y))
export const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
export const ease=(a,b,dt,hz)=>blend(a,b,1-Math.exp(-dt*hz))
export const smoothAngle=(a,b,dt,hz)=>wrap(a+delta(b,a)*(1-Math.exp(-dt*hz)))
export const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
export const horizontal=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2])
export const heading=(a,b)=>Math.atan2(a[0]-b[0],a[2]-b[2])
export const along=(a,b,k)=>[blend(a[0],b[0],k),blend(a[1],b[1],k),blend(a[2],b[2],k)]
export const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k]
export const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
export const length=v=>Math.hypot(v[0],v[1],v[2])
export const normalize=v=>{const s=length(v)||1;return [v[0]/s,v[1]/s,v[2]/s]}
export const normal=(a,b)=>normalize(sub(b,a))
export const near=(a,b,epsilon)=>distance(a,b)<epsilon
export const offset=(q,yaw,x,y,z)=>[q[0]+x*Math.cos(yaw)-z*Math.sin(yaw),q[1]+y,q[2]-x*Math.sin(yaw)-z*Math.cos(yaw)]
export const clock=ms=>Math.floor(ms/60000)+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')
export const nowSeconds=(d,now)=>(now-d.started)*.001+d.tide*.093
export const plotBits={KeyW:1,ArrowUp:1,KeyS:2,ArrowDown:2,KeyA:4,ArrowLeft:4,KeyD:8,ArrowRight:8,
 Space:16,KeyX:32,ControlLeft:32,ControlRight:32,KeyZ:64,ShiftLeft:128,ShiftRight:128,KeyR:256,KeyG:512}
export const active=phase=>!['lobby','result','inquest'].includes(phase)
export const phases=[
 ['bottles','Бутылочная почта','radar'],['inquest','Пропавший ключ','book-open'],['chase','Звон на глубине','fish'],
 ['turn','Лебёдки','settings'],['raising','Подъём груза','anchor'],['feast','Камбуз открыт','sparkles'],['free','Бортовой атлас','eye']
]
export const chapter=phase=>phases.find(x=>x[0]===phase)
export const dyes=[0xe99036,0x33beb9,0xc75451,0xdedbc3,0x8070c3,0x91b955]
export const pennants=[['map-pin','Сюда!'],['life-buoy','Нужна помощь'],['arrow-up','Выше'],['arrow-down','Глубже'],['anchor','Тянем!'],['hand','Стоп'],['fish','Рыбка тут']]
export const paint=i=>'#'+dyes[i%dyes.length].toString(16).padStart(6,'0')
export const species=[
 {name:'Граф',kind:'Вуалехвост',color:'#ffad52',habit:'Считает каждую кормушку личной столовой. Хвостом прячет крошки от соседей.',signal:'Тепло у дна у треснувшей амфоры.'},
 {name:'Зебра',kind:'Скалярия',color:'#ebf2ed',habit:'Подолгу стоит между листьями. В профиль крошечный парус, спереди почти невидимка.',signal:'За зарослями у каменной арки.'},
 {name:'Пиксель',kind:'Неон',color:'#5bd6fc',habit:'Когда стая поворачивает, в темноте вспыхивает целая световая лента.',signal:'Рядом с кормой почтового парохода.'},
 {name:'Марс',kind:'Петушок',color:'#f27779',habit:'Распускает плавники и показывает отражению в стекле, кто здесь главный.',signal:'У часов и винта фильтра.'},
 {name:'Плюшка',kind:'Коридорас',color:'#e4c69f',habit:'Прочёсывает песок усиками, заодно находит все обронённые монеты.',signal:'Мелководье на правом краю лагуны.'}
]
export const caches=[
 {name:'Амфора',q:[-21.4,4.24,-4.37]},
 {name:'Арка',q:[-11.78,3.456,4.422]},
 {name:'Корма',q:[-3.52,6.26,-4.724]},
 {name:'Часы',q:[16.961,5.111,-3.18]},
 {name:'Мель',q:[21.372,3.713,4.827]}
]
export const bells=['Первый','Второй','Третий','Четвёртый','Пятый']
export const columns=['Кто взял','Где прячет','На какой звон плывёт']
export const booklet=['Книга кока','Вахтенный журнал','Лоцманская карта','Рапорт механика']
export const glyphs=['book-open','anchor','map','settings']
export const evidenceLabels=[species.map(v=>v.name),caches.map(v=>v.name),bells]
export const fieldCount=hard=>hard?5:4
export const sheetCount=hard=>hard?4:3
export function matches(a,b){
 return +(a[0]===b[0])+(a[1]===b[1])+(a[2]===b[2])
}
export const agrees=(v,row)=>matches(v,row.guess)===row.n
export const rank=i=>['I','II','III','IV','V','VI'][i]||''
export const glass={x:27.5,z:8.73,y:16.68}
export const berth=[-23.35,6.24,1.162]
export function slip(slot){
 const pair=slot%3
 return [berth[0]-(slot<3?0:1.923),berth[1]+(slot<3?0:1.72),berth[2]+[0,-2.14,2.14][pair]]
}
export const wreck=[3.28,0,.112]
export const pulleys=[
 {name:'Корма',q:[-1.026,6.744,.112],sign:1},
 {name:'Нос',q:[7.644,6.744,.112],sign:-1}
]
export const capstan=(d,i)=>d.tide%2?-pulleys[i].sign:pulleys[i].sign
export const cableGoal=hard=>TAU*(hard?1.54:1.09)
export const parcel=[3.28,2.263,.112]
export const safeLift=[3.28,7.36,.112]
export const drydock=[-22.631,6.289,1.161]
export function runGates(hard,tide){
 const side=tide%2===0
 const base=[
  {name:'Люк',q:safeLift,axis:1,r:2.27},
  {name:'Ворота',q:[-5.181,8.361,side?1.879:-2.109],axis:0,r:hard?2.104:2.5},
  {name:'У арки',q:[-12.14,side?3.132:6.183,side?4.616:-3.961],axis:0,r:hard?1.926:2.387},
  {name:'Камбуз',q:drydock,axis:0,r:2.14}
 ]
 if(hard)base.splice(1,0,
  {name:'Против струи',q:[13.15,8.54,-3.84],axis:0,r:2.051},
  {name:'Разворот',q:[14.574,6.712,3.6],axis:2,r:2.116})
 return base
}
export const hatchOpen=(d,now)=>d.phase==='raising'?curve((now-d.at)/2361):d.phase==='feast'||d.phase==='result'||d.phase==='free'?1:0
export const wirePoint=(u)=>[u.q[0],u.q[1]-.183,u.q[2]]
export const nose=u=>offset(u.q,u.yaw,0,-.077,.794)
export const coordinate=q=>String.fromCharCode(1040+clamp(Math.floor((q[0]+27.5)/6.875),0,7))+(1+clamp(Math.floor((q[2]+8.73)/4.365),0,3))
export const depth=q=>Math.max(0,glass.y-q[1])
export const reason=['Слишком близко. Дайте винту разогнаться.','Сделайте ещё один замер в стороне.','Для третьего замера отойдите поперёк линии между первыми двумя точками.']
export const lineGap=(a,b,q)=>Math.abs((b[0]-a[0])*(a[2]-q[2])-(a[0]-q[0])*(b[2]-a[2]))/Math.max(.001,horizontal(a,b))
export const fitsScan=(marks,q,hard)=>marks.length===0||marks.length===1&&horizontal(marks[0].q,q)>=(hard?6.14:4.29)||
 marks.length===2&&lineGap(marks[0].q,marks[1].q,q)>=(hard?4.07:2.791)
export const signalLag=(d,r)=>Math.round(249+Math.min(r,28)*(d.hard?52:39))
