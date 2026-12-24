import {doorway} from './escapeDoors.js'
import {available,sites} from './shared'
import {prefs} from './ui'

export function guide(g,ov,sense,mainHint){
 const f=g.flight
 if(!g.s.open||!f||f.caged||g.dialog||g.story||g.s.depart||(!sense&&!prefs.markers)||g.party?.busy?.()||g.pitch?.busy?.())return
 const p=f.p.toArray()
 const cargo=g.cargo?.hint?.()
 const custom=!cargo&&g.atlas?.target?.()
 const ids=cargo?.[2]||g.track||mainHint()?.[2]
 if(!ids?.length&&!custom)return
 let next=custom,d=Infinity
 if(!next)for(let id of ids){
  if(!available(id,g.s))continue
  const pos=g.s.freight?.[id]?.pos||sites[id]?.pos
  if(!pos)continue
  const dx=pos[0]-p[0],dy=pos[1]-p[1],dz=pos[2]-p[2]
  const score=dx*dx+dy*dy+dz*dz
  if(score<d){d=score;next=pos}
 }
 if(!next)return
 const gate=doorway(p,next)
 if(!gate)return
 if(!sense)for(let id of ids||[]){
  // Let the next real passage replace the direct bearing behind the wall.
  const pin=ov.anchors.get(id)
  if(pin?.live)pin.live=false
 }
 const title=gate.to==='terrace'&&!g.s.window?'Сначала откройте окно':gate.label
 ov.pin('esDoor',gate.pos,'door-open',title,custom?'esDoor marked':'esDoor',true)
}

export function housePlaces(g,point){
 const s=g.s
 if(s.zone||!s.open)return
 function add(id,tab,name,info){
  if(!available(id,s))return
  const b=sites[id]
  point(id,b.pos,name||b.title,b.icon,tab,info)
 }
 if(!s.escape?.ready){
  add('escapeScope',0,null,'Огоньки над каналом')
  add('escapePC',0,'Пеленгатор','Компьютер в кабинете')
  add('escapeClock',0,'Часы Бруно','У кровати')
 }else{
  add('escapeClock',1,'Записка Бруно','В будильнике')
  add('escapePC',1,'Пеленгатор','Компьютер в кабинете')
  add('escapeScope',1)
  add('escapeWash',1,null,'Мышиная почта')
  add('post',1,null,'Номер квартиры')
  add('escapeFridge',1,null,'На холодильнике')
 }
 add('escapeFilm',2,'Диафильм Бруно','В кабинете над пластинками')
 add('radio',2,'Дискотека в кастрюле','Вертушка')
 add('escapeTower',2,null,'Кошачье ТВ')
}
