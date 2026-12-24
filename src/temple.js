import {chapter,sealColors,relief,owner,message,roleName,answer,spanCount} from './templeRules'
import {I,K,title,sub,btn,square,safe,toast} from './ui'
import {refresh} from './dialogs'
import {sfx} from './sound'
import {inlay} from './inlay'
import {altars} from './reserveRules'
const fmt=x=>x.toFixed(3)+'%'
const edgeTitle=(q,i)=>q.edges[i][2]?'Север — юг':'Запад — восток'
const label=(g,id)=>safe(g.players.get(id)?.name||'Гость')
function board(g,q,d,ask,splash,selected){
 const counts=spanCount(q,d.paths)
 const at=u=>fmt((u+1)*100/(q.width+2))
 const grid=100/(q.width+2)
 const sealed=!!d.flash
 const n=d.crew.length,who=d.crew.indexOf(g.id)
 const xy=(x,y)=>'left:'+at(x)+';top:'+at(y)
 const known=i=>n<2||i%n===who||d.marks.some(([k])=>k===i)||sealed
 const points=q.points.map(([x,y,num],i)=>{
    const done=counts[i]===num,over=counts[i]>num
    const open=known(i)
    let marked=d.marks.some(([k,id])=>id===g.id&&i===k)
    const high=d.pointed===i&&g.now()<d.until
    const shown=open?num:'?'
    return '<button data-do="sunPoint-'+i+'" title="'+(open?'Мосты · '+counts[i]+' из '+num:'Число у птицы '+label(g,d.crew[i%n]))+'" style="'+xy(x,y)+';--clay:'+sealColors[i%n]+'" class="sunIsle '+(open&&done?'settled ':'')+(open&&over?'over ':'')+(marked?'noted ':'')+(high||i===selected?'pulsed ':'')+(!open?'silent':'')+'"><b>'+shown+'</b>'+
      (counts[i]&&!done&&open?'<em>'+counts[i]+'</em>':'')+(n>1?'<i></i>':'')+'</button>'
 }).join('')
 const roads=q.edges.map(([from,to,vertical],i)=>{
    const p=q.points[from],r=q.points[to]
    const span=r[vertical]-p[vertical]
    const c=owner(q,i,n),right=who===c
    let built=d.paths[i],blink=ask===i||d.hint===i,can=selected===from||selected===to
    const cls='ropeLink '+(vertical?'nd':'ew')+' ropes'+built+(blink?' blink':'')+(can?' near':'')+(right?'':' other')+(splash.includes(i)?' cross':'')
    const tool=right?'Построить мост':'Попросить · '+label(g,d.crew[c])
    return '<button title="'+edgeTitle(q,i)+' · '+tool+'" data-do="span-'+i+'" class="'+cls+'" style="'+xy((p[0]+r[0])*.5,(p[1]+r[1])*.5)+';--span:'+fmt(grid*(span-.59))+';--clay:'+sealColors[c]+'"><i></i><i></i><b></b></button>'
 }).join('')
 return '<div class="isleBoard '+(sealed?'assembled':'')+'" style="--unit:'+fmt(grid)+';--steps:'+(q.width+2)+';--digit:'+fmt(grid*.27)+'"><div class="seaGrid"></div>'+roads+points+'</div>'
}
export function temple(g){
 let stone
 function load(w){stone=w.zone===2?inlay(w):null}
 function clear(){stone=null}
 let note='',expires=0,ask=-1,marked=-1,splash=[],picked=-1,confirm=false
 const active=()=>g.dialog==='temple'
 const data=()=>g.s.reserve.island
 function render(){
   const o=g.s.reserve,d=o.island
   if(d.stage>=3)return finale()
   const n=d.crew.length,who=d.crew.indexOf(g.id),q=relief(o.seed,d.stage)
   const status=message(q,d.paths)
   const crowded=n>1
   const members=d.crew.map((id,j)=>'<div style="--clay:'+sealColors[j]+'"><i></i><span>'+label(g,id)+(g.id===id?' · вы':'')+'</span><b>'+roleName(j,n)+'</b></div>').join('')
   const hint=d.hint>=0
   const hintMessage=hint?(d.paths[d.hint]>answer(q)[d.hint]?'Уберите один мост в подсвеченном пролёте.':'Добавьте мост в подсвеченном пролёте.'):''
   const ruleText=crowded?'Ваша краска видна на причалах и пролётах. Нажмите на свою цифру, чтобы её увидели друзья. Нажмите на чужой пролёт, чтобы попросить мост.':'Вы можете строить в любом направлении. Нажмите на остров, чтобы увидеть его маршруты.'
   const notes=d.flash?'Путь открыт!':note||hintMessage||ruleText
   const controls=confirm?'<div class="runeActions">'+btn('undoNo','x','Назад')+btn('undoYes','rotate-ccw','Начать заново','gold')+'</div>':
      '<div class="runeActions">'+square('bridgesUndo','undo-2','Отменить ход')+square('bridgesClear','rotate-ccw','Начать заново')+btn('bridgesTip','lightbulb','Подсказка')+'</div>'
   const guide='<div class="runeGuide">'+sub('waypoints','Как соединять')+
     '<ol><li>Цифра задаёт число мостов у острова. Нажимайте на пунктир между островами. Первый клик строит один мост, второй — два, третий их убирает.</li>'+
     '<li>Каждый мост должен идти по прямой до соседнего острова. Не пересекайте другие мосты.</li><li>Все острова должны быть связаны в одну сеть.</li></ol></div>'
   return ['<header class="runeHeading">'+title('landmark',chapter[d.stage],'Храм Солнца · '+(d.stage+1)+' из 3')+
     '<div class="runeTally '+(status.over?'over':'')+'">'+I(status.over?'alert-circle':'route',19)+' '+status.text+'</div></header>'+
     '<div class="runeLayout">'+board(g,q,d,ask,splash,picked)+
     '<div class="runeInstructions"><div class="runePlayers">'+members+'</div>'+
     '<div class="runePrompt '+(d.flash?'solved':note||hint?'special':'')+'">'+I(d.flash?'circle-check':hint?'lightbulb':crowded?'users':'mouse',23)+'<span>'+notes+'</span></div>'+
     guide+'<div class="runeState"><span>Ходы <b>'+d.moves+'</b></span><span>Помощь <b>'+d.hints+'</b></span><span>Группы <b>'+status.clusters+'</b></span></div>'+
     controls+'</div></div>','runeBox']
 }
 function finale(){
    return [title('sun','Куда улетел Бруно','Все мосты на месте')+
    '<p>На камне проступила карта. Между островами ползёт тонкая линия из золота. Она ведёт к домику на дереве, а потом уходит на север.</p>'+
    '<p>У стены лежит перо с засохшей солью. Вы узнаёте почерк на его стержне. «Проверьте мои записи. Рюкзак у смотрителя».</p>'+
    '<div class="row">'+btn('journal','book-open','К дневнику')+btn('close','feather','К домику','gold')+'</div>','medium']
 }
 function status(text,ms=3.42){
    note=text;expires=g.t+ms
    if(active())refresh(g)
 }
 function panel(id){
    if(id==='temple')return render()
    if(id==='templeOpen')return finale()
 }
 function push(a,add={}){
    const d=data()
    g.send({t:'bridges',a,...add,v:d.v,stage:d.stage})
 }
 function click(id,event){
   if(!active())return
   if(id==='bridgesClear'){confirm=true;refresh(g);return true}
   if(id==='undoNo'){confirm=false;refresh(g);return true}
   const d=data(),q=relief(g.s.reserve.seed,d.stage)
   const [,num]=id.split('-'),i=+num
   if(id.startsWith('span-')){
     note='';ask=-1;splash=[];confirm=false;picked=-1
     push('build',{i,value:d.paths[i],reverse:!!event?.shiftKey})
   }else if(id.startsWith('sunPoint-')){
     picked=picked===i?-1:i
     const who=d.crew.indexOf(g.id)
     if(d.crew.length===1){
        const count=spanCount(q,d.paths)[i],total=q.points[i][2]
        status('У этого острова мостов · '+count+' из '+total+'. Доступные пролёты подсвечены.',4.2)
     }else if(i%d.crew.length===who){
        push('flag',{i,on:!d.marks.some(([k,id])=>k===i&&id===g.id)})
     }else status('Это число видит '+label(g,d.crew[i%d.crew.length])+'. Попросите нажать на остров.',3.34)
   }else if(id==='bridgesUndo'){push('undo')}
   else if(id==='bridgesTip'){note='';ask=-1;splash=[];picked=-1;push('hint')}
   else if(id==='undoYes'){confirm=false;picked=-1;push('clear')}
   else return
   return true
 }
 function receive(m){
   if(!active())return
   if(m.t==='bridgeCross'){
     const d=data(),q=relief(g.s.reserve.seed,d.stage)
     splash=q.cross[m.i].filter(k=>d.paths[k]).concat(m.i)
     status('Мосты пересекутся. Уберите поперечный мост или выберите другой путь.');sfx('fail',0,.47);return true
   }
   if(m.t==='askBridge'){
     ask=m.i
     status(m.by===g.id?'Друг увидит этот пролёт.':label(g,m.by)+' просит изменить мост.');return true
   }
 }
 function state(prev){
    if(!active())return
    if(g.s.temple){g.show('templeOpen');sfx('catch');return}
    const d=data(),old=prev.reserve?.island
    if(!d.crew.includes(g.id)){g.dismiss();return}
    if(d.v!==old?.v){
       note='';ask=-1;splash=[];confirm=false;picked=-1
       sfx(d.flash?'catch':d.stage===old?.stage?'peck':'power',0,.678)
    }
    if(d.until>g.now())marked=d.until
    refresh(g)
 }
 function frame(){
    stone?.(g,g.t)
    if(active()&&(marked>0&&marked<g.now()||note&&g.t>expires)){
       marked=-1;ask=-1;note='';splash=[];picked=-1;refresh(g)
    }
 }
 function dismiss(id){
    if(id!=='temple')return
    note='';picked=-1;ask=-1;splash=[];confirm=false
    g.send({t:'bridges',a:'bye'})
 }
 return {load,clear,frame,dismiss,panel,click,state,receive,verb(id){if(altars.includes(id))return 'Изучить карту островов'}}
}
