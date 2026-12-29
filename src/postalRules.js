// Slots 0..5 read west to east, 6..11 are stamps in the same six columns.
// The templates are in canonical order. Re-label and mirror per saved flock.
import {dispatches} from './postmaster.js'
export const roofPosts=[
 ['Стадион',[-50,16,79],'flag','На крыше табло','Матч начинается! Под трибуной меня ждёт целый выводок воробьёв.'],
 ['Кран',[80,21,50.36],'construction','За рубкой, со стороны реки','Капитан нашёл письмо в банке из-под шпрот. В банке была записка и ни единой рыбки.'],
 ['Дворец',[-70,22.66,-119],'landmark','На том берегу Невы','Коты из дворца уверены, что Бруно унёс с собой всю нашу коллекцию морских карт.'],
 ['Отель',[18.663,20,-17.31],'hotel','У летнего кафе','Ваш друг снял лучший номер. Съел обои, погрыз пульт и улетел до завтрака.'],
 ['Купол',[-3.8,25,-51.73],'telescope','Обсерватория','Видел в трубу, как кто-то перепрыгивал через крыши с рыбиной в лапах.'],
 ['Сад',[21.25,15.967,77.57],'house','За мансардой на южном берегу','Мам! Я у подруги. Не забыла полить кактус. И на всякий случай полила утюг.']
]
export const senders=[['Мира','flower-2','#ab3e58'],['Карл','bird','#245861'],['Боцман','anchor','#193a6b'],['Лис','paw-print','#ad5731'],['Ириска','candy','#874c73'],['Шмель','sun','#956109']]
export const stamps=[['Яхта','sailboat','#286790'],['Фонарь','lamp','#955b20'],['Мост','waypoints','#335e52'],['Яблоко','apple','#b24640'],['Ключ','key-round','#7b4474'],['Зонт','umbrella','#3d6484']]
export const names=senders.concat(stamps)
export function rngOf(seed){
 let h=seed|0
 return ()=>((h=Math.imul(h,1664525)+1013904223|0)>>>0)/4294967296
}
export function shuffle(a,rnd){
 const v=a.slice()
 for(let i=v.length-1;i>0;i--){let j=Math.floor((i+1)*rnd());[v[i],v[j]]=[v[j],v[i]]}
 return v
}
export const board=()=>Array.from({length:12},(_,i)=>i)
export function postLayout(seed){
 const next=rngOf(seed^0x4ab812),tpl=dispatches[Math.floor(next()*dispatches.length)],v=board()
 const re=shuffle(v.slice(0,6),next).concat(shuffle(v.slice(6),next))
 const mirror=next()>.5
 const clues=tpl.map(([a,b,k,n])=>[re[a],re[b],k,mirror?(k==='exact'?-n:k==='sum'?14-n:k==='parity'?1-n:n):n])
 if(mirror){
  for(let c of clues)if(c[2]==='before')[c[0],c[1]]=[c[1],c[0]]
  re.splice(0,6,...re.slice(0,6).reverse());re.splice(6,6,...re.slice(6,12).reverse())
 }
 const cards=()=>shuffle(v.slice(0,6),next).concat(shuffle(v.slice(6),next))
 let start=cards(),guard=0
 while(start.some((v,i)=>v===re[i])&&guard++<200)start=cards()
 return {clues:shuffle(clues,next),key:re,start}
}
export function clueOK(c,a,b){
 let n=c[3]
 switch(c[2]){
  case'exact':return a-b===n
  case'span':return Math.abs(a-b)===n
  case'before':return a<b
  case'sum':return a+b+2===n
  case'parity':return (a&1)===n
  case'edge':return a===0||a===5
 }
 return false
}
export function postScore(cards,clues){
 const pos=Array(12)
 cards.forEach((v,i)=>pos[v]=i%6)
 return clues.map(c=>clueOK(c,pos[c[0]],pos[c[1]]))
}
export function clueText([a,b,k,n],format=v=>names[v][0]){
 const l=format(a),r=format(b)
 switch(k){
  case'exact':return n===0?l+' и '+r+' в одном столбце':(n<0?l:r)+' на '+Math.abs(n)+' левее, чем '+(n<0?r:l)
  case'span':return l+' и '+r+[' совпадают',' стоят рядом',' через один столбец',' через два столбца',' через три столбца',' по разным краям'][n]
  case'before':return l+' левее, чем '+r
  case'sum':return l+' + '+r+' дают № '+n
  case'parity':return l+' в '+(n?'чётном':'нечётном')+' столбце'
  case'edge':return l+' у края'
 }
}
export function postSites(place){
 place('letterpress',[-18.188,4.39,4.812],'Воздушная почта','mails',1.889,1)
 place('loftIn',[18.4,18.67,14.08],'Окно чердака','house',1.712,1)
 place('optics',[83.18,39.51,-35.43],'Фонарь маяка','lamp',2.23,1)
 roofPosts.forEach(([n,[x,y,z],ico],i)=>place('mailSlot'+i,[x,y+.85,z],'Почта · '+n,ico,1.84,1))
}
export const rollPost=()=>Math.floor(Math.random()*2147483647)
export function dispatch(seed=rollPost()){
 return {seed,board:postLayout(seed).start,crew:[],pencil:[],asks:0,hints:[],trials:0,
 sorted:false,delivery:Array(6).fill(''),handed:[],strikes:[],score:[],aces:0,moves:0,stars:0,partner:[],hops:0}
}

