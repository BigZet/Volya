import {area,band,posts,stationName,gridRef} from './escapeRules.js'
import {stationBit,votes,agreed} from './escapePencilRules.js'
import {I,text,tag,action,small,row,status} from './escapeUI'

const stamps=posts.map((id,i)=>[stationName[id],1<<i])
function participation(v){
 return stamps.filter(([_,k])=>v&k).map(([name])=>name).join(', ')
}

export function dots(ctx,cell){
 const {x,local,id}=ctx
 if(!x.draft)return ['','']
 let paint='',describe=''
 const mine=stationBit(id),ink=local.pencil
 for(let i=0;i<3;i++){
  const bits=votes(x,i,cell)
  if(!bits)continue
  const hollow=ink&&!(bits&mine)
  const b=band[i]
  paint+='<i style="--tone:'+b.color+'" class="'+(agreed(bits)?'same ':'')+(hollow?'empty':'')+'"></i>'
  describe+=' · '+b.mark+' ('+participation(bits)+')'
 }
 return [paint?'<span class="esChalk">'+paint+'</span>':'',describe]
}

export function counter(ctx,selected){
 const {x,id}=ctx
 const has=stationBit(id)
 const active=area.reduce((a,cell)=>{
  const v=votes(x,selected,cell)
  if(v){
   if(v&has)a[0]++
   if(agreed(v))a[1].push(gridRef(cell))
   a[2]++
  }
  return a
 },[0,[],0])
 const [own,common,total]=active
 return {own,common,total}
}
export function pencils(ctx,selected,clue){
 const {x,n,id}=ctx
 const {own,common,total}=counter(ctx,selected)
 const source=id==='escapePC'?'К ответу':id==='escapeClock'?'К часам':'К трубе'
 const b=band[selected]
 const pens=band.map((v,i)=>`<button type="button" style="--tone:${v.color}" class="esPen ${selected===i?'on':''}" data-do="escape.token.${i}">${I(v.draw,17)}${v.mark}</button>`).join('')
 const label=n===1?'Оставьте пометки на возможных клетках. Повторное нажатие сотрёт точку.':'Все видят пометки. Закрашенная точка ваша, пустая — чужая. Белый ободок появляется при совпадении.'
 const summary=common.length?'Сошлись на '+common.join(', '):n>1?'Ваших точек · '+own+' / всего '+total:'Ваших точек · '+own
 return text(label)+
  '<div class="esPens">'+pens+'</div>'+
  status(clue,b.draw)+
  '<div class="esPaperCount">'+tag(summary,common.length?'users-round':'map-pin',common.length?'on':'')+
  small('rubber','eraser','Стереть свои точки · '+b.mark,'',!own)+'</div>'+
  row(action('pencilClose',source,id==='escapePC'?'map-pin':id==='escapeClock'?'alarm-clock':'telescope','primary'),
   n>1&&id!=='escapePC'&&x.signals[selected]?small('pencilShare','send-horizontal','Передать замер · '+b.mark):'')+
  text(id==='escapePC'?'Вернитесь к ответу, чтобы поставить знаки. Пометки останутся на карте.':'Основные знаки на карте ставит игрок за компьютером.')
}
