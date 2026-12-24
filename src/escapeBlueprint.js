import {partIds,parts} from './shared'
import {I,K,safe,action,small,plate,row,pair,tag,text,subhead,status,track,shell} from './escapeUI'
import {axles,dies,stamps,forgeOf,committee} from './escapeForgeRules.js'

const badges=['wrench','nut','bolt']
const clues=['Посмотрите на кухонной столешнице у щитка.','Слева от проигрывателя, на низкой тумбе.','Высоко на полке рядом с прихожей.']
const washer=(id,size=21)=>{
 if(id<0)return '<span class="esWasher none">?</span>'
 const [name,icon,color]=stamps[id]
 return `<span class="esWasher" style="--tint:${color}" title="${name}">${I(icon,size)}</span>`
}
function pin(x,y,r){
 return `<circle cx="${x}" cy="${y}" r="${r}"/><circle cx="${x}" cy="${y}" r="${r-4}"/><path d="M${x-r-6} ${y} h${2*r+12} M${x} ${y-r-6} v${2*r+12}" stroke-width=".9"/>`
}
function blueprint(ctx){
 const has=i=>ctx.s.parts.includes(partIds[i])
 const slider=(i,x,y)=>'style="opacity:'+(has(i)?1:.72)+';transform:translate('+(has(i)?'0px,0px':x+'px,'+y+'px')+')"'
 const label=(i,x,y)=>`<g class="${has(i)?'found':''}"><circle cx="${x}" cy="${y}" r="13" fill="#19518a"/><text x="${x}" y="${y+6}" font-size="18" text-anchor="middle" stroke="none" fill="#fffbe2">${i+1}</text></g>`
 return `<div class="esPrint"><svg viewBox="0 0 580 452" fill="none" stroke="#e1f5ee" stroke-width="1.9" stroke-linejoin="round">
 <defs><pattern id="esLines" patternUnits="userSpaceOnUse" width="7" height="7" patternTransform="rotate(28)"><path d="M1 0V7" stroke="#9ed8df" stroke-width="1.4"/></pattern></defs>
 <rect x="2" y="2" width="576" height="448"/>
 <path d="M15 2V450M315 370H578M315 405H578M465 405V450M315 370V450M15 44H196V2"/>
 <g fill="#d8f2f4" stroke="none" font-family="Consolas,monospace" font-size="18"><text x="35" y="30">МЕХАНИКА  •  17</text>
 <text x="332" y="394" font-size="20">АРА  •  ГАЗОВЫЙ</text><text x="332" y="434">СБОРКА  01</text><text x="498" y="434">1:2</text></g>
 <g stroke-dasharray="17 6 3 6" stroke-width=".8"><path d="M23 125H267M190 38V296M100 18L460 364M393 110L182 299"/></g>
 <g opacity=".8" stroke-width="1"><path d="M43 79V61M43 70H222M222 22V82M38 75l10 -10M217 75l10 -10M39 163V245M39 236H148M148 217V244M34 242l10 -12M143 242l10 -12M28 265H352M345 252V388M38 250V385M38 378H345M31 385l14 -14M338 385l14 -14"/></g>
 <g fill="#bde4e9" stroke="none" font-size="16" font-style="italic"><text x="119" y="60">179</text><text x="79" y="228">109</text><text x="173" y="371">307</text></g>
 <g ${slider(0,28,-23)}>
 <path d="M42 104Q45 82 94 63Q133 51 159 60Q192 69 215 111L267 134L442 281Q480 313 522 332L536 344Q537 360 522 363L463 338L242 181L193 157Q179 175 164 157L141 106Q89 92 42 114Z" fill="#a5d7de18"/>
 <path d="M42 104Q94 66 140 90L146 112L124 107L83 107L43 115Z" fill="url(#esLines)"/>
 ${Array.from({length:16},(_,i)=>`<path d="M${52+5.6*i} ${112-7*Math.sin(i/5)}l3 6 3 -7"/>`).join('')}
 <path d="M177 95Q195 86 221 115L283 166L276 183L222 142L177 148Z" fill="url(#esLines)"/>
 <path d="M303 188L512 344L462 320L291 195Z"/>
 ${pin(188,126,13)}${pin(247,153,9)}
 </g>
 <g ${slider(2,-7,37)}>
 <path d="M45 135Q104 149 142 125Q164 108 194 128L259 176Q281 183 291 203L377 331L386 348L376 353L350 337Q283 269 252 212L151 157L79 155Z" fill="#cee6df23"/>
 <path d="M46 135Q107 121 142 125L131 142L74 146Z" fill="url(#esLines)"/>
 ${Array.from({length:14},(_,i)=>`<path d="M${53+5.7*i} ${135-7*Math.sin(i/8)}l3 -7 3 6"/>`).join('')}
 <path d="M240 185L280 216L371 341L312 269L273 210Z"/>
 ${pin(251,188,8)}${pin(278,210,7)}
 </g>
 <g ${slider(1,91,-67)} transform-origin="283 183">
 <path d="M256 214L322 154L343 173L278 234Z" fill="url(#esLines)"/>
 <path d="M263 190L288 167L321 202L295 225Z" fill="#20568a"/>
 ${Array.from({length:9},(_,i)=>`<path d="M${265+i*2.72} ${190-i*2.6}l32 34"/>`).join('')}
 </g>
 <path d="M329 55H268L216 99M507 119H450L382 145M116 303H149L218 210"/>
 ${label(0,334,55)}${label(1,513,119)}${label(2,103,303)}
 </svg></div>`
}
export function partsPanel(ctx){
 const {s,g}=ctx
 const entries=partIds.map((id,i)=>{
  const ok=s.parts.includes(id)
  const person=s.freight?.[id]?.who,who=person&&g.players.get(person)
  const what=ok?'На верстаке':who?'Несёт '+safe(who.name):s.freight?.[id]?.pos?'Улетела с полки. Поставьте метку.':clues[i]
  return `<button class="esPart ${ok?'ready':''}" data-do="escape.track.${who?'bench':id}" ${ok?'disabled':''}><i>${i+1}</i><span><b>${parts[i]}</b><small>${what}</small></span>${I(ok?'circle-check':who?'feather':'map-pin',19)}</button>`
 }).join('')
 return shell(ctx,{
  ico:'wrench',title:'Ключ к свободе',kicker:'Мастерская · чертёж Бруно',stations:['bench'],
  top:tag(s.parts.length+'/3 детали','nut'),
  body:pair(blueprint(ctx),text('«Четыре шайбы я снял. Молчит уже третий день. Кто разберётся, куда их вернуть?» <b>Б.</b>')+
   '<div class="esDetails">'+entries+'</div>'+
   status('Нажмите на деталь, чтобы отметить её. Подхватите на E, принесите сюда и ещё раз нажмите E.','map-pin')+
   action('track.'+partIds.filter(id=>!s.parts.includes(id)).join(','),'Отметить все детали','map','primary')),
  footer:'Лист 17 · Сборочный чертёж'
 })
}


