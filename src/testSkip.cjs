'use strict'

// Test commands work on the same state as the actual puzzles. No shadow
// chapter counter: real play, a reload, or a different bird can take over.
const {rings, vaneNames, solvedCircuit}=require('./shared.js')
const {chartOf, clockOf}=require('./escapeRules.js')
const {network}=require('./escapeWindowRules.js')
const {ductOf, morePairs}=require('./escapeShaftRules.js')
const {postmark, orderOf}=require('./escapeOrderRules.js')
const {bagOf, arrangements}=require('./escapePackRules.js')
const {postLayout, parcel, roofPosts}=require('./postalRules.js')
const {level}=require('./tiltRules.js')
const {windCounts}=require('./windRules.js')
const {lamp}=require('./fresnelRules.js')
const {sightings}=require('./reserveRules.js')
const {chapter, newRelief}=require('./templeRules.js')
const {fallTime, resetDial, carrier, bands}=require('./rescueRules.js')
const {seats, restNames}=require('./homingRules.js')

const key=text=>text.toLowerCase().replaceAll('ё','е').replace(/[\s_-]+/g,'')
const via={balcony:'Балкон',shaft:'Вентиляция',courier:'Сумка курьера'}

function apartment({r,p,s,add}){
 const x=s.escape,b=x.bal,d=x.duct,o=x.shop
 const preferred=Object.hasOwn(via,x.branch)?x.branch:p?.bird===3?'courier':[4,5].includes(p?.bird)?'shaft':'balcony'
 const routes={balcony:s.window,shaft:s.vent,courier:o.packed}
 const ready=Object.keys(routes).find(id=>routes[id]&&via[id]===s.trip?.via)
   ||(routes[preferred]?preferred:Object.keys(routes).find(id=>routes[id]))
 const path=ready||preferred
 const route=id=>{x.branch=id}
 // /tp балкон opens the physical window so the bird can fly there. It
 // never solves the navigation puzzle, which is still required for travel.
 const exitReady=s.open&&x.ready&&ready

 add('song','Мелодия замка',s.solved||s.open,'',()=>{
   s.seen=s.solved=true;s.notes=s.seq.slice()
 },'melody замок мелодия')
 add('cage','Дверца клетки',s.open,'song',()=>{
   s.open=true;s.held=0;s.by=''
 },'door latch lock клетка дверца засов')
 add('scope','Три огонька на лоджии',x.count===3,'cage',()=>{
   x.signals=[true,true,true];x.count=3
 },'telescope lens lights signals телескоп замеры огни огоньки труба лоджия подзорная_труба')
 add('chart','Пеленгатор в кабинете',x.decoded,'scope',()=>{
   x.marks=chartOf(x.seed).marks.slice();x.decoded=true;delete x.draft
 },'pc map computer desk plotter radar bearing пеленгатор карта схема пк компьютер комп кабинет')
 add('clock','Тайник в будильнике',x.ready,'chart',()=>{
   x.hands=clockOf(x.seed).target.slice()
   x.ready=true;x.openedAt=Date.now();x.wind=0;x.wound=[]
 },'alarm time bedroom часы будильник тайник спальня')

 // Only solve the chosen way out. Alternate powers may already have opened
 // a latch without completing the corresponding manual challenge.
 add('tv','Любимый канал кота',b.tuned===3,'clock',()=>{
   route('balcony')
   b.tuned=3;s.distracted=Math.max(s.distracted,Date.now()+50000)
   r.esTv=null
 },'remote cat кот пульт телевизор')
 add('handle','Ручка окна',s.handle,'tv',()=>{
   route('balcony')
   s.handle=true;delete s.freight.handle
 },'ручка')
 add('power','Электрощиток',s.power,'clock',()=>{
   route('balcony')
   s.power=true;s.tiles=solvedCircuit.slice()
   b.grid=network(x.seed).target.slice();b.wirePing=null
 },'panel circuit wires fuse питание провода щиток')
 add('window','Окно на балконе',s.window,b.bolts?'clock':'handle power',()=>{
   route('balcony')
   s.window=true;b.stages=3;r.esLift=null
 },'balcony lift окно рама балкон')

 add('washer','Стирка и фильтр',d.caught===2&&d.ties,'clock',()=>{
   route('shaft')
   d.gone.push(...morePairs(x.seed,d).flat())
   Object.assign(d,{ties:true,caught:2,marked:[[],[]],spin:0,port:0})
 },'laundry socks wash стирка машинка носки прачечная стиралка')
 for(let i=0;i<4;i++){
   const last=i===3
   add(last?'shaft':'valve'+(i+1),last?'Выход из вентиляции':'Клапан '+(i+1),
       last?s.vent:d.done>i,i?'valve'+i:'washer',()=>{
     route('shaft')
     const maze=ductOf(x.seed)
     Object.assign(d,{cell:maze.goals[i],face:maze.door[i],done:Math.min(3,i+1),
       lights:0,signal:0,boost:0,flying:!last,step:d.step+1})
     if(last)s.vent=true
   },last?'vent duct maze вентиляция шахта вытяжка лабиринт решетка':'клапан'+(i+1))
 }

 add('stamp','Марка на открытке',o.sealed,'clock',()=>{
   route('courier')
   s.addressKnown=true
   Object.assign(o,{digits:s.address.join(''),address:true,ink:postmark(x.seed).grid,
     sealed:true,stampReady:0,sign:null})
 },'post postcard марка открытка домофон')
 add('voice','Голос жако',o.call===2,'stamp',()=>{
   route('courier')
   Object.assign(o,{speaking:0,voiceReady:0,call:2})
   r.esTalk=null
 },'call phone голос телефон жако звонок')
 add('order','Заказ продуктов',s.delivery,'voice',()=>{
   route('courier')
   o.cart=orderOf(x.seed).items.slice();o.ok=[];o.ring=null
   s.delivery=Date.now()
 },'shop cart заказ корзина')
 add('courier','Сумка курьера',o.packed,'order',()=>{
   route('courier')
   const bag=bagOf(x.seed)
   o.tray=arrangements(bag,1,o.tray)[0]||arrangements(bag,1)[0]
   s.delivery=Math.min(s.delivery,Date.now())
   o.packed=true
 },'delivery pack packing bag курьер доставка сумка упаковка')

 add('exit','Выход из квартиры',exitReady,'clock '+(path==='balcony'?'window':path),()=>{},
   'escape apartment flat выход квартира')
 add('city','Перелёт в Петербург',s.reached>=1&&s.route&&exitReady,'exit',()=>{
   s.route=via[path]
   if(!s.ways.includes(s.route))s.ways.push(s.route)
 },'town neva spb город питер петербург санкт_петербург нева',1)
 return ['cage','scope','chart','clock','exit','city']
}

