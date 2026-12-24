import {dots,pencils} from './escapePencil'
import {I,K,safe,$,action,small,plate,row,pair,tag,text,subhead,status,tabs,tab,track,shell,stationHint,helpLevel,postNames,step} from './escapeUI'
import {
 activeAt,area,band,cardinals,mapFits,gridRef,taxi,chartOf,candidates,posts,stationName,dX,dY,plural,GRID
} from './escapeRules.js'

const nBlocks=n=>n+' '+plural(n,'квартал','квартала','кварталов')
const mark=(i,s=19)=>`<span class="esToken" style="--token:${band[i].color}">${I(band[i].draw,s)}</span>`
export const sightSplit=ctx=>ctx.n>=3&&activeAt(ctx.x,'escapeClock')
export function noteText(x,i,short=false,split=false){
 const c=chartOf(x.seed),from=band[i],to=band[(i+1)%3],direction=cardinals[c.heading[i]]
 if(split)return short?from.name+' → '+from.mark+' = '+c.distance[i]+'.':'От '+from.gen+' до '+from.to+' <b>'+nBlocks(c.distance[i])+'</b>.'
 if(short){
  return `${from.name} → ${from.mark} = ${c.distance[i]}. ${from.mark} → ${to.mark} = ${c.cables[i]}${direction?', '+to.mark.toLowerCase()+' '+direction:''}.`
 }
 return `От ${from.gen} до ${from.to} <b>${nBlocks(c.distance[i])}</b>. От ${from.to} до ${to.to} <b>${nBlocks(c.cables[i])}</b>.${direction?' '+to.mark+' '+direction+' '+from.to+'.':''}`
}
export function records(ctx,send=true){
 const {x}=ctx
 return '<div class="esRecords">'+band.map((from,i)=>{
  const reached=x.signals[i],on=!send&&(ctx.local.token??0)===i
  return `<section class="esRecord ${reached?'':'missing'} ${on?'armed':''}" style="--token:${from.color}">
   ${mark(i,20)}
   <div><b>${from.mark}</b><p>${reached?noteText(x,i,false,sightSplit(ctx)):'Огонёк у '+from.gen+' ещё не прочитан.'}</p></div>
   ${reached&&ctx.n>1&&send?small('share.'+i,'send-horizontal','Продиктовать замеры стае','flat'):!send?small('token.'+i,on?'check':'map-pin','Выбрать знак · '+from.mark,'flat'):''}
  </section>`
 }).join('')+'</div>'
}
function board(ctx){
 const {x,local:c}=ctx,chart=chartOf(x.seed)
 const selected=c.token??0,level=helpLevel(ctx,'map')
 const possible=level>=3&&x.signals[selected]?candidates(chart,selected):[]
 const cell=i=>{
  const tower=chart.anchors.indexOf(i),pin=x.marks.indexOf(i),closed=chart.blocks.includes(i)
  const coord=gridRef(i),index=pin>=0?pin:tower
  const css=(tower!==-1?'origin':closed?'block':pin!==-1?'filled':'')+(possible.includes(i)?' possible':'')+(level>=4&&x.signals[selected]&&chart.marks[selected]===i?' target':'')
  const color=index<0?'#adc7c1':band[index].color
  const [notes,who]=dots(ctx,i)
  const title=coord+(tower!==-1?' · '+band[tower].name:closed?' · Сад':pin!==-1?' · '+band[pin].mark:'')+who
  return `<button type="button" class="${css}" data-do="escape.place.${i}" style="--token:${color}" title="${title}" aria-label="${title}"${tower>=0||closed?' disabled':''}>
  ${tower>=0?I(band[tower].icon,21):pin>=0?I(band[pin].draw,21):closed?I('trees',17):''}${notes}</button>`
 }
 const headers='<i></i>'+Array.from('АБВГДЕЖ',l=>'<i>'+l+'</i>').join('')+'<i>С</i>'
 const cells=area.map(i=>(dX(i)===0?`<i>${dY(i)+1}</i>`:'')+cell(i)+(dX(i)===6?`<i>${dY(i)+1}</i>`:'')).join('')
 const edges=x.marks.map((p,i)=>{
  const q=x.marks[(i+1)%3]
  if(q===-1||p===-1)return ''
  return `<path d="M${dX(p)+.5} ${dY(p)+.5}H${dX(q)+.5}V${dY(q)+.5}" stroke="${band[i].color}"/>`
 }).join('')
 return `<div class="esChartCasing ${c.pencil?'esWithPens':''}" style="--tone:${band[selected].color}">
 <div class="esChartCap"><span>${I('radar',19)} ОХТА &nbsp; 17</span><i>РАДИОПЕЛЕНГАТОР</i><span>7 × 7</span></div>
 <div class="esChartFace"><div class="esChartGrid">${headers}${cells}</div>
 <svg viewBox="0 0 7 7" class="esChartPath" fill="none" stroke-width=".044" stroke-dasharray=".088 .13">${edges}</svg>
 </div>
 <div class="esChartEnds">${band.map(b=>`<i style="color:${b.color}">${I(b.icon,15)}${b.name}</i>`).join('')}</div>
 </div>`
}
function tools(ctx){
 const {x,local:c}=ctx,chart=chartOf(x.seed),selected=c.token??0
 const counter=(i,v,t,heading=true)=>ctx.n>1||!x.signals[i]?v<0?'—':v:'<strong class="esComparison '+(v<0?'':v===t&&heading?'ok':'off')+'">'+(v<0?'–':v===t&&!heading?'↔ '+v:v)+'</strong> / '+t
 const pins=band.map((b,i)=>{
  const p=x.marks[i],q=x.marks[(i+1)%3]
  return `<button type="button" data-do="escape.token.${i}" style="--token:${b.color}" class="esPin ${i===selected?'on':''}">
  ${mark(i,20)}<span>${b.mark}</span><b>${gridRef(p)}</b>
  <i title="От поста до знака">${counter(i,p<0?-1:taxi(p,chart.anchors[i]),chart.distance[i])}</i>
  <i title="От знака до следующего">${counter(i,p<0||q<0?-1:taxi(p,q),chart.cables[i],mapFits(chart,i,p,q))}</i></button>`
 }).join('')
 return `<div class="esTags"><div><i></i><span>Знак</span><b>Адрес</b><i>От поста</i><i>Далее</i></div>${pins}</div>`
}
export function chartPanel(ctx){
 const {x,local:c,n}=ctx,together=n>1,scope=postNames(ctx,'escapeScope')
 const incom=x.count<3
 const read=!together&&c.chartRead
 const split=sightSplit(ctx)
 const selected=c.token??0,chosen=band[selected],next=band[(selected+1)%3]
 if(c.pencil){
  const at=ctx.id,readable=x.signals[selected]
  const clue=!readable?'Место у '+chosen.gen+' ещё не осмотрено.':
   at==='escapeClock'?legText(x,selected):
   at==='escapePC'&&n>1?'Попросите друзей передать замеры с лоджии'+(split?' и из спальни.':'.'):
   noteText(x,selected,false,split)
  return shell(ctx,{
   ico:'pen-line',title:n>1?'Общая карта':'Черновик',kicker:'Пеленгатор · пометки',
   top:tag(stationName[at],'map-pin','on'),
   body:pair(board(ctx),pencils(ctx,selected,clue)),key:'pencil',footer:'Выберите знак и отмечайте возможные клетки',
   hints:['Выберите знак справа и отмечайте клетки, куда он может встать. Чтобы убрать свою точку, нажмите на неё ещё раз.','Подписи у клеток показывают, кто согласен с этим вариантом. Ластик стирает ваши точки только выбранного цвета.']
  })
 }
 const route=chartOf(x.seed)
 const turn=x.marks.findIndex((p,i)=>{
  const q=x.marks[(i+1)%3]
  return p>=0&&q>=0&&x.signals[i]&&taxi(p,q)===route.cables[i]&&!mapFits(route,i,p,q)
 })
 const discrepancy=turn<0?'':'↔ Длина верная, но '+band[(turn+1)%3].mark.toLowerCase()+(turn===0?' должен быть ':' должно быть ')+cardinals[route.heading[turn]]+' '+band[turn].to+'.'
 const hints=[
  'Поставьте карту перед собой. Один шаг до соседней клетки равен кварталу. Сады можно пересекать, но знаки в них не ставят.',
  'Первая цифра — расстояние от здания того же цвета. Вторая — путь до следующего знака. Последнее письмо ведёт обратно к перу.',
  'Выберите знак. На карте подсвечены все клетки на нужном расстоянии от его поста. Из них подходят только те, откуда можно продолжить цепочку.',
  'Выбирайте знаки по очереди. Нужная каждому клетка мигает на карте.'
 ]
 const right=(incom?status('Нужно ещё '+(3-x.count)+' из 3 замеров на лоджии. Можно разложить известные знаки заранее.','telescope'):'')+
 (!together?tabs(tab('chart','Карта','map',!read),tab('records','Замеры','book-open',read)):'')+
 (read?records(ctx,false)+text('Выбран знак <b>«'+chosen.mark+'»</b>. Укажите клетку или выберите другой знак кнопкой справа.'):
 text('Выберите строку и клетку. Считайте шаги <b>вверх, вниз и вбок</b>, даже через сад. Север наверху.')+
 tools(ctx)+
 text('<b>От поста</b> · '+chosen.name+' → '+chosen.mark+'. <b>Далее</b> · '+chosen.mark+' → '+next.mark+'. '+(together?split?'Сверьте первый столбец с трубой, второй с часами.':'Сверьте обе цифры с замерами на лоджии.':'Слева ваш путь, справа нужный по замеру.'))+
 (!together&&turn>=0?status(discrepancy,'compass'):!together&&x.signals[selected]?status(noteText(x,selected),'book-open'):'')+
 (together?status(scope?split?'Расстояния от постов знает '+scope+' на лоджии. Путь между знаками — у будильника.':'Наблюдатель на лоджии · '+scope+'. Спросите расстояния между знаками.':'Друг на лоджии увидит замеры. Нужны оба поста.','radio',scope?'ready':''):'')+
 row(small('erase','rotate-ccw','Снять три знака'),action('pencilOpen',together?'Пометки':'Черновик','pen-line','tight'),action('confirm','Проверить маршрут','route','primary',incom||x.marks.includes(-1))))
 return shell(ctx,{
  ico:'radio-tower',title:'Запеленгуйте Бруно',kicker:'Кабинет · пеленгатор',top:tag(x.count+'/3 сигнала','satellite-dish',x.count===3?'on':''),
  body:pair(board(ctx),right),key:'map',hints,footer:'От А1 до В2 — три квартала'
 })
}
export function chartClick(ctx,op,value){
 const {x,local:c,send,paint}=ctx
 if(op==='token'){c.token=+value;paint();return}
 if(op==='pencilClose'){c.pencil=false;paint();return}
 if(c.pencil){
  const i=c.token??0
  if(op==='place'||op==='rubber')send('pencil',[i,op==='rubber'?-1:+value])
  if(op==='pencilShare')ctx.say(ctx.id==='escapeClock'?legText(x,i):noteText(x,i,true,sightSplit(ctx)))
  return
 }
 if(op==='place'){
  const current=c.token||0
  const prev=x.marks[current]
  const cell=+value
  send('pin',[current,prev===cell?-1:cell])
  if(prev!==cell){
   const next=[(current+1)%3,(current+2)%3].find(i=>x.marks[i]===-1||x.marks[i]===cell)
   if(next!==undefined)c.token=next
  }
  return
 }
 if(op==='erase'){c.token=0;send('erase')}
 if(op==='confirm')send('check')
 if(op==='chart'||op==='records'){c.chartRead=op==='records';paint()}
}

