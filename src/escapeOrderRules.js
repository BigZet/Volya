import {activeAt,mod,series,shuffle,random32} from './escapeRules.js'
export const shopPosts=['phone','post','escapeFridge']
export const shopVisits=[...shopPosts,'bag']
export const num=8,lineIds=series(num),stampCells=series(num*num)
export const stampPos=i=>'АБВГДЕЖЗ'[i%num]+(Math.floor(i/num)+1)
export const stampAxis=(mode,i)=>lineIds.map(k=>mode==='row'?i*num+k:i+k*num)
export const stampCount=ink=>ink.filter(k=>k>0).length
export const store=()=>({
 digits:'',address:false,ink:stampCells.map(()=>0),sealed:false,stampReady:0,blots:0,
 call:0,speaking:0,failures:0,slow:false,cart:[],ok:[],mistakes:0,
 tray:Array(6).fill(null),packed:false
})
export const operator=(x,people)=>people<=1||activeAt(x,'phone')&&activeAt(x,'post')
export const grey=x=>Object.keys(x.stations).find(id=>x.stations[id]==='phone')
export const hasLabels=(x,n)=>n>=3&&activeAt(x,'escapeFridge')
export const motifs=[
 ['Конверт','ff81c3a5998581ff'],
 ['Почтовый голубь','070d0e1cf8fc7230'],
 ['Доставка','0f0f0f7f5fff6642'],
 ['Дом','183c7eff7e666666'],
 ['Первое перо','071f393f7e6c4080'],
 ['Магазин','ffaaaafe424e4afe'],
 ['Якорь','183c1818db7e3c18'],
 ['Зонт','183c7eff18185830'],
 ['Рыба','061fbdffbf1e0400'],
 ['Сердечко','66ffff7e3c180000'],
 ['Перо Бруно','060e1c3872e0c080'],
 ['Кошка','42e77e5a7e3c7e7f'],
 ['Пакет','183c24ff818199ff'],
 ['Утка','386c3ee07e7f3e1c'],
 ['Цветок','663c3c66181e7838'],
 ['Трамвай','7e667e5a7e3c6643'],
 ['Веточка','0303037f3e1c3870'],
 ['Сапог','0e0e0e0e3e7efffe'],
 ['Золотой ключ','1e33331f1c3870a0'],
 ['Часы','3c7edfdbddff7e3c']
]
export function runs(values){
 const counts=[]
 let length=0
 for(let i=0;i<=values.length;i++){
  if(values[i]===1)length++
  else if(length){counts.push(length);length=0}
 }
 return counts.length?counts:[0]
}
const menus=new Map()
for(let mask=0;mask<(1<<num);mask++){
 const row=lineIds.map(k=>mask>>k&1?1:-1)
 const str=runs(row).join(',')
 if(!menus.has(str))menus.set(str,[])
 menus.get(str).push(row)
}
export function scanLine(stamp,ink,axis,i){
 const indexes=stampAxis(axis,i)
 const prior=indexes.map(j=>ink[j])
 const count=stamp[axis][i],target=count.join(',')
 const possible=menus.get(target).filter(row=>row.every((v,k)=>!prior[k]||v===prior[k]))
 const ok=possible.length>0&&runs(prior).join(',')===target
 const certain=[]
 if(possible.length>0){
  for(let k of lineIds)if(!prior[k]&&possible.every(r=>r[k]===possible[0][k])){
   certain.push([indexes[k],possible[0][k]])
  }
 }
 return {ok,count,certain,possible:possible.length}
}
export function derive(stamp,ink=stampCells.map(()=>0)){
 const next=ink.slice(),history=[]
 let step=0
 for(;step<40;step++){
  let count=0
  for(const axis of ['row','column'])for(const i of lineIds){
   const r=scanLine(stamp,next,axis,i)
   if(!r.possible)return {ok:false,step,history}
   if(!r.certain.length)continue
   history.push({axis,i,moves:r.certain})
   for(const [j,v]of r.certain){next[j]=v;count++}
  }
  if(!count)break
 }
 return {ok:!next.includes(0),step,history,next}
}
export function imprint(index,turn=0,mirror=false){
 const [name,hex]=motifs[index],grid=stampCells.map(()=>-1)
 for(let i=0;i<64;i++){
  let x=i%8,y=Math.floor(i/8)
  if(mirror)x=7-x
  for(let j=0;j<turn;j++)[x,y]=[7-y,x]
  const set=(Number.parseInt(hex.slice(y*2,y*2+2),16)>>(7-x))&1
  grid[i]=set?1:-1
 }
 const clues=a=>lineIds.map(i=>runs(stampAxis(a,i).map(q=>grid[q])))
 return {name,grid,row:clues('row'),column:clues('column')}
}
export function postmark(seed){
 const rnd=random32(seed^140017),pool=series(motifs.length)
 return imprint(pool[Math.floor(rnd()*pool.length)],0,rnd()<.5)
}
export const sealCorrect=(stamp,ink)=>stamp.grid.every((v,i)=>(v===1)===(ink[i]===1))
export const clerk=x=>Object.keys(x.stations).find(id=>x.stations[id]==='post')
export const speaker=x=>Object.keys(x.stations).find(id=>x.stations[id]==='phone')