// The trade and the postal route can be done in either order. Do not spend
// real inventory from birds who have goods on the scales during a test.
function giveBackGoods(r,api){
 const a=r.s.alley
 if(!a.coffer?.length)return
 for(const q of r.list.values()){
   if(api?.bazaar?.leave)api.bazaar.leave(r,q)
   else{
     const bag=q.stats?.bag
     if(!bag)continue
     for(const item of a.coffer)if(item.owner===q.id)bag[item.k]=(bag[item.k]||0)+1
     a.coffer=a.coffer.filter(item=>item.owner!==q.id)
   }
 }
}

function city({r,s,api,add}){
 const d=s.postal,a=s.alley,box=s.attic,l=s.lamp
 add('post','Сортировка писем',d.sorted,'',()=>{
   d.sorted=true;d.board=postLayout(d.seed).key.slice()
   d.crew=[];d.pencil=[];d.wrong=0
 },'sort postal stamps mailbox postbox почта почтамт сортировка')
 const letters=roofPosts.map(([name],i)=>{
   const id='letter'+(i+1)
   add(id,'Письмо · '+name,d.delivery[i]==='+','post',()=>{
     d.delivery[i]='+';d.handed[i]=false;d.partner[i]=''
     if(r.postFlights)r.postFlights=r.postFlights.filter(f=>f.i!==i)
   },'письмо'+(i+1))
   return id
 })
 add('letters','Шесть писем на крышах',parcel(s),letters.join(' '),()=>{},
   'mail roofs delivery parcels письма крыши доставка')
 add('boss','Ключ Маркизы',a.loftKey,'',()=>{
   giveBackGoods(r,api)
   a.truce=true;a.loftKey=true
   if(!a.deals.includes('ringKey')){a.trust++;a.deals.push('ringKey')}
 },'trade mafia key cats cat маркиза коты мафия ключ сделка')
 for(let i=0;i<3;i++){
   add('attic'+(i+1),'Замок чемодана · '+(i+1),box.chapter>i||s.band,
       i?'attic'+i:'letters boss',()=>{
     if(i===2){
       s.band=true;box.crew=[]
       box.active=level(box.seed,i).end.slice()
     }else box.active=level(box.seed,i+1).start.slice()
     box.best[i]=box.steps
     Object.assign(box,{chapter:i+1,lever:0,stack:[],dir:-1,by:[],n:box.n+1,win:0,
       hints:0,steps:0,stops:0,tip:null,until:0,who:'',left:0})
   },'замок'+(i+1)+' чемодан'+(i+1))
 }
 add('attic','Чемодан на чердаке',s.band,'attic3',()=>{},
   'loft lock band suitcase box tilt чердак замок чемодан кольцо17')
 for(let i=0;i<3;i++){
   add('wind'+(i+1),'Флюгер · '+vaneNames[i],s.vanes[i],'attic',()=>{
     s.weather.beats[i]=windCounts[i];s.vanes[i]=true;s.headings[i]=s.direction[i]
     // This station runs on a separate live channel. Releasing the crew
     // also tells the mounted clients to resume free flight.
     if(r.wx?.[i]){
       for(const id of [...r.wx[i].crew]){
         const q=r.list.get(id)
         if(q){api?.wx?.leave?.(r,q);q.hand=null}
       }
       r.wx[i]=null
     }
     if(r.wxLast?.i===i)delete r.wxLast
   },'vane'+i+' флюгер'+(i+1)+' '+['roof крыша','hotel отель гостиница','observatory dome обсерватория купол'][i])
 }
 add('wind','Три флюгера',s.vanes.every(Boolean),'wind1 wind2 wind3',()=>{},
   'vane vanes weather ветер флюгеры флюгер')
 for(let i=0;i<3;i++){
   add('lens'+(i+1),'Стекло маяка · '+(i+1),l.stage>i||s.beacon,i?'lens'+i:'wind',()=>{
     l.best[i]=l.moves
     if(i===2){s.beacon=true;l.crew=[];l.mask=lamp(l.seed,i).sol}
     else l.mask=lamp(l.seed,i+1).start
     Object.assign(l,{stage:i+1,win:0,moves:0,n:l.n+1,history:[],hints:0,focus:-1,tip:-1,by:[],erase:0,byWho:''})
   },'beacon'+(i+1)+' маяк'+(i+1)+' линза'+(i+1))
 }
 add('beacon','Фонарь маяка',s.beacon,'lens3',()=>{},
   'lamp light lighthouse optics prism lens маяк линза линзы фонарь оптика')
 for(let i=1;i<=rings.length;i++){
   add('ring'+i,'Кольцо над Невой · '+i,s.rings>=i,'beacon',()=>{s.rings=i},'кольцо'+i)
 }
 add('rings','Кольца над Невой',s.rings>=rings.length,'ring'+rings.length,()=>{},
   'flight sky ring race кольцо кольца трасса')
 add('ship','Посадка на «Зарю»',s.reachedPort,'rings',()=>{
   s.reachedPort=true;s.reached=Math.max(s.reached,2)
   for(const q of r.list.values())q.aboard=0
 },'boat port deck trawler корабль траулер заря порт палуба')
 // The boat unlocks travel before the first real departure. A previous
 // test teleport can also set reached without completing the port story.
 const visited=s.reserve.nest||s.rewards?.includes('forest')||s.finished
 add('forest','Перелёт в заповедник',s.reachedPort&&visited,'ship',()=>{},
   'garden reserve jungle лес сад старый_сад заповедник тропики джунгли',2)
 return ['post','letters','boss','attic','wind','beacon','rings','ship','forest']
}

