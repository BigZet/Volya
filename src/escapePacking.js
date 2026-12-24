import {I,K,safe,$,action,small,plate,row,pair,tag,text,subhead,status,tabs,tab,track,shell,helpLevel,data,postNames,step} from './escapeUI'
import {face} from './ui'
import {names,groceries,orderOf} from './escapeOrderRules.js'
import {bagOf,outline,laid,parcelIds,slots,xAt,yAt,addressCell,assignment,arrangements,packDone,bagFits} from './escapePackRules.js'
import {mod,match} from './escapeRules.js'
import {snack} from './escapeFoodArt'
import {sfx} from './sound'

const colors=['#d68549','#6b9b62','#c36c5b','#5391ad','#cdab48','#9b86bb']
const pale=['#ffd397','#bfe39a','#ffada0','#a6d8f2','#ffe2a0','#ddc2f1']
const styles=ctx=>ctx.local.crate??={piece:-1,angles:[0,0,0,0,0,0],hover:-1}
const cellsAt=(board,pair,i)=>pair?laid(board.shapes[i][pair[1]],pair[0]):[]
const place=(x,y,w,h)=>'grid-column:'+(x+1)+' / span '+w+';grid-row:'+(y+1)+' / span '+h
const slotName=i=>addressCell(i)
const codeFor=ctx=>orderOf(ctx.x.seed).items
function outlinePath(shape){
 const yes=(x,y)=>shape.some(([i,j])=>x===i&&y===j)
 const edges=[]
 for(const [x,y]of shape){
  if(!yes(x,y-1))edges.push([x,y,x+1,y])
  if(!yes(x+1,y))edges.push([x+1,y,x+1,y+1])
  if(!yes(x,y+1))edges.push([x+1,y+1,x,y+1])
  if(!yes(x-1,y))edges.push([x,y+1,x,y])
 }
 const first=edges.shift()
 let points=[first.slice(0,2),first.slice(2)]
 while(edges.length){
  const [u,v]=points.at(-1)
  const k=edges.findIndex(([x,y])=>x===u&&y===v)
  if(k<0)break
  const edge=edges.splice(k,1)[0]
  points.push(edge.slice(2))
 }
 return 'M'+points.map(a=>a.map(k=>k*40).join(' ')).join(' L')+' Z'
}
function icon(shape,i,mini){
 const [w,h]=outline(shape)
 const d=outlinePath(shape)
 if(mini)return `<svg viewBox="-2 -2 ${w*40+4} ${h*40+4}" class="esTinyShape" preserveAspectRatio="xMidYMid meet">
  <path d="${d}" fill="${pale[i]}" stroke="#172322" stroke-width="5" stroke-linejoin="round"/>
  ${shape.map(([x,y])=>`<rect x="${x*40+1}" y="${y*40+1}" width="38" height="38" fill="none" stroke="#33230c48" stroke-width="2"/>`).join('')}
 </svg>`
 const id='esTint'+i
 return `<svg viewBox="0 0 ${w*40} ${h*40}" class="esPacketSkin" preserveAspectRatio="none">
  <defs>
   <linearGradient id="${id}" x1="0" y1="0" x2=".9" y2="1">
    <stop stop-color="${pale[i]}"/><stop offset=".92" stop-color="${colors[i]}"/>
   </linearGradient>
   <pattern id="${id}p" width="4" height="4" patternUnits="userSpaceOnUse">
    <path d="M0 .5H4" stroke="#4c271c" stroke-opacity=".12" stroke-width=".6"/>
   </pattern>
  </defs>
  <path d="${d}" fill="url(#${id})"/>
  <path d="${d}" fill="url(#${id}p)" stroke="#311c13" stroke-opacity=".74" stroke-width="3" stroke-linejoin="round"/>
  ${shape.map(([x,y])=>`<rect x="${x*40+1.25}" y="${y*40+1.25}" width="37.5" height="37.5" rx="3" fill="none" stroke="#60442c42" stroke-width=".77"/>`).join('')}
 </svg>`
}
function packet(board,pair,i,item,on){
 const [cell,r]=pair,shape=board.shapes[i][r],[w,h]=outline(shape)
 const origin=shape[0]
 const midpoint=shape.slice().sort(([x,y],[a,b])=>Math.abs(2*x+1-w)+Math.abs(2*y+1-h)-Math.abs(2*a+1-w)-Math.abs(2*b+1-h))[0]
 const corner=shape.find(([x,y])=>x!==midpoint[0]||y!==midpoint[1])
 const pct=([x,y])=>'left:'+(x/w*100)+'%;top:'+(y/h*100)+'%;width:'+(100/w)+'%;height:'+(100/h)+'%'
 return `<div class="esBoxPack ${on?'chosen':''}" style="${place(xAt(cell),yAt(cell),w,h)}">
  ${icon(shape,i,false)}
  <div class="esSticker" style="${pct(midpoint)}">${snack(item)}</div>
  <div class="esBoxNum" style="${pct(corner)}"><b>${i+1}</b></div>
 </div>`
}
function carrier(ctx,board,items){
 const c=styles(ctx),o=ctx.x.shop,tray=o.tray
 const xs=board.room.map(xAt),ys=board.room.map(yAt),x=Math.min(...xs),y=Math.min(...ys)
 const reserve=place(x,y,Math.max(...xs)+1-x,Math.max(...ys)+1-y)
 const cargo=tray.map((t,i)=>t?packet(board,t,i,items[i],c.piece===i):'').join('')
 const crew=[...ctx.g.players.values()].slice(0,4)
 const liner=slots.map(k=>{
  const i=tray.findIndex((t,j)=>cellsAt(board,t,j).includes(k))
  return `<button type="button" class="esHole ${i>=0||board.room.includes(k)?'taken':''}" style="${place(xAt(k),yAt(k),1,1)}" data-do="escape.slot.${k}" data-slot="${k}" aria-label="${slotName(k)}">
   <span>${slotName(k)}</span>
  </button>`
 }).join('')
 return `<div class="esCarrier">
  <div class="esCarrierBand"><span>Т Е Р М О</span><span>№ 17</span></div>
  <div id="esLiner">
   ${liner}
   <div class="esBirdPocket" style="${reserve}">
    <div>${crew.map(p=>face(p.bird,'',p.skin)).join('')}</div>
    <span>Для стаи</span>
   </div>
   ${cargo}
  </div>
 </div>`
}
function trayButtons(ctx,board,items,crew){
 const c=styles(ctx),o=ctx.x.shop,{count,mine,active}=crew
 const list=parcelIds.map(i=>{
  const friend=ctx.g.players.get(active[i%count]),owner=mine(i)
  const set=o.tray[i],on=c.piece===i
  const rot=on?c.angles[i]:set?set[1]:c.angles[i]
  const who=count===1?'':owner?'Вы':friend?safe(friend.name):'Друг'
  const note=set?'В сумке':who||'Коробка '+(i+1)
  return `<button type="button" class="esRackPack ${on?'on':''} ${set?'done':''}" data-do="escape.pack.${i}" ${owner?'':'disabled'} title="${names[items[i]]}">
   <b>${set?I('check',15):i+1}</b>
   <span><strong>${names[items[i]]}</strong><small>${note}</small></span>
   ${icon(board.shapes[i][rot],i,true)}
  </button>`
 }).join('')
 return `<div class="esPackets">${list}</div>`
}
function assists(ctx,board,crew,items){
 const o=ctx.x.shop,c=styles(ctx),h=helpLevel(ctx,'pack')
 const help=[
  'Кликните по коробке справа. Она прикрепится к курсору за первую клетку в верхнем ряду. Примерьте разные положения на R, затем нажмите на свободное место.',
  'Длинные детали удобнее класть вдоль стенки. В каждом углублении должно хватать места ещё как минимум для одной коробки.',
  'В этой сумке есть решение.'
 ]
 if(h<1)return help
 const right=board.solution??=arrangements(board,1)[0]
 if(!right)return help
 const wrong=o.tray.findIndex((t,i)=>t&&!match(cellsAt(board,t,i),cellsAt(board,right[i],i)))
 let i=wrong>=0?wrong:o.tray.findIndex((t,j)=>!t&&crew.mine(j))
 if(i<0)i=o.tray.findIndex(t=>!t)
 if(i<0){help[2]='Пора застегнуть сумку.';return help}
 const [k,r]=right[i],point=slotName(cellsAt(board,right[i],i)[0])
 const p=c.piece===i?c.angles[i]:o.tray[i]?.[1]??c.angles[i]
 const times=[0,1,2,3].find(d=>JSON.stringify(board.shapes[i][mod(p+d,4)])===JSON.stringify(board.shapes[i][r]))
 if(wrong>=0)help[1]='Уже нужно кое-что переставить. Снимите коробку «'+names[items[i]]+'» и примерьте её в другом месте.'
 const angle=times?'Поверните по часовой стрелке на R · '+times+'.':'Поворот уже правильный.'
 help[2]='Коробка № '+(i+1)+' · '+names[items[i]]+'. '+angle+' Кликните на '+point+'.'
 return help
}
export function packingPanel(ctx){
 const {g,x,n}=ctx,o=x.shop,c=styles(ctx)
 const board=bagOf(x.seed),crew=assignment(x,n,g.id),items=codeFor(ctx)
 if(!crew.mine(c.piece))c.piece=-1
 const stacked=packDone(board,o.tray),waiting=crew.active.length<Math.min(n,2)
 const selected=c.piece>=0,set=selected&&!!o.tray[c.piece]
 const controls=stacked&&!selected?action('zip','Застегнуть сумку','check','primary',waiting):
  row(action('rotate.-1','Влево','rotate-ccw','tight',!selected),
   action('rotate.1','Поворот '+K('R'),'rotate-cw','tight',!selected),
   action('remove',set?'Снять':'Отложить','x','tight',!selected))
 return shell(ctx,{
  title:'Место для хвоста',kicker:'Прихожая · сумка курьера',ico:'shopping-bag',
  top:tag(o.tray.filter(Boolean).length+'/6','package-open','gold'),
  body:pair(carrier(ctx,board,items),
   text('Сложите <b>все шесть коробок</b>. Оставьте зелёный карман стае. Выберите коробку и укажите ей место на сетке.')+
   trayButtons(ctx,board,items,crew)+controls+
   (waiting?status('Второй игрок должен открыть сумку у входной двери.','users-round'):
   selected?status('Зелёный контур — можно класть. Поворот на R.','rotate-cw','ready'):
   stacked?status('Готово! Застегните сумку и собирайтесь у двери.','shopping-bag','ready'):
   status('Нажмите на уже уложенную коробку, чтобы переставить.','move'))
  ),stations:['bag'],key:'pack',hints:assists(ctx,board,crew,items),footer:'Контур показывает точное положение коробки'
 })
}
export function packComplete(ctx){
 return shell(ctx,{
  title:'Ни звука!',kicker:'Сумка курьера · готово',ico:'shopping-bag',
  body:plate(step('Шесть покупок','Всё уложено. Курьер проверяет свой велосипед.','check',true)+
   text('Курьер довезёт вас до первой крыши. Нажмите E у сумки, когда соберётесь в путь.')+
   track('Закрыть сумку',['bag'],'shopping-bag')),
  stations:['bag'],footer:'Вы можете задержаться в квартире'
 })
}
function placeAt(ctx,cell){
 const c=styles(ctx),board=bagOf(ctx.x.seed),i=c.piece,turn=c.angles[i]
 if(i<0||cell<0||cell>35)return null
 const shape=board.shapes[i][turn],offset=shape[0][0]
 if(xAt(cell)<offset)return null
 const anchor=cell-offset,target=laid(shape,anchor)
 const ok=target&&bagFits(board,ctx.x.shop.tray,i,anchor,turn)
 return {target,anchor,ok}
}
function ghost(ctx,cell){
 const c=styles(ctx)
 c.hover=cell
 const preview=placeAt(ctx,cell)
 const visible=preview?.target||[]
 for(let btn of document.querySelectorAll('#esLiner [data-slot]')){
  const i=+btn.dataset.slot,on=visible.includes(i)
  btn.classList.toggle('fit',on&&!!preview?.ok)
  btn.classList.toggle('noFit',on&&!preview?.ok||!visible.length&&c.piece>=0&&cell===i)
 }
}
function bind(ctx,area){
 const c=styles(ctx)
 area.dataset.ready='1'
 area.addEventListener('pointermove',e=>{
  const btn=e.target.closest('[data-slot]')
  if(btn&&+btn.dataset.slot!==c.hover)ghost(ctx,+btn.dataset.slot)
 })
 area.addEventListener('pointerleave',()=>ghost(ctx,-1))
 area.addEventListener('contextmenu',e=>{e.preventDefault();packingClick(ctx,'rotate','1')})
 ghost(ctx,c.hover)
}
export function packingFrame(ctx){
 const area=$('#esLiner')
 if(area&&!area.dataset.ready)bind(ctx,area)
}
export function packingClick(ctx,op,a){
 const {x,g,n}=ctx,c=styles(ctx),o=x.shop
 const crew=assignment(x,n,g.id),board=bagOf(x.seed)
 const select=i=>{
  if(!crew.mine(i))return
  if(c.piece===i)c.angles[i]=(c.angles[i]+1)%4
  else if(o.tray[i])c.angles[i]=o.tray[i][1]
  c.piece=i;c.hover=-1
  ctx.paint()
 }
 if(op==='pack'){select(+a);return}
 if(op==='zip'){ctx.send('zip');return}
 if(op==='rotate'&&c.piece>=0){
  c.angles[c.piece]=mod(c.angles[c.piece]+Number(a),4)
  ctx.paint();return
 }
 if(op==='remove'&&c.piece>=0){
  if(o.tray[c.piece])ctx.send('parcel',[c.piece,-1,0])
  c.piece=-1;c.hover=-1;ctx.paint();return
 }
 if(op==='slot'){
  const k=+a
  if(c.piece<0){
   const old=o.tray.findIndex((t,i)=>cellsAt(board,t,i).includes(k))
   if(old>=0)select(old)
   return
  }
  const drop=placeAt(ctx,k)
  if(!drop?.ok){ghost(ctx,k);sfx('fail',0,.37);return}
  ctx.send('parcel',[c.piece,drop.anchor,c.angles[c.piece]])
  c.piece=-1;c.hover=-1;ctx.paint()
 }
}
export function packingKey(ctx,key,down){
 const c=styles(ctx)
 const use=(op,arg)=>{if(down)packingClick(ctx,op,arg);return true}
 if(key==='KeyR')return use('rotate',1)
 if(key==='KeyQ')return use('rotate',-1)
 if(key==='Backspace'||key==='Delete')return use('remove')
 if(/^Digit[1-6]$/.test(key))return use('pack',+key.at(-1)-1)
 if(key==='Space'&&c.hover>=0)return use('slot',c.hover)
 const dirs={ArrowLeft:-1,ArrowRight:1,ArrowUp:-6,ArrowDown:6}
 if(Object.hasOwn(dirs,key)&&c.piece>=0){
  if(down)ghost(ctx,c.hover<0?0:mod(c.hover+dirs[key],36))
  return true
 }
}
