import {I,K,safe,$,action,small,plate,row,pair,tag,text,subhead,status,tabs,tab,track,shell,helpLevel,data,postNames,step} from './escapeUI'
import {activeAt} from './escapeRules.js'
import {shopPosts,departments,prices,weights,goods,orderOf,hasLabels,operator,kind,countGoods,names,sums,correctOrder,groceries,racks} from './escapeOrderRules.js'
import {snack} from './escapeFoodArt'

export function fridgeIntro(ctx){
 const {x,g,s,n}=ctx
 const phase=x.shop?.sealed
 return shell(ctx,{
  title:'Магниты держат вес',kicker:'Кухня · список покупок',ico:'refrigerator',
  body:pair(
   `<article class="esMailPaper">
    <div class="esMailSeal">17 / Б</div>
    <div class="esMailTo">На всякий случай</div>
    <p>Если отправляешься с курьером, добейся большой сумки. Слишком лёгкий заказ приедет в пакете, а тяжёлый принесут вдвоём.</p>
    <div class="esMailFrom">Б.</div>
   </article>`,
   text('На кухне есть вес продуктов. Они пригодятся при заказе. На телефоне выберите продукты, у открытки сверьте чек, а здесь посмотрите на массу.')+
   (n>=3?status('В большой стае это отдельный пост. После звонка здесь появится ведомость.','users-round','ready'):'')+
   (!s.addressKnown?track('Узнать адрес',['post'],'mail'):track('К телефону',['phone'],'phone-call'))
  ),stations:shopPosts,footer:'Вес на упаковке указан в граммах'
 })
}
const money=v=>v+' ₽',grams=v=>v+' г'
const label=v=>names[v]
function tile(ctx,i,phone,showWeight){
 const {x,g,n}=ctx,o=x.shop
 const chosen=o.cart.includes(i),ring=o.ring
 const marked=ring&&ring.id===i&&ring.until>g.now()
 const cost=phone?money(prices[i]):''
 const mass=showWeight?grams(weights[i]):''
 const amount=[cost,mass].filter(Boolean).join(' · ')||departments[kind(i)]
 return `<button type="button" class="esItem ${chosen?'inCart':''} ${marked?'circled':''}" data-do="escape.${phone?'cart':'circle'}.${i}" style="--item:${groceries[i][4]}" aria-pressed="${chosen}" title="${phone?chosen?'Убрать':'В корзину':'Указать напарнику'} · ${label(i)}">
  <span class="esItemImage">${snack(i)}</span>
  <div><b>${label(i)}</b><small>${amount}</small></div>
  <i>${chosen?I('check',13):i+1}</i>
 </button>`
}
function visual(ctx,order,phone,showWeight){
 const {id,x}=ctx
 const pos=id==='escapeFridge'?'Вес на этикетке':phone?'У дома · доставка':'Список на обороте'
 return `<div class="esProductCatalog">
  <div class="esDraftTitle"><span>${I(phone?'shopping-basket':'clipboard-list',16)}${pos}</span><span>${x.shop.cart.length} / 6</span></div>
  <div class="esProductGrid">${goods.map(i=>tile(ctx,i,phone,showWeight)).join('')}</div>
 </div>`
}
function total(name,v,target,measure){
 const d=target-v,label=d===0?'В точку':(d<0?'−':'+')+Math.abs(d)
 return `<div class="esCheckTotal ${d===0?'met':d<0?'over':''}">
  <small>${name}</small><b>${v} / ${target} ${measure}</b><em>${label}</em>
 </div>`
}
function receipt(ctx,order,showPrice,showWeight,showGroups){
 const o=ctx.x.shop,a=sums(o.cart,order.deal)
 const goals=racks.map(i=>`<span class="${a.qty[i]===order.qty[i]?'met':a.qty[i]>order.qty[i]?'over':''}">${departments[i]}<b>${a.qty[i]}/${order.qty[i]}</b></span>`).join('')
 const coupon=order.deal.pair.map(label).join(' + ')
 return `<section class="esBill">
  ${showGroups?`<div class="esBillGoals">${goals}</div>`:''}
  ${showPrice?total('Чек',a.amount,order.amount,'₽'):''}
  ${showWeight?total('Масса',a.mass,order.mass,'г'):''}
  ${showPrice?`<div class="esPromo ${a.saving?'used':''}">${I('badge-minus',16)}<span>${coupon} · −${order.deal.take} ₽${a.saving?' уже в чеке':''}</span></div>`:''}
 </section>`
}
export function cartPanel(ctx){
 const {x,n,g,id}=ctx,solo=n===1,o=x.shop
 const worker=id==='phone',labeler=id==='escapeFridge',post=id==='post',hasThird=hasLabels(x,n)
 const showPrice=worker,showWeight=solo||labeler||post&&!hasThird,showGroups=solo||post
 const order=orderOf(x.seed)
 const seats=hasThird?shopPosts:shopPosts.slice(0,2)
 const signed=o.ok.includes(id),needs=seats.includes(id)||solo&&worker
 const together=operator(x,n)
 const words=worker?solo?'Выберите <b>шесть товаров</b>. Должны точно совпасть рубли, граммы и количества в каждой группе.':'Наберите <b>шесть товаров</b> на сумму по чеку. Уточните у друга вес и сколько товаров брать из каждой группы.':
  labeler?'Сверьте вес. Должен совпасть до грамма. Нажмите на товар, чтобы предложить его жако.':
  'Сверьте, сколько товаров из каждого ряда нужно купить. Нажмите на товар, чтобы подсветить его на телефоне.'
 const support=labeler&&!hasThird?text('Вдвоём вес виден у открытки. Для подтверждения нужен второй игрок у двери.')+track('К открытке',['post'],'mail'):
  !together?status(worker?'Не хватает напарника у открытки.':'Покупки выбирает жако у телефона.','users-round'):''
 const note=worker?money(order.amount):post?'Список покупок':'До '+order.mass+' г'
 const info=post&&hasThird?status('Массу сверяют на холодильнике. Жако видит цены, у вас группы.','refrigerator','ready'):worker&&!solo&&n>2&&!hasThird?status('Третий игрок может взвесить заказ у холодильника.','scale'):''
 const okay=correctOrder(order,o.cart)
 const allowed=needs&&together&&o.cart.length===6
 const hints=[
  'Каждый ряд каталога соответствует своей группе в чеке. В двух рядах нужно взять два товара из трёх, в двух остальных — по одному. Цены и вес у разных птиц.',
  'Начните с этих позиций · '+order.items.slice(0,3).map(label).join(', ')+'. Комбинация со скидкой меняет сумму. Следите за строкой чека.',
  'В корзине должны быть · '+order.items.map(label).join(', ')+'. Чек '+money(order.amount)+', вес '+grams(order.mass)+'.'
 ]
 return shell(ctx,{
  title:'Большая сумка',kicker:worker?'Стая · доставка на дом':labeler?'Холодильник · контроль веса':'Открытка · ведомость',
  ico:worker?'shopping-basket':labeler?'scale':'receipt',top:tag('6 покупок','shopping-bag','gold'),
  body:pair(visual(ctx,order,worker,showWeight),
   text(words)+receipt(ctx,order,showPrice,showWeight,showGroups)+info+
   support+
   (!solo?row(action('cartText','Передать данные','send-horizontal','tight')):'')+
   (needs?action('pay',signed&&!solo?'Ждём остальных':worker?'Подтвердить заказ':post?'Список совпадает':'Вес совпадает','check','primary',!allowed||signed&&!solo):'')
  ,'esOrderDesk'),key:'shopping',hints,stations:shopPosts,
  footer:'Доставка · только с большой сумкой'
 })
}
export function shareList(ctx){
 const {x,id,n}=ctx
 const order=orderOf(x.seed),a=sums(x.shop.cart,order.deal)
 const pieces=[]
 if(id==='phone'){
  pieces.push('Чек '+a.amount+'/'+money(order.amount),order.deal.pair.map(label).join(' и ')+' · скидка '+money(order.deal.take))
 }else{
  if(id==='post')pieces.push(racks.map(k=>departments[k]+' '+order.qty[k]).join(', '))
  if(id==='escapeFridge'||!hasLabels(x,n))pieces.push('Вес '+a.mass+'/'+grams(order.mass))
 }
 return ctx.say(pieces.join('. '))
}
export function receiptPanel(ctx){
 const {x,g,s,n}=ctx
 const order=orderOf(x.seed)
 const eta=Math.max(0,Math.ceil((s.delivery-g.now())/1000))
 const list=order.items.map(i=>`<div class="esReceiptLine"><b>${label(i)}</b><span>${grams(weights[i])}</span><span>${money(prices[i])}</span></div>`).join('')
 const paper=`<article class="esSaleSlip">
  <span class="esSaleLogo">${I('bike',24)} СТАЯ</span><small>КУРЬЕРСКАЯ ДОСТАВКА · КВ. ${s.address.join('')}</small>
  <div class="esReceiptSet">
   ${list}
   ${order.saving?`<div class="esReceiptLine"><b>Скидка</b><span></span><span>−${money(order.saving)}</span></div>`:''}
   <div class="esReceiptLine total"><b>Итого</b><span>${grams(order.mass)}</span><span>${money(order.amount)}</span></div>
  </div>
  <i></i><small>ОПЛАЧЕНО · СЕМЕЧКАМИ</small>
 </article>`
 return shell(ctx,{
  title:x.shop.packed?'Сумка готова':'Заказ принят',kicker:'Стая · квитанция',ico:'receipt',
  body:pair(paper,
   step('Жако на линии','Оператор поверил вам с первого раза. Ну, почти.','phone-call',true)+
   step('Большая сумка','Шесть коробок и немного места для перьев.','shopping-bag',true)+
   status('<span id="esDeliveryEta">'+(eta?'Курьер будет через '+eta+' с':'Курьер у двери.')+'</span>','bike','ready')+
   (!x.shop.packed?text(n===1?'Переложите товары в сумке и оставьте карман для себя.':'Слетайтесь к сумке. Переложите товары вместе и оставьте карман для стаи.'):'')+
   track('К сумке в прихожей',['bag'],'shopping-bag')
  ),stations:shopPosts,footer:'Забраться в сумку можно и позже'
 })
}
export function receiptFrame(ctx){
 const eta=Math.max(0,Math.ceil((ctx.s.delivery-ctx.g.now())/1000))
 data('#esDeliveryEta',eta?'Курьер будет через '+eta+' с':'Курьер у двери.')
}