function forest({r,s,p,api,add}){
 const o=s.reserve,d=o.island
 add('nest','Гнездо на капоке',o.nest,'',()=>{o.nest=true},
   'tree kapok дерево гнездо капок')
 add('shrine','Лик Солнца',o.shrine,'nest',()=>{o.shrine=true},
   'rune waterfall falls cave водопад лик грот руна')
 const photos=sightings.map((bird,i)=>{
   const id='photo'+(i+1)
   add(id,'Снимки · '+bird.nick,o.observed[i]===3,'shrine',()=>{
     o.observed[i]=3;o.rest[i]=o.call[i]=0;o.first[i]=null
     for(const q of r.list.values())if(q.cameraTripod?.i===i){
       if(api?.field?.leave)api.field.leave(r,q)
       else delete q.cameraTripod
     }
   },bird.nick+' фото'+(i+1)+' field'+i+' камера'+(i+1)+' camera'+(i+1)+' '+['веранда домик','лагуна lagoon','венец crown'][i])
   return id
 })
 add('photos','Три полевые камеры',o.observed.every(n=>n===3),photos.join(' '),()=>{},
   'camera cameras field photo shots фото камера камеры подвески снимки')
 for(let i=0;i<3;i++){
   add('temple'+(i+1),chapter[i],s.temple||d.stage>i,i?'temple'+i:'photos',()=>{
     d.best[i]=[d.moves,d.hints,d.actors.length]
     Object.assign(d,{stage:i+1,v:d.v+1,flash:0,marks:[],actors:[],history:[],log:[],
       hint:-1,hints:0,moves:0,ask:-1,pointed:-1,until:0,by:''})
     if(i===2){s.temple=true;d.crew=[];d.paths=[]}
     else d.paths=newRelief(o.seed,i+1)
   },'храм'+(i+1)+' мосты'+(i+1))
 }
 add('temple','Три рельефа храма',s.temple,'temple3',()=>{},
   'bridges bridge islands relief hashi ruins sun мосты храм рельефы острова солнце руины')
 add('diary','Дневник смотрителя',o.log,'temple',()=>{o.log=true},
   'log book дневник смотритель книга журнал')
 add('ropes','Стропы под аркой',o.straps===7,'diary',()=>{
   o.opened||=Date.now();o.straps=7;o.drop=Date.now()
 },'arch cords chest узлы арка стропы сундук')
 add('bag','Спасательная сумка',o.sling,'ropes',()=>{
   const now=Date.now()
   o.drop=Math.min(o.drop||now,now-fallTime)
   o.opened=Math.min(o.opened||now,o.drop)
   o.sling=now
 },'sling rescue basket сумка грелка')
 for(let i=0;i<3;i++){
   add('radio'+(i+1),'Эфир · '+bands[i],o.transmit||o.receiver.stage>i,i?'radio'+i:'diary',()=>{
     if(i===2){
       o.transmit=Date.now()
       Object.assign(o.receiver,{knobs:carrier(o.seed,i).lock,crew:[],lock:0,revision:o.receiver.revision+1})
     }else o.receiver=resetDial(o.seed,i+1,o.receiver)
   },'радио'+(i+1))
 }
 add('radio','Радиорубка',o.transmit,'radio3',()=>{},
   'tuner receiver station радио связь эфир приемник станция рация радиорубка маяк17')
 add('lesson','Уроки для Плюши',o.train===2,'bag radio',()=>{
   Object.assign(o,{lesson:3,train:2,gesture:0,startCall:0,tutors:[]})
 },'lessons train teach plush chick baby птенец плюша урок уроки жесты малыш')
 for(let i=1;i<=seats;i++){
   add('leg'+i,'Перелёт · '+restNames[i],o.stops>=i,i===1?'lesson':'leg'+(i-1),()=>{
     // Keep calls already made on this leg without awarding perfect calls
     // on any leg that nobody actually flew.
     const calls=o.departed?o.echoes.filter(Boolean).length:0
     o.bestCalls+=calls;o.progressCalls[i-1]=calls
     Object.assign(o,{stops:i,arrived:Date.now(),departed:0,echoes:[],leader:'',calm:false})
   },'escort'+i+' этап'+i+' перелет'+i)
 }
 add('escort','Полёт до гнезда',o.stops>=seats,'leg'+seats,()=>{},
   'flight home route путь полет перелет сопровождение')
 add('finish','Воссоединение',s.finished,'escort',()=>{
   o.calm=false;s.finished=true;s.end=Date.now()
   if(p?.id&&!o.homeCrew.includes(p.id)&&o.homeCrew.length<30)o.homeCrew.push(p.id)
 },'end final win finale финиш финал конец воссоединение')
 return ['nest','shrine','photos','temple','diary','bag','radio','lesson','escort','finish']
}

