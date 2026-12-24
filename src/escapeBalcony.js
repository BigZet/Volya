import {I,K,safe,$,action,small,plate,row,pair,tag,text,subhead,status,tabs,tab,track,shell,helpLevel,data,meter,postNames,step} from './escapeUI'
import {activeAt,posts} from './escapeRules.js'
import {channelOpen,framePeople,network,freshBalcony} from './escapeWindowRules.js'
import {tvPanel,tvClick,tvFrame,tvKey,tvDisplay} from './escapeTank'
import {panelBoard,panelClick,panelFrame} from './escapePanel'
import {framePanel,frameClick,frameKey,frameStep} from './escapeFrame'
import {escapeHint} from './escapeShared.js'
import {sfx} from './sound'

export function reminder(ctx){
 const {s,g,n}=ctx,h=escapeHint(s,g.b,n,g.id)
 return shell(ctx,{
  title:'Куда улетел Бруно?',kicker:'Сначала выясните маршрут',ico:'feather',
  body:plate(
   text('На стекле след от голубого пера. За окном сотни крыш. Нужно понять, где искать Бруно после побега.')+
   step('Лоджия','Найдите три огонька в подзорной трубе.','telescope',ctx.x.count===3)+
   step('Кабинет','Нанесите маршрут на карту компьютера.','monitor',ctx.x.decoded)+
   step('Спальня','Проверьте тайник в механическом будильнике.','alarm-clock',ctx.x.ready)
  )+(h?track(h[0],h[2]):''),stations:[],footer:'Можно исследовать квартиру в своём порядке'
 })
}
export function balconyHint(ctx){
 const {s,x,n,g}=ctx
 if(!x?.ready)return
 const b=x.bal
 if(s.window)return ['Балкон открыт','Летите через открытую раму или соберитесь у окна и нажмите E.',['window']]
 const atWindow=framePeople(x),macaws=[...g.players.values()].filter(q=>q.bird===0)
 if(channelOpen(s,n)||atWindow.length>0&&macaws.length>=2&&g.b===0){
  return ['Поднимите раму  ·  '+b.stages+'/3',n===1?'У окна три фиксатора. Ведите ползунок в зелёной зоне.':'Вдвоём откройте механизм у окна. Каждому по тросу.',['window']]
 }
 if(b.grid&&!s.power&&n>1&&activeAt(x,'panel')&&!activeAt(x,'escapePC')){
  return ['Подключитесь к щитку','Синие разъёмы вращаются с компьютера в кабинете.',['escapePC']]
 }
 if(s.freight?.handle?.who)return ['Ручка у стаи','Принесите латунную ручку к балконному окну.',['window']]
 if(!s.handle){
  if(s.distracted>g.now())return ['Скорее к ручке!','Кот отвлёкся. Заберите ручку с обеденного стола.',['handle']]
  if(n>1&&activeAt(x,'remote')&&!activeAt(x,'escapeTower')&&b.tuned<3)return ['Помогите с рыбками','С вершины кошачьей башни можно подсветить нужную рыбу.',['escapeTower']]
  if(g.b===5)return ['Два оборота ключом','Снимите фиксаторы рамы способностью Q у щитка.',['panel','window']]
  if(b.tuned===3)return ['Любимый канал кота','Пультом запустите повтор и заберите ручку со стола.',['remote']]
  return ['Найдите пульт',g.b===0?'Займите кота телевизором или подденьте раму клювом на Q.':'У дивана лежит пульт. Покажите коту его любимую рыбу.',['remote']]
 }
 if(!s.power)return ['Восстановите привод',n===1?'У окна спрятан щиток. Соедините все медные и стальные разъёмы.':'Разделитесь. Медная цепь у окна, стальные разъёмы на компьютере.',['panel',...(n>1?['escapePC']:[])]]
}
export const balcony={
 load(w,g,c){tvDisplay(w,g,c)},
 verb(ctx,id){
  const {x,s,g}=ctx
  if(id==='remote')return x.bal?.tuned===3?'Включить любимый канал':'Настроить телевизор'
  if(id==='escapeTower')return 'Включить лазер'
  if(id==='panel')return 'Проверить щиток'
  if(id==='window'&&!s.window&&x.ready&&s.handle)return 'Тянуть за трос'
  if(id==='escapePC'&&x.ready&&x.bal?.grid&&!s.power)return 'Открыть плату привода'
 },
 panel(ctx){
  const {x,id,s,dialog}=ctx
  if(id==='remote'||id==='escapeTower')return tvPanel(ctx)
  if(!x.ready)return
  if(id==='window')return framePanel(ctx)
  if(id==='panel'||id==='escapePC'&&x.bal?.grid&&!s.power&&!x.bal?.bolts&&ctx.n>1){
   return panelBoard(ctx)
  }
 },
 click(ctx,op,a,b,c,e){
  if(['remote','escapeTower'].includes(ctx.id))return tvClick(ctx,op)
  if(ctx.id==='window')return frameClick(ctx,op)
  return panelClick(ctx,op,a)
 },
 frame(ctx,dt){
  if(['remote','escapeTower'].includes(ctx.id))return tvFrame(ctx,dt)
  if(ctx.id==='window')return frameStep(ctx,dt)
  panelFrame(ctx)
 },
 key(ctx,code,down){
  if(['remote','escapeTower'].includes(ctx.id))return tvKey(ctx,code,down)
  if(ctx.id==='window')return frameKey(ctx,code,down)
 },
 receive(ctx,m){
  if(m.t==='esTV'){ctx.local.tv=m.data;return true}
  if(m.t==='esLift'){
   const changed=!!ctx.local.lift!==!!m.data
   ctx.local.lift=m.data
   if(changed&&ctx.id==='window')ctx.paint()
   return true
  }
 },
 dismiss(ctx){
  if(ctx.id==='window'){ctx.local.tug=false;ctx.local.lift=null;ctx.local.magnet=false;ctx.send('grip',0)}
  if(ctx.id==='remote'&&ctx.local.pointer){let p=ctx.local.pointer;p.hold=0;ctx.send('follow',[p.x,p.y,0])}
 },
 state(ctx,prev){
  if(ctx.id==='window'&&ctx.s.window){ctx.g.dismiss();return true}
  if(ctx.id==='remote'||ctx.id==='escapeTower'){
   if(ctx.local.pointer&&prev.escape?.bal?.tuned!==ctx.x.bal.tuned)ctx.local.pointer.hold=0
   return false
  }
  if(ctx.id==='window'&&ctx.local.lift&&ctx.x.bal.stages===prev.escape?.bal?.stages&&JSON.stringify(prev.escape?.stations)===JSON.stringify(ctx.x.stations))return true
 }
}
