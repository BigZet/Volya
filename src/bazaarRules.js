import {items} from './progression.js'

export const shelf={14:32,15:47,16:63,17:75}
export const shops=['seller','monger','boss']
export const titleBoard={
 seller:['Птичья лавка','Лиза','Гости из парадной! Вчера у меня тут кто-то пытался купить три трамвайных билета за пуговицу.','shopping-basket'],
 monger:['Рыбный ряд','Алевтина','Свежая корюшка! Две на весах, третья у кота под прилавком.','fish'],
 boss:['У Маркизы','Маркиза','У нас в синдикате нет денег. У нас есть свежая рыба и чёткие правила.','cat']
}
export const priceList={
  seller:[
    ['nuts',1,3,'Порция на длинный перелёт. Восстанавливает 45% сытости.'],
    ['bait',3,5,'Местные рыбы любят, когда наживка щекочет нос.'],
    ['bread',2,8,'Для ворон и для рыбы. Сам бы съел.'],
    ['foil',1,6,'Дороже серебра, если спросить ворону.'],
    ['stamp',1,9,'С парусником. Годится для воздушной почты.'],
    ['button',1,17,'Латунь. Точь-в-точь как на форменной фуражке.'],
    ['foil',-2,5,'Обменяю на ракушки.'],
    ['button',-1,9,'Нашёл у собаки? Покупаю.']
  ],
  monger:[
    ['fish',-1,9,'За каждый улов плачу сразу.'],
    ['fish',-3,31,'На уху для всей команды.'],
    ['fish',1,16,'Свежая рыба для котов за каналом.'],
    ['bait',5,7,'На долгий вечер у воды.'],
    ['bread',-2,5,'Подкормим голубей за углом.']
  ],
  boss:[
    ['button',-1,10,'Лучшее украшение для короны.'],
    ['stamp',-1,5,'Письма мышам сами не отправятся.'],
    ['foil',-3,10,'Вороны платят втридорога.'],
    ['fish',-2,21,'Сегодня ужин будет поздним.']
  ]
}
// Each pair is a weight and a reputation value on the small brass balance.
export const stock={
 fish:[4,7],bread:[2,1],button:[6,4],foil:[1,5],stamp:[1,3],bait:[3,2],nuts:[2,6]
}
export const goods=Object.keys(stock)
export const catPlans=[
 ['fish','fish','bait','foil','bread'],
 ['fish','button','bait','bait','stamp'],
 ['fish','button','bread','bait','foil'],
 ['fish','fish','foil','bread','stamp'],
 ['fish','stamp','foil','bait','nuts']
]
export function countPlate(ids){
 let heft=0,value=0
 for(let k of ids){
   const q=stock[k]
   if(!q)continue
   heft+=q[0];value+=q[1]
 }
 return {heft,value,n:ids.length,fish:ids.includes('fish'),unique:new Set(ids).size}
}
export function contract(a){
 const plan=catPlans[(a.paper||0)%catPlans.length]
 return countPlate(plan)
}
export function checkPlate(a,plate){
 const q=countPlate(plate),ref=contract(a)
 return q.fish&&q.n===5&&q.heft===ref.heft&&q.value===ref.value&&q.unique===ref.unique
}
export function dealOptions(a){
 const found=[]
 function walk(v,previous){
  if(v.length===5){if(checkPlate(a,v))found.push(v);return}
  for(let i=previous;i<goods.length;i++)walk([...v,goods[i]],i)
 }
 walk(['fish'],0)
 return found
}
export const payouts=[
 ['Ключ к чердаку','key-round','Маркиза приносит ключ от синего чемодана. Коты перестают гоняться за птицами.'],
 ['Договор с воронами','bird','Стая отдаёт две марки и две блестяшки. Вороны больше вас не трогают.'],
 ['Шкатулка Шпрота','shell','Отдайте две пуговицы и рыбу за 38 ракушек.']
]
export const tributes=[[],['stamp','stamp','foil','foil'],['button','button','fish']]
export const ingredientLabel=id=>items[id]?.[0]||'Предмет'
