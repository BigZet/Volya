import {I,K,safe,$,action,small,plate,row,pair,tag,text,subhead,status,shell,helpLevel,data,postNames,step} from './escapeUI'
import {initialMail,inOffice,office,levels,lanes,pulse,laneIds,valveIds,letterColor,title,points,postsId,rowId,colId,roles,canSet,canSee,sendCapsule,chosenMail,capsuleTime,postBoard} from './escapePostRules.js'
import {code,shaftPosts} from './escapeShaftRules.js'

const address=['В кладовую','За фартуком','Мышиный порт']
const stamps=['ОМ-09','ОМ-12','ОМ-17']
const reports=[
 ['Экспедитор Тихон','Шпульке, в кладовую','Принял четыре кильки для Маркизы. Пятая по накладной проходит как чаевые.','Заплатил жилец с золотым животом. Сначала расписался, потом из вежливости съел мою копию. Пришли ещё бланков.'],
 ['Бригадир Шпулька','Старшему по чердаку','Нас опять обвиняют, что мы обгрызли краску у слухового окна. Мы бы не оставили такой ровный круг. И эмаль у вас всегда была зелёная. Откуда красные крошки?','Тихон, кстати, нашёл там синее перо и три дня подметает им склад.'],
 ['Экспедитор Тихон','Всем ночным сменам','Шпрот нанял крылатых грузчиков. Дали им задание искать мелкие блестящие предметы. Зря.','Утром вороны подали заявление на право собственности на всё блестящее в пределах района. Пончик съел заявление. С ним теперь и работаем.']
]
const names='АБВГД'
const describe=k=>names[colId(k)]+rowId(k)
const hues=['#ffd27b','#7fddff']
const sx=i=>35+62*i,sy=i=>32+39*i
const at=k=>[sx(colId(k)),sy(rowId(k))]
function marker(x,y,isStamp,isLeak,isHidden){
 if(isStamp)return `<g transform="translate(${x} ${y})"><circle r="13" fill="#ffcb67" stroke="#7a4e22" stroke-width="2"/><path d="M-6 0L-1 5L7 -5" fill="none" stroke="#432c16" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/></g>`
 if(isLeak)return `<g transform="translate(${x} ${y})"><circle r="12" fill="#572c2c" stroke="#ff9e86" stroke-width="2"/><path d="M-4 -4L4 4M4 -4L-4 4" stroke="#ffb19b" stroke-width="3" stroke-linecap="round"/></g>`
 return `<circle cx="${x}" cy="${y}" r="8.5" fill="${isHidden?'#24393c':'#40625b'}" stroke="${isHidden?'#a3bab8':'#a8c3a5'}" stroke-width="1.7" ${isHidden?'stroke-dasharray="2 3"':''}/>`
}
function network(ctx,board,mask,role){
 const {x,g}=ctx,m=x.duct.mail
 const fail=m.fail>0?sendCapsule(board,mask):null
 let tracks='',rail='',dots='',buttons='',tabs=''
 for(let i of valveIds){
  const right=(mask>>i&1)!==0,owner=canSet(role,i),y=sy(i)+19.5
  const paint=hues[i%2],icon=right?'→':'←'
  for(let col of points[i]){
   for(let k of [-1,1]){
    if(col+k<0||col+k>=lanes)continue
    let path='M'+sx(col)+' '+sy(i)+' L'+sx(col+k)+' '+sy(i+1)
    tracks+=`<path d="${path}"/>`
    if(k===(right?1:-1))rail+=`<path d="${path}" stroke="${paint}" opacity=".84"/>`
   }
  }
  rail+=`<path d="M313 ${y}H343" stroke="${paint}" stroke-dasharray="3 3" opacity=".47"/>`
  buttons+=`<g transform="translate(346 ${y-16})" id="esRail${i}" class="esMailValve ${owner?'owned':''}" ${owner?'data-do="escape.mailSwitch.'+i+'"':''}>
   <rect x="0" y="0" width="79" height="32" rx="8" fill="${owner?paint:'#153239'}" stroke="${paint}" stroke-width="1.4"/>
   <text x="15" y="21" text-anchor="middle" font-size="14" font-weight="900" fill="${owner?'#1b2e2a':paint}">${i+1}</text>
   <text x="51" y="22" text-anchor="middle" font-size="25" font-family="Arial" font-weight="800" fill="${owner?'#1b2e2a':paint}">${icon}</text>
  </g>`
 }
 for(let i=1;i<=levels;i++){
  const hidden=i!==levels&&!canSee(role,i)
  for(let col of points[i]){
   const id=postsId(i,col)
   const goal=board.dest===col&&i===levels
   dots+=marker(sx(col),sy(i),!hidden&&board.stamps.includes(id),!hidden&&board.leaks.includes(id),hidden)
   if(goal)dots+=`<rect x="${sx(col)-16}" y="${sy(i)-11}" width="32" height="22" rx="3" fill="#80eac6" stroke="#a9ffc9" stroke-width="1.5"/><path fill="none" stroke="#153a36" stroke-width="2.4" d="M${sx(col)-12} ${sy(i)-7}l12 10 12 -10"/>`
  }
  tabs+=`<text x="313" y="${sy(i)+4}" font-weight="750" text-anchor="middle" font-size="13" fill="${hidden?'#8fa69e':'#efe2b8'}">${i}</text>`
 }
 const paths=fail?`<polyline points="${fail.path.map(k=>at(k).join(',')).join(' ')}" stroke="#ff7f65" fill="none" stroke-width="4" stroke-dasharray="5 7"/>`:''
 return `<div class="esCapsules">
  <div class="esDraftTitle"><span>ПНЕВМОПОЧТА · 17-М</span><span>ЗАТВОРЫ</span></div>
  <svg class="esChutes" viewBox="0 0 438 363" aria-label="Пневматическая почта. Укажите направление каждого затвора.">
   <g text-anchor="middle" fill="#c3d9c5" font-size="15" font-weight="900">${laneIds.map(i=>`<text x="${sx(i)}" y="16">${names[i]}</text>`).join('')}</g>
   <path d="M331 12V348" stroke="#8aa8a1" opacity=".41"/>
   <g stroke="#091b1d" stroke-width="14" stroke-linecap="round">${tracks}</g>
   <g stroke="#41605f" stroke-width="9" stroke-linecap="round">${tracks}</g>
   <g stroke-width="3" stroke-linecap="round">${rail}</g>
   ${paths}${dots}${buttons}${tabs}
   <g id="esMailPod" transform="translate(${sx(2)} ${sy(0)})">
    <circle r="14" fill="#ecbd83" stroke="#461d14" stroke-width="2"/>
    <circle r="10" fill="${letterColor[m.count]}" stroke="#ffedc7"/>
    <rect x="-9" y="-4" width="18" height="8" rx="4" fill="#743323"/>
    <rect x="-4" y="-3" width="8" height="6" rx="2" fill="#ffefc9"/>
   </g>
  </svg>
  <div class="esDraftLegend"><span>✓ Печать</span><span>× Пробоина</span><span>${I('mail',13)} Приёмник</span></div>
 </div>`
}
function inbox(ctx){
 const {x,local:c}=ctx,m=x.duct.mail
 const index=Math.min(m.count-1,c.postPage??m.count-1)
 const [who,to,a,b]=reports[index]
 return shell(ctx,{
  title:title[index],ico:'mail-open',kicker:'Диспетчерская грузчиков · архив',
  top:tag(m.count+'/3','mail-open','gold'),
  body:pair(`<article class="esMailPaper"><div class="esMailSeal">${stamps[index]}</div>
   <div class="esMailTo">${to}</div>
   <p>${a}</p><p>${b}</p>
   <div class="esMailFrom">${who}</div>
  </article>`,
   subhead('Полученные письма')+
   title.slice(0,m.count).map((v,i)=>action('mailTab.'+i,v,'mail-open',i===index?'active':'')).join('')+
   (m.count===3?status('Все письма доставлены. Подпись можно оставить отпечатком лапы.','feather','ready'):'')+
   action('mailNext',m.count===3?'Закрыть архив':'Следующее письмо','arrow-right','primary')+
   (m.count<3?action('mailClose','Вернуться позже','arrow-left'):'')
  ),stations:shaftPosts,footer:'Служба мелких грузов Санкт-Петербурга'
 })
}
const advice={
 edge:'Капсула ушла за край.',
 stamp:'Капсула пропустила печать.',
 hole:'Письмо попало в пробоину.',
 dest:'Письмо пришло в чужой ящик.'
}
export function mailbox(ctx){
 const {g,s,x,n}=ctx,m=x.duct.mail
 if(m.reading)return inbox(ctx)
 const {role,together}=roles(x,n,g.id,s.vent)
 const board=postBoard(x.seed,m.count),mask=chosenMail(board,m)
 const hints=[
  'Капсула спускается из центра. Каждая стрелка уводит её на один столбец. Проведите пальцем вдоль цветных линий до приёмника.',
  'Соберите печати '+board.stamps.map(describe).join(' и ')+'. Обойдите пробоины '+board.leaks.map(describe).join(', ')+'.',
  'Направления сверху вниз · '+valveIds.map(i=>board.solution>>i&1?'→':'←').join('  ')+'.'
 ]
 const solo=role===2
 const own=n===1?status('Все восемь затворов у вас.','cog','ready'):
  status((role?'Синие':'Жёлтые')+' стрелки у вас. Пунктирные метки видит друг. Передайте друг другу свои пометки.','users-round','ready')
 const checked=m.ready>>role&1
 const guide=text('Проведите капсулу через <b>две печати</b> к конверту. Меняйте стрелки справа. Каждая сдвигает капсулу на один столбец.')+
  own+(solo?'':action('mailNote','Отправить пометки','send-horizontal','tight'))+
  (m.fail>0?status(advice[sendCapsule(board,mask).reason]+' Проверьте ряд '+m.fail+'.','wind','bad'):'')+
  (!together?status('Нужен второй игрок у стиральной машины.','users-round'):'')+
  (m.go?status('Письмо в пути. Ещё можно перевести нижние стрелки.','wind','ready'):
   action('mailReady',checked?'Ждём напарника':solo?'Отправить':'Готов к запуску','mail','primary',!!checked&&!solo||!together))+
  (!m.go?action('mailClose','Вернуться позже','arrow-left'):'')
 return shell(ctx,{
  title:'Пневмопочта',kicker:'Мышиная смена · '+address[m.count],ico:'mail',
  top:tag((m.count+1)+'/3','mail','gold'),body:pair(network(ctx,board,mask,role),guide),
  stations:shaftPosts,key:'letters'+m.count,hints,footer:'Восемь рядов · два штампа · один конверт'
 })
}
export function mailFrame(ctx){
 const {g,x}=ctx,m=x.duct.mail
 if(!m.go||m.count===3)return
 const el=$('#esMailPod')
 if(!el)return
 const t=capsuleTime(m,g.now())
 const b=postBoard(x.seed,m.count)
 const {path}=sendCapsule(b,chosenMail(b,m))
 const i=Math.min(Math.floor(t),path.length-1),j=Math.min(i+1,path.length-1)
 const a=at(path[i]),z=at(path[j]),u=Math.min(1,t-i)
 const xx=a[0]*(1-u)+z[0]*u,yy=a[1]*(1-u)+z[1]*u
 el.setAttribute('transform','translate('+xx+' '+yy+') rotate('+(t*110)+')')
 for(let k of valveIds)$('#esRail'+k)?.classList.toggle('sealed',m.go+k*pulse<g.now())
}
export function mailClick(ctx,op,a){
 const {x,g,n,s,local:c}=ctx,m=x.duct.mail
 if(op==='mailTab'){c.postPage=+a;ctx.paint();return}
 if(op==='mailNote'){
  const board=postBoard(x.seed,m.count),{role}=roles(x,n,g.id,s.vent)
  const here=a=>a.filter(k=>canSee(role,rowId(k))).map(describe).join(', ')||'нет'
  ctx.say('Вижу печати · '+here(board.stamps)+'. Пробоины · '+here(board.leaks)+'.')
  return
 }
 if(op==='mailClose'||op==='mailNext'||op==='mailOpen')delete c.postPage
 ctx.send(op,op==='mailSwitch'?+a:undefined)
}
export function mailKey(ctx,key,down){
 const m=ctx.x.duct.mail
 if(key==='Space'){
  if(down)mailClick(ctx,m.reading?'mailNext':'mailReady')
  return true
 }
 const i=Number(key.replace('Digit',''))-1
 if(Number.isInteger(i)&&i>=0&&i<8&&!m.reading){
  if(down)mailClick(ctx,'mailSwitch',String(i))
  return true
 }
}

