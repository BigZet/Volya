import {activeAt} from './escapeRules.js'
import {shopPosts,shopVisits,hasLabels,groceries,operator,orderOf} from './escapeOrderRules.js'
import {packers,packDone,bagOf} from './escapePackRules.js'
import {stampPanel,stampClick,stampKey,stampFrame} from './escapeStamp'
import {talkPanel,talkKey,talkFrame} from './escapeVoice'
import {cartPanel,receiptPanel,receiptFrame,shareList,fridgeIntro} from './escapeCart'
import {packingPanel,packComplete,packingClick,packingKey,packingFrame} from './escapePacking'
import {PI,mat,flat,mesh,group,cyl,box,plane,canvasTex,pack} from './geo'
import {I,$,data,action,row,status,text,track,shell} from './escapeUI'

function cooler(w){
 const g=group(w.sections?.main||w.live,4.502,1.276,.106)
 g.rotation.order='YXZ';g.rotation.y=-PI*.5;g.rotation.z=-.073
 const note=canvasTex(384,480,(c,w,h)=>{
  c.fillStyle='#ffe49e';c.fillRect(0,0,w,h)
  c.strokeStyle='#c6a964';c.lineWidth=2
  for(let i=0;i<7;i++){c.beginPath();c.moveTo(17,139+i*45);c.lineTo(w-17,139+i*45);c.stroke()}
  c.fillStyle='#3d473b';c.font='900 37px Manrope, Arial'
  c.fillText('КУПИТЬ',32,78)
  c.font='700 26px Manrope, Arial'
  for(let [i,line]of ['01   Выпечка','02   Фрукты','03   Консервы','04   Для дома'].entries())c.fillText(line,24,128+i*45)
  c.translate(190,378);c.rotate(-.086);c.textAlign='center'
  c.fillStyle='#ac4233';c.font='900 44px Manrope, Arial';c.fillText('ВЕС ТОЧНО!',0,0)
  c.font='800 24px Manrope, Arial';c.fillText('Б. 17',66,54)
 })
 plane(g,0,0,.008,.286,.358,mat(0xffffff,.83,0,{map:note}))
 cyl(g,.049,.162,.021,.029,.027,mat(0xb93526,.31,.22),21).rotation.x=PI*.5
 cyl(g,.049,.162,.036,.026,.007,0xf77542,21).rotation.x=PI*.5
 pack(g)
}
export function courierHint(ctx){
 const {x,n,g,s}=ctx,o=x.shop
 if(!x.ready||!o)return
 if(o.packed)return ['Сумка открыта','Нажмите E у сумки. Курьер отвезёт вас в город.',['bag']]
 if(s.delivery){
  const secs=Math.ceil((s.delivery-g.now())/1000)
  if(secs>0)return ['Курьер едет · '+secs+' с','Дождитесь звонка. Большая сумка появится в прихожей.',['bag']]
  return ['Переложите коробки · '+o.tray.filter(Boolean).length+'/6',n===1?'В прихожей откройте сумку и освободите карман для себя.':'Всем к сумке у двери. У каждого своя часть груза.',['bag']]
 }
 const grey=[...g.players.values()].some(q=>q.bird===3)
 const phone=activeAt(x,'phone'),post=activeAt(x,'post')
 if(!s.addressKnown&&(!post||n<2))return ['Где мы живём?','Найдите открытку с адресом на стене у входной двери.',['post']]
 if(!phone){
  if(g.b===3)return ['Звонок в доставку','У дивана лежит телефон. Подражайте человеку на Q.',['phone']]
  if(!grey)return ['Нужен голос жако','Выберите жако в меню стаи на B. У телефона попросите большую сумку.',['phone']]
 }
 if(n>1&&!post)return ['Помогите жако','Откройте открытку у двери. Там вторая половина штемпеля.',['post']]
 if(!o.address)return ['Назовите номер квартиры','Подскажите жако три цифры с открытки.',['phone','post']]
 if(!o.sealed)return ['Проверка на человечность','Восстановите марку по длинам полос, закрасьте все клетки рисунка.',n>1?['phone','post']:['phone']]
 if(o.call<2)return ['Редкий голос · '+o.call+'/2','Покажите оператору, как звучит нормальный человек.',n>1?['phone','post']:['phone']]
 if(n>2&&phone&&post&&!hasLabels(x,n))return ['Кто взвесит продукты?','Откройте записку на двери холодильника. В корзине важен каждый грамм.',['escapeFridge']]
 return ['Передать заказ · '+o.cart.length+'/6','Шесть товаров, вес и чек. Только тогда курьер возьмёт большую сумку.',n>1?['phone','post']:['phone']]
}
const screen=ctx=>{
 const {s,x,id}=ctx,o=x.shop
 if(id==='bag')return o.packed?'done':'packing'
 if(s.delivery)return 'receipt'
 if(o.call===2)return 'cart'
 if(id==='escapeFridge')return 'cooler'
 if(!o.sealed)return 'stamp'
 return 'talk'
}
const panels={stamp:stampPanel,talk:talkPanel,cart:cartPanel,receipt:receiptPanel,packing:packingPanel,done:packComplete,cooler:fridgeIntro}
export const delivery={
 load(w){cooler(w)},
 verb(ctx,id){
  const {s,x,g}=ctx,o=x.shop
  if(!x.ready||!o)return
  if(id==='post')return s.delivery?'Проверить заказ':o.call===2?'Сверить покупки':o.sealed?'Подключиться к домофону':o.address?'Подставить штемпель':'Прочитать адрес'
  if(id==='phone'&&g.b!==3)return 'Проверить телефон'
  if(id==='bag')return o.packed?'Поехать с курьером':'Переложить коробки'
  if(id==='escapeFridge')return 'Заглянуть в список'
 },
 panel(ctx){
  if(!shopVisits.includes(ctx.id)||!ctx.x.ready||!ctx.x.shop)return
  return panels[screen(ctx)](ctx)
 },
 click(ctx,op,a,b,c,e){
  const place=screen(ctx)
  if(place==='stamp')return stampClick(ctx,op,a,b,e)
  if(place==='talk'&&(op==='call'||op==='slow'))return ctx.send(op)
  if(place==='packing')return packingClick(ctx,op,a)
  if(place==='cart'){
   if(op==='cart'||op==='circle')ctx.send(op,+a)
   if(op==='pay')ctx.send(op)
   if(op==='cartText')shareList(ctx)
  }
 },
 frame(ctx,dt){
  const place=screen(ctx)
  if(place==='stamp')return stampFrame(ctx)
  if(place==='talk')return talkFrame(ctx)
  if(place==='packing')return packingFrame(ctx)
  if(place==='receipt')return receiptFrame(ctx)
  if(place==='cart'&&ctx.x.shop.ring?.until<ctx.g.now())$('.esItem.circled')?.classList.remove('circled')
 },
 key(ctx,key,down){
  const place=screen(ctx)
  if(place==='stamp')return stampKey(ctx,key,down)
  if(place==='talk')return talkKey(ctx,key,down)
  if(place==='packing')return packingKey(ctx,key,down)
 },
 state(ctx,prev){
  const {local:c,x,g}=ctx,o=x.shop,before=prev.escape.shop
  if(!before)return
  if(c.stroke&&!o.sealed){c.dirty=true;return true}
  if(o.address!==before.address||o.sealed!==before.sealed||o.call!==before.call||ctx.s.delivery!==prev.delivery){
   c.tips.open='';c.digits=[];c.stroke=null
  }
  if(o.speaking!==before.speaking){c.voiceHeld=false;c.spokenDown=-1;c.liveTalk=null}
 },
 receive(ctx,m){
  if(m.t==='esTalk'){ctx.local.liveTalk=m.data;return true}
 },
 dismiss(ctx){
  const c=ctx.local
  if(ctx.x?.shop?.speaking)ctx.send('speak',0)
  c.voiceHeld=false;c.spokenDown=-1;c.stroke=null;c.digits=[]
  if(c.crate){c.crate.piece=-1;c.crate.hover=-1}
 }
}