function record(ctx,clues){
 const {x,n,g}=ctx,crew=committee(x,n,g.id)
 const prior=ctx.local.tests&&x.forge.trials.length
 const lines=prior?x.forge.trials:clues
 const rows=lines.map(({guess,score},k)=>{
  const stamp=guess.map(i=>washer(i,19)).join('')
  const marks=score.map((v,col)=>crew.several&&crew.seat<2&&crew.seat!==col?'<i>?</i>':'<b>'+v+'</b>').join('')
  return `<div class="esProof"><em>${k+1}</em>${stamp}${marks}</div>`
 }).join('')
 return `<section class="esBinder"><header><b>${prior?'Свежие оттиски':'Записи Бруно'}</b><em>ЛИСТ № ${prior?'18':'17'}</em></header>
  <div class="esProof legend"><span>Пробная сборка</span><span>Точно</span><span>Мимо</span></div>
  ${rows}
  <div class="esBinderFoot"><i>0</i><span>____________________</span><b>Мастер &nbsp;Б.</b></div>
 </section>`
}
export function pressPanel(ctx){
 const {g,x,n,local:c}=ctx,f=x.forge,crew=committee(x,n,g.id)
 const {target,clues}=forgeOf(x.seed),slots=axles.filter(crew.mine),other=axles.filter(i=>!crew.mine(i))
 if(!slots.includes(c.socket))c.socket=slots.find(i=>f.picked[i]===-1)??slots[0]
 const mistakes=f.trials.length,latest=f.trials[0]
 const pick=axles.map(i=>{
  const on=i===c.socket,mine=crew.mine(i)
  const who=crew.flock[i%crew.count],name=mine?'Вы':safe(g.players.get(who)?.name||'Друг')
  const duplicate=f.picked[i]!==-1&&f.picked.filter(k=>k===f.picked[i]).length>1
  return `<button class="esSocket ${on?'on':''} ${duplicate?'bad':''}" data-do="escape.socket.${i}" ${mine?'':'disabled'}><b>${i+1}</b>${washer(f.picked[i])}<i>${name}</i></button>`
 }).join('')
 const stock=dies.map(i=>{
  const chosen=f.picked.indexOf(i)
  return `<button class="esStock ${chosen!==-1?'in':''}" data-do="escape.die.${i}" ${slots.length?'':'disabled'} title="${stamps[i][0]}">${washer(i)}<span>${i+1}</span></button>`
 }).join('')
 const duplicate=axles.some(i=>f.picked[i]>=0&&f.picked.indexOf(f.picked[i])!==i)
 const role=crew.several?status(crew.waiting?'Позовите вторую птицу к верстаку. У неё вторая колонка.':crew.seat===0?'У вас точные оттиски. Узнайте у друга числа «Мимо».':crew.seat===1?'У вас числа «Мимо». Отправьте их другу.':'Сверяйте обе колонки. Подскажите мастерам, где ошибка.','users-round',crew.waiting?'':'ready'):''
 const hints=[
  'В каждой строке ровно четыре разные шайбы. «Точно» и «Мимо» вместе дают число шайб в ключе. Остальные из этой строки лишние.',
  'Сравните строки с тремя или четырьмя совпадениями. Если «Точно» равен нулю, вычеркните каждый знак из стоящей под ним позиции.',
  'Под первой осью отпечатались '+stamps[target[0]][0].toLowerCase()+', под второй — '+stamps[target[1]][0].toLowerCase()+'.',
  'Слева направо · '+target.map(i=>stamps[i][0]+' ('+(i+1)+')').join(', ')+'.'
 ]
 const log=mistakes?row(action('tests',c.tests?'К записям Бруно':'Наши пробы · '+mistakes,'notebook-pen','tight'),tag('Последняя проба · '+(crew.seat===1&&crew.several?'?':latest.score[0])+' / '+(crew.seat===0&&crew.several?'?':latest.score[1]),'hammer')):''
 const buttons=row(action('stampTest',duplicate?'Шайбы не повторяются':'Опрессовать','hammer','primary',duplicate||f.picked.includes(-1)||crew.waiting),
  crew.several&&crew.seat<2?action('figures','Передать числа','send-horizontal','tight'):'')
 return shell(ctx,{
  ico:'wrench',kicker:'Мастерская · набор шайб',title:'Кто открутил попугая?',top:tag('1 / 2','cog'),stations:['bench'],hints,key:'press',
  body:pair(record(ctx,clues)+log,
   text('Бруно оставил пять неудачных сборок.<br><b>Точно</b> — шайба на своей оси. <b>Мимо</b> — шайба нужна, но стоит не там.')+
   role+
   '<div class="esSockets">'+pick+'</div>'+
   text('Выберите ось, затем шайбу. Каждая нужна не больше одного раза.')+
   '<div class="esStocks">'+stock+'</div>'+
   buttons,'esMachineBook'),
  footer:'Шайбу можно сменить до опрессовки'
 })
}
export function pressClick(ctx,op,a){
 const {g,x,n,local:c,send,paint,say}=ctx,crew=committee(x,n,g.id)
 if(op==='tests'){c.tests=!c.tests;paint()}
 if(op==='socket'&&crew.mine(+a)){c.socket=+a;paint()}
 if(op==='die'&&crew.mine(c.socket)){
  const current=c.socket
  send('stampSelect',[current,+a])
  const pending=axles.find(i=>crew.mine(i)&&i!==current&&x.forge.picked[i]===-1)
  if(pending!==undefined)c.socket=pending
 }
 if(op==='stampTest')send('stampTest')
 if(op==='figures'){
  const trials=c.tests&&x.forge.trials.length
  const list=trials?x.forge.trials:forgeOf(x.seed).clues
  if(crew.seat<2)say((trials?'Наши пробы':'Записи Бруно')+' · '+(crew.seat?'Мимо':'Точно')+' · '+list.map(q=>q.score[crew.seat]).join(' — '))
 }
}
export function pressKey(ctx,k,down){
 const d=+k.match(/^(?:Digit|Numpad)([1-6])$/)?.[1]
 if(!d)return
 if(down)pressClick(ctx,'die',d-1)
 return true
}