// One player follows the words, another closes the intercom on cat noises.
// These are timing windows for a silent speech puzzle, not audio samples.
export const phrase=[
 ['Добрый','вечер.','Да,','я','человек.'],
 ['Пакет','побольше.','Кот','уже','съел','свой.']
]
export function speech(seed,index,slow=false){
 const rnd=random32(seed^Math.imul(index+1,743191))
 const scale=slow?1.35:1
 const words=phrase[index]??phrase[0]
 const lead=880*scale
 let total=lead
 const speech=words.map((word,i)=>{
  const start=total
  const len=Math.round((390+rnd()*225+Math.min(6,word.length)*56)*scale)
  total+=len+Math.round((350+rnd()*250)*scale)
  return {word,start,end:start+len}
 })
 const sounds=['Мяу!','Мур-р','Мяу!','Фр-р','Мур-р']
 let noise=[]
 for(let i=0;i<words.length-1;i++){
  const center=(speech[i].end+speech[i+1].start)*.5,extra=(110+rnd()*117)*scale
  noise.push({word:sounds[i],start:center-extra-190*scale,end:center+extra+190*scale})
 }
 return {speech,noise,total:total+410*scale,scale}
}
export const hitWord=(segments,t)=>segments.some(q=>t>=q.start&&t<=q.end)
export const rhythmScore=({yes=0,lost=0,extra=0})=>Math.round(100*2*yes/Math.max(1,2*yes+lost+extra*1.52))
export const speechGoal=(x)=>x.shop.slow?55:71
export const speechOwners=(x,n)=>[speaker(x),...(n>1?[clerk(x)]:[])]

export const groceries=[
 ['Пышки',120,200,'donut','#a95a31'],['Сушки',80,150,'ring','#9f6521'],['Батон',70,350,'bread','#b27731'],
 ['Груши',130,450,'pear','#687b29'],['Яблоки',100,350,'apple','#ae432c'],['Бананы',140,500,'banana','#a48628'],
 ['Шпроты',150,150,'sprat','#226978'],['Горошек',100,400,'peas','#427747'],['Корюшка',180,200,'fish','#346788'],
 ['Салфетки',80,100,'tissue','#805b91'],['Шпагат',90,150,'twine','#896345'],['Мыло',60,100,'soap','#4b769e']
]
export const departments=['Выпечка','Фрукты','Консервы','Для дома']
export const goods=series(groceries.length),racks=series(4)
export const kind=id=>Math.floor(id/3)
export const prices=groceries.map(row=>row[1])
export const weights=groceries.map(row=>row[2])
export const names=groceries.map(row=>row[0])
export const countGoods=list=>racks.map(k=>list.filter(i=>kind(i)===k).length)
export function sums(list,deal){
 const saving=deal.pair.every(i=>list.includes(i))?deal.take:0
 return {amount:list.reduce((a,i)=>a+prices[i],0)-saving,mass:list.reduce((a,i)=>a+weights[i],0),saving,qty:countGoods(list)}
}
const basketCache=new Map()
export function orderOf(seed){
 if(basketCache.has(seed))return basketCache.get(seed)
 const rnd=random32(seed^3292037)
 const qty=shuffle([1,1,2,2],rnd)
 const deal={pair:[],take:30+Math.floor(3*rnd())*10}
 for(const cat of shuffle(racks,rnd).slice(0,2))deal.pair.push(cat*3+Math.floor(3*rnd()))
 let all=[[]]
 for(let cat of racks){
  const group=goods.filter(i=>kind(i)===cat)
  all=all.flatMap(list=>group.map(k=>list.concat(qty[cat]===1?[k]:group.filter(n=>n!==k))))
 }
 const matches=all.map(items=>({items,...sums(items,deal)}))
 const rank=b=>{
  let p=0,m=0,f=0
  for(let other of matches){
   if(b.amount===other.amount)p++
   if(b.mass===other.mass)m++
   if(b.mass===other.mass&&b.amount===other.amount)f++
  }
  return f===1?Math.min(p,m)*4+Math.abs(p-m)*.16+(b.saving?3.2:0):-999
 }
 const best=shuffle(matches,rnd).sort((a,b)=>rank(b)-rank(a))[0]
 const value={...best,deal,matches}
 if(basketCache.size>48)basketCache.delete(basketCache.keys().next().value)
 basketCache.set(seed,value)
 return value
}
export function correctOrder(order,list){
 if(list.length!==6||new Set(list).size!==6)return false
 const {amount,mass,qty}=sums(list,order.deal)
 return amount===order.amount&&mass===order.mass&&qty.every((v,i)=>order.qty[i]===v)
}
