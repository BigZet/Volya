import {V,PI,group,flat,ring,oval} from './geo'
import {I,K} from './ui'
import {sfx} from './sound'
import {lockMap,screws,roofNames,nearestCog,inCage} from './ceilingLock'
import {forecast} from './bound'
import {hanging} from './ceiling'
function aiming(w){
 const root=group(w.live),dots=[],marks=[]
 root.visible=false
 const white=flat(0xffdf7c),accent=flat(0x86ffdb)
 for(let i=0;i<14;i++){
  marks.push(V())
  dots.push(oval(root,0,0,0,.009,.009,.009,white,8))
 }
 const cross=ring(root,0,0,0,.062,.007,accent,24)
 cross.rotation.x=-PI/2
 return f=>{
  const count=forecast(f,marks)
  root.visible=!!count
  if(!count)return
  for(let i=0;i<dots.length;i++){
   const a=dots[i]
   a.visible=i>=(f.frontAngle!=null?4:1)&&i<count-1
   if(a.visible)a.position.copy(marks[i])
  }
  cross.position.copy(marks[count-1])
 }
}
// The little brass plate is always a top view. The arrow shows the player's
// actual heading, so reversing works in both over-the-shoulder and eye view.
export function ceilingGame(g){
 let hints,board,gears,arrow,guide,title,order,signature='',clutch=null,last=-1,braceAt=0
 const holding=()=>!!g.flight?.seat?.ceiling
 const isMate=()=>g.players.size>1&&[...g.players.values()].some(p=>p.id!==g.id&&p.motion?.invert>.934&&p.flags&32)
 const help=()=>!g.s.zone&&!g.s.skylight&&!g.flight?.fly&&inCage(g.flight.p.toArray())&&!holding()&&!g.trapeze?.riding()&&isMate()
 const latched=()=>clutch&&g.now()<clutch.end&&g.players.has(clutch.by)
 const xPos=x=>50+x*59,zPos=z=>50+(z-3.151)*68
 function controls(){
  board=document.createElement('section')
  board.className='roofBox'
  board.innerHTML='<div class="roofDiagram">'+screws.map(([x,z],i)=>'<i style="left:'+xPos(x)+'%;top:'+zPos(z)+'%">'+roofNames[i]+'<b></b></i>').join('')+'<u></u></div>'+
   '<div class="roofHelp"><header>'+I('settings-2',17)+'<b></b></header><strong></strong><div></div><footer>'+K('WASD')+' шаг '+K('X')+' вниз</footer></div>'
  gears=board.querySelectorAll('i');arrow=board.querySelector('u')
  const h=board.querySelector('.roofHelp')
  title=h.querySelector('header b');order=h.querySelector('strong');guide=h.querySelector('div')
  g.overlay.root.append(board)
  g.overlay.root.classList.add('underRoof')
 }
 function clearPanel(){
  if(!board)return
  board.remove();board=gears=arrow=guide=order=title=null;signature=''
  g.overlay.root.classList.remove('underRoof')
 }
 function show(f){
  if(!board)controls()
  const v=g.s.rafters,i=nearestCog(f.p.toArray()),b=!!latched(),done=g.s.skylight
  const tag=[v,i,b,done].join('/')
  if(signature!==tag){
   signature=tag
   const touched=b?[i]:(lockMap[i]||[])
   for(let j=0;j<6;j++){
    const a=gears[j]
    a.className='r'+v[j]+(i===j?' under':touched.includes(j)?' linked':'')
    a.style.setProperty('--spin',v[j]*120+'deg')
   }
   title.textContent=done?'Люк открыт':b?'Друг держит муфту':'Люк  ·  '+v.filter(d=>d===0).length+' из 6'
   order.textContent=done?'Прямо вверх!':i<0?'Доберитесь до колеса':touched.map(j=>roofNames[j]).join('   +   ')
   guide.innerHTML=done?'Взлетите через проём в центре':i<0?'Светлая стрелка показывает, куда вы смотрите':K('ЛКМ')+' вперёд  '+K('F')+' назад'
  }
  arrow.style.left=xPos(f.p.x)+'%';arrow.style.top=zPos(f.p.z)+'%'
  arrow.style.transform='translate(-50%,-50%) rotate('+(-f.yaw)+'rad)'
 }
 function turn(dir){
  if(!holding()||g.dialog||g.story||g.s.skylight)return
  const i=nearestCog(g.flight.p.toArray())
  if(i<0){if(g.t>last+.8){g.overlay.label('Переберитесь лапами к одному из шести колёс.',1.51);last=g.t}return true}
  if(g.t>=last+.285){
   g.network();g.send({t:'ceiling',op:'twist',dir,i})
   last=g.t
   if(dir>0)g.lastPeck=g.t
  }
  return true
 }
 return {
  load(w){hints=aiming(w)},
  clear(){clearPanel();hints=clutch=null;last=-1;braceAt=0},
  frame(){
   const f=g.flight
   if(!f)return
   hints?.(f)
   if(holding()&&!g.dialog&&!g.story&&g.s.rafters)show(f)
   else clearPanel()
  },
  receive(m){
   if(m.t!=='ceiling')return
   if(m.op==='clutch'){
    clutch=m
    if(holding()||m.by===g.id){
     sfx('catch',0,.49)
     g.overlay.label('Муфта зажата. Повернётся только одно колесо!',3.91)
    }
   }else if(m.op==='turn'){
    if(m.lock||m.won)clutch=null
    if(!g.s.zone&&g.flight?.caged){
     const [x,z]=screws[m.i]
     sfx('latch',0,.55);sfx('bell',m.i%3,.29)
     g.effects?.burst(V(x,2.597,z),'sun',0,4,.233)
     if(m.won){sfx('catch');sfx('bell',2,.95);g.effects?.burst(V(0,2.642,3.151),'sun',0,24,1.14)}
    }
   }
   return true
  },
  peck(){return turn(1)},
  key(e,down){
   if(e.code!=='KeyF'||!down||e.repeat||g.story||g.dialog||!g.flight||g.s?.zone)return
   if(holding())return turn(-1)
   if(!help())return
   if(braceAt>g.now())g.overlay.label('Подождите ещё '+Math.ceil((braceAt-g.now())/1000)+' с',.79)
   else{
    g.network();g.send({t:'ceiling',op:'brace'});braceAt=g.now()+6820
   }
   return true
  },
  hide(){if(hanging(g.flight))return true},
  objective(){
   if(g.s.zone||!g.flight||g.story||g.dialog)return
   if(holding())return g.s.skylight?['Через крышу','Спрыгните и взлетите через открытый люк.',[]]:
    ['Шесть зелёных огней','Крутятся сразу два соседних колеса. Последнее захватывает ещё и второе.',[]]
   if(help())return ['Поддержите друга','Свистните на F. Ближайшие пять секунд можно повернуть одно колесо отдельно.',[]]
   if(g.rail?.ceiling&&!g.s.skylight)return ['Люк под потолком','Нажмите Z, чтобы повиснуть на прутьях и добраться до шестерёнок.',[]]
  },
  scan(o,sense){
   if(!g.flight?.caged||g.s.zone||g.story||g.dialog)return
   if(g.s.skylight&&g.flight.pitch>.34)o.pin('hatch',[0,2.69,3.15],'arrow-up','Люк','primary')
   else if(!g.s.skylight&&!hanging(g.flight)&&!g.rail?.ceiling&&sense)o.pin('rafters',[0,2.63,3.15],'cog','Люк  ·  вверх и Z','tag')
  }
 }
}
