import {I,K,btn,safe,sub,title,square,toast} from './ui'
import {loftInside} from './north'
import {refresh} from './dialogs'
import {sfx} from './sound'
import {parcel} from './postalRules'
import {slopeNames,slopeIcons,control,level,seated} from './tiltRules'
import {desk,blueCase} from './valise'
const keys=[['KeyW','ArrowUp'],['KeyD','ArrowRight'],['KeyS','ArrowDown'],['KeyA','ArrowLeft'],['Space']]
function opening(g){
 const a=g.s.alley,key=a.loftKey,letters=parcel(g.s)
 return [title('briefcase-business','Синий чемодан','Чердак  ·  дело Бруно')+
 '<p>Один замок запечатан сургучом с кошачьей лапой. Другой связан с шестью пружинками, каждая размером с конверт.</p><div class="lockList">'+
 [[key,'Ключ от Маркизы','Ищите кошачий двор на западе. Маркиза предложит сделку.','boss','cat'],[letters,'Шесть ответов с крыш','Ищите синий ящик на стене почтамта. Вручите шесть писем.','letterpress','mails']].map(([yes,n,tip,id,icon])=>
  '<button data-do="lock-pin-'+id+'">'+I(yes?'circle-check':icon,23)+'<span><b>'+n+'</b><small>'+(yes?'У стаи':tip)+'</small></span>'+I('map-pin',16)+'</button>').join('')+'</div>','medium']
}
const identity=(g,id)=>safe(g.players.get(id)?.name||'Напарник')
function role(d,id){
 if(d.crew.length<2)return 'Все оси'
 let out=[]
 if(control(d,id,1))out.push('← →')
 if(control(d,id,0))out.push('↑ ↓')
 if(d.chapter&&control(d,id,4))out.push('Рычаг')
 return out.join('  ·  ')
}
function panelGame(g,msg){
 const d=g.s.attic,l=level(d.seed,d.chapter)
 const names=['Латунь','Двойное дно','Третья луна']
 const arrow=k=>'<button data-do="lock-roll-'+k+'" class="lockKey lk'+k+'" '+(!control(d,g.id,k)?'disabled':'')+' aria-label="'+slopeNames[k]+'">'+I(slopeIcons[k],k===4?20:23)+'<span>'+['W','D','S','A','Рычаг · Пробел'][k]+'</span></button>'
 const team=d.crew.length>1?'<div class="lockCrew">'+d.crew.map(id=>'<div class="'+(id===g.id?'isMe':'')+'">'+I('feather',14)+'<b>'+identity(g,id)+'</b><small>'+role(d,id)+'</small></div>').join('')+'</div>':''
 const words=d.win?'Механизм щёлкнул!':msg|| (d.tip===-1?'Из этой позиции хода к цели нет. Верните последний ход.':d.tip!=null?'Следующий ход · '+slopeNames[d.tip]+'. До решения '+d.left+'.':d.chapter?'Рычаг меняет местами поднятые и утопленные стопоры. Сначала откатите от них шарики.':'При наклоне все шарики катятся до упора. Из гнезда можно выкатиться.')
 return '<div class="lockPortal"></div><aside class="lockFace">'+
 '<header>'+sub('key-round','Замок '+(d.chapter+1)+' из 3')+'<h2>'+names[d.chapter]+'</h2></header><div class="lockRead">'+
 '<b>'+I('goal',19)+' Уложите все шары в гнёзда своего цвета одновременно.</b><p>'+words+'</p></div>'+
 team+'<div class="lockDir"><div class="lockDpad">'+[0,1,2,3].map(arrow).join('')+'<i>'+I('move',22)+'</i></div>'+(d.chapter?arrow(4):'')+'</div>'+
 '<div class="lockRecord"><span>Ходы <b>'+d.steps+'</b></span><span>Минимум <b>'+l.turns+'</b></span><span>Помощь <b>'+d.hints+'</b></span></div>'+
 '<div class="lockTools">'+btn('lock-undo','undo-2','Назад · Z','small')+square('lock-reset','rotate-ccw','С начала')+square('lock-hint','lightbulb','Подсказать следующий ход')+'</div></aside>'
}
export function lockwork(g){
 let table=null,tie=null,chapter=-1,message='',last='',deadline=0,confirm=0,handled=0
 function load(w){if(w.zone===1)tie=blueCase(w)}
 function release(){table?.dispose();table=null;message=last='';deadline=0;chapter=-1}
 function clear(){release();tie=null}
 function panel(id){
   if(id==='lockwork'&&g.s.attic.chapter<3)return [panelGame(g,message),'lockPane']
   if(id==='checkKey')return opening(g)
   if(id==='band')return [title('circle-dot','Кольцо № 17','Под подкладкой')+
   '<p>Внутри спрятано красное кольцо с тремя тонкими царапинами. На обратной стороне выгравированы имена. Наши.</p><p class="poMemo">«Прости, что улетел один. Кольцо цеплялось за сеть. Маркиза велела оставить его здесь, чтобы вороны отвязались. Я лечу искать старый сад. Б.»</p>'+
   '<p>В складке обивки — морская карта. Ветер на башнях почтамта, отеля и обсерватории должен замкнуть цепь. Тогда загорится фонарь маяка.</p>'+
   '<div class="row">'+btn('journal','notebook-tabs','В дневник')+btn('close','wind','Летим','gold')+'</div>','medium']
 }
 function state(prev){
   const d=g.s.attic,p=prev.attic
   if(g.dialog!=='lockwork')return
   if(g.s.band){release();sfx('catch');g.show('band');return}
   if(!d.crew.includes(g.id)){g.dismiss();return}
   if(d.win&&!p.win)sfx('catch')
   else if(d.chapter!==p.chapter)sfx('page')
   else if(d.n!==p.n){sfx(d.dir===4?'open':'peck',0,.562)}
   if(d.n!==p.n||d.tip!==p.tip)message=''
   refresh(g)
 }
 function say(m){
   message=m;deadline=g.t+2.946;refresh(g)
 }
 function request(a,k){
   const d=g.s.attic
   if(d.win||g.now()<d.until-13)return
   if(a==='roll'&&!control(d,g.id,k)){say('Эту часть механизма держит напарник.');return}
   if(a==='reset'&&g.t>confirm){confirm=g.t+3;say('Ещё раз нажмите сброс, чтобы начать этот замок заново.');return}
   if(a==='undo'&&!d.stack.length){say('Это начальная позиция.');return}
   message='';g.send({t:'tilt',a,k,n:d.n})
 }
 function click(op){
   if(!op.startsWith('lock-'))return
   const [,a,v]=op.split('-')
   if(a==='pin'){
    const site=v==='boss'?[-64,3.57,9]:[-18.188,4.39,4.812]
    g.atlas.waypoint(site,v==='boss'?'Маркиза':'Почтамт');g.dismiss()
   }else if(g.dialog==='lockwork')request(a,+v)
   return true
 }
 function key(e,down){
  if(!down||g.dialog!=='lockwork')return
  const k=keys.findIndex(row=>row.includes(e.code))
  if(k<0&&e.code!=='KeyZ')return
  if(!e.repeat&&(k!==4||g.s.attic.chapter))request(k===-1?'undo':'roll',k)
  e.preventDefault();return true
 }
 function frame(dt){
   if(!tie)return
   tie(g.flight,g.s,dt)
   if(g.dialog!=='lockwork'){if(table)release();return}
   const d=g.s.attic
   if(!table||chapter!==d.chapter){
     release();chapter=d.chapter;table=desk(g,d)
   }
   if(message&&g.t>deadline){message='';refresh(g)}
   if(last!==d.n&&g.now()>=d.until){if(last!=='')sfx('peck',0,.317);last=d.n}
   table.tick(g,d,dt)
 }
 function view(){if(g.dialog==='lockwork')return table}
 function dismiss(id){
   if(id==='lockwork'){release();g.send({t:'tilt',a:'bye'})}
 }
 function receive(m){
   if(m.t==='lockStop'&&g.dialog==='lockwork'){say(m.lever?'Шар над утопленной планкой. Освободите её.':'Шары уже упёрлись в стенки.');sfx('fail',0,.372);return true}
 }
 return {frame,load,clear,dismiss,view,click,panel,state,key,receive,
   hide(id){if(id==='loftIn'&&g.flight&&loftInside(g.flight))return true},
   verb(id){if(id==='loftBox')return g.s.band?'Прочитать записку':'Открыть синий чемодан'}}
}
