import {I,K,safe,$,action,small,plate,row,pair,tag,text,subhead,status,track,shell,helpLevel,data,postNames,step} from './escapeUI'
import {activeAt} from './escapeRules.js'
import {basket,cuffs,feet,morePairs,sockName,spinning,laundryIndex,shaftPosts,shipmates,washRole,catchRole} from './escapeShaftRules.js'
import {sfx} from './sound'

const colors=['#cb4b47','#2c9779','#4476b5']
const edge=['#fac8ab','#a9f1ba','#abddfc']
const crown=['M25 13H44M25 17H44','M24 15L28 12L32 17L36 12L40 17L44 13','M27 12V18M33 12V18M39 12V18']
const sockShape='M21 11Q22 7 26 7L43 9Q48 9 47 14L45 24L42 49Q40 60 27 57L11 54Q4 52 5 45Q6 39 14 39L19 40Z'
export function sock(i,j,id){
 const color=i===-1?'#8b9eaa':colors[i],toe=j===-1?'#8b969b':'#d9984a'
 const teeth=j===0?'<circle fill="currentColor" cx="8" cy="8" r="3.4"/><circle fill="currentColor" cx="1" cy="1" r="2"/>':j===1?'<path d="M0 2H15M0 10H15" fill="none" stroke="currentColor" stroke-width="4"/>':'<path fill="currentColor" d="M7.5 1L14 7.5L7.5 14L1 7.5Z"/>'
 return `<svg class="esSock" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 54 64" fill="none" stroke-linejoin="round">
  <defs><pattern id="esSockDec${id}" width="15" height="15" patternUnits="userSpaceOnUse" color="#926435">${teeth}</pattern>
  <linearGradient id="esSockSh${id}" x1="0" x2="1"><stop stop-color="#2d1007" stop-opacity=".47"/><stop offset=".27" stop-color="#31100a" stop-opacity=".08"/><stop offset=".55" stop-color="#fff" stop-opacity=".14"/><stop offset=".87" stop-color="#310900" stop-opacity=".05"/><stop offset="1" stop-color="#311007" stop-opacity=".23"/></linearGradient>
  <clipPath id="esSockMask${id}"><path d="${sockShape}"/></clipPath></defs>
  <g clip-path="url(#esSockMask${id})">
   <path d="${sockShape}" fill="${j===-1?'#b1b9bd':'#faf1d5'}"/>
   ${j===-1?'':`<path d="${sockShape}" fill="url(#esSockDec${id})"/>`}
   <path fill="${toe}" d="M16 39L11 56L1 55V38ZM46 42Q26 42 26 60H44Z"/>
   <path d="M14 3L49 6L46 24L20 21Z" fill="${color}"/>
   <path d="M29 6L27 22 M35 6L33 22 M41 6L39 23" stroke="#fff" stroke-opacity=".11" stroke-width="2"/>
   ${i===-1?'':`<path d="${crown[i]}" fill="none" stroke="${edge[i]}" stroke-width="2.4"/>`}
   <path d="${sockShape}" fill="url(#esSockSh${id})"/>
  </g>
  <path d="${sockShape}" stroke="#362e1a" stroke-opacity=".48" stroke-width=".78"/></svg>`
}
const desc=(edge,base)=>[cuffs[edge],feet[base]].filter(Boolean).join(' · ')
function sorting(ctx){
 const {x,n,id}=ctx,d=x.duct,b=basket(x.seed),role=washRole(id),solo=n===1
 const showA=solo||!role,showB=solo||!!role,can=shipmates(x,n)&&d.ties
 let cloth=laundryIndex.map(i=>{
  if(d.gone.includes(i))return `<div class="esEmptySock">${I('check',20)}${i+1}</div>`
  const a=showA?b.edge[i]:-1,k=showB?b.base[i]:-1
  const me=d.marked[role].includes(i),pal=!solo&&d.marked[1-role].includes(i)
  const label=desc(a,k)
  return `<button type="button" class="esCloth ${me?'on':''} ${pal?'pal':''}" data-do="escape.pairSock.${i}" aria-pressed="${me}" aria-label="${sockName(i)} · ${label}" title="${sockName(i)} · ${label}">
   <b>${i+1}</b><u>${pal?I('users-round',15):''}</u>
   ${sock(a,k,'x'+i)}
   <span>${label}</span>
   <i class="esPeg"></i>
  </button>`
 }).join('')
 const pair=d.gone.length/2
 return `<div class="esSockBox ${solo?'both':''}">
 ${cloth}
 <div class="esSockCount"><span>${pair}<small>/5</small></span><b>пар</b></div>
 </div>`
}
export function gratePanel(ctx){
 const {s,x,g}=ctx
 const tool=g.b===4?'Перекусите стяжки':g.b===5?'Открутите крепёж':'Позовите какаду'
 const method=[4,5].includes(g.b)?'Уберите окно и нажмите <b>Q</b> у вытяжки.':'Откройте стаю на <b>B</b>. Какаду и Газовый ара снимают решётку способностью <b>Q</b>.'
 return shell(ctx,{
  title:'Кто свистит в вытяжке?',kicker:'Кухня · вентканал В-17',ico:'fan',
  body:pair(`<div class="esGrate"><div>${I('fan',99)}</div><span>В-17</span><i></i><u></u></div>`,
   text('С другой стороны что-то хлопает. Похоже, носок прилип к фильтру. На решётке стяжка.')+
   step(tool,'Освободите вход в шахту.','scissors')+
   step('Бюро потерянных носков','На другом конце канала вращается барабан. Найдите утерянную пару.','washing-machine',x.duct.caught===2)+
   step('Лабиринт','Переключите три клапана и найдите выход на крышу.','route')+
   text(method)+row(action('shut','К решётке','fan','primary'),track('К машине',['escapeWash'],'washing-machine'))
  ),stations:shaftPosts,footer:'Запасной ход · какаду или Газовый ара'
 })
}
function drum(ctx){
 const {x}=ctx,d=x.duct,b=basket(x.seed),i=b.odd
 return `<div class="esDrum">
  <div class="esWetDock"></div>
  <div class="esWashWheel"><div id="esSockRotor">
    <div class="esLaundry-rotor"><i></i><i></i><i></i></div>
    <div class="esWetSock">${sock(b.edge[i],b.base[i],'spin')}</div>
  </div></div>
  <div class="esWashHub"><span>${sockName(i)}</span><b id="esWashHub"></b></div>
  <div class="esDrumGlass"></div>
 </div>`
}
function catchPanel(ctx){
 const {x,id,n}=ctx,d=x.duct,role=washRole(id),owner=catchRole(n,d)
 const mine=role===owner,solo=n===1
 const task=owner?'у вытяжки':'у барабана'
 const text1=mine?'Когда носок окажется <b>в зелёном секторе сверху</b>, хватайте его пробелом. Ловите по очереди за оба конца. Пробовать можно сколько угодно.':'Ловит птица '+task+'. Нажмите тормоз, чтобы замедлить барабан и расширить зелёную зону.'
 const hints=[
  'Носок идёт по часовой стрелке. Через верхний сектор он проходит на каждом обороте.',
  'До попадания в зелёную зону не спамьте пробелом. Дождитесь, когда подсветится середина. В одиночку тормоз у вас.',
  'Тормоз снижает скорость на шесть секунд. Подождите примерно три секунды после торможения и нажмите пробел в верхней части круга.'
 ]
 return shell(ctx,{
  title:'Носок без пары',kicker:'Стиральная машина · отжим',ico:'washing-machine',top:tag(d.caught+'/2','check','gold'),
  body:pair(drum(ctx),
   status(d.caught?'Второй захват · за пятку':'Первый захват · за манжету','target','ready')+
   text(text1)+
   (!solo?text(d.caught?'Держитесь за уже пойманный край.':'Сначала ловит птица в прачечной, затем у вытяжки.'):'')+
   (!shipmates(x,n)?status('Нужна вторая птица на своём посту.','users-round'):'')+
   (mine?action('snatch','Поймать '+K('Пробел'),'hand','primary',!shipmates(x,n)):'')+
   (!mine||solo?action('brake','Тормоз '+K('F'),'gauge'):'')
  ),stations:shaftPosts,key:'snatch',hints,footer:'Поймайте оба конца одного носка'
 })
}
export function laundryPanel(ctx){
 const {x,n,id}=ctx,d=x.duct,role=washRole(id),solo=n===1
 if(!d.ties&&id==='vent')return gratePanel(ctx)
 if(solo&&id==='vent'&&d.caught<2){
  return shell(ctx,{title:'Голос из трубы',kicker:'Кухня · фильтр забит',ico:'fan',
   body:pair(`<div class="esGrate gone"><div>${sock(0,1,'stuck')}</div><span>В-17</span></div>`,
    text('Вытяжку заклинило. Через решётку торчит одинокий носок. Достаньте его из прачечной рядом с мастерской.')+
    track('К стиральной машине',['escapeWash'],'washing-machine')
   ),footer:'Вернитесь сюда после стирки'
  })
 }
 if(d.gone.length===10)return catchPanel(ctx)
 const has=shipmates(x,n)&&d.ties
 const b=basket(x.seed),[a,j]=morePairs(x.seed,d)[0]
 const hints=[
  'Подходят только два совершенно одинаковых носка. Сверяйте сразу два признака. Например, ищите ромбы с зелёной манжетой.',
  'В одной из оставшихся пар должен быть носок '+sockName(a)+'. У него манжета «'+cuffs[b.edge[a]]+'» и узор «'+feet[b.base[a]]+'».',
  'Выберите номера '+(a+1)+' и '+(j+1)+(solo?'.':' на обоих экранах.')
 ]
 const selected=(t,ids)=>tag(t+' · '+(ids.length?ids.map(v=>v+1).join(' + '):'—'),'check',t==='Вы'?'gold':'mint')
 const other=role?'escapeWash':'vent'
 const lacking=(!solo&&!d.ties)?status('Сначала у вытяжки какаду или Газовый ара снимает решётку на Q.','fan'):!solo&&!has?status('Второй пост свободен. Позовите друга '+(role?'в прачечную.':'к вытяжке над кухней.'),'users-round'):''
 return shell(ctx,{
  ico:'washing-machine',title:'Бюро потерянных носков',
  kicker:solo?'Прачечная · ручная сортировка':role?'Кухня · окошко фильтра':'Прачечная · дверца барабана',top:tag(d.gone.length/2+'/5','check','gold'),
  body:pair(sorting(ctx),
   text('При стирке дверца съела носок. Найдите пять пар, чтобы остался один лишний.')+
   (solo?status('У каждой пары совпадают цвет манжеты и узор на пятке.','target','ready'):
    status(role?'Вы видите узоры. Цвета манжет различит друг у барабана.':'Вы видите манжеты. Узоры видны через вытяжку на кухне.','eye','ready'))+
   text(solo?'Выберите два одинаковых носка.':'Сравните номера. <b>Выберите одну и ту же пару</b> на обоих экранах. Ваш выбор отмечен золотым, выбор друга — бирюзовым.')+
   lacking+
   row(selected('Вы',d.marked[role]),...(solo?[]:[selected('Друг',d.marked[1-role])]))+
   (!solo&&d.marked[role].length?action('sockNote','Передать приметы','send-horizontal','tight'):'')+
   (!solo&&!has?track('К другому посту',[other]):'')
  ),stations:shaftPosts,key:'pairSock',hints,footer:'Подсказка указывает на следующую пару'
 })
}
export function laundryClick(ctx,op,a){
 const {x,id,n}=ctx,d=x.duct,role=washRole(id)
 if(op==='pairSock')ctx.send('sort',+a)
 if(op==='snatch'||op==='brake')ctx.send(op)
 if(op==='sockNote'){
  const b=basket(x.seed)
  ctx.say(d.marked[role].map(i=>sockName(i)+' · '+(role?feet[b.base[i]]:cuffs[b.edge[i]])).join(', '))
 }
}
export function laundryKey(ctx,code,down){
 if(ctx.x.duct.gone.length<10||!['KeyF','Space'].includes(code))return
 if(down)ctx.send(code==='Space'?'snatch':'brake')
 return true
}
export function laundryFrame(ctx){
 const {g,x}=ctx,d=x.duct
 const t=g.now(),rotor=$('#esSockRotor')
 if(!rotor||!d.spin)return
 const current=spinning(d,t)
 rotor.style.transform='rotate('+(360*current.phase)+'deg)'
 const drum=rotor.closest('.esDrum')
 drum.classList.toggle('slow',current.slow)
 drum.classList.toggle('hit',current.go)
 data('#esWashHub',current.go?'Сейчас!':current.slow?'Тише':'Отжим')
 const b=$('[data-do="escape.brake"]')
 if(b)b.disabled=current.slow
}
