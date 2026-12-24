import {commands,parseCommand,normalizeCommand,findPlace,coords} from './commandNames.js'
import {testPlaces} from './testPlaces.js'
import {zoneNames} from './shared'
import {freeSpace} from './landing'
import {I,safe,square,toast} from './ui'

const chapters=['квартира','город','лес']
export function testConsole(g){
 let allowed=false,field=null,menu,rows=[],current=-1,waiting=false,tasks=[],back=false,pending='',last='',resumeLook=false
 const command=()=>field?.value.trimStart().startsWith('/')
 const location=()=>g.flight.p.toArray().map(n=>+n.toFixed(3)).join(' ')
 const search=(q,...texts)=>texts.some(t=>normalizeCommand(t).includes(q))
 const emit=line=>g.send({t:'testCmd',line})

 function attach(input){
  if(!allowed)return
  field=input;rows=[];current=-1;waiting=false
  field.placeholder='Написать стае или / для команд'
  menu=document.createElement('section')
  menu.className='pilotMenu';menu.hidden=true
  menu.innerHTML='<header>'+I('terminal',18)+'<span>Консоль</span><small></small>'+square('close','x','Закрыть')+'</header>'+
   '<div class="pilotChapters">'+chapters.map((place,i)=>'<button data-do="hop.'+i+'" title="Подставить команду для перехода">'+I(['house','building-2','tree-palm'][i],16)+'<span>/tp '+place+'</span></button>').join('')+'</div>'+
   '<div class="pilotChoices"></div><div class="pilotNote" role="status"></div>'
  field.form.before(menu)
  field.addEventListener('input',()=>{
   // Pasting a full command into the automatically inserted slash.
   if(field.value.startsWith('//'))field.value=field.value.replace(/^\/{2,}/,'/')
   draw()
  })
 }
 function open(){
  const relock=g.restoreLock||g.locked
  if(g.dialog)g.dismiss(false)
  g.show('chat');g.restoreLock=!!relock
  fill('/')
 }
 function fill(text){
  field.value=text;field.focus({preventScroll:true});field.setSelectionRange(text.length,text.length)
  draw()
 }
 function select(i){
  if(!rows.length)return
  const list=menu.querySelector('.pilotChoices')
  list.children[current]?.classList.remove('chosen')
  current=(i+rows.length)%rows.length
  const el=list.children[current];el.classList.add('chosen')
  el.scrollIntoView({block:'nearest'})
 }
 function note(text,problem=false){
  const el=menu.querySelector('.pilotNote')
  el.classList.toggle('mistake',problem)
  el.textContent=text
 }
 function draw(){
  if(!field?.isConnected)return
  const visible=command()
  menu.hidden=!visible
  field.closest('.box').classList.toggle('pilotConsole',visible)
  if(!visible)return
  if(!waiting){
   waiting=true
   emit('/tasks')
  }
  const line=field.value.trimStart(),{name,key,arg}=parseCommand(line),q=normalizeCommand(arg)
  const zone=g.s.zone
  let title=zoneNames[zone],hint='↑ ↓  выбор    ·    Tab  подставить    ·    Enter  выполнить'
  const list=menu.querySelector('.pilotChoices')
  menu.querySelector('.pilotChapters').hidden=!!(key&&name!=='help'&&name!=='places'&&name!=='tp')
  function push(value,description,icon,tag='',done=false){
   rows.push({value,description,icon,tag,done})
  }
  current=-1;rows=[]
  if(name==='places'||name==='tp'){
   title='Телепорт'
   const candidates=testPlaces.filter(p=>search(q,p.id,p.title,...p.aliases))
   const exact=findPlace(q)
   candidates.sort((a,b)=>Number(b===exact)-Number(a===exact)||Number(b.zone===zone)-Number(a.zone===zone))
   const players=[...g.players.values()].filter(p=>p.id!==g.id)
   for(const p of players){
    const label=players.some(o=>o.id!==p.id&&o.name===p.name)?p.id:p.name
    if(search(q,'@'+p.name,'@'+label))push('/tp @'+label,p.name,'users-round','Стая')
   }
   for(const p of candidates)push('/tp '+p.id,p.title,'map-pin',zoneNames[p.zone])
   const xyz=coords(arg)
   if(xyz)push('/tp '+arg,'В указанную точку','crosshair',zoneNames[zone])
   hint=exact&&exact.zone!==zone&&g.players.size>1?'В другую главу переместится вся стая. Enter — перейти.':'/tp место   ·   /tp @имя   ·   /tp X Y Z    ·    /back  обратно'
  }else if(name==='tasks'||name==='skip'){
   title='Задания · '+zoneNames[zone]
   if(name==='skip'&&!arg)push('/skip','Ближайшая непройденная задача','fast-forward')
   const taskRows=tasks.map((p,i)=>({...p,number:p.stage?'':String(i+1)}))
   const names=p=>[p.id,p.title,p.number,...(p.aliases||[])]
   const matches=p=>!!q&&names(p).some(n=>normalizeCommand(n)===q)
   taskRows.filter(p=>search(q,...names(p))).sort((a,b)=>Number(matches(b))-Number(matches(a))).forEach(p=>{
    push('/skip '+p.id,p.stage?p.title:p.number+'. '+p.title,p.done?'circle-check':'skip-forward',p.done?'Пройдено':p.stage?'Этап':'',p.done)
   })
   hint='Пропуск сохраняется для всей стаи. Без имени — следующий этап.'
  }else if(name==='where'){
   title=zoneNames[zone]
   push('/tp '+location(),'Текущие координаты','crosshair','X Y Z')
   hint='Выбери строку, чтобы подставить координаты в поле.'
  }else{
   for(const [id,description,icon,aliases] of commands){
    if(name!=='help'&&key&&!search(key,id,description,aliases))continue
    push('/'+id+(['tp','skip'].includes(id)?' ':''),description,icon,id==='back'&&!back?'Пока пусто':'')
   }
  }
  menu.querySelector('header small').textContent=title
  list.innerHTML=rows.map((r,i)=>'<button data-do="pilot.'+i+'" class="'+(r.done?'checked':'')+'">'+I(r.icon,16)+'<b>'+safe(r.value)+'</b><span>'+safe(r.description)+'</span>'+(r.tag?'<em>'+safe(r.tag)+'</em>':'')+'</button>').join('')||'<div class="pilotEmpty">Нет совпадений. '+(name==='skip'?'Введи название отдельного этапа или /tasks.':'Попробуй /help.')+'</div>'
  list.scrollTop=0
  note(hint)
 }
 function submit(){
  if(!command())return false
  let line=field.value.trim()
  if(current>=0&&rows[current]){
   line=rows[current].value
   fill(line)
   if(line.endsWith(' '))return true
  }
  const {name,arg}=parseCommand(line)
  if(!allowed){toast('Команды доступны только в локальной игре.','lock');return true}
  if(line==='/'||name==='help'){fill('/');return true}
  if(name==='where'||name==='tasks'||name==='places'||name==='tp'&&!arg){
   fill(name==='places'||name==='tp'?'/tp ':name==='tasks'?'/tasks':'/where')
   return true
  }
  if(!name){note('Неизвестная команда. Набери /help.',true);return true}
  const xyz=name==='tp'&&coords(arg)
  if(xyz&&!freeSpace(g.flight,g.flight.p.clone().fromArray(xyz))){
   note('Эта точка внутри объекта или под землёй. Измени координаты.',true)
   return true
  }
  last=line
  resumeLook=!!g.restoreLock
  g.network()
  emit(line)
  g.dismiss()
  return true
 }
 function key(e,down){
  if(!down||!allowed||e.isComposing||e.altKey||e.metaKey||e.ctrlKey)return
  const key=e.code
  if(g.dialog==='chat'){
    if(!field||key==='Escape')return
    if((field.value===''||field.value==='/')&&key==='ArrowUp'&&last){
     e.preventDefault();fill(last);return true
    }
    if(!command())return
    if(key==='ArrowDown'||key==='ArrowUp'){
     e.preventDefault()
     select(current<0?(key==='ArrowUp'?rows.length-1:0):current+(key==='ArrowUp'?-1:1))
    }else if(key==='Tab'){
     e.preventDefault();const r=rows[Math.max(0,current)];if(r)fill(r.value)
    }else if(key==='Enter'||key==='NumpadEnter'){
     e.preventDefault();if(!e.repeat)submit()
    }
    return true
  }
  if(!(key==='Slash'||key==='NumpadDivide'||e.key==='/')||g.story||!g.active)return
  if(e.target?.isContentEditable||['INPUT','TEXTAREA'].includes(e.target?.tagName))return
  e.preventDefault()
  if(!e.repeat)open()
  return true
 }
 function click(id){
  if(g.dialog!=='chat'||!allowed||!field)return
  if(id==='chat-send')return submit()
  if(id.startsWith('hop.')){
   const chapter=chapters[Number(id.slice(4))]
   if(chapter)fill('/tp '+chapter)
   return true
  }
  if(!id.startsWith('pilot.'))return
  const r=rows[Number(id.slice(6))]
  if(r)fill(r.value)
  return true
 }
 function receive(m){
  if(m.t==='hello'){allowed=m.testing===true;tasks=[];back=resumeLook=false;last='';return}
  if(m.t!=='testReply')return
  if(m.tasks){
   tasks=m.tasks;back=m.back
   if(field?.isConnected&&command())draw()
   return true
  }
  // Loading a different map releases pointer lock after chat has closed.
  // Restore only the initiating player's previous mouse mode.
  if(!g.active&&m.ok&&resumeLook)g.restoreLock=true
  resumeLook=false
  if(!m.ok){toast(m.text,'triangle-alert',4400);return true}
  if(m.pos&&!m.transfer&&g.active&&m.zone===g.s.zone){
   g.clearLook();g.keys.clear();g.rail=g.portraitAt=null;g.focus=''
   const f=g.flight
   f.reset(m.pos)
   f.yaw=f.heading=f.gaze=m.rot[0];f.pitch=m.rot[1]
   f.arm=.6;f.frontAngle=f.frontArm=null
   g.network()
  }
  if(m.pos||m.text.startsWith('Пропущено')){
   g.following=g.track=null;g.trackName=''
  }
  if(!g.active)pending=m.text
  else toast(m.text,m.pos?'map-pin':'check')
  return true
 }
 function ready(){if(pending){toast(pending,'map-pin');pending=''}}
 function dismiss(id){
  if(id==='chat'){field=menu=null;rows=[];current=-1}
 }
 return {attach,receive,key,click,ready,dismiss,enabled:()=>allowed}
}
