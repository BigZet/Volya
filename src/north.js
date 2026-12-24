import {sites,rings} from './shared'
import {checkPlate,ingredientLabel} from './bazaarRules'
import {progressOf,roofPosts} from './postalRules'
import {toast} from './ui'
const copies={
   stamp:['foilNest','seller'],foil:['foilNest','seller'],bread:['crumbs','seller'],
   fish:['fishRod','monger'],button:['fetch','seller'],bait:['monger','seller'],nuts:['seller']
}
const vacant=(s,p)=>{
   const a=s.alley,left=a.coffer.map(c=>c.k)
   const bag={...(p?.bag||{})}
   const seek=[]
   let now=0
   for(let id of a.plan){
     const i=left.indexOf(id)
     if(i>=0)left.splice(i,1)
     else if(bag[id]){bag[id]--;now++}
     else seek.push(id)
   }
   const each=[...new Set(seek)]
   return {seek,now,owed:each.map(id=>ingredientLabel(id)+(seek.filter(k=>k===id).length>1?' ×2':'')).join(', '),ids:[...new Set(each.flatMap(k=>copies[k]))]}
}
export function loftInside(f){
 const {x,y,z}=f.p
 return z>14.196&&z<26.7&&x>11&&x<27&&y>16.6&&y<21.89
}
const weatherIds=s=>s.vanes.flatMap((yes,i)=>yes?[]:['vane'+i])
const doneFlags=s=>s.vanes.filter(Boolean).length
export function north(g){
 function objective(){
   const s=g.s
   if(s.zone!==1)return
   const a=s.alley,d=s.postal
   if(!a.loftKey){
     if(!a.market&&!a.plan.length)return ['След из чешуек','Кто взял письмо Бруно? Спросите у Алевтины на рыбном рынке.',['monger']]
     if(!checkPlate(a,a.plan))return ['Уговорить Маркизу','В кошачьем дворе на западе найдите хозяйку. Ей нужна сделка.',['boss']]
     const bill=vacant(s,g.stats)
     if(bill.now||!bill.seek.length)return ['Плата за ключ','Внесите товары у Маркизы. Когда всё собрано, заключите сделку.',['boss']]
     return ['Соберите выкуп','Осталось добыть · '+bill.owed+'. Подробности в J.',bill.ids]
   }
   if(progressOf(d)<6)return ['Помочь курьерам  ·  '+progressOf(d)+'/6','Все письма в пути. Подлетите к курьеру, он может передать вам письмо на F.',d.delivery.flatMap((id,i)=>id==='+'?[]:['mailSlot'+i])]
   if(!s.band){
     if(loftInside(g.flight))return ['Замки смотрителя  ·  '+s.attic.chapter+'/3','Откройте синий чемодан. Вдвоём можно управлять разными осями.',['loftBox']]
     return ['Тайник на чердаке',a.rooks?'Влетите в окно и найдите синий чемодан.':'Влетите в окно. Чтобы отвлечь ворону, один из вас может крикнуть в стороне на F.',['loftIn']]
   }
   if(doneFlags(s)<3)return ['Карта ветров  ·  '+doneFlags(s)+'/3','Сядьте на флюгер через E. Ловите вспышки, удерживая хвост по ветру.',weatherIds(s)]
   if(!s.beacon)return ['Фонарь маяка  ·  '+s.lamp.stage+'/3','Пульт у фонаря на самом верху. Поверните призмы и соедините лучи.',['optics']]
   if(s.rings<rings.length)return ['Над рекой  ·  '+s.rings+'/'+rings.length,'Пролетите сквозь очередное золотое кольцо. Кольцо восстанавливает силы пролетевшей птице.',[]]
   if(!s.reachedPort)return ['Зайцы на борту','«Заря» идёт на юг. Сядьте на площадку перед рубкой. Для точной посадки смотрите вниз и нажмите Z.',['underSail']]
   return [s.finished?'Вольная стая':'Курс на Старый сад','U · Перелёты. До отлёта можно остаться в городе и поиграть вместе.',[]]
 }
 function facts(arcs){
   const s=g.s,a=s.alley
   if(!a)return
   if(s.postal?.sorted)arcs.push(['Адресат выбыл','Бруно договорился с почтальоном. Отнесём письма друзьям по городу, тогда они снимут печати с его чемодана.'])
   if(a.market)arcs.push(['Свидетельница','Хозяйка рыбного ряда Алевтина узнала кольцо. Бруно оставил кошке корюшку и маленький латунный ключ.'])
   if(a.loftKey)arcs.push(['Кошачье слово','«Я его не тронула. Просил отдать ключ только своим. А какие вы свои, если рыбёшки на всех не хватит?» Маркиза вручила ключ и указала на чердак.'])
   if(s.postal&&progressOf(s.postal)===6)arcs.push(['Шесть ответов','Почтальон поднял все шесть защёлок. Путь к чердаку лежит через слуховое окно.'])
   if(s.band)arcs.push(['Кольцо № 17','На карте следы лап и три маленьких креста. Шторм сбил флюгеры на почтамте, отеле и обсерватории. Восстановим курс — сможем запустить фонарь маяка.'])
   if(s.beacon)arcs.push(['Один долгий','Три коротких вспышки и одна длинная. Мы принялись считать, а в небе уже проступили кольца. На стекле у фонаря Бруно выцарапал водопад и две горы.'])
   if(s.reachedPort)arcs.push(['Рейс МРС-17','Стая забралась в ящик из-под лимонов. На борту «Зари» пахло морем и котлетами. В ночной вахте капитан рассказал про заповедник, где Бруно ждёт своих.'])
 }
 function journal(path){
   const s=g.s,a=s.alley,d=s.postal,n=progressOf(d)
   path.section('Письма с крыш','Дело Бруно')
   path('Сортировочная','mails','Разложите письма и марки на почтамте. Сравните подсказки стаи.',d.sorted,['letterpress'])
   const here=d.delivery.indexOf(g.id)
   path('Почтовый маршрут  ·  '+n+'/6','send','Y — выдача писем. Удерживайте E в воздухе, учтите ветер. Отпустите, когда прицел станет зелёным. F передаёт письмо.',n===6,here<0?['letterpress']:['mailSlot'+here])
   path('Куда ведут следы','newspaper','Прочитайте объявления на остановке и на рынке. У Алевтины можно купить и продать рыбу.',a.market,['notice','marketWall','monger'])
   const q=vacant(s,g.stats),ready=checkPlate(a,a.plan)
   path('Весы Маркизы','cat',a.loftKey?'Договор в силе. Все дворовые коты перестали охотиться на стаю.':ready?'Ваша доля в рюкзаке · '+q.now+'. '+(q.seek.length?'Найдите ещё · '+q.owed+'. ':'')+'Вернитесь к весам и внесите вклад.':'Взвесьте пять товаров, включая рыбу. Сначала договоритесь с кошкой о цене, затем собирайте товары вместе.',a.loftKey,['boss',...q.ids])
   path('Чемодан на чердаке  ·  '+s.attic.chapter+'/3','key-round','Нужны ответы на шесть писем и ключ от Маркизы. Вход через окно со стороны канала. Осторожно, вороны!',s.band,[loftInside(g.flight)?'loftBox':'loftIn','loftBox'])
   path('Флюгеры  ·  '+doneFlags(s)+'/3','wind','Карта на дне чемодана подскажет, куда лететь. Удерживайте курс, второй игрок ловит порывы.',doneFlags(s)>=3,weatherIds(s))
   path('Свет над Невой  ·  '+s.lamp.stage+'/3','lamp','Поднимитесь к пульту возле фонаря маяка. У некоторых призм общая ось.',s.beacon,['optics'])
   path('За горизонт  ·  '+s.rings+'/5','route','Направляйтесь по лучу. Проходите кольца по очереди. Над последним виден южный причал.',s.rings===5,[])
   path('Борт МРС-17','ship','За маяком стоит траулер. Сядьте на носовую палубу и нажмите U. Перелёт можно отложить.',s.reachedPort,['underSail'])
   path.section('Во дворах и на пирсе','Добыча')
   path('Первый улов','fish','Удочка лежит на пирсе. Друг может подхватить подсак или успокоить рыбу голосом.',a.fishList?.some(i=>i<6),['fishRod'])
   path('Тихий налёт','wheat','Голуби иногда отворачиваются все разом. Займите место у кормушки и ловите момент. Добыча — сухарики.',!!a.bread,['crumbs'])
   path('Кубок Пончика','dog','Броски в мишени во дворе. Отвлекайте собаку и делайте передачи, чтобы выиграть пуговицы.',a.befriend,['fetch'])
   path('Тайник Клары','bird','Отдайте сухарики или отвлеките ворону. В гнезде она прячет марки и фольгу.',!!a.shiny,['foilNest'])
   path('Птичья лавка','store','На первом этаже под вашим балконом торгуют кормом, шляпами и всем, чего недостаёт на весах.',!!a.purchases,['seller'])
   path('Дела синдиката','handshake','После перемирия можно обменять две марки и два кусочка фольги на мир с воронами.',!!a.rooks,['boss'])
   path.section('Прогулки по городу','В свободное время')
   path('Капитан и его попугай','ship-wheel','У рыбного рынка стоит старый знакомый. Подлетите к свободному плечу и сядьте на него через Z.',false,['onShoulder'])
   path('Гонки без крыльев','bike','На скейте заходите на рампу, подпрыгните и нажмите E. Рядом есть радиомашинка для слалома. Сесть на Z.',false,['boardPark','miniCar'])
   path('Последний рейс','bus','Догоните автобус № 17 и сядьте на крышу. Компостируйте билет на каждой остановке. На такси тоже можно сесть.',false,['busPier'])
   path('Две качели','move-vertical','Наберите высоту в противофазе с другом. Пробел запускает птицу с качелей.',false,['doubleSwing'])
 }
 function places(point){
    if(g.s.zone!==1)return
    for(let id of ['seller','monger','foilNest','onShoulder','miniCar','fountain']){
      const o=sites[id]
      point(id,o.pos,o.title,o.icon,id==='seller'||id==='monger'?1:2)
    }
    const s=g.s
    point('underSail',sites.underSail.pos,'МРС-17 «Заря»','ship',0)
    if(s.beacon&&rings[s.rings])point('ring',rings[s.rings],'Кольцо '+(1+s.rings),'circle-dot',-1,'Курс на заповедник')
    if(s.postal.sorted&&progressOf(s.postal)<6)roofPosts.forEach(([name,pos,icon],i)=>{
      if(s.postal.delivery[i]!=='+')point('mailSlot'+i,sites['mailSlot'+i].pos,'Почта · '+name,icon,0,'Корзина на крыше')
    })
 }
 function ready(){
    if(g.s.zone===1&&!g.s.postal.sorted&&!g.s.legacyWin)toast('Дело Бруно · J для заданий, M для карты, U для перелётов.','map',5300)
 }
 function hide(id){
    if(g.s.zone!==1)return
    if(id.startsWith('vane')&&!g.s.band&&!g.track?.includes(id))return true
    if(id==='ration')return true
 }
 return {places,facts,journal,objective,ready,hide,busy:()=>false}
}