// Titles and aliases are an allowlist, never property paths into a room.
// The public list stays short. Optional named stages (e.g. temple2) are
// also accepted when testing a single board in a longer puzzle.
function chapterPlan(r,p,api){
 const tasks=new Map(),lookup=new Map()
 function add(id,title,done,needs,complete,aliases,zone){
   const task={id,title,done:!!done,needs:needs?needs.split(' '):[],complete,zone,aliases:aliases.split(' ')}
   tasks.set(id,task)
   for(const name of [id,title,...task.aliases])lookup.set(key(name),task)
 }
 const build=[apartment,city,forest][r?.s?.zone]
 const order=build?build({r,s:r.s,p,api,add}):[]
 return {tasks,lookup,menu:order.map(id=>tasks.get(id))}
}

function listTasks(r,details=false){
 const {menu,tasks}=chapterPlan(r)
 if(!details)return menu.map(({id,title,done})=>({id,title,done}))
 // Only main tasks have stable numbers. Named substeps follow in story order.
 return [...menu,...[...tasks.values()].filter(t=>!menu.includes(t))].map(({id,title,done,aliases},i)=>({
   id,title,done,aliases,stage:i>=menu.length
 }))
}

function skipTask(r,p,target='',api){
 const invalid={ok:false,text:'Такой задачи здесь нет. Введите /tasks для списка.'}
 if(typeof target!=='string'||target.length>128)return invalid
 const {menu,tasks,lookup}=chapterPlan(r,p,api)
 if(!menu.length)return invalid
 const name=target.trim(),id=key(name)
 let task
 if(!name||['next','дальше','следующая'].includes(id)){
   task=menu.find(t=>!t.done)
   if(!task){
     const last=menu.at(-1)
     return {ok:false,text:'Глава пройдена. '+(last.zone?'Для перелёта введите /skip '+last.id+' или нажмите U.':'Для перелёта нажмите U.')}
   }
 }else if(/^[1-9]\d?$/.test(name))task=menu[Number(name)-1]
 else task=lookup.get(id)
 if(!task)return invalid
 // A named departure is repeatable on a return trip. Repeating any
 // other target must not silently select the next task.
 if(task.done&&task.zone==null)return {ok:false,text:'Уже пройдено · '+task.title}
 const done=new Set()
 function visit(t){
   if(t.done||done.has(t))return
   for(const parent of t.needs)visit(tasks.get(parent))
   t.complete()
   done.add(t)
 }
 if(task.done)task.complete()
 else visit(task)
 const out={ok:true,text:'Пропущено · '+task.title}
 if(task.zone!=null)out.zone=task.zone
 return out
}

module.exports={skipTask,listTasks}