function legText(x,i){
 const c=chartOf(x.seed),from=band[i],to=band[(i+1)%3]
 const dir=cardinals[c.heading[i]]
 return from.mark+' → '+to.mark+' · '+nBlocks(c.cables[i])+(dir?'. '+to.mark+' '+dir+' '+from.to+'.':'')
}
export function sightClick(ctx,op,a){
 if(op==='leg')ctx.say(legText(ctx.x,+a))
}
export function sight(ctx){
 const {x}=ctx,c=chartOf(x.seed)
 const pieces=band.map((b,i)=>{
  const open=x.signals[i]
  const from=x.marks[i],to=x.marks[(i+1)%3]
  const set=from>=0&&to>=0
  const status=set&&open?mapFits(c,i,from,to)?'Совпадает с картой':taxi(from,to)===c.cables[i]?'Расстояние верно, направление другое':'Между знаками сейчас '+nBlocks(taxi(from,to)):''
  const flag=status?'<small>'+status+'</small>':''
  return `<section class="esRecord ${open?'':'missing'}" style="--token:${b.color}">
   ${mark(i,20)}<div><b>Участок ${i+1}</b><p>${open?legText(x,i):'Ждём сигнал от '+b.gen+'.'}</p>${flag}</div>
   ${open?small('leg.'+i,'send-horizontal','Передать маршрут','flat'):''}
  </section>`
 }).join('')
 return text('В крышке часов проступает вторая половина маршрута. Передайте цифры для столбца <b>«Далее»</b> на компьютере.')+
 '<div class="esRecords">'+pieces+'</div>'+
  action('pencilOpen','Общая карта · отметить варианты','pen-line')
}
