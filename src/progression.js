export const skills=[
 ['wing','Второе дыхание','Взмах и разгон тратят на 12% меньше сил.','wind'],
 ['turn','Вираж','Поворачиваете в полёте на 9% быстрее.','rotate-ccw'],
 ['grip','Цепкие лапки','Точная посадка доступна на 12% дальше.','tree-deciduous'],
 ['voice','Перезвон','Способность восстанавливается на 12% быстрее.','audio-lines'],
 ['meal','Запасливый','Еды хватает на 15% дольше. Дополнительная порция в запасе.','wheat'],
 ['guard','Острый глаз','На 20% раньше замечаете опасность и получаете передышку после погони.','scan-eye']
]
export const items={
 nuts:['Порция корма','wheat'],fish:['Свежая рыба','fish'],bread:['Сухарики','croissant'],
 foil:['Фольга','sparkles'],bait:['Наживка','worm'],stamp:['Марка','ticket'],button:['Пуговица','circle-dot'],
}
export const maxLevel=skills.length*3+1
export const threshold=level=>(level-1)*(58+(level-2)*9)
export function levelOf(xp){
 let n=1
 while(n<maxLevel&&xp>=threshold(n+1))n++
 return n
}
export const ranks=['Птенец','Первый вылет','Сосед по крыше','Вольный пилот','Знаток дворов','Капитан стаи','Гроза котов','Легенда неба']
export const rankName=l=>ranks[Math.min(ranks.length-1,Math.floor((l-1)*.437))]
export const points=p=>levelOf(p.xp)-1-Object.values(p.skills).reduce((a,b)=>a+b,0)
export const capacity=p=>3+(p.skills.meal||0)
export function newProfile(){
 return {xp:0,shells:12,food:100,skills:{},bag:{nuts:2,bait:3,foil:1},flown:0,played:0,perches:0,
  catches:0,best:{},seen:[],log:[],helped:0}
}
export function summary(p){
 const {xp,shells,food,skills,bag,flown,played,perches,catches,best,log,helped}=p
 return {xp,shells,food:Math.ceil(food),skills,bag,flown:Math.trunc(flown),played:Math.trunc(played),perches,catches,best,log,helped}
}
export const milestones=[
 ['door','Первая лазейка',s=>s.open,38,5],
 ['power','Под током',s=>s.power,39,5],
 ['courier','Клювом в доставку',s=>s.delivery,66,8],
 ['window','На сквозняке',s=>s.window,45,7],
 ['shaft','Тише воздуха',s=>s.vent,54,7],
 ['wrench','Газовый ара',s=>s.secret,100,14],
 ['home','Большой мир',s=>s.zone===1,64,8],
 ['plumes','Золото над крышами',s=>s.plumes.length>=3,110,16],
 ['fruit','Тропический завтрак',s=>s.fruits.length>=3,84,9],
 ['forest','Сквозь листву',s=>s.zone===2,80,10],
 ['final','С возвращением!',s=>s.finished,220,30]
]
