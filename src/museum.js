import {V} from './geo'
import {I,K,toast,safe,prefs} from './ui'
import {sfx} from './sound'
import {refresh} from './dialogs'
import {displays,cell,lensName,lensCrew} from './prismRules'
import {prismPanel,tone} from './prismPanel'
import {district,hallAt,worldAt,left,wing,middleDoor,settings,distance,openGates,totalBits} from './museumPlan'
import {stations,tuned,angles,dials,handsNames,handsSymbols,goal,affected,nearPlate,pulse} from './clockRules'

const free=g=>!g.dialog&&!g.story&&!g.party?.busy()&&!g.mount&&!g.town?.busy()
const capitals=['I','II','III']
const rightDoor=[wing,1.81,middleDoor],leftDoor=[-wing,1.81,middleDoor]
function localLens(b,pt){
 let near=1.65,n=-1
 for(let i=0;i<b.tiles.length;i++){
  const d=distance(pt,cell(b,i))
  if(d<near){n=i;near=d}
 }
 return n
}
export function museum(g){
 const bar=document.createElement('div')
 bar.hidden=true;bar.className='curator'
 g.overlay.root.append(bar)
 let hall=null,crew=[],choir=null,wave=null,plan=false,draft=0,stamp='',expected=0
 const point=()=>hallAt(g.flight.p.toArray())
 function load(w){if(w.zone===1)hall=w.museum}
 function clear(){hall=null;crew=[];choir=wave=null;bar.hidden=true;plan=false;draft=expected=0;stamp=''}
 function send(op,data={}){
  g.network();g.send({t:'museum',op,...data})
 }
 function alarm(m){
  hall.strike={i:m.i,at:g.now(),dir:m.dir||1}
 }
 function receive(m){
  if(m.t!=='museum')return
  const was=crew.includes(g.id)
  choir=m.choir;crew=m.crew
  if(hall)hall.choir=choir
  if(!hall||!g.active||!g.flight)return true
  const room=district(point())
  if(m.op==='crew'){
   if(was&&!crew.includes(g.id)&&g.dialog==='prisms')g.dismiss()
   if(m.who===g.id&&crew.includes(g.id)&&expected>g.t&&free(g)){
    expected=0
    g.show('prisms')
   }else if(g.dialog==='prisms')refresh(g)
   return true
  }
  if(m.op==='ping'&&room===2){
   wave={i:m.i,round:m.round,t:g.t}
   if(g.dialog==='prisms')refresh(g)
   if(m.who!==g.id){
    const who=g.players.get(m.who)?.name||'Смотритель',address=lensName(displays[m.round],m.i)
    toast(who+' указывает на '+address,'sun',1830)
    sfx('tick',1,.47)
   }
  }
  if(room<0)return true
  if(m.op==='turn'||m.op==='focus'){
   if(room===2){
    sfx(m.op==='turn'?'tick':'bell',m.round,.76)
    const p=worldAt(cell(displays[m.round],m.i))
    g.effects.burst(V(...p),'sun',g.b,9,.642)
   }
  }else if(m.op==='ratchet'||m.op==='ready'){
   alarm(m)
   if(room===1)sfx(m.op==='ready'?'open':'tick',m.i,.7)
  }else if(m.op==='voice'||m.op==='cuckoo'){
   alarm(m)
   if(m.op==='cuckoo')hall.start=m.at
   sfx('bell',m.i,.81)
   for(let p of m.op==='cuckoo'?stations:[stations[m.i]]){
    g.effects.burst(V(...worldAt(p)),'sun',m.i,24,1.63)
   }
   if(m.op==='cuckoo'){
    g.later(()=>sfx('open',g.b,.754),692)
    g.later(()=>{if(hall&&g.effects)g.effects.burst(V(...worldAt([0,12.55,-4])),'sun',g.b,58,4.87)},1433)
   }
  }else if(m.op==='offBeat'){
   g.overlay.label('Дождитесь прохода маятника через центр.',1.28)
   sfx('fail',1,.33)
  }else if(m.op==='expired'&&room===1)g.overlay.label('Отзвук стих. Повторите три голоса.',1.89)
  return true
 }
 function state(prev){
  if(!hall)return
  const s=g.s.museum,o=prev?.museum
  if(!o||s.beam!==o.beam){plan=false;draft=0;wave=null}
  if(g.dialog==='prisms'&&(!o||s.lenses!==o.lenses||s.beam!==o.beam))refresh(g)
 }
 function panel(id){if(id==='prisms')return prismPanel(g,crew,draft,plan,wave&&wave.t+2.42>g.t?wave:null)}
 function dismiss(id){
  if(id!=='prisms')return
  plan=false;draft=0
  send('close')
 }
 function click(id){
  if(!hall)return
  if(id==='use'&&g.focus==='prisms'&&free(g)){
   expected=g.t+3.26
   send('open')
   return true
  }
  if(g.dialog!=='prisms')return
  const s=g.s.museum
  if(id==='prTrial'){
   draft=0;plan=!plan;refresh(g);return true
  }
  if(id.startsWith('prism-')&&s.beam<3){
   const i=+id.slice(6)
   if(plan){
    draft^=1<<i
    sfx('tick',g.b,.46)
    refresh(g)
   }else{
    const mine=crew.indexOf(g.id)%3===lensCrew(i,crew.length)
    send(mine?'turn':'ping',{i,round:s.beam})
   }
   return true
  }
 }
 function key(e,down){
  if(!hall||!down||e.repeat||!free(g)||e.code!=='KeyF')return
  const pt=point(),s=g.s.museum
  if(district(pt)!==1||s.complete||!openGates(s)||!tuned(s.teeth))return
  const i=nearPlate(pt)
  if(i>=0)send('sing',{i})
 }
 function peck(){
  if(!hall||!free(g))return
  const pt=point(),s=g.s.museum,room=district(pt)
  if(room===2&&s.beam<3){
   const i=localLens(displays[s.beam],pt)
   if(i<0)return
   g.lastPeck=g.t
   send('peck',{i,round:s.beam})
   return true
  }
  if(room!==1)return
  const i=nearPlate(pt)
  if(i<0||!s.complete&&tuned(s.teeth))return
  const dir=g.keys.has('ShiftLeft')||g.keys.has('ShiftRight')?-1:1
  g.lastPeck=g.t
  send('ratchet',{i,dir})
  return true
 }
 function objective(){
  if(!hall||!g.flight)return
  const pt=point(),room=district(pt),s=g.s.museum
  if(room===2){
   if(s.beam===3)return ['Линзы зажжены','Вернитесь в центральный зал. '+(s.stones===7?'Пора запустить часы!':'Рубины находятся в другом крыле.'),[]]
   return ['Оптика  ·  '+capitals[s.beam]+' / III','На пульте у двери откройте общую схему. Можно спуститься на поле и клевать сами призмы.', ['prisms']]
  }
  if(room!==1)return
  if(s.complete)return ['Музей механики','Смотрите наверх! Заводной ключ в гардеробе на B вызывает карманную кукушку.'+(g.hats?.includes(21)?'':' Клюньте рычаг, чтобы получить его.'),[]]
  if(!openGates(s))return ['Золотая кукушка',s.stones!==7&&s.beam<3?'Для запуска часов нужны рубины из красного зала слева и свет из синего справа. Можно разделиться.':s.stones===7?'Пружина взведена. Зажгите линзы в синем зале.':'Линзы зажжены. Добудьте три рубина в красном зале.',[]]
  if(!tuned(s.teeth))return ['Настройте часы','Рычаги вращают по две стрелки. Солнце должно показать III, Луна VI, Звезда IX.',[]]
  return ['Хор под часами','Свистните на F у каждого рычага за 10 секунд, когда маятник в центре. Можно одновременно.',[]]
 }
 function scan(overlay,sense){
  if(!hall||!free(g)||!prefs.markers&&!sense)return
  const pt=point(),r=district(pt),s=g.s.museum
  const mark=(id,q,icon,word,far=true)=>overlay.pin('horology'+id,worldAt(q),icon,word,'ring',far)
  if(r===1&&!openGates(s)){
   if(s.stones<7)mark('w',leftDoor,'gem','Караул  ·  '+totalBits(s.stones)+'/3')
   if(s.beam<3)mark('e',rightDoor,'sun','Призмы  ·  '+s.beam+'/3')
  }else if(r===1&&(!s.complete||!g.hats?.includes(21))){
   const sel=nearPlate(pt)
   for(let i=0;i<3;i++){
    const [x,y,z]=stations[i]
    if(i===sel||sel<0||sense)mark('s'+i,[x,y+.714,z],handsSymbols[i],s.complete?'P · Забрать ключ':sel===i?(tuned(s.teeth)?'F · Свистнуть':'P · Клюнуть'):handsNames[i],sel===i||i===1)
   }
  }else if(r===0&&s.stones===7)mark('w',leftDoor,'clock','В главный зал')
  else if(r===2){
   if(s.beam===3){mark('e',rightDoor,'clock','В главный зал');return}
   const b=displays[s.beam],sel=localLens(b,pt)
   for(let i=0;i<b.tiles.length;i++){
    const call=wave?.round===s.beam&&wave.i===i&&wave.t>g.t-3
    if(i!==sel&&!sense&&!call)continue
    const [x,y,z]=cell(b,i)
    mark(i,[x,y+.627,z],call?'sun':'rotate-cw',(i===sel?'P · ':'')+lensName(b,i),i===sel||call)
   }
  }
 }
 function frame(){
  if(!hall||!g.active)return
  const pt=point(),s=g.s.museum
  const show=free(g)&&district(pt)===1&&openGates(s)&&!s.complete
  bar.hidden=!show
  if(!show)return
  const i=nearPlate(pt),on=tuned(s.teeth)
  const now=g.now(),beat=pulse(now)
  const left=choir?.end>now?Math.ceil((choir.end-now)*.001):0
  const sign=left?choir.voices.map(q=>q?'1':'0').join(''):'---'
  const k=[s.teeth,i,left,sign].join()
  if(k!==stamp){
   stamp=k
   const values=angles(s.teeth)
   let html='<div class="curator-dials">'
   for(let n=0;n<3;n++){
    const move=i<0||on?0:affected[i][n],v=values[n]
    const lit=on?left&&choir.voices[n]:v===goal[n]
    html+='<div class="'+(lit?'cu-done ':'')+(n===i?'cu-current':'')+'" style="--jewel:'+tone(n)+'">'+I(handsSymbols[n],19)+
     (on?(lit?I('check',19):'–'):'<span>'+dials[v]+' <i>→</i> '+dials[goal[n]]+'</span>')+(move?'<small>'+(move>0?'+':'')+move+'</small>':'')+'</div>'
   }
   html+='</div>'
   if(on){
    html+='<div class="cu-rhythm"><i></i></div><div>'+K('F')+' Свист в центре · '+(left||10)+' с</div>'
   }else if(i>=0)html+='<div>'+K('P')+' Вперёд&nbsp;&nbsp; '+K('Shift')+' + '+K('P')+' Назад</div>'
   else html+='<div>Подлетите к одному из рычагов</div>'
   bar.innerHTML=html
  }
  if(on){
   bar.style.setProperty('--pendulum',(50+46*beat.swing).toFixed(1)+'%')
  }
  bar.classList.toggle('cu-beat',on&&beat.hit)
 }
 return {load,clear,frame,objective,receive,peck,key,scan,panel,click,dismiss,state}
}
