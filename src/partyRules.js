// Shared descriptions and limits. The host only accepts known option keys.
import {clamp,dist,getCourse,tracks} from './partyTracks.js'
export const habitats=['Квартира','Петербург','Тропики']
export const cageLocked=s=>s.zone===0&&!s.open
export const gameColors=['#ffd261','#6feed3','#ff9779','#96c3ff','#f696e9','#c5eb6f']
const modes=[
 ['spoons','Кто свистнул?','scan-search','#ffcd8e','Вычислите сороку','У ложки на E поймайте стрелку в секторе. Донесите улику до чашки и бросьте на ЛКМ. На F поставьте рамку для проверки чужой ложки. Среди 3–6 игроков один может подделать след. Найдите его по печатям в досье на Tab.',
  [['roster','Подозреваемые',['Тайная роль','Свидетели']],['length','Дела',['Одно','Три']],['hard','Ритм',['Обычный','Спешка']]]],
 ['vault','Банк сухарей','key-round','#8adccd','Один рычаг на всех','Каждый видит только свои стенки. Орехи катятся вместе до упора. Укажите общий наклон на WASD или примите ход друга пробелом. Все орехи должны оказаться в замках одновременно.',
  [['length','Хранилище',['Три сейфа','Шесть сейфов']],['hard','Механизм',['Простой','Хитрый']],['glass','Чертежи',['Раздельно','Общие']]]],
 ['cake','Торт на вынос','chef-hat','#ffa4b6','Не уроните торт!','Несите поднос на D. Пробел поднимает ваш край, S опускает. Если торт съехал, подхватите его на F. Подведите верх торта к украшению, замрите и несите к блюду.',
  [['order','Первый заказ',['Вишня','Селёдка','Свадьба']],['length','Смена',['Один заказ','Все три']],['hard','Поднос',['Обычный','Скользкий']]]],
 ['paw','Тихо, кот!','cat','#ffbe82','Пока кот не видит','У золотого кольца нажмите E и тяните влево. Друг может отвлечь кота на F из-под крыши. На красной кнопке вызовите лапу и отбегите. За дверью потяните второе кольцо, если кто-то отстал.',
  [['length','Мастерские',['Три','Шесть']],['hard','Кот',['Соня','Ловкач']],['mix','Порядок',['По порядку','Вразброс']]]],
 ['race','Гонки','flag','#ffcb55','Кто первым пройдёт все ворота?','Летите через золотые кольца. В центре каждого можно поймать ускорение. В одиночку попробуйте обогнать золотую искру и улучшить свой рекорд.',
  [['route','Маршрут','course'],['reverse','Направление',['По трассе','Обратно']],['hard','Размер ворот',['Обычные','Узкие']]]],
 ['hide','Прятки','eye-off','#8cedba','Станьте частью пейзажа','Подберите окраску на B или скопируйте цвет предмета на Q. Водящий ищет по голосам и ловит взглядом. В одиночку найдите спрятавшихся птиц.',
  [['rounds','Кто водит',['Автор игры','По очереди']],['hard','Время на поиски',['90 секунд','2 минуты']]]],
 ['battle','Воздушный бой','crosshair','#ff9678','Семечки вместо патронов','Попадайте в соперников на лету. У каждого три сердечка. Перезаряжайте семечки вовремя, уворачивайтесь и перехватывайте угощение в центре арены.',
  [['hard','Соперники',['Стая и боты','Только стая']],['length','Длительность',['90 секунд','3 минуты']]]],
 ['relay','Эстафета','send','#79e7f6','Успейте доставить письмо','Почта выпускает в рейс одно письмо. Ведите напарника по трассе и передавайте конверт в воздухе у почтовых ворот. В одиночку надо бросить его в мишень.',
  [['route','Маршрут','course'],['reverse','Направление',['По трассе','Обратно']],['catch','Передача',['В лапы','На реакцию']]]],
 ['swarm','Налёт','shield-check','#a5c8ff','Отстоим последний сухарик!','Кошачья банда летит за сухариками на воздушных шарах. Лопайте шары до подхода к корзинке. Перезаряжайтесь по очереди и прикрывайте друг друга.',
  [['hard','Уровень',['Налёт','Нашествие']]]],
 ['nut','Горячий орех','bean','#ffe382','Главное — вовремя отдать','Передавайте орех касанием или броском. У кого он остался после звонка, тот теряет жизнь. С каждым раундом времени всё меньше. Выбыли? Перехватите бросок, чтобы вернуться.',
  [['lives','Запас жизней',['Две','Три']]]],
 ['peak','Царь антенны','crown','#ffb781','Удержитесь на вершине','Займите почётную жёрдочку и сдувайте конкурентов направленным взмахом. Сразу две птицы не получат ни одного очка.',
  [['length','Длительность',['90 секунд','3 минуты']]]],
 ['echo','Повторяй за мной','audio-lines','#e5a4ff','Стая разучивает танец','Запомните жесты, повторите по порядку и прибавьте своё движение. Пока остальные любуются танцем, цепочка становится всё длиннее.',
  [['hard','Темп',['Вразвалочку','Вприпрыжку']],['plan','Ответы',['Хором','По очереди']]]],
 ['wires','Земля — лава','zap','#c4eb76','Садитесь точно на метку','Пробел даёт один взмах. На подлёте зажмите Z, чтобы сесть. Ждите жёлтый свет. В связке помогайте другим взмахами и собирайтесь на голубых жёрдочках.',
  [['hard','Взмахи',['С запасом','Строго по счёту']],['reverse','Направление',['Вперёд','Обратно']],['sync','Зачёт',['Кто быстрее','В связке']]]],
 ['radar','Слепой рейс','radar','#83dee3','Вижу цель, веду стаю','Диспетчер знает знак, пилоты видят цвет. Передавайте цвет по рации на F, чтобы найти верный код. В одиночку ориентируйтесь по вспышкам радара.',
  [['route','Маршрут','course'],['reverse','Направление',['По трассе','Обратно']]]],
 ['lens','Фотоохота','camera','#ffa4cf','Ловите птиц в объектив','Снимайте птиц для обложки. Меняйте зум, совмещайте птицу с рамкой и ловите нужный жест. В команде позируйте по очереди. Лучший кадр останется в вашем альбоме на N.',
  [['length','Сюжеты',['Шесть','Двенадцать']],['pvp','Режим',['По очереди','Фотоконкурс']]]]
]
export const catalog=modes.map(([id,name,icon,tone,headline,rules,settings])=>({id,name,icon,tone,headline,rules,settings}))
export const gameName=id=>catalog.find(x=>x.id===id)
export const trackGame=id=>['race','relay','radar'].includes(id)
export const teamGame=id=>['relay','radar','echo','swarm','paw','cake','vault'].includes(id)
export const stageGame=id=>['echo','paw','cake','vault'].includes(id)
export const spoonGames=['paw','cake','vault']
export const partyCategory=(id,filter)=>filter==='team'?teamGame(id)||['lens','wires','spoons'].includes(id):filter==='score'?!teamGame(id):true
export function partyNext(m){
 const done=m.g.hats?.includes(19)?spoonGames:m.stamps||[]
 const start=spoonGames.indexOf(m.selected)
 for(let k=1;k<=spoonGames.length;k++){
  const game=spoonGames[(start+k)%spoonGames.length]
  if(!done.includes(game))return game
 }
 return ''
}
export function cleanChoice(mode,args={}){
 const out={}
 for(let [key,_,values]of gameName(mode)?.settings||[]){
  let v=args?.[key],n=values==='course'?tracks[0].length:values.length
  out[key]=Number.isInteger(v)&&v>=0&&v<n?v:0
 }
 return out
}
const singleSetting={relay:'catch',hide:'rounds',lens:'pvp',echo:'plan',wires:'sync',vault:'glass',spoons:'roster'}
export const teamSetting=(mode,key)=>singleSetting[mode]===key
export function forOne(mode,opt){
 const key=singleSetting[mode]
 if(key)opt[key]=mode==='spoons'?1:0
 return opt
}
export const trackFor=a=>getCourse(a.zone,a.opt.route||0,!!a.opt.reverse,!!(a.mode==='race'&&a.opt.hard))
export function recordKey(a){
 const opt=cleanChoice(a.mode,a.opt)
 if(a.mode==='relay'&&!opt.catch)delete opt.catch
 return 'party:'+a.mode+':'+a.zone+':'+Object.values(opt).join('.')
}
export const timeRace=id=>trackGame(id)||id==='wires'
export function timeText(ms,parts=true){
 const cs=Math.floor(Math.max(0,ms)/10)
 return Math.floor(cs/6000)+':'+String(Math.floor(cs/100)%60).padStart(2,'0')+(parts?','+String(cs%100).padStart(2,'0'):'')
}
export function distanceText(d){
 return d<.98?Math.round(d*100)+' см':(d<10?d.toFixed(1).replace('.',','):Math.round(d))+' м'
}
export const formatValue=(id,x)=>timeRace(id)?timeText(x):id==='peak'?(x*.1).toFixed(1).replace('.',',')+' с':String(x)
export const colors={live:'#ffce57',bad:'#ff826b',good:'#7ff6c9'}
export const names=['Фисташка','Крендель','Глаша','Фунтик','Капитан Плюх','Корица']
export function taggedName(a,id){return a.members.find(x=>x.id===id)?.name||'Птица'}
export function playerSort(a){
 return a.members.slice().sort((x,y)=>{
  if(timeRace(a.mode))return (x.time||1e10)-(y.time||1e10)||y.score-x.score||x.penalty-y.penalty||x.place-y.place
  return y.score-x.score||x.place-y.place
 })
}
export const blink=(ms,period)=>.5+.5*Math.sin(ms*2*Math.PI/period)
export const publicBird={height:[.318,.26,.204,.289,.31,.292]}
export const activitySeconds=(opt)=>opt.length?180:90
export const inPlay=a=>!!a&&['ready','live','gap'].includes(a.phase)
export const titleChoice=(a,full=false)=>{
 if(trackGame(a.mode)){
  const t=tracks[a.zone][a.opt.route]
  return t.name+(a.opt.reverse?' · Обратно':'')+(a.mode==='race'&&a.opt.hard?' · Узкие ворота':'')+(a.mode==='relay'&&a.opt.catch?' · На реакцию':'')
 }
 const one=a.phase!=='lobby'&&a.members?.filter(x=>!x.bot).length===1
 return gameName(a.mode).settings.filter(([key])=>!(one&&teamSetting(a.mode,key))).map(([key,_,options])=>{
  if(a.mode==='hide'&&key==='hard'&&one)return a.opt.hard?'4 птицы · 2 минуты':'3 птицы · 90 секунд'
  if(a.mode==='battle'&&key==='hard'&&one)return a.opt.hard?'Один бот':'Два бота'
  return options[a.opt[key]]
 }).join(full?'  ·  ':' · ')
}
