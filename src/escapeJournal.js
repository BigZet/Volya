import {partIds} from './shared'
import {balconyHint} from './escapeBalcony'
import {shaftHint} from './escapeShaft'
import {courierHint} from './escapeDelivery'

const paths={balcony:'Балкон',shaft:'Тайный ход',courier:'Сумка курьера'}
export function pickRoute(ctx){
 const {x,g,local}=ctx
 for(const [id,title]of Object.entries(paths)){
  if(g.track?.length&&g.trackName===title)return id
 }
 return x.branch||local.route||(g.b===3?'courier':[4,5].includes(g.b)?'shaft':'balcony')
}
export function objective(ctx){
 const route=pickRoute(ctx)
 if(route==='balcony')return balconyHint(ctx)
 if(route==='shaft')return shaftHint(ctx)
 return courierHint(ctx)
}
export function journal(ctx,path){
 const {s,x,n}=ctx
 if(!x)return
 const intro=[
  ['1. Огоньки над каналом','telescope',x.count===3?'Три замера записаны в журнале трубы.':'Труба на лоджии. Найдено огоньков · '+x.count+'/3.',x.count===3,['escapeScope']],
  ['2. Карта в кабинете','map-pinned',x.decoded?'Путь над городом восстановлен. След ведёт в спальню.':n>2?'Один ставит знаки на компьютере. Остальные передают замеры из трубы и часов.':n>1?'Один снимает замеры на лоджии, второй ставит три знака на карте компьютера.':'Сверьте столбцы «От поста» и «Далее» с замерами. В каждом квартале один шаг.',x.decoded,['escapePC',...(n>1?['escapeScope']:[])]],
  ['3. Тайник в будильнике','alarm-clock',x.ready?'Посылка на имя Бруно. Возле кровати можно перечитать записку.':n===1?'У кровати часы с тремя заводными валами. Первым делом разберитесь с картой.':'После карты займите посты у часов и компьютера. Третьему игроку пригодится труба.',x.ready,['escapeClock',...(x.decoded&&!x.ready&&n>1?['escapePC',...(n>2?['escapeScope']:[])]:[])]]
 ]
 const narrative=intro
 if(!x.ready)for(const line of narrative)path(...line)
 const vent=x.duct,shop=x.shop
 const routes={
  balcony:['wind','Поднимите раму тросами. Латунную ручку стережёт кот.',s.window,['remote','window','panel'],balconyHint],
  shaft:['fan','Какаду и Газовый ара могут снять решётку на кухне. Понадобится штурман.',s.vent,['vent','escapeWash'],shaftHint],
  courier:['shopping-bag','Узнайте адрес у входной двери. Голос жако поможет заказать доставку.',!!shop?.packed,['post','phone'],courierHint]
 }
 const active=pickRoute(ctx)
 if(x.ready)for(let id of [active,...Object.keys(routes).filter(name=>name!==active)]){
  const [icon,teaser,done,first,fn]=routes[id]
  const hint=x.ready&&fn(ctx)
  const info=hint?hint[0].replace(/([^.!?…])$/,'$1.')+' '+hint[1]:teaser
  path(paths[id],icon,info,done,hint?.[2]||first)
 }
 if(x.ready){
  const pending=Object.keys(routes).filter(id=>!routes[id][2])
  const next=routes[pending.includes(active)?active:pending[0]]
  const check=next?next[4](ctx)?.[2]||next[3]:['escapeClock']
  path('Билет № 17','book-image',!next?'Сувенир с именами стаи ищите в альбоме на N. Копию можно получить у будильника.':'Откройте все три выхода в одной комнате. На билете будут имена всей стаи. Уже открыто · '+(3-pending.length)+'/3.',!next,check)
 }
 const parts=partIds.filter(id=>!s.parts.includes(id))
 const f=x.forge
 path('Газовый ара','wrench',s.secret?'Ключ заговорил. Оба окраса доступны в меню на B.':
  parts.length?'Принесено деталей · '+s.parts.length+'/3. Подхватите деталь на E, затем положите на верстак той же клавишей.':
  f?.fixed?'Ключ собран. Испытайте захват на трёх гайках · '+f.bolt+'/3.':'Все детали на месте. Расшифруйте пробы Бруно и установите шайбы.',s.secret,[...parts,'bench'])
 const cells=x.film?.done||0
 path('Диафильм Бруно','film',cells===4?'Четыре кадра проявились. «Квакуша» уже в примерочной.':'Включите проектор над пластинками в кабинете. Садитесь на жёрдочки и ловите тени. Кадры · '+cells+'/4.',cells===4,['escapeFilm'])
 const scores=x.platter
 let best=scores?Math.max(...scores.personal,...scores.together):0
 path('Дискотека в кастрюле','disc-3',best?'Рекорд стола · '+best+' очков. Проверьте меню на другой скорости.':'Диджей запускает еду с пластинки. Повар ловит в кастрюлю. Доступна тренировка за двоих.',best>0,['radio','pot'])
 if(vent?.ties){
  const count=vent.mail?.count||0
  path('Письма под крышей','mail',count===3?'Пневмопочта снова в строю. Архив хранится у стиральной машины.':s.vent?'Откройте архив у стиральной машины. Доставлено писем · '+count+'/3.':'В шахте работает мышиная канцелярия. Ищите маленькие окна. Доставлено · '+count+'/3.',count===3,[s.vent?'escapeWash':'vent'])
 }
 if(x.ready)path('Записка Бруно','mail-open','Посылка на имя Бруно, городская почта. Перечитать можно у будильника.',true,['escapeClock'])
}