// True height and surface impact, with a lateral gust. A folded paper glider
// keeps lift under its nose even when the courier dives towards the roof.
const {min,max,sin,cos,sqrt,hypot}=Math
export const targetHeight=.891
export const boxAt=i=>{
 const [x,y,z]=roofPosts[i][1]
 return [x,y+targetHeight,z]
}
export function windNow(i,time){
 const t=time*.000972+i*42.13
 const yaw=i*5.281+sin(.64*t)*1.168
 const s=1.331+1.472*(.5+.5*sin(2.15*t))
 return [sin(yaw)*s,cos(yaw)*s]
}
export function arcAt(a,t){
 const {origin,v,wind}=a
 return [origin[0]+t*(v[0]+.5*t*wind[0]),origin[1]+t*(v[1]-4.622*t),origin[2]+t*(v[2]+.5*t*wind[1])]
}
export function letterArc(i,pos,yaw,pitch,time,passed=false){
 const wind=windNow(i,time)
 if(passed){wind[0]*=.28;wind[1]*=.28}
 const target=boxAt(i),origin=[pos[0]-.19*sin(yaw),pos[1]+.25,pos[2]-.19*cos(yaw)]
 const a=min(.083,max(-1.47,pitch))
 const angle=min(.767,a+.091+.608*(1+a/1.47)**1.53)
 const h=12.017*cos(angle),dy=12.017*sin(angle)
 const v=[-sin(yaw)*h,dy,-cos(yaw)*h]
 const arc={v,wind,origin}
 const y=origin[1]-target[1],dist=hypot(pos[0]-target[0],pos[2]-target[2])
 const duration=max(.045,(dy+sqrt(max(0,dy*dy+18.488*y)))/9.244)
 const point=arcAt(arc,duration),miss=hypot(point[0]-target[0],point[2]-target[2])
 const limit=passed?1.31:.965
 const issue=y<-.71?'Поднимитесь чуть выше корзины':dist<3.33?'Отойдите на три с половиной метра':dist>24?'Слишком далеко':duration>3.354?'Спуститесь чуть ниже':''
 return {...arc,time,i,duration,point,dist,miss,issue,hit:!issue&&miss<=limit&&Math.abs(point[1]-target[1])<.001}
}
export const progressOf=d=>d.delivery.filter(x=>x==='+').length
export function firstFree(d,p,all=false){
 let nearest=-1,limit=1e3
 for(let [i,id] of d.delivery.entries()){
   if(id&&!(all&&id!=='+'&&!d.crew.includes(id)))continue
   const [x,y,z]=roofPosts[i][1]
   let q=hypot(p[0]-x,p[1]-y,p[2]-z)
   if(q<limit){limit=q;nearest=i}
 }
 return nearest
}
export const slotsBy= (d,id)=>d.delivery.flatMap((held,i)=>held===id?[i]:[])
export const parcel=s=>progressOf(s.postal)>=6
